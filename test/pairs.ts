import test from "node:test";
import assert from "node:assert/strict";
import { pairExamples, exclusiveHits } from "../src/pairs.ts";

function clip(key: string, language = "nl") {
  return {
    key,
    language,
    content: "audio-" + key,
    tracks: [{ start: 0, samples: [1, -1] }],
    ref: key,
  };
}

test("pairs are language-local and preserve input and seat order", () => {
  const input = [
    clip("een"),
    clip("one", "en"),
    clip("twee"),
    clip("two", "en"),
  ];
  const before = structuredClone(input);
  const rows = pairExamples(input);
  assert.deepEqual(input, before);
  assert.deepEqual(
    rows.map((x) => [x.key, x.language, x.focus, x.ref, x.otherRef]),
    [
      ["een", "nl", 0, "een", "twee"],
      ["one", "en", 0, "one", "two"],
      ["twee", "nl", 1, "twee", "een"],
      ["two", "en", 1, "two", "one"],
    ],
  );
  assert.equal(rows[0].tracks, rows[2].tracks);
  assert.equal(rows[0].content, rows[2].content);
  assert.notEqual(rows[0].content, rows[1].content);
  assert.equal(rows[0].content, pairExamples(input)[0].content);
  assert.notEqual(rows[0].content, pairExamples(input.reverse())[1].content);
});

test("both microphones contain normalized arrivals and the complete delayed tail", () => {
  const a = clip("A"),
    b = clip("B");
  a.tracks[0].samples = new Array(8002).fill(0.25);
  const [{ tracks }] = pairExamples([a, b]);
  const [x, y] = tracks.map((t) => t.samples);
  assert.deepEqual(
    tracks.map((t) => [t.start, t.samples.length]),
    [
      [0, 8034],
      [0, 8034],
    ],
  );
  const close = (actual: number, expected: number) =>
    assert.ok(Math.abs(actual - expected) < 1e-12);
  close(x[0], 0.065);
  assert.ok(y.slice(0, 32).every((v) => v === 0));
  close(y[32], 0.065 * 0.2);
  close(y[7999], 0.065 * 0.2);
  close(y[8000], 0.032 + 0.065 * 0.2);
  close(y[8001], -0.032 + 0.065 * 0.2);
  close(x[8032], 0.032 * 0.2);
  close(x[8033], -0.032 * 0.2);
});

test("invalid inputs cannot silently become partial pairs", () => {
  const a = clip("A"),
    b = clip("B");
  assert.throws(() => pairExamples([a]), /odd/);
  assert.throws(() => pairExamples([a, clip("one", "en")]), /odd/);
  for (const ref of [null, "", "  ", "..."])
    assert.throws(() => pairExamples([a, { ...b, ref }]), /reference/);
  for (const samples of [[], [0, 0], [NaN], [Infinity]])
    assert.throws(
      () => pairExamples([{ ...a, tracks: [{ start: 0, samples }] }, b]),
      /silent|invalid/,
    );
  for (const tracks of [[], [...b.tracks, ...b.tracks]])
    assert.throws(() => pairExamples([a, { ...b, tracks }]), /single track/);
});

test("exclusive recall omits shared words and caps repeated, normalized hits", () => {
  assert.deepEqual(
    exclusiveHits(
      "Ról, ról de de 20 nu",
      "De draak",
      "RO\u0301L rol ról de 20 20",
    ),
    { hits: 3, total: 4 },
  );
  assert.deepEqual(exclusiveHits("ja ja", "ja", "ja"), { hits: 0, total: 0 });
  assert.deepEqual(exclusiveHits("een een twee", "drie", "een"), {
    hits: 1,
    total: 3,
  });
});
