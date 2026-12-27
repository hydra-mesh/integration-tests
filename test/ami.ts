import { test } from "node:test";
import assert from "node:assert/strict";
import { overlaps, references } from "../src/ami.ts";
test("only intersecting speech from a different speaker counts", () => {
  const a = {
    startSample: 0,
    endSample: 320,
    text: "one",
    segment: "s",
    speaker: "a",
  };
  const b = { ...a, speaker: "b", startSample: 320, endSample: 640 };
  assert.equal(overlaps(a, [a, b]), false);
  assert.equal(overlaps(a, [{ ...b, startSample: 319 }]), true);
});
test("AMI counts eight unique intervals and preserves simultaneous speaker segments", async () => {
  const clips = await references();
  assert.equal(new Set(clips.map((c) => c.id)).size, 8);
  assert.equal(new Set(clips.map((c) => c.source)).size, 3);
  assert.equal(
    clips.reduce((n, c) => n + c.tokens, 0),
    129,
  );
  assert.equal(
    clips.reduce((n, c) => n + c.overlapping, 0),
    50,
  );
  assert.equal(clips.flatMap((c) => c.segments).length, 23);
  for (const c of clips) {
    assert.ok(
      c.segments.every(
        (s) => s.session_id === c.id && s.words && s.end_time > s.start_time,
      ),
    );
    assert.ok(
      c.segments.some((s) =>
        c.segments.some(
          (t) =>
            s.speaker !== t.speaker &&
            s.start_time < t.end_time &&
            t.start_time < s.end_time,
        ),
      ),
    );
  }
});
