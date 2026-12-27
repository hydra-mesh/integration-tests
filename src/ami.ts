import { decode, loadDataset } from "@hydra-mesh/benchmark-data";
import { normalize } from "./score.ts";

type Word = {
  speaker: string;
  segment: string;
  text: string;
  startSample: number;
  endSample: number;
};

/** Two word intervals must share at least one sample. Touching is insufficient. */
export function overlaps(word: Word, others: Word[]) {
  return others.some(
    (other) =>
      other.speaker !== word.speaker &&
      other.startSample < word.endSample &&
      other.endSample > word.startSample,
  );
}

/** Prepare offline AMI references, once per interval across microphone views. */
export async function references() {
  const { cases } = await loadDataset("ami-overlap", {
    version: "1.0.0",
    offline: true,
  });
  return cases.map((c) => {
    const words: Word[] = JSON.parse(decode(c.inputs[0]));
    const groups = new Map<string, Word[]>();
    for (const w of words) {
      const key = JSON.stringify([w.speaker, w.segment]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(w);
    }
    const segments = Array.from(groups.values(), (ws) => ({
      session_id: c.id,
      speaker: ws[0].speaker,
      start_time: Math.min(...ws.map((w) => w.startSample)) / 16000,
      end_time: Math.max(...ws.map((w) => w.endSample)) / 16000,
      words: ws.flatMap((w) => normalize(w.text)).join(" "),
    }));
    return {
      id: c.id,
      source: c.metadata.recordingId,
      tokens: words.length,
      overlapping: words.filter((w) => overlaps(w, words)).length,
      segments,
    };
  });
}

if (import.meta.main) {
  const clips = await references();
  const output = process.argv.includes("--seglst")
    ? clips.flatMap((c) => c.segments)
    : clips.map(({ segments, ...summary }) => ({
        ...summary,
        segments: segments.length,
      }));
  console.log(JSON.stringify(output, null, 2));
}
