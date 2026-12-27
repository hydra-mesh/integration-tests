import { test } from "node:test";
import assert from "node:assert/strict";
import { quiet, insert, scenes } from "../src/serialize.ts";
import { assess } from "../src/serial-score.ts";

test("insertion conserves samples, including both endpoints", () => {
  const a = Float32Array.of(1, 2, 3),
    b = Float32Array.of(4, 5);
  assert.deepEqual([...insert(a, b, 1, 0)], [1, 4, 5, 2, 3]);
  for (const at of [0, 1, 3]) {
    const pcm = insert(a, b, at, 100);
    assert.equal(pcm.length, 5 + (at === 1 ? 3200 : 1600));
    assert.deepEqual([...pcm].filter(Boolean), [
      ...a.slice(0, at),
      ...b,
      ...a.slice(at),
    ]);
  }
  assert.deepEqual(insert(a, new Float32Array(), 1, 500), a);
  assert.throws(() => insert(a, b, 4, 0));
});
test("find a low-energy splice within the lookahead", () => {
  const a = new Float32Array(24000).fill(0.5);
  a.fill(0, 4480, 5120);
  assert.equal(quiet(a, 1600), 4800);
  assert.equal(quiet(a, 6400), 6400);
});
test("count interruptions once and penalize word order and repetitions", () => {
  const a = "one two three four five six",
    b = "attack roll";
  const valid = assess(a, b, "one two attack roll three four five six");
  assert.equal(valid.e, 0);
  assert.ok(valid.phrase && valid.tail);
  assert.equal(assess(a, b, a).d, 2);
  assert.equal(assess(a, b, a + " roll attack").e, 2);
  const dup = assess(a, b, a + " " + b + " " + a);
  assert.equal(dup.i, 6);
  assert.equal(dup.trigrams, 4);
  assert.equal(dup.dominant.hits, 6);
  assert.equal(assess(a, b, a + " attack").phrase, false);
});
test("the six scenes compare the same lane PCM under each gap policy", async () => {
  let count = 0;
  for await (const {
    id,
    paths,
    positions,
    split,
    first,
    last,
    n,
  } of scenes()) {
    count++;
    assert.equal(paths.mixed[0].length, n);
    assert.ok(split > 0 && split <= last - first);
    for (const name of ["raw", "dry", "mask", "hybrid", "detected"]) {
      const [main, side] = paths[name + "-separate"];
      assert.ok(side.length > 0);
      for (const gap of [0, 100, 250, 500]) {
        const [input] = paths[name + "-" + gap];
        assert.ok(input.length <= 480000);
        assert.ok(
          Buffer.from(input.buffer).equals(
            Buffer.from(insert(main, side, positions[name], gap).buffer),
          ),
          id,
        );
      }
    }
  }
  assert.equal(count, 6);
});
