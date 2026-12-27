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
    control?: "microphone" | "equal";
  },
) {
  const { control, focus } = effect;
  if (control !== undefined && control !== "microphone" && control !== "equal")
    throw Error("unknown control");
  const settings = resolveSpeechOptions(control ? {} : options);
  let seed = 42;
  const sources = tracks.map((t) => ({ ...t }));
  if (effect.secondTrack)
    sources.push({
      start: tracks[0].start + 128,
      samples: tracks[0].samples.map((x) => x * 0.65),
    });
  if (
    control === "microphone" &&
    (!Number.isInteger(focus) || !sources[focus!])
  )
    throw Error("missing target");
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
  // Every arm consumes noise in frame, microphone, sample order, including
  // microphones discarded by a single-channel control.
  function capture({ start, samples }: Track, i: number, offset: number) {
    if (offset + 320 <= start || offset >= start + samples.length) return;
    return Float32Array.from({ length: 320 }, (_, j) => {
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
  }
  const end = Math.max(...sources.map((t) => t.start + t.samples.length));
  const pcm = new Float32Array(end);
  if (control) {
    // Preserve the full recording clock. Missing microphones contribute zero
    // to the fixed-weight mean, including in the partial first/last frames.
    for (let at = 0; at < end; at += 320) {
      const sum = new Float64Array(320);
      sources.forEach((source, i) => {
        const frame = capture(source, i, at);
        if (!frame || (control === "microphone" && i !== focus)) return;
        for (let j = 0; j < frame.length; j++) sum[j] += frame[j];
      });
      const written = Math.min(end, at + 320);
      const divisor = control === "equal" ? sources.length : 1;
      for (let j = at; j < written; j++) pcm[j] = sum[j - at] / divisor;
      yield { pcm, written, at };
    }
    return pcm;
  }
  const audio = createSpeechFusion(settings);
  sources.forEach((_, i) => audio.addSource(String(i), 16000));
  const latency = settings.latencyMs;
  let written = 0;
  for (let offset = 0; written < end; offset += 320) {
    sources.forEach((source, i) => {
      const frame = capture(source, i, offset);
      if (!frame) return;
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
