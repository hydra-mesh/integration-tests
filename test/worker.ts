import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, unlinkSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Run the actual browser request lifecycle without loading a model or a DOM.
// Only the module imports served by host.ts are replaced.
const browser = readFileSync(
  new URL("../src/browser.js", import.meta.url),
  "utf8",
).replace(/^import .*;$/gm, "");

function fixture() {
  const workers: FakeWorker[] = [];
  class FakeWorker {
    onmessage: ((event: { data: unknown }) => void) | null = null;
    onerror: (() => void) | null = null;
    onmessageerror: (() => void) | null = null;
    stopped = false;
    constructor() {
      workers.push(this);
    }
    postMessage() {}
    terminate() {
      this.stopped = true;
    }
    send(data: unknown) {
      this.onmessage?.({ data });
    }
  }
  const timers = new Set<() => void>();
  const window = {} as {
    api: {
      start(options: object): Promise<unknown>;
      input(data: object): void;
      measure(args: object): Promise<{ text: string }>;
    };
  };
  runInNewContext(browser, {
    window,
    Worker: FakeWorker,
    crypto,
    performance,
    setTimeout(fn: () => void) {
      timers.add(fn);
      return fn;
    },
    clearTimeout(fn: () => void) {
      timers.delete(fn);
    },
    resolveSpeechOptions: () => ({}),
    fuse: () => new Float32Array(320),
    spans: () => [{ at: 0, end: 320 }],
  });
  async function start() {
    const ready = window.api.start({ model: "tiny", timestamps: false });
    const worker = workers.at(-1)!;
    worker.send({ value: { provider: "WASM" } });
    await ready;
    return worker;
  }
  function measure(cacheEnabled = false, timestamps = false) {
    window.api.input({ tracks: [], language: "nl" });
    return window.api.measure({
      cacheEnabled,
      plan: { audioFusion: {}, decoder: { timestamps } },
    });
  }
  return { start, measure, timers };
}

const reply = (value: string) => ({
  value,
  audit: { language: "nl", return_timestamps: false },
});

for (const fault of ["timeout", "messageerror", "error"]) {
  test(`late profile result cannot reach the next same-language target after ${fault}`, async () => {
    const { start, measure, timers } = fixture();
    const first = await start();
    const probe = measure();
    first.send({ progress: 0 });
    assert.equal(timers.size, 1);
    if (fault === "timeout") for (const expire of timers) expire();
    else if (fault === "messageerror") first.onmessageerror!();
    else first.onerror!();
    await assert.rejects(
      probe,
      new RegExp(fault === "error" ? "worker" : fault),
    );
    assert.ok(first.stopped);
    assert.equal(first.onmessage, null);
    assert.equal(first.onerror, null);
    assert.equal(first.onmessageerror, null);
    assert.equal(timers.size, 0);
    await assert.rejects(measure(), /worker unavailable/);
    const second = await start();
    const target = measure();
    first.send(reply("vorige spreker"));
    second.send(reply("nieuwe spreker"));
    assert.equal((await target).text, "nieuwe spreker");
    assert.equal(timers.size, 0);
  });
}

test("adapter errors remain visible and an empty transcript is a valid result", async () => {
  const { start, measure } = fixture();
  const first = await start();
  const failed = measure();
  first.send({ error: "unsupported option" });
  await assert.rejects(failed, /adapter unsupported option/);
  const next = await start();
  const result = measure();
  next.send(reply(""));
  assert.equal((await result).text, "");
});

test("the CLI restarts after a failed warm probe before scoring the next case", () => {
  // Run the real loop with the embedded profile example, but no network or ASR.
  const stubs = {
    "./host.ts": `
      import {EventEmitter} from "node:events";
      export const transcription="mock";
      const server=new EventEmitter();
      server.listen=()=>setImmediate(()=>server.emit("listening"));
      server.address=()=>({port:0});
      server.close=()=>{};
      export const host=()=>({server,revision:"mock"});`,
    "playwright-core": `
      let calls=0,broken=false;
      const page={
        route(){},goto(){},
        evaluate(_, [method]){
          if(method==="start"){broken=false;return {revision:"mock"}}
          if(method==="measure"){
            if(++calls===2)broken=true;
            if(broken)throw Error("timeout");
            return {text:"ok",rtf:1,samples:16000}
          }
        }
      };
      export const chromium={launch:()=>({version:()=>"mock",newPage:()=>page,close(){}})};`,
  };
  const script = `
    import {registerHooks} from "node:module";
    const stubs=${JSON.stringify(stubs)};
    registerHooks({resolve(id,context,next){
      if(!Object.hasOwn(stubs,id))return next(id,context);
      return {url:"data:text/javascript,"+encodeURIComponent(stubs[id]),shortCircuit:true};
    }});
    process.argv=[process.execPath,"src/run.ts","examples/profile.json"];
    await import("./src/run.ts");
  `;
  const child = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", script],
    { encoding: "utf8" },
  );
  const path = child.stdout.split("\n")[0];
  assert.match(path, /^runs\/[a-f0-9-]+\.json$/, child.stderr);
  try {
    const run = JSON.parse(readFileSync(path, "utf8"));
    assert.equal(child.status, 1);
    assert.equal(run.status, "partial");
    assert.deepEqual(run.failures, [{ stage: "profile", cell: "A", i: 0 }]);
    assert.equal(run.groups[0].rows[1].results.A.status, "ok");
    assert.equal(run.starts.length, 2); // initial, recovery (timestamps change per inference)
  } finally {
    unlinkSync(path);
  }
});

test("quality reuse never leaks between timestamp settings or worker loads", async () => {
  const { start, measure } = fixture();
  async function run(
    worker: Awaited<ReturnType<typeof start>>,
    timestamps: boolean,
    value: string,
  ) {
    worker.postMessage = () =>
      worker.send({
        ...reply(value),
        audit: { language: "nl", return_timestamps: timestamps },
      });
    return (await measure(true, timestamps)).text;
  }
  const w = await start();
  assert.equal(await run(w, false, "plain"), "plain");
  assert.equal(await run(w, false, "wrong"), "plain");
  assert.equal(await run(w, true, "timed"), "timed");
  assert.equal(await run(await start(), false, "new"), "new");
});
