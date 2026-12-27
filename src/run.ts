import { readFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";
import { once } from "node:events";
import { pairExamples, exclusiveHits } from "./pairs.ts";
import { inputs } from "./collection.ts";
import { hash } from "./data.ts";
import { config, plan } from "./config.ts";
import { host, transcription } from "./host.ts";
import { cells, score } from "./score.ts";
import { checkpoint, comparison, calibration, type Row } from "./report.ts";
import pkg from "../package.json" with { type: "json" };
const id = randomUUID(),
  path = "runs/" + id + ".json";
mkdirSync("runs", { recursive: true });
const git = (...args: string[]) => execFileSync("git", args).toString().trim();
const run: Record<string, unknown> = {
  schemaVersion: 1,
  id,
  date: new Date().toISOString(),
  task: "speech-transcription",
  code: git("rev-parse", "HEAD"),
  dirty: !!git("status", "--porcelain"),
  transcription,
  versions: pkg.devDependencies,
  scorer: "unicode-1",
  hardware: process.platform + "-" + process.arch + "-headless",
  load: "no injected load",
  status: "interrupted",
  observedBackend: null,
};
const save = () => checkpoint(path, run);
let stage = "configuration";
async function main() {
  const [file, root] = process.argv.slice(2);
  const raw = JSON.parse(readFileSync(file, "utf8"));
  run.requestedBackend = ["wasm", "webgpu", "webnn-cpu", "webnn-gpu"].includes(
    raw.backend,
  )
    ? raw.backend
    : raw.backend === undefined
      ? "wasm"
      : "unknown";
  const c = config.parse(raw);
  run.scope = c.model === "tiny" ? "diagnostic" : "phase-1";
  run.context = "none";
  run.modelAssets = hash(readFileSync("assets.sha256"));
  run.runtimePackage =
    "transformers.js " + pkg.devDependencies["@huggingface/transformers"];
  Object.assign(run, {
    config: c,
    requestedBackend: c.backend,
    mode: c.paced ? "paced 20 ms frames" : "offline",
  });
  for (const m of c.matrix) plan(c, m, "D");
  stage = "dataset";
  const counts = { nl: 0, en: 0 };
  run.inputSource = root === undefined ? "package" : "local";
  const selected = (await inputs(root, c.dataset)).filter(
    (x) =>
      x.split === c.split &&
      ++counts[x.language] <= (c.perLanguage ?? Infinity),
  );
  if (!selected.length) throw Error();
  stage = "configuration";
  if (selected.some((e) => e.nonSpeech)) throw Error("unsupported");
  const examples = c.paired
    ? pairExamples(selected)
    : selected.map((x) => ({ ...x, focus: undefined, otherRef: undefined }));
  for (const effect of c.matrix) {
    const {
      audioFusion,
      decoder: { overlapMs, windowMs },
    } = plan(c, effect, "D");
    for (const id of [
      ...Object.keys(effect.captureGainDb ?? {}),
      ...Object.keys(audioFusion.inputGainDb ?? {}),
    ]) {
      if (
        examples.some(
          (e) => Number(id) >= e.tracks.length + Number(effect.secondTrack),
        )
      )
        throw Error("unknown microphone");
    }
    if (
      overlapMs &&
      !examples.some((x) =>
        x.tracks.some(
          (t, i) =>
            t.start +
              t.samples.length +
              (effect.secondTrack && i === 0 ? 128 : 0) >
            windowMs * 16,
        ),
      )
    )
      throw Error("unsupported");
  }
  const groups = c.matrix.map((effect) => ({
    effect,
    rows: examples.map(
      ({ key, language, content, focus }) =>
        ({ key, language, content, focus, results: {} }) as Row,
    ),
    summary: comparison(
      examples.map((x) => ({ language: x.language, key: x.key, results: {} })),
    ),
  }));
  const starts: unknown[] = [],
    profiles: unknown[] = [],
    failures: unknown[] = [];
  Object.assign(run, { groups, starts, profiles, failures });
  save();
  stage = "assets";
  const { server, revision } = host(c.model);
  run.revision = revision;
  stage = "browser";
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
  });
  try {
    run.runtime = "Chromium " + browser.version();
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const page = await browser.newPage();
    await page.route("**/*", (r) =>
      new URL(r.request().url()).hostname === "127.0.0.1"
        ? r.continue()
        : r.abort(),
    );
    await page.goto(
      "http://127.0.0.1:" + (server.address() as { port: number }).port,
    );
    const call = (name: string, args?: unknown) =>
      page.evaluate(
        ([method, data]) => (window as any).api[method as string](data),
        [name, args],
      );
    let active: boolean | undefined;
    for (const group of groups) {
      const effect = group.effect;
      for (const cell of cells) {
        const settings = plan(c, effect, cell);
        const { timestamps } = settings.decoder;
        for (const [i, x] of examples.entries()) {
          stage = "model";
          if (active === undefined) {
            const start = await call("start", { model: c.model, timestamps });
            if (start.revision !== revision) throw Error();
            starts.push(start);
            active = timestamps;
            save();
          }
          stage = "inference";
          try {
            await call("input", { tracks: x.tracks, language: x.language });
            const key = hash(
              JSON.stringify([
                x.content,
                effect,
                settings.audioFusion,
                settings.control,
                x.focus,
              ]),
            );
            const measure = () =>
              call("measure", {
                key,
                plan: settings,
                effect: {
                  ...effect,
                  control: settings.control,
                  focus: x.focus,
                },
                cacheEnabled: c.cache,
                paced: c.paced,
              });
            const { text, ...details } = await measure();
            run.observedBackend = "WASM";
            group.rows[i].results[cell] = {
              ...score(x.ref, text),
              ...(x.otherRef !== undefined && x.ref !== null
                ? { exclusive: exclusiveHits(x.ref, x.otherRef, text) }
                : {}),
              ...details,
              settings,
              status: "ok",
            };
            console.log(cell, x.language, i, "ok");
            if (
              cell === "A" &&
              i === 0 &&
              group === groups[0] &&
              c.profiler.budgets.length
            ) {
              stage = "profile";
              run.deviceProfiler = await call("profile");
              for (const seconds of c.profiler.budgets) {
                const sample = {
                  seconds,
                  status: "missing",
                  probes: 0,
                  activeMs: 0,
                  elapsedMs: 0,
                };
                profiles.push(sample);
                save();
                const begin = performance.now();
                while (sample.activeMs < seconds * 1000) {
                  const trial = await measure();
                  sample.activeMs += (trial.rtf * trial.samples) / 16;
                  sample.probes++;
                  sample.elapsedMs = performance.now() - begin;
                  save();
                }
                sample.elapsedMs = performance.now() - begin;
                const actual = await measure();
                Object.assign(
                  sample,
                  calibration(
                    (sample.activeMs * 16) / (sample.probes * actual.samples),
                    actual.rtf,
                  ),
                  { status: "ok" },
                );
                save();
              }
            }
          } catch (error) {
            if (
              error instanceof Error &&
              /ignored|unsupported/.test(error.message)
            )
              stage = "unsupported";
            failures.push({ stage, cell, i });
            if (stage !== "profile") {
              group.summary = comparison(group.rows);
              throw error;
            }
            // A failed probe may leave an untagged reply in flight. Start
            // fresh even when the next target uses the same decoder mode.
            active = undefined;
          }
          group.summary = comparison(group.rows);
          save();
        }
      }
    }
    run.status = failures.length ? "partial" : "ok";
    if (failures.length) process.exitCode = 1;
  } finally {
    server.close();
    await browser.close();
  }
}
console.log(path);
try {
  await main();
} catch (e) {
  run.status =
    stage === "configuration" ||
    stage === "browser" ||
    stage === "unsupported" ||
    (e instanceof Error && /ignored|unsupported/.test(e.message))
      ? "unsupported"
      : "failed";
  run.stage = stage;
  console.error(run.status, stage);
  process.exitCode = 1;
} finally {
  save();
}
