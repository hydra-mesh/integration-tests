import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  symlinkSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { dataset, hash, wav } from "../src/data.ts";
import { fuse, blocks, windows } from "../src/fuse.ts";
import { config, plan } from "../src/config.ts";
import { calibration, checkpoint } from "../src/report.ts";
import { score, normalize, summary } from "../src/score.ts";
import smoke from "../examples/smoke.json" with { type: "json" };
const temp = () => mkdtempSync(join(tmpdir(), "hydra-"));
test("Unicode words, CER and minimum edits", () => {
  assert.deepEqual(normalize("CAFE\u0301, één-two! 23"), [
    "café",
    "één",
    "two",
    "23",
  ]);
  assert.deepEqual(score("a b c", "a z c").words, {
    s: 1,
    d: 0,
    i: 0,
    e: 1,
    n: 3,
    rate: 100 / 3,
  });
  assert.equal(score("a b", "a").words?.d, 1);
  assert.equal(score("a", "a b").words?.i, 1);
  assert.equal(score("ab cd", "abcx").chars?.rate, 25);
});
test("silence and unavailable truth", () => {
  assert.equal(score("", "a b").outputWords, 2);
  assert.equal(score("", "a").words?.rate, null);
  assert.equal(score(null, "a").words, null);
});
test("paired counts, language weights and interaction", () => {
  const good = score("a", "a"),
    bad = score("a", "b");
  const nl = { language: "nl", results: { A: good, B: bad, C: bad, D: good } };
  const more = {
    language: "nl",
    results: Object.fromEntries(
      [..."ABCD"].map((k) => [k, score("a b c", "a b c")]),
    ),
  };
  const [n, , m] = summary([
    nl,
    more,
    { language: "nl", results: { A: bad } },
    { language: "en", results: { A: bad, B: good, C: bad, D: good } },
  ]);
  assert.deepEqual(n.wer, [0, 25, 25, 0]);
  assert.equal(n.interaction, -50);
  assert.equal(m.delta, -50);
  assert.equal(m.interaction, -25);
  assert.ok("excluded" in n && n.excluded === 1);
});
test("zero, false, array replacement, unknown options and backends", () => {
  const c = config.parse({
    ...smoke,
    profiler: { budgets: [10] },
    matrix: [{ transcription: { timestamps: false } }],
  });
  assert.equal(plan(c, c.matrix[0], "D").decoder.timestamps, false);
  assert.equal(plan(c, c.matrix[0], "D").audioFusion.suppression, 0);
  assert.deepEqual(plan(c, c.matrix[0], "A").audioFusion, {});
  assert.deepEqual(c.profiler.budgets, [10]);
  for (const x of [
    { backend: "webgpu" },
    { transcription: { prompt: "do not send" } },
    { audioFusion: { output: "separated" } },
    { cache: true, paced: true },
  ])
    assert.throws(() => config.parse({ ...smoke, ...x }));
});
test("actual fusion preserves gap and final partial hop", () => {
  const samples = Array.from(
    { length: 733 },
    (_, i) => 0.3 * Math.sin(i * 0.32),
  );
  for (const latencyMs of [0, 160, 400]) {
    const pcm = fuse(
      [
        { start: 0, samples },
        { start: 4807, samples },
      ],
      { latencyMs, suppression: 0 },
      { gain: 1, noise: 0, secondTrack: false },
    );
    assert.equal(pcm.length, 5540);
    assert.ok(pcm.slice(2000, 4000).every((x) => x === 0));
    assert.ok(pcm.slice(-70).some((x) => Math.abs(x) > 0.01));
  }
});
test("real files, tamper, traversal, symlink, lineage and pins", () => {
  const root = temp(),
    dir = join(root, "set");
  mkdirSync(dir);
  const b = Buffer.from(
    "524946462600000057415645666d74201000000001000100803e0000007d00000200100064617461020000000040",
    "hex",
  );
  assert.deepEqual(wav(b), [0.5]);
  assert.throws(() => wav(b.subarray(0, -1)));
  writeFileSync(dir + "/a", b);
  writeFileSync(root + "/outside", b);
  symlinkSync(root + "/outside", dir + "/link");
  const identity = { id: "fixture", version: "1" };
  const input = {
    path: "a",
    bytes: b.length,
    sha256: hash(b),
    startSample: 1,
    sampleRateHz: 16000,
  };
  const item = {
    id: "x",
    origins: ["x"],
    inputs: [input],
    language: "nl",
    reference: null,
    split: "tuning",
  };
  writeFileSync(
    root + "/catalog.json",
    JSON.stringify({
      schemaVersion: 1,
      datasets: [{ ...identity, manifest: "set/m" }],
    }),
  );
  function load(cases = [item]) {
    const raw = JSON.stringify({
      ...identity,
      schemaVersion: 1,
      task: "speech-transcription",
      cases,
    });
    writeFileSync(dir + "/m", raw);
    return dataset(root, { ...identity, commit: null, sha256: hash(raw) });
  }
  assert.equal(load()[0].tracks[0].start, 1);
  assert.throws(() => load([item, { ...item, id: "y", split: "evaluation" }]));
  for (const path of [dir + "/a", "../outside", "link", "C:\\data"])
    assert.throws(() => load([{ ...item, inputs: [{ ...input, path }] }]));
  writeFileSync(dir + "/a", Buffer.alloc(b.length));
  assert.throws(() => load(), /integrity/);
  assert.throws(
    () => dataset(root, { ...identity, commit: null, sha256: "0".repeat(64) }),
    /manifest/,
  );
});
test("checkpoint survives interrupted replacement", () => {
  const path = temp() + "/run";
  checkpoint(path, { status: "interrupted", completed: 3 });
  writeFileSync(path + ".tmp", "{");
  assert.equal(JSON.parse(readFileSync(path, "utf8")).completed, 3);
});
test("CLI rejects a missing backend before fetching assets", () => {
  const dir = temp();
  writeFileSync(
    dir + "/config",
    JSON.stringify({ ...smoke, backend: "webgpu" }),
  );
  const script = join(process.cwd(), "src/run.ts");
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync(
    "git",
    [
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.org",
      "commit",
      "-qm",
      "fixture",
      "--allow-empty",
    ],
    { cwd: dir },
  );
  try {
    execFileSync(process.execPath, [script, "config", dir], {
      cwd: dir,
      stdio: "pipe",
    });
    assert.fail();
  } catch (e: any) {
    const path = e.stdout.toString().trim();
    assert.equal(
      JSON.parse(readFileSync(join(dir, path), "utf8")).status,
      "unsupported",
    );
  }
});
test("signed prediction error and false admission", () => {
  assert.deepEqual(calibration(0.75, 1.25), {
    predicted: 0.75,
    actual: 1.25,
    error: -0.5,
    absolute: 0.5,
    falseRealtime: true,
  });
});
test("scheduled blocks match offline PCM including lead-in, seed and drain", () => {
  const source = [
    { start: 22, samples: [1, 0, -1, ...Array(1024).fill(0.25)] },
  ];
  const effect = { gain: 0.8, noise: 0.01, secondTrack: true };
  const steps = [...blocks(source, {}, effect)];
  assert.equal(steps[0].at, -2880);
  assert.equal(steps[9].at, 0);
  assert.equal(steps.at(-1)?.written, 1177);
  assert.deepEqual(steps.at(-1)?.pcm, fuse(source, {}, effect));
  assert.deepEqual(windows(33000, 1000, 250), [
    { at: 0, end: 16000 },
    { at: 12000, end: 28000 },
    { at: 24000, end: 33000 },
  ]);
  assert.throws(() => windows(1, 1000, 1000));
});
for (const name of ["tiny", "paired", "paired-filters", "paired-baseline"]) {
  test(`published ${name} diagnostic regenerates without a model`, () => {
    const report = execFileSync(
      process.execPath,
      ["src/markdown.ts", `reports/${name}.json`],
      { encoding: "utf8" },
    );
    assert.equal(report, readFileSync(`reports/${name}.md`, "utf8"));
  });
}
test("privacy and missing labels in a failed report", () => {
  const file = temp() + "/failure.json";
  writeFileSync(
    file,
    JSON.stringify({
      task: "speech-transcription",
      schemaVersion: 1,
      status: "unsupported",
      stage: "configuration",
      context: "privatehint",
    }),
  );
  const report = execFileSync(process.execPath, ["src/markdown.ts", file], {
    encoding: "utf8",
  });
  assert.ok(report.includes("unsupported") && !report.includes("privatehint"));
});
test("every example resolves offline against the pinned benchmark-data package", async () => {
  const { inputs, revision } = await import("../src/collection.ts");
  const { readdirSync } = await import("node:fs");
  for (const file of readdirSync("examples").filter((x) =>
    x.endsWith(".json"),
  )) {
    const c = config.parse(
      JSON.parse(readFileSync("examples/" + file, "utf8")),
    );
    assert.equal(c.dataset.commit, revision);
    const rows = await inputs(undefined, c.dataset);
    assert.ok(rows.some((x) => x.split === c.split));
    if (c.dataset.id === "room-pair") assert.equal(rows[0].tracks.length, 2);
    if (c.dataset.id === "fleurs-smoke") {
      assert.deepEqual(
        ["nl", "en"].map(
          (lang) => rows.filter((x) => x.language === lang && x.ref).length,
        ),
        [4, 4],
      );
    }
  }
  for (const change of [
    { commit: null },
    { commit: "0".repeat(40) },
    { sha256: "0".repeat(64) },
  ]) {
    await assert.rejects(inputs(undefined, { ...smoke.dataset, ...change }));
  }
});

test("paired runs validate the merged speech options and microphone IDs", () => {
  const base = {
    ...smoke,
    paired: true,
    audioFusion: { output: "separated", separation: "hybrid" },
    matrix: [
      {
        audioFusion: {
          highpassHz: 0,
          overlapHoldMs: 0,
          hybridMaxGain: 2,
          inputGainDb: { "1": 6 },
        },
      },
    ],
  };
  const parsed = config.parse(base);
  assert.equal(
    plan(parsed, parsed.matrix[0], "D").audioFusion.overlapHoldMs,
    0,
  );
  assert.deepEqual(plan(parsed, parsed.matrix[0], "C").audioFusion, {});
  for (const row of [
    { secondTrack: true },
    { captureGainDb: { "01": 1 } },
    { captureGainDb: { "1": 20 } },
    { audioFusion: { overlapHoldMs: 5 } },
    { audioFusion: { highpassHz: 500 } },
    { audioFusion: { output: "mixed" } },
  ]) {
    assert.throws(() => config.parse({ ...base, matrix: [row] }));
  }
  assert.throws(
    () =>
      fuse(
        [{ start: 0, samples: [0] }],
        { inputGainDb: { "1": 6 } },
        { gain: 1, noise: 0, secondTrack: false },
      ),
    /unknown microphone/,
  );
});

test("paired fusion preserves the common timeline and routes the selected voice", () => {
  const tracks = [300, 700].map((hz) => ({
    start: 0,
    samples: Array.from(
      { length: 6421 },
      (_, i) => 0.15 * Math.sin((2 * Math.PI * hz * i) / 16000),
    ),
  }));
  const opts = { output: "separated", separation: "hybrid" } as const;
  const effect = { gain: 1, noise: 0, secondTrack: false };
  assert.throws(() => fuse(tracks, opts, effect), /missing target/);
  const [a, b] = [0, 1].map((focus) =>
    fuse(tracks, opts, { ...effect, focus }),
  );
  assert.equal(a.length, 6421);
  assert.equal(b.length, a.length);
  const power = (pcm: Float32Array, hz: number) =>
    Math.abs(
      pcm.reduce(
        (s, v, i) => s + v * Math.sin((2 * Math.PI * hz * i) / 16000),
        0,
      ),
    );
  assert.ok(power(a, 300) > power(a, 700));
  assert.ok(power(b, 700) > power(b, 300));
  const db = 20 * Math.log10(2);
  assert.deepEqual(
    fuse(
      tracks,
      { ...opts, inputGainDb: { "1": db } },
      { ...effect, focus: 1, captureGainDb: { "1": -db } },
    ),
    b,
  );
});
