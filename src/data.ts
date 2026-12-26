import { readFileSync, realpathSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { z } from "zod";
export const hash = (b: Buffer | string) =>
  createHash("sha256").update(b).digest("hex");
const id = z.string().min(1);
const identity = { id, version: id, schemaVersion: z.literal(1) };
const file = z.object({
  path: id,
  bytes: z.int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
const manifest = z.object({
  ...identity,
  task: z.enum(["speech-transcription", "audio-fusion"]),
  cases: z
    .array(
      z.object({
        id,
        language: z.enum(["nl", "en"]),
        split: z.enum(["smoke", "tuning", "evaluation"]),
        origins: z.array(id).min(1).optional(),
        nonSpeech: z.boolean().optional(),
        recordingId: id.optional(),
        sessionId: id.optional(),
        inputs: z
          .array(
            file.extend({
              samples: z.int().positive().optional(),
              startSample: z.int().nonnegative(),
              sampleRateHz: z.literal(16000),
            }),
          )
          .min(1),
        reference: file.nullable(),
      }),
    )
    .min(1),
});
function inside(root: string, name: string) {
  if (
    !/^[A-Za-z0-9_][A-Za-z0-9_.-]*(\/[A-Za-z0-9_][A-Za-z0-9_.-]*)*$/.test(name)
  )
    throw Error("path");
  const dir = realpathSync(root);
  const p = resolve(dir, name);
  if (!p.startsWith(dir + sep) || realpathSync(p) !== p)
    throw Error("escape or link");
  return p;
}
export function wav(b: Buffer) {
  const tag = (i: number) => b.toString("latin1", i, i + 4);
  if (
    tag(0) !== "RIFF" ||
    tag(8) !== "WAVE" ||
    b.readUInt32LE(4) !== b.length - 8
  )
    throw Error("RIFF");
  let fmt = false;
  for (let i = 12; i + 8 <= b.length;) {
    const n = b.readUInt32LE(i + 4),
      p = i + 8;
    if (p + n > b.length) throw Error("truncated");
    if (tag(i) === "fmt ")
      fmt =
        n >= 16 &&
        b.readUInt16LE(p) === 1 &&
        b.readUInt16LE(p + 2) === 1 &&
        b.readUInt32LE(p + 4) === 16000 &&
        b.readUInt32LE(p + 8) === 32000 &&
        b.readUInt16LE(p + 12) === 2 &&
        b.readUInt16LE(p + 14) === 16;
    if (tag(i) === "data" && fmt && n && !(n % 2))
      return Array.from(
        { length: n / 2 },
        (_, j) => b.readInt16LE(p + 2 * j) / 32768,
      );
    i = p + n + (n % 2);
  }
  throw Error("PCM16");
}
export type Pin = {
  id: string;
  version: string;
  commit: string | null;
  sha256: string;
};
export function dataset(root: string, pin: Pin) {
  const git = (...args: string[]) =>
    execFileSync("git", ["-C", root, ...args], {
      stdio: ["ignore", "pipe", "ignore"],
    });
  if (pin.commit && git("rev-parse", "HEAD").toString().trim() !== pin.commit)
    throw Error("commit");
  function tracked(name: string) {
    const b = readFileSync(inside(root, name));
    if (pin.commit && !git("show", "HEAD:" + name).equals(b))
      throw Error("dirty metadata");
    return b;
  }
  const catalog = z
    .object({
      schemaVersion: z.literal(1),
      datasets: z.array(z.object({ id, version: id, manifest: id })),
    })
    .parse(JSON.parse(tracked("catalog.json").toString()));
  const entries = catalog.datasets.filter(
    (e) => e.id === pin.id && e.version === pin.version,
  );
  if (entries.length !== 1) throw Error("catalog");
  const name = entries[0].manifest,
    raw = tracked(name);
  if (hash(raw) !== pin.sha256) throw Error("manifest");
  const metadata = JSON.parse(raw.toString());
  if (!["speech-transcription", "audio-fusion"].includes(metadata.task))
    throw Error("unsupported");
  const m = manifest.parse(metadata);
  if (m.id !== pin.id || m.version !== pin.version) throw Error("identity");
  const base = dirname(inside(root, name));
  function get(f: z.infer<typeof file>) {
    const b = readFileSync(inside(base, f.path));
    if (b.length !== f.bytes || hash(b) !== f.sha256) throw Error("integrity");
    return b;
  }
  const groups = new Map<string, string>();
  // Metadata for external siblings is enough to detect split leaks.
  for (const entry of catalog.datasets) {
    const other =
      entry === entries[0] ? m : JSON.parse(tracked(entry.manifest).toString());
    if (
      other.id !== entry.id ||
      other.version !== entry.version ||
      other.schemaVersion !== 1
    )
      throw Error("catalog identity");
    for (const c of other.cases) {
      if (
        c.split !== "smoke" &&
        !c.origins?.length &&
        !c.sessionId &&
        !c.recordingId
      )
        throw Error("lineage required");
      for (const token of [
        ...(c.origins ?? []),
        c.sessionId,
        c.recordingId,
        ...c.inputs.map((f: { sha256: string }) => f.sha256),
      ]) {
        if (!token) continue;
        const heldOut = c.split === "evaluation";
        const kind = heldOut ? "held-out" : "development";
        if (groups.has(token) && groups.get(token) !== kind)
          throw Error("split leak");
        groups.set(token, kind);
      }
    }
  }
  const seen = new Set();
  return m.cases.map((c) => {
    if (seen.has(c.id)) throw Error("duplicate");
    seen.add(c.id);
    if (pin.commit && c.inputs.length !== (m.task === "audio-fusion" ? 2 : 1))
      throw Error("track count");
    const tracks = c.inputs.map((f) => ({
      start: f.startSample,
      samples: wav(get(f)),
    }));
    tracks.forEach((t, i) => {
      const n = c.inputs[i].samples;
      if ((n || pin.commit) && n !== t.samples.length) throw Error("samples");
    });
    return {
      key: hash(c.id),
      nonSpeech: c.nonSpeech ?? false,
      language: c.language,
      split: c.split,
      tracks,
      content: hash(
        JSON.stringify(
          c.inputs.map((f) => [f.sha256, f.startSample, f.sampleRateHz]),
        ),
      ),
      ref: c.reference
        ? new TextDecoder("utf-8", { fatal: true }).decode(get(c.reference))
        : null,
    };
  });
}
