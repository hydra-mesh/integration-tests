import test from "node:test";
import assert from "node:assert/strict";
import { blocks, fuse } from "../src/fuse.ts";

const capture = { gain: 1, noise: 0, secondTrack: false };
const raw = { ...capture, control: "microphone" as const };
const equal = { ...capture, control: "equal" as const };

test("controls preserve gaps, offsets and partial final frames without speech latency or calibration", () => {
  const sources = [
    { start: 319, samples: [0.25, -0.5] },
    { start: 320, samples: [0.75, 1] },
    { start: 640, samples: [0.25, -0.25] },
  ];
  const options = {
    output: "separated" as const,
    separation: "hybrid" as const,
    inputGainDb: { 0: 12, 1: -12 },
    latencyMs: 200,
  };
  const expected = new Float32Array(642);
  expected.set([0.25 / 3, 0.25 / 3, 1 / 3], 319);
  expected.set([0.25 / 3, -0.25 / 3], 640);
  const steps = [...blocks(sources, options, equal)];
  assert.deepEqual(
    steps.map(({ at, written }) => [at, written]),
    [
      [0, 320],
      [320, 640],
      [640, 642],
    ],
  );
  assert.deepEqual(steps.at(-1)?.pcm, expected);
  const reference = new Float32Array(642);
  reference.set([0.75, 1], 320);
  assert.deepEqual(fuse(sources, options, { ...raw, focus: 1 }), reference);
});

test("capture gain and clipping precede averaging", () => {
  const input = [
    { start: 0, samples: [0.5, -1] },
    { start: 0, samples: [-0.25, 0.125] },
  ];
  const effects = { gain: 2, captureGainDb: { 0: 6 } };
  assert.deepEqual(
    [...fuse(input, {}, { ...raw, ...effects, focus: 0 })],
    [1, -1],
  );
  assert.deepEqual(
    [...fuse(input, {}, { ...equal, ...effects })],
    [0.25, -0.375],
  );
});

test("per-channel controls share the seeded capture sequence with the mean", () => {
  const input = [{ start: 0, samples: Array(723).fill(0.5) }];
  const effects = { secondTrack: true, noise: 0.2 };
  const [a, b] = [0, 1].map((focus) =>
    fuse(input, {}, { ...raw, ...effects, focus }),
  );
  const mean = fuse(input, {}, { ...equal, ...effects });
  assert.equal(mean.length, 851);
  assert.deepEqual(
    mean,
    a.map((v, i) => (v + b[i]) / 2),
  );
  assert.notEqual(a[0], 0.5);
  assert.equal(b[127], 0);
  assert.notEqual(b[128], Math.fround(0.325));
});

test("raw control requires an existing microphone even for a single source", () => {
  const input = [{ start: 0, samples: [0.5] }];
  for (const focus of [undefined, -1, 0.5, 1])
    assert.throws(() => fuse(input, {}, { ...raw, focus }), /missing target/);
  assert.deepEqual([...fuse(input, {}, { ...raw, focus: 0 })], [0.5]);
  assert.throws(
    () => fuse(input, {}, { ...equal, captureGainDb: { 1: 6 } }),
    /unknown microphone/,
  );
});

import { readFileSync } from "node:fs";
import { config, plan } from "../src/config.ts";

test("controls only bypass fusion for paired B and D without fusion overrides", () => {
  const c = config.parse(
    JSON.parse(readFileSync("examples/paired-baseline.json", "utf8")),
  );
  for (const row of c.matrix.slice(0, 2)) {
    for (const arm of "ABCD")
      assert.equal(
        plan(c, row, arm).control,
        "BD".includes(arm) ? row.control : undefined,
      );
    assert.throws(() => config.parse({ ...c, paired: false, matrix: [row] }));
    assert.throws(() =>
      config.parse({ ...c, audioFusion: { suppression: 0 } }),
    );
    assert.throws(() =>
      config.parse({
        ...c,
        matrix: [{ ...row, audioFusion: { output: "mixed" } }],
      }),
    );
  }
});
