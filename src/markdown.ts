import { readFileSync } from "node:fs";
import { cells } from "./score.ts";
import { comparison, type Row } from "./report.ts";
const num = (n: number | null) => (n == null ? "—" : n.toFixed(2));
const run = JSON.parse(readFileSync(process.argv[2], "utf8"));
if (run.schemaVersion !== 1 || run.task !== "speech-transcription")
  throw Error("schema");
const c = run.config;
console.log(`# ${c.model} · ${c.split} · ${run.status}

${run.date} · ${run.runtime} · ${run.observedBackend} · ${run.mode} · ${run.load}

[Runner](https://github.com/hydra-mesh/integration-tests/commit/${run.code}) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/${c.dataset.commit}) · ${c.dataset.id} ${c.dataset.version} · \`${run.id}\`

Model revision \`${run.revision}\`. Worker startup in ms, in order of use — ${run.starts.map((x: { ms: number }) => num(x.ms)).join(", ")}.
`);
for (const { effect, rows } of run.groups as {
  effect: object;
  rows: Row[];
}[]) {
  console.log(`## Input \`${JSON.stringify(effect)}\`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|`);
  for (const s of comparison(rows)) {
    const values = s.wer.map(
      (x, i) =>
        num(x) +
        ("totals" in s ? " (" + s.totals[i].e + "/" + s.totals[i].n + ")" : ""),
    );
    console.log(
      "| " +
        [
          s.language,
          "paired" in s ? s.paired + "/" + s.total : "—",
          ...values,
          num(s.delta),
          num(s.interaction),
        ].join(" | ") +
        " |",
    );
  }
  console.log(
    "\n| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |\n|---|---|---|---:|---:|---:|---:|",
  );
  for (const k of cells) {
    const ok = rows
      .map((r) => r.results[k])
      .filter(Boolean) as (Row["results"][string] & {
      samples: number;
      settings: { audioFusion: object; transcription: object };
    })[];
    const timed = ok.filter((x) => x.rtf !== null);
    const time = timed.reduce((n, x) => n + x.samples, 0);
    const chars = rows
      .filter((r) => cells.every((j) => r.results[j]?.chars?.n))
      .map((r) => r.results[k].chars!);
    const n = chars.reduce((a, x) => a + x.n, 0);
    console.log(
      "| " +
        [
          k,
          JSON.stringify(ok[0]?.settings.audioFusion),
          JSON.stringify(ok[0]?.settings.transcription),
          num(n ? (100 * chars.reduce((a, x) => a + x.e, 0)) / n : null),
          num(
            time
              ? timed.reduce((a, x) => a + x.rtf! * x.samples, 0) / time
              : null,
          ),
          timed.length,
          ok.reduce((n, x) => n + x.outputWords, 0),
        ].join(" | ") +
        " |",
    );
  }
  console.log();
}
if (run.profiles.length) {
  console.log(
    "## Warm repeat prediction on the first input\n\n| Budget (s) | Active (s) | Elapsed (s) | Passes | Predicted RTF | Next RTF | Signed error | Absolute error | False admission |\n|---:|---:|---:|---:|---:|---:|---:|---:|---|",
  );
  for (const p of run.profiles)
    console.log(
      "| " +
        [
          p.seconds,
          num(p.activeMs / 1000),
          num(p.elapsedMs / 1000),
          p.probes,
          ...[p.predicted, p.actual, p.error, p.absolute].map(
            (x) => x?.toFixed(4) ?? "—",
          ),
          p.falseRealtime ?? "missing",
        ].join(" | ") +
        " |",
    );
}
console.log(
  "\nSee [protocol](../README.md) for limitations. No held-out recommendation.",
);
