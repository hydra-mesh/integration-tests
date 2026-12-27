import {
  createSpeechFusion,
  resolveSpeechOptions,
} from "@hydra-mesh/audio-fusion";
import type { plan } from "./config.ts";
type Track = { start: number; samples: number[] };
export function* blocks(
  tracks: Track[],
  options: ReturnType<typeof plan>["audioFusion"],
  effect: {
    gain: number;
    noise: number;
    secondTrack: boolean;
    captureGainDb?: Record<string, number>;
    focus?: number;
  },
) {
  const settings = resolveSpeechOptions(options);
  let seed = 42;
  const sources = tracks.map((t) => ({ ...t }));
  if (effect.secondTrack)
    sources.push({
      start: tracks[0].start + 128,
      samples: tracks[0].samples.map((x) => x * 0.65),
    });
  if (
    settings.output === "separated" &&
    (sources.length < 2 ||
      !Number.isInteger(effect.focus) ||
      !sources[effect.focus!])
  )
    throw Error("missing target");
  for (const key of [
    ...Object.keys(effect.captureGainDb ?? {}),
    ...Object.keys(settings.inputGainDb),
  ])
    if (!/^(?:0|[1-9]\d*)$/.test(key) || Number(key) >= sources.length)
      throw Error("unknown microphone");
  const levels = sources.map(
    (_, i) => 10 ** ((effect.captureGainDb?.[i] ?? 0) / 20),
  );
  const audio = createSpeechFusion(settings);
  sources.forEach((_, i) => audio.addSource(String(i), 16000));
  const end = Math.max(...sources.map((t) => t.start + t.samples.length));
  const pcm = new Float32Array(end);
  const latency = settings.latencyMs;
  let written = 0;
  for (let offset = 0; written < end; offset += 320) {
    sources.forEach(({ start, samples }, i) => {
      if (offset + 320 <= start || offset >= start + samples.length) return;
      const frame = Float32Array.from({ length: 320 }, (_, j) => {
        const x = samples[offset + j - start];
        if (x === undefined) return 0;
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return Math.max(
          -1,
          Math.min(
            1,
            (x * effect.gain + effect.noise * (seed / 2147483648 - 1)) *
              levels[i],
          ),
        );
      });
      audio.pushFrame({
        id: String(i),
        seq: offset / 320,
        time: offset / 16,
        pcm: frame,
      });
    });
    const block = audio.pull(offset / 16),
      at = block.time * 16;
    const split = settings.output === "separated" && block.overlap;
    if (
      at !== offset - (latency + 20) * 16 ||
      block.channels.length !== (split ? 2 : 1)
    )
      throw Error("timeline");
    if (at >= 0) {
      const channel = split
        ? block.channels.find((c) => c.focus === String(effect.focus))
        : block.channels[0];
      if (!channel || channel.pcm.length !== 320)
        throw Error("missing target channel");
      const slice = channel.pcm.subarray(0, end - at);
      pcm.set(slice, at);
      written += slice.length;
    }
    yield { pcm, written, at };
  }
  audio.stop();
  return pcm;
}

export function fuse(...args: Parameters<typeof blocks>) {
  const stream = blocks(...args);
  while (true) {
    const step = stream.next();
    if (step.done) return step.value;
  }
}
export function windows(length: number, windowMs: number, overlapMs: number) {
  if (overlapMs < 0 || overlapMs >= windowMs) throw Error("stride");
  const spans = [];
  for (let at = 0; at < length; at += (windowMs - overlapMs) * 16) {
    const end = Math.min(at + windowMs * 16, length);
    spans.push({ at, end });
    if (end === length) break;
  }
  return spans;
}
