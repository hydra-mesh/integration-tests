import { readFile } from "node:fs/promises";
import { findPackageJSON } from "node:module";
import { dirname, join } from "node:path";
import {
  validateCollection,
  type Case,
  type Manifest,
} from "@hydra-mesh/benchmark-data";
import { revision } from "./collection.ts";
import { hash } from "./data.ts";

/** Count labels on manifest rows. An origin can be a noise source, not a person. */
function counts(cases: Case[]) {
  const splits = { smoke: 0, tuning: 0, evaluation: 0 };
  for (const c of cases) splits[c.split]++;
  return {
    cases: cases.length,
    splits,
    distinctOrigins: new Set(cases.flatMap((c) => c.origins)).size,
    withReference: cases.filter((c) => c.reference).length,
  };
}

/** Summarize the two tasks consumed by the transcription chain. */
function audioLabels(cases: Case[]) {
  const has = (key: string) =>
    cases.filter((c) => Array.isArray(c[key]) && c[key].length).length;
  return {
    primaryNL: cases.filter((c) => c.language === "nl").length,
    primaryEN: cases.filter((c) => c.language === "en").length,
    multilingual: cases.filter(
      (c) => Array.isArray(c.languages) && c.languages.length > 1,
    ).length,
    speakerLabel: cases.filter((c) => c.speaker || c.speakers).length,
    wordSamples: has("wordSamples"),
    wordActivity: has("wordActivity"),
    timeline: has("timeline"),
  };
}

/** Detect repeated literal reference files even when recordings differ. */
function sharedReferences(cases: Case[]) {
  const splits = new Map<string, Set<string>>();
  for (const { split, reference } of cases) {
    if (!reference) continue;
    const seen = splits.get(reference.sha256) ?? new Set<string>();
    seen.add(split);
    splits.set(reference.sha256, seen);
  }
  const shared = [...splits.values()].filter((s) => s.size > 1);
  return {
    acrossSplits: shared.length,
    includingEvaluation: shared.filter((s) => s.has("evaluation")).length,
  };
}

/** Audit only the installed public package. No cache, model, or remote assets. */
export async function inventory() {
  const pkg = findPackageJSON("@hydra-mesh/benchmark-data", import.meta.url);
  if (!pkg) throw Error("benchmark-data package missing");
  const rows = [];
  const all: Case[] = [];
  const audio: Case[] = [];
  let embedded = 0;
  // The catalog exposes manifest paths and digests even for external audio.
  for (const entry of await validateCollection()) {
    const { id, version, external, manifestSha256 } = entry;
    const bytes = await readFile(join(dirname(pkg), entry.manifest));
    if (hash(bytes) !== manifestSha256) throw Error("manifest digest");
    const { task, cases }: Manifest = JSON.parse(bytes.toString("utf8"));
    const chain = task === "speech-transcription" || task === "audio-fusion";
    all.push(...cases);
    if (!external) embedded += cases.length;
    if (chain) audio.push(...cases);
    rows.push({
      id,
      version,
      manifestSha256,
      task,
      external,
      ...counts(cases),
      ...(chain && audioLabels(cases)),
    });
  }
  return {
    revision,
    collection: { ...counts(all), embedded },
    chain: {
      ...counts(audio),
      ...audioLabels(audio),
      sharedReferenceHashes: sharedReferences(audio),
    },
    limitations: [
      "Counts include all versions, derived variants and repeated recordings. External files are not tested.",
      "Speaker labels can be seats or meeting-local IDs. Primary language does not imply monolingual speech.",
      "No reference means no reference WER. Activity or timeline labels alone do not supply a transcript.",
      "Exact reference hashes cannot establish independent speakers, prompts or sessions.",
    ],
    rows,
  };
}

if (import.meta.main) console.log(JSON.stringify(await inventory(), null, 2));
