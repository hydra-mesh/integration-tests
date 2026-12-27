import { once } from "node:events";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { chromium } from "playwright-core";
import { hash } from "./data.ts";
import { host, transcription } from "./host.ts";
import { scenes } from "./serialize.ts";
import pkg from "../package.json" with { type: "json" };

/** A local content cache lets a failed browser job resume without losing the other results. */
const settings = {
  engine: "transformers",
  model: "large-v3-turbo",
  device: "wasm",
  threads: 1,
  dtype: "q8",
  decoding: "plain",
};
const pins = {
  settings,
  transcription,
  assets: hash(readFileSync("assets.sha256")),
  packages: pkg.devDependencies,
  runner: hash(readFileSync("src/serial-run.ts")),
  recipe: hash(readFileSync("src/serialize.ts")),
};
export const key = (language: string, pcm: Float32Array) =>
  hash(
    language + hash(Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)),
  );
export const cache = ".cache/serial-" + hash(JSON.stringify(pins)).slice(0, 16);
type Job = { language: string; pcm: Float32Array; id: string };
async function run() {
  const jobs = new Map<string, Job>();
  for await (const s of scenes())
    for (const tracks of Object.values(s.paths))
      for (const pcm of tracks) {
        if (
          !pcm.length ||
          pcm.length > 480000 ||
          pcm.some((x) => !Number.isFinite(x) || Math.abs(x) > 1)
        )
          throw Error("bad PCM");
        jobs.set(key(s.language, pcm), { language: s.language, pcm, id: s.id });
      }
  const { server, revision } = host(settings.model);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
  });
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const url =
      "http://127.0.0.1:" + (server.address() as { port: number }).port;
    mkdirSync(cache, { recursive: true });
    const manifest = JSON.stringify({
      ...pins,
      revision,
      browser: browser.version(),
    });
    if (
      existsSync(cache + "/manifest") &&
      readFileSync(cache + "/manifest", "utf8") !== manifest
    )
      throw Error("cache mismatch");
    writeFileSync(cache + "/manifest", manifest);
    const pending = [...jobs].filter(([k]) => !existsSync(cache + "/" + k));
    console.log(cache, pending.length, "remaining of", jobs.size);
    async function consumer() {
      const page = await browser.newPage();
      await page.route("**/*", (route) =>
        new URL(route.request().url()).origin === url
          ? route.continue()
          : route.abort(),
      );
      await page.goto(url);
      const request = (payload: object) =>
        page.evaluate(async (payload) => {
          const w: Worker = ((window as any).serial ??= new Worker(
            "./worker.js",
            { type: "module" },
          ));
          return new Promise<any>((resolve, reject) => {
            const timer = setTimeout(() => reject(Error("timeout")), 1200000);
            w.onerror = () => reject(Error("worker failed"));
            w.onmessage = ({ data }) => {
              if (data.progress !== undefined) return;
              clearTimeout(timer);
              if (data.error) reject(Error(data.error));
              else resolve(data);
            };
            const p = payload as any;
            if (p.pcm)
              p.pcm = new Float32Array(
                Uint8Array.from(atob(p.pcm), (x) => x.charCodeAt(0)).buffer,
              );
            w.postMessage(p);
          });
        }, payload);
      const { value } = await request(settings);
      if (
        value.revision !== revision ||
        value.provider !== "WASM" ||
        value.dtype !== "q8"
      )
        throw Error("recipe mismatch");
      for (let next; (next = pending.shift());) {
        const [k, { language, pcm, id }] = next;
        const r = await request({
          language,
          pcm: Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength).toString(
            "base64",
          ),
          timestamps: false,
        });
        if (
          typeof r.value !== "string" ||
          r.audit.language !== language ||
          r.audit.return_timestamps !== false ||
          r.audit.num_beams !== 1 ||
          r.audit.do_sample !== false ||
          r.audit.task !== "transcribe"
        )
          throw Error("audit");
        const path = cache + "/" + k;
        writeFileSync(path + ".tmp", JSON.stringify({ k, ...r }), {
          mode: 0o600,
        });
        renameSync(path + ".tmp", path);
        console.log(
          new Date().toISOString(),
          id,
          k.slice(0, 8),
          pending.length,
          "queued",
        );
      }
      await page.close();
    }
    const n = Number(process.env.JOBS ?? 1);
    if (![1, 2, 3].includes(n)) throw Error("JOBS must be 1, 2 or 3");
    await Promise.all(
      Array.from({ length: Math.min(n, pending.length) }, consumer),
    );
  } finally {
    server.close();
    await browser.close();
  }
}
if (import.meta.main) await run();
