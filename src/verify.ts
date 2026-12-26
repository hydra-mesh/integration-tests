import { embeddedAudio } from "./collection.ts";
import { execFileSync } from "node:child_process";
import { dataset, hash } from "./data.ts";
import { fuse } from "./fuse.ts";
const root = process.argv[2];
function git(...args: string[]) {
  return execFileSync("git", ["-C", root, ...args], {
    stdio: ["ignore", "pipe", "ignore"],
  });
}
function* checkoutAudio() {
  const commit = git("rev-parse", "HEAD").toString().trim();
  const catalog = JSON.parse(git("show", "HEAD:catalog.json").toString());

  for (const entry of catalog.datasets) {
    const b = git("show", "HEAD:" + entry.manifest);
    const { task, external } = JSON.parse(b.toString());
    if (external || !["speech-transcription", "audio-fusion"].includes(task))
      continue;
    const pin = {
      id: entry.id,
      version: entry.version,
      sha256: hash(b),
      commit,
    };
    yield { pin, cases: dataset(root, pin) };
  }
}
try {
  const checked = [];
  for await (const { pin, cases } of root === undefined
    ? embeddedAudio()
    : checkoutAudio()) {
    for (const { tracks } of cases) {
      const pcm = fuse(tracks, {}, { noise: 0, gain: 1, secondTrack: false });
      if (
        !pcm.every(Number.isFinite) ||
        pcm.length !==
          Math.max(...tracks.map((t) => t.start + t.samples.length))
      )
        throw Error();
    }
    checked.push({
      dataset: pin,
      cases: cases.length,
      tracks: cases.reduce((sum, c) => sum + c.tracks.length, 0),
    });
  }
  if (!checked.length) throw Error();
  console.log(
    JSON.stringify(
      {
        schemaVersion: 1,
        runner: execFileSync("git", ["rev-parse", "HEAD"]).toString().trim(),
        scope: "embedded audio integrity and synchronous fusion only",
        checked,
      },
      null,
      2,
    ),
  );
} catch {
  console.error("Embedded audio verification failed");
  process.exitCode = 1;
}
