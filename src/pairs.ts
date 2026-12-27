import { hash } from "./data.ts";
import { normalize } from "./score.ts";

type Example = {
  key: string;
  language: string;
  content: string;
  tracks: { start: number; samples: number[] }[];
  ref: string | null;
};

const recipe = {
  rate: 16000,
  offsets: [0, 8000],
  rms: [0.065, 0.032],
  bleed: 0.2,
  delay: 32,
};

function voice(example: Example, seat: number) {
  if (example.tracks.length !== 1) throw Error("expected a single track");
  if (!example.ref || !normalize(example.ref).length)
    throw Error("missing paired reference");
  const { samples } = example.tracks[0];
  const rms = Math.sqrt(
    samples.reduce((s, x) => s + x * x, 0) / samples.length,
  );
  if (!Number.isFinite(rms) || rms === 0)
    throw Error("silent or invalid paired input");
  return {
    samples,
    ref: example.ref,
    gain: recipe.rms[seat] / rms,
    start: recipe.offsets[seat],
  };
}

/** Pair successive clips within each language, retaining the original row order. */
export function pairExamples(examples: Example[]) {
  const pending = new Map<string, number>();
  const result = new Array<
    Example & { ref: string; focus: number; otherRef: string }
  >(examples.length);
  for (const [j, b] of examples.entries()) {
    const i = pending.get(b.language);
    if (i === undefined) {
      pending.set(b.language, j);
      continue;
    }
    pending.delete(b.language);
    const a = examples[i];
    const voices = [voice(a, 0), voice(b, 1)];
    const end =
      Math.max(...voices.map((v) => v.start + v.samples.length)) + recipe.delay;
    const tracks = voices.map(() => ({
      start: 0,
      samples: new Array<number>(end).fill(0),
    }));
    // Rebase each isolated clip to its seat offset. Include the last delayed
    // arrival and leave clipping to the runner after its input effects.
    for (const [seat, { samples, gain, start }] of voices.entries()) {
      for (let k = 0; k < samples.length; k++) {
        const x = samples[k] * gain;
        tracks[seat].samples[start + k] += x;
        tracks[1 - seat].samples[start + k + recipe.delay] += recipe.bleed * x;
      }
    }
    const content = hash(JSON.stringify([recipe, a.content, b.content]));
    for (const [focus, index] of [i, j].entries()) {
      const { key, language } = examples[index];
      result[index] = {
        key,
        language,
        content,
        tracks,
        focus,
        ref: voices[focus].ref,
        otherRef: voices[1 - focus].ref,
      };
    }
  }
  if (pending.size) throw Error("odd number of examples in a language");
  return result;
}

/** Count exact occurrences up to reference multiplicity, excluding every shared term. */
export function exclusiveHits(ref: string, otherRef: string, out: string) {
  const shared = new Set(normalize(otherRef));
  const remaining = new Map<string, number>();
  let total = 0,
    hits = 0;
  for (const word of normalize(ref)) {
    if (shared.has(word)) continue;
    remaining.set(word, (remaining.get(word) ?? 0) + 1);
    total++;
  }
  for (const word of normalize(out)) {
    const count = remaining.get(word) ?? 0;
    if (count) {
      remaining.set(word, count - 1);
      hits++;
    }
  }
  return { hits, total };
}
