import {
  validateDataset,
  validateCollection,
  type Dataset,
} from "@hydra-mesh/benchmark-data";
import pkg from "../package.json" with { type: "json" };
import { dataset, hash, type Pin } from "./data.ts";

export const revision =
  pkg.devDependencies["@hydra-mesh/benchmark-data"].split("#")[1];
function audioCases(data: Dataset) {
  if (!["speech-transcription", "audio-fusion"].includes(data.manifest.task))
    throw Error("unsupported");
  return data.cases.map(
    ({ id, metadata, language, split, tracks, reference }) => {
      if (!language) throw Error("language");
      return {
        key: hash(id),
        nonSpeech: metadata.nonSpeech === true,
        language,
        split,
        tracks: tracks.map((t) => ({
          start: t.startSample,
          samples: Array.from(t.pcm),
        })),
        content: hash(
          JSON.stringify(
            metadata.inputs.map((f) => [
              f.sha256,
              f.startSample,
              f.sampleRateHz,
            ]),
          ),
        ),
        ref: reference,
      };
    },
  );
}

// A supplied root retains the original checkout and minimal private fixture contract.
export async function inputs(root: string | undefined, pin: Pin) {
  if (root !== undefined) return dataset(root, pin);
  if (!pin.commit || pin.commit !== revision) throw Error("package revision");
  return audioCases(
    await validateDataset(pin.id, {
      version: pin.version,
      manifestSha256: pin.sha256,
    }),
  );
}

export async function* embeddedAudio() {
  for (const {
    id,
    version,
    manifestSha256,
    external,
  } of await validateCollection()) {
    if (external) continue;
    const data = await validateDataset(id, { version, manifestSha256 });
    if (["speech-transcription", "audio-fusion"].includes(data.manifest.task))
      yield {
        pin: { id, version, sha256: manifestSha256, commit: revision },
        cases: audioCases(data),
      };
  }
}
