import { readFileSync, existsSync } from "node:fs";
import { edits, normalize } from "./score.ts";
import { exclusiveHits } from "./pairs.ts";
import { cache, key } from "./serial-run.ts";
import { scenes } from "./serialize.ts";

/** Match contiguous, normalized words with token boundaries. */
function contains(output: string[], words: string[]) {
  return output.some((_, i) => words.every((w, j) => output[i + j] === w));
}
/** Extra copies of a trigram beyond its reference multiplicity and first occurrence. */
function repeated(ref: string[], out: string[]) {
  function counts(words: string[]) {
    const map = new Map<string, number>();
    for (let i = 2; i < words.length; i++) {
      const gram = words.slice(i - 2, i + 1).join(" ");
      map.set(gram, (map.get(gram) ?? 0) + 1);
    }
    return map;
  }
  const available = counts(ref);
  let extra = 0;
  for (const [g, n] of counts(out))
    extra += Math.max(0, n - (available.get(g) ?? 1));
  return extra;
}
/** Diagnostic for a single interruption. Allow B as one contiguous turn anywhere
 * inside A, while preserving the original order of words within each voice. */
export function assess(a: string, b: string, text: string) {
  const left = normalize(a),
    right = normalize(b),
    output = normalize(text);
  if (!left.length || !right.length) throw Error("missing text");
  const candidates = Array.from({ length: left.length + 1 }, (_, i) => {
    const words = [...left.slice(0, i), ...right, ...left.slice(i)];
    return { words, cost: edits(words, output) };
  });
  const best = candidates.reduce((x, y) => (x.cost.e <= y.cost.e ? x : y));
  return {
    ...best.cost,
    dominant: exclusiveHits(a, b, text),
    quiet: exclusiveHits(b, a, text),
    phrase: contains(output, right),
    tail: contains(output, left.slice(-4)),
    trigrams: repeated(best.words, output),
    outputWords: output.length,
  };
}

/** Aggregate without exporting audio, transcripts or references. */
async function scoreAll() {
  const manifest = JSON.parse(readFileSync(cache + "/manifest", "utf8"));
  const rows = [];
  const used = new Set<string>();
  for await (const { paths, a, b, ...scene } of scenes()) {
    for (const [arm, signals] of Object.entries(paths)) {
      const hashes = signals.map((p) => key(scene.language, p));
      if (
        process.argv.includes("--partial") &&
        hashes.some((k) => !existsSync(cache + "/" + k))
      )
        continue;
      const out = hashes.map((k) => {
        const r = JSON.parse(readFileSync(cache + "/" + k, "utf8"));
        if (
          r.k !== k ||
          r.audit.language !== scene.language ||
          r.audit.return_timestamps !== false ||
          typeof r.value !== "string"
        )
          throw Error("wrong response");
        used.add(k);
        return r.value;
      });
      rows.push({
        ...scene,
        arm,
        hashes,
        samples: signals.map((p) => p.length),
        ...assess(a, b, out.join(" ")),
        // Diagnostic only. Do not silently relax the primary tokenizer.
        ...(scene.id === "nl-3"
          ? { roll18: normalize(out.join(" ")).some(
                (word) => word === "18" || word === "achttien",
              ) }
          : {}),
      });
    }
  }
  console.log(JSON.stringify({ manifest, requests: used.size, rows }, null, 2));
}
if (import.meta.main) await scoreAll();
