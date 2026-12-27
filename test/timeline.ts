import test from "node:test";
import assert from "node:assert/strict";
import { createSpeechFusion, type SpeechBlock } from "@hydra-mesh/audio-fusion";
import { routeTimeline, replay } from "../src/timeline.ts";

/** Feed two distinct tones that join, separate and join again, then drain. */
function pulls(output: "mixed" | "separated") {
  const mixer = createSpeechFusion({ output, overlapHoldMs: 0 });
  const result: SpeechBlock[] = [];
  try {
    for (const id of ["left", "right"]) mixer.addSource(id, 16000);
    for (let i = 0; i < 41; i++) {
      const time = i * 20;
      if (i < 32) {
        const both = (i >= 5 && i < 13) || i >= 23;
        for (const [id, hz] of [
          ["left", 300],
          ["right", both ? 700 : 0],
        ] as const) {
          const pcm = Float32Array.from(
            { length: 320 },
            (_, j) => 0.15 * Math.sin((2 * Math.PI * hz * j) / 16000),
          );
          mixer.pushFrame({ id, time, seq: i, pcm });
        }
      }
      result.push(mixer.pull(time));
    }
    return result;
  } finally {
    mixer.stop();
  }
}

for (const mode of ["mixed", "separated"] as const) {
  test(
    mode + " routes each interval once, preserving overlap and rejoin",
    () => {
      const source = pulls(mode);
      const samples = 31 * 320 + 23;
      const events = [...routeTimeline(source, samples, mode)];
      assert.equal(events.length, 32);
      const changes: boolean[] = [];
      for (const [i, event] of events.entries()) {
        assert.equal(event.kind, "audio");
        assert.equal(event.startSample, i * 320);
        assert.equal(event.endSample, Math.min(samples, (i + 1) * 320));
        const block = source.find((b) => b.time === i * 20)!;
        assert.equal(event.overlap, block.overlap);
        if (event.overlap !== changes.at(-1)) changes.push(event.overlap);
        assert.deepEqual(
          event.channels.map((c) => c.focus),
          mode === "separated" && event.overlap ? ["left", "right"] : [null],
        );
        for (const [j, channel] of event.channels.entries())
          assert.deepEqual(
            channel.pcm,
            block.channels[j].pcm.slice(0, event.endSample - event.startSample),
          );
      }
      assert.deepEqual(changes, [false, true, false, true]);
    },
  );
}

test("missing pulls mark leading, internal and tail gaps, without extending adjacent audio", () => {
  const source = pulls("separated").filter(
    (b) => b.time === 20 || b.time === 80,
  );
  const events = [...routeTimeline(source, 1608, "separated")];
  assert.deepEqual(
    events.map((e) => [e.kind, e.startSample, e.endSample]),
    [
      ["gap", 0, 320],
      ["audio", 320, 640],
      ["gap", 640, 1280],
      ["audio", 1280, 1600],
      ["gap", 1600, 1608],
    ],
  );
});

test("reject duplicate time, ambiguous focus, missing half of split and truncated PCM", () => {
  const block = pulls("separated").find((b) => b.overlap)!;
  const [a, b] = block.channels;
  assert.throws(
    () => [...routeTimeline([block, block], 16000, "separated")],
    /block time/,
  );
  for (const channels of [
    [a, a],
    [a],
    [{ ...a, focus: null }, b],
    [a, { ...b, pcm: b.pcm.slice(1) }],
  ]) {
    assert.throws(
      () => [...routeTimeline([{ ...block, channels }], 16000, "separated")],
      /routing|frame/,
    );
  }
});

test("microphone identity follows focus through AB → BA → AC", () => {
  const block = pulls("separated").find((b) => b.overlap)!;
  const [a, b] = block.channels;
  const c = { focus: "third", pcm: new Float32Array(320).fill(0.25) };
  const sequence = [
    [a, b],
    [b, a],
    [a, c],
  ];
  const source = sequence.map((channels, i) => ({
    ...block,
    time: 20 * i,
    channels,
  }));
  const events = [...routeTimeline(source, 960, "separated")];
  assert.equal(events.length, 3);
  for (const [i, event] of events.entries()) {
    assert.equal(event.kind, "audio");
    assert.equal(event.startSample, 320 * i);
    assert.deepEqual(
      new Map(event.channels.map(({ focus, pcm }) => [focus, pcm])),
      new Map(sequence[i].map(({ focus, pcm }) => [focus, pcm])),
    );
  }
});

test("reject nonfinite PCM and ambiguous activity metadata", () => {
  const block = pulls("mixed")[10];
  const bad = {
    ...block,
    channels: [{ focus: null, pcm: new Float32Array(320).fill(NaN) }],
  };
  assert.throws(() => [...routeTimeline([bad], 16000, "mixed")], /frame/);
  assert.throws(
    () => [
      ...routeTimeline(
        [{ ...block, speech: 1 as unknown as boolean }],
        16000,
        "mixed",
      ),
    ],
    /activity/,
  );
});

test("a split is atomic across decoder failure and reordering", async () => {
  const make = (focus: string | null, v: number) => ({
    focus,
    pcm: new Float32Array(320).fill(v),
  });
  const m = make(null, 0),
    a = make("a", 0.25),
    b = make("b", 0.5),
    c = make("c", 0.75);
  const source = [[m], [a, b], [b, a], [a, c], [m]].map((channels, i) => ({
    channels,
    time: i * 20,
    speech: true,
    overlap: channels.length === 2,
  }));
  const events = [...routeTimeline(source, 1600, "separated")];
  let cursor = 0;
  const results: string[][] = [];
  const commit: Parameters<typeof replay>[2] = async (o) => {
    assert.equal(o.startSample, cursor);
    results.push(o.results.map((r) => r.focus + "/" + r.text));
    cursor = o.endSample;
  };
  await assert.rejects(
    replay(
      events,
      async (pcm) => {
        if (pcm[0] === 0.5) throw Error("decoder");
        return "first";
      },
      commit,
      960,
    ),
    /decoder/,
  );
  assert.equal(cursor, 320);
  let work = 0;
  const result = await replay(
    events.slice(1),
    async (pcm) => {
      work += pcm.length;
      assert.ok(pcm.every((x) => x === pcm[0]));
      return String(pcm[0]);
    },
    commit,
    960,
    cursor,
  );
  assert.deepEqual(result, { reason: "eof", nextSample: 1600 });
  assert.deepEqual(results, [
    ["null/first"],
    ["a/0.25", "b/0.5"],
    ["a/0.25", "c/0.75"],
    ["null/0"],
  ]);
  assert.equal(work + 320, 2560);
});

test("backpressure bounds reads and a missing hop stops confirmation", async () => {
  let pullsRead = 0;
  const source = pulls("mixed").filter((b) => b.time >= 0 && b.time !== 40);
  function* input() {
    for (const b of source) {
      pullsRead++;
      yield b;
    }
  }
  const result = await replay(
    routeTimeline(input(), 1600, "mixed"),
    async (pcm) => {
      assert.equal(pcm.length, 640);
      assert.equal(pullsRead, 2);
      return "";
    },
    async () => {
      await Promise.resolve();
      assert.equal(pullsRead, 2);
    },
    640,
  );
  assert.deepEqual(result, { reason: "gap", nextSample: 640 });
  assert.equal(pullsRead, 3);
});

test("long gaps stop at their first missing sample", async () => {
  const events = routeTimeline([], 16000, "mixed");
  assert.deepEqual(
    await replay(
      events,
      async () => assert.fail(),
      async () => assert.fail(),
    ),
    { reason: "gap", nextSample: 0 },
  );
});
