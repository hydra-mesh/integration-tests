import type {
  SpeechBlock,
  SpeechOptions,
  Voice,
} from "@hydra-mesh/audio-fusion";

type Interval = { startSample: number; endSample: number };
export type TimelineEvent = Interval &
  (
    | { kind: "gap" }
    | { kind: "audio"; speech: boolean; overlap: boolean; channels: Voice[] }
  );

/**
 * Route offline SpeechFusion pulls on one 16 kHz clock starting at zero.
 * Each event covers [startSample, endSample) once. A split has two parallel
 * microphone views, never speaker IDs. Track focus, not array position.
 * Omitted pulls produce explicit gaps. A quiet channel still carries PCM.
 * Feed the full latency drain. Copy borrowed PCM views before transferring.
 */
export function* routeTimeline(
  blocks: Iterable<SpeechBlock>,
  samples: number,
  output: NonNullable<SpeechOptions["output"]>,
): Generator<TimelineEvent> {
  if (!Number.isSafeInteger(samples) || samples < 0)
    throw Error("invalid recording length");
  if (output !== "mixed" && output !== "separated")
    throw Error("invalid output mode");
  let next = 0;
  let previousEnd = -Infinity;
  for (const { time, speech, overlap, channels } of blocks) {
    const at = time * 16;
    if (typeof speech !== "boolean" || typeof overlap !== "boolean")
      throw Error("invalid activity");
    if (
      !Number.isSafeInteger(at) ||
      !Number.isSafeInteger(at + 320) ||
      at < previousEnd
    )
      throw Error("invalid or overlapping block time");
    previousEnd = at + 320;
    // Mixed output can report overlap while still emitting just one channel.
    const split = channels.length === 2;
    if (
      split
        ? output !== "separated" ||
          !overlap ||
          channels.some(({ focus }) => typeof focus !== "string" || !focus) ||
          channels[0].focus === channels[1].focus
        : channels.length !== 1 ||
          channels[0].focus !== null ||
          (output === "separated" && overlap)
    )
      throw Error("invalid microphone routing");
    if (
      channels.some(
        ({ pcm }) =>
          !(pcm instanceof Float32Array) ||
          pcm.length !== 320 ||
          pcm.some((x) => !Number.isFinite(x) || Math.abs(x) > 1),
      )
    )
      throw Error("invalid frame");

    const startSample = Math.max(0, at);
    const endSample = Math.min(samples, previousEnd);
    if (startSample >= endSample) continue;
    if (startSample > next)
      yield { kind: "gap", startSample: next, endSample: startSample };
    yield {
      kind: "audio",
      startSample,
      endSample,
      speech,
      overlap,
      channels: channels.map(({ focus, pcm }) => ({
        focus,
        pcm: pcm.subarray(startSample - at, endSample - at),
      })),
    };
    next = endSample;
  }
  if (next < samples)
    yield { kind: "gap", startSample: next, endSample: samples };
}

type Output = Interval & { results: { focus: string | null; text: string }[] };

/**
 * Offline routing oracle. Serialize a single decoder and acknowledge every
 * parallel channel together. This deliberately cuts at changes of focus.
 * It tests accounting and recovery, not an ASR segmentation policy.
 */
export async function replay(
  events: Iterable<TimelineEvent>,
  decode: (pcm: Float32Array) => Promise<string>,
  commit: (output: Output) => Promise<void>,
  limit = 480000,
  resume = 0,
) {
  if (
    !Number.isSafeInteger(limit) ||
    limit < 320 ||
    limit > 480000 ||
    !Number.isSafeInteger(resume) ||
    resume < 0
  )
    throw Error("invalid replay bounds");
  let startSample = resume,
    endSample = resume;
  const buffers = new Map<string | null, Float32Array>();
  async function flush() {
    if (!buffers.size) return;
    const results: Output["results"] = [];
    for (const [focus, pcm] of buffers) {
      const text = await decode(pcm.slice(0, endSample - startSample));
      results.push({ focus, text });
    }
    await commit({ startSample, endSample, results });
    startSample = endSample;
    buffers.clear();
  }
  for (const event of events) {
    if (
      event.startSample !== endSample ||
      event.endSample <= endSample ||
      (event.kind === "audio" && event.endSample - endSample > 320)
    )
      throw Error("discontinuity");
    if (event.kind === "gap") {
      await flush();
      return { reason: "gap", nextSample: startSample };
    }
    const { channels } = event;
    if (
      event.endSample - startSample > limit ||
      buffers.size !== channels.length ||
      channels.some((c) => !buffers.has(c.focus))
    )
      await flush();
    for (const { focus, pcm } of channels) {
      if (!buffers.has(focus)) buffers.set(focus, new Float32Array(limit));
      buffers.get(focus)!.set(pcm, endSample - startSample);
    }
    endSample = event.endSample;
    if (endSample - startSample === limit) await flush();
  }
  await flush();
  return { reason: "eof", nextSample: startSample };
}
