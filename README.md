# integration-tests

## Experimental sandbox · breaking changes welcome

> [!IMPORTANT]
> **Everything here can change. Hydra’s own library APIs are still in development.**
> Change AudioFusion, Transcription and other Hydra APIs when it improves their design. Replace or delete obsolete integration tests, examples and adapters as needed. Backward compatibility with this sandbox is not a requirement. Never build a compatibility layer solely to keep an old experiment running.

Use this repository to try ideas quickly and measure their effects. Keep the product code in the libraries. For earlier results, use the revisions recorded in each report.

[Interruption results](reports/serialization.md) · [Turbo results](reports/turbo-controls.md) · [Joint inventory and development plan](ROADMAP.md) · [Tracking issue](https://github.com/hydra-mesh/integration-tests/issues/1)

Compare local Hydra pipelines on the same recordings. [Reference runs](reports/README.md) include raw counts and separate quality and speed tables. These are phase 1 experiments. The libraries own their defaults. The application and workload scheduler choose devices, headroom and allowed real-time factor (RTF).

## Run locally

Use a Git checkout, Node.js 24 and npm. From this directory run the fast checks with

```sh
npm ci
npm test
```

This type-checks the runner and exercises real speech fusion, local fixtures, scoring and failures. CI resolves every example against the embedded recordings in the pinned [benchmark-data package](https://github.com/hydra-mesh/benchmark-data/tree/106649f279041915a14e00058aed0d74385bf4a0). It needs no model weights, GPU or browser. npm installs the browser runtime and builds the pinned device profiler. The npm configuration skips optional native ONNX downloads.

For real inference install Chromium and curl. Set `CHROMIUM` to an absolute executable path if it differs from `/usr/bin/chromium`. All examples use the package installed by npm ci. Its validateDataset API checks the requested version, manifest hash and files offline. The runner also checks that the configured data commit matches the package pin.

```sh
npm run --silent verify
npm run chain -- examples/smoke.json
```

The [smoke config](examples/smoke.json) runs 32 real Chromium inferences on eight FLEURS recordings. Tiny is a **diagnostic only**. Choose each heavier experiment explicitly.

```sh
npm run chain -- examples/profile.json
npm run chain -- examples/turbo.json
npm run chain -- examples/sweep.json
npm run chain -- examples/paired.json
npm run chain -- examples/paired-filters.json
```

- [Per-voice results](reports/paired-study.md) include a [Large V3 Turbo replay](examples/paired-turbo.json) with known microphone correction.
- [Filter comparison](examples/paired-filters.json) tries mask, hybrid with shared boost disabled and hybrid with a shorter hold on the same corrected pair inputs.
- [Paired](examples/paired.json) measures two simultaneous voices per language with an input sensitivity mismatch and the same mismatch corrected in the experimental fusion arms.
- [Profile](examples/profile.json) adds three warm sustained trials before continuing the matrix.
- [Turbo](examples/turbo.json) selects multilingual Whisper Large V3 Turbo Q8, first case per language. This is separate from full Large V3. There is no automatic model or backend fallback.
- [Sweep](examples/sweep.json) compares two input conditions with PCM reuse. The second also changes windowing. Interpret the decoder change as a bundle.
- The [room](examples/room.json) and [silence](examples/silence.json) examples use the supplied two-microphone simulation and digital silence respectively. The FLEURS examples now use their original single microphone.

```sh
npm run chain -- examples/room.json
npm run chain -- examples/silence.json
```

Cold downloads beyond npm are about 43.6 MB for Tiny or 1.09 GB for Turbo, plus the small pinned [worker](https://github.com/hydra-mesh/transcription/blob/f4c34b595bcf23df4f4b2490357d98791ead292b/bench/integration-worker.js). Allow several GB of RAM. [SHA-256 pins](assets.sha256) cover every download. A valid file in .cache is reused across runs. Startup measures worker initialization with local assets, including browser loading and session creation. The browser has a fresh origin each run. Its graph cache is best effort. Browser fetches stay on loopback. No native ASR or remote speech service runs.

Each command prints a JSON path. To render a report, substitute the printed path below.

```sh
npm run --silent report -- runs/RUN-ID.json > runs/comparison.md
```

## Optional local input

Pass a root containing catalog.json to replay a historical checkout, use already prepared external recordings or test a private fixture. This path keeps the earlier schema reader for older catalogs. The package and checkout paths must produce the same ordered samples and reference on the same release.

```sh
git clone https://github.com/hydra-mesh/benchmark-data.git ../bench-inputs
git -C ../bench-inputs checkout --detach 106649f279041915a14e00058aed0d74385bf4a0
npm run chain -- examples/smoke.json ../bench-inputs
```

For external data, first use the data package's `prepareDataset` on your own checkout. Pin its revision, id, version and manifest hash in a separate config. The runner never fetches missing recordings.

## Input contract

Use [benchmark-data](https://github.com/hydra-mesh/benchmark-data) for canonical schema, preparation and licensing. Keep downloaded and embedded files beside their manifest at the same relative paths. For a private local fixture use `dataset.commit: null`, an exact dataset id and version and the SHA-256 of the manifest bytes. Shared results require a clean pinned catalog and tracked manifests at the specified Git commit. All selected files are checked for containment, byte count and hash. Metadata from sibling manifests checks shared origins and file digests across splits without downloading their audio.

- Catalog v1 maps id and version to a root-relative manifest. For speech each case needs an id, split, language (nl or en), ordered inputs and a UTF-8 reference file or null. File records contain path, bytes and lowercase sha256. Tracks contain startSample and sampleRateHz on a common 16 kHz timeline. Use mono PCM16 WAV. Declared samples must match. The published speech-transcription schema uses one input and audio-fusion uses two. Both feed the same pipeline. The minimal local fixture reader also accepts multiple synchronized speech inputs.
- Keep origins stable across derived clips and include session identity for independent validation. Local recordingId and sessionId are also recognized. Evaluation must share no lineage or audio digest with development cases. A runner cannot identify undeclared relatives. Use the same catalog across studies, tune on tuning only, then freeze the recipe before opening independent evaluation sessions. Never optimize defaults from these smoke reports.
- The browser receives only samples, timing, language and experiment options. No reference, case label, personal context or vocabulary enters decoding. No approved prompt interface exists on this adapter. Requested context, glossary and unknown settings return unsupported.

## Paired experiments

The strict [configuration](src/config.ts) accepts empty objects. Each matrix row starts fresh. Its audioFusion and transcription fields override the corresponding top-level fields for the changed arms. Lists like matrix and profiler.budgets are complete replacements. Zero and false are preserved. Each row runs all four arms in order on exactly the same examples.

| Arm | Speech fusion | Decoder |
|---|---|---|
| A | Library defaults | Experimental baseline |
| B | Overrides | Experimental baseline |
| C | Library defaults | Overrides |
| D | Overrides | Overrides |

[Speech fusion](https://github.com/hydra-mesh/audio-fusion/blob/d6302ddbacf4a1f052a939f596370726829ceca5/docs/SPEECH.md) receives only requested options. The public resolveSpeechOptions helper validates merged settings and fills defaults for logging. Empty options produce mixed output, latency 160 ms, suppression 0.8 and dominance 3. Test highpassHz, suppression, inputGainDb, dominance, overlapHoldMs and latencyMs (whole 20 ms hops). With paired references, select separated output and mask or hybrid separation. Hybrid supports hybridMaxGain and hybridPowerLimit. The runner aligns by sample index, pads partial frames, advances through gaps, checks every returned timestamp and drains the latency and final analysis hop. Only the original timeline is scored.

Input effects are separate from library overrides. Gain multiplies samples, noise adds uniform amplitude with a fixed seed of 42 and samples clamp to ±1. secondTrack adds a copy of the first input at 65% gain delayed by 128 samples. This exercises multi-source processing without claiming physical microphone diversity. The room example instead uses both supplied tracks.

[Transcription](https://github.com/hydra-mesh/transcription/blob/f4c34b595bcf23df4f4b2490357d98791ead292b/bench/integration-worker.js) has no production defaults. The explicit baseline uses Transformers.js 4.3.1 on one WASM thread, Q8, forced case language, greedy transcription, no hints, plain text, 30 s windows and zero overlap. The host serves the unchanged worker with SHA-256 verified assets. One loaded model handles both timestamp modes. Every inference checks language and return_timestamps. The worker returns text only. Segment mode changes decoding but exposes no commit stream. Window and overlap are runner policies. The runner concatenates window outputs and counts repeated words, with no reference-assisted stitching.

Missing public controls limit experiments. Audio fusion has no independent noise-floor setting. Focus describes an input microphone and can change during real speech. Transcription needs approved vocabulary/context, revision and effective-option reporting, timestamped commits and a streaming window policy. Device-profiler needs a public sustained work loop and effective active durations. Its timeBudgetMs is a bounded deadline (maximum 15 s), with no ASR predictor.

## Paired voices and unequal microphones

Enable `paired: true` on an even number of single-track examples per
language with nonempty references. The runner pairs consecutive examples
within each language after filtering. It rebases the clips to 0 and
500 ms and normalizes RMS to 0.065 and 0.032. Each microphone receives
its own voice plus a copy of the other at 0.2 gain delayed 32 samples.
This simulation has fixed seats, two microphones and no room response.
It cannot be combined with secondTrack.

Each matrix row may set `captureGainDb` by zero-based microphone ID.
This scales the signal and added noise before clipping for all four arms.
A separate `audioFusion.inputGainDb` map corrects known sensitivity offsets
only in B and D. A matrix map replaces the entire corresponding top-level
map. Both settings accept −18 to +18 dB. Avoid clipping. The paired example
keeps the input at −6 dB for microphone 1 and compares uncorrected and
corrected hybrid output across two rows. Compare B against B or D against
D between rows to isolate calibration. A and C remain mixed controls.

Each target gets a separate replay on the same timeline. Combined frames
go to both targets. A split sends only the channel focused on the target
microphone. No reference text reaches the browser. The cache key includes
focus and settings. The report counts exact target words absent from the
other reference, up to reference multiplicity. These hits include solo
tails. WER against one target counts the other voice as insertions and
can exceed 100%. Timing is per replay, not the cost of a shared live mixer.
Scores are diagnostic. Do not infer identity or choose production defaults
from this small set.

## Measurement protocol

- Scorer unicode-1 uses NFC, lower case and runs of Unicode letters, marks or numbers. Punctuation separates words. No numeral expansion or accent folding. CER uses Unicode code points after joining words without spaces. Unit-cost Levenshtein ties prefer substitution, deletion, insertion. JSON retains S, D, I, edits and reference lengths. WER and CER are percentages. Insertions can push either above 100%. For empty truth WER is undefined. Null truth disables both error rates. Always count output words.
- Compare complete A/B/C/D pairs with nonempty references only. Per language sum edits and divide by summed reference words. Macro averages NL and EN equally when both exist. Report D − A and (D − B) − (C − A) in percentage points. Negative means fewer errors for the contrast. CER pools characters. Missing cases remain in denominators for coverage. Names, worst speaker, overlap retention, duplicates and quiet-turn misses are unavailable without labels and aligned output.
- RTF divides fusion and all decoder work by new audio duration, counting overlap again only in the numerator. The report weights by new samples. Startup, disk reads, fixture transfer, scoring and intentional waits are excluded. Offline has no live backlog. Paced replay supplies 20 ms microphone frames on the common clock while a worker decodes available windows. It sums fusion and decoder service times even when they overlap. See maxFeedSlipMs for the largest late tick. It measures pending audio, peak backlog including in-flight work and nearest-rank p95 window completion lag from the scheduled audio end. It does not emulate live microphone capture. Final commit latency stays null. PCM cache mode keys on ordered input content, offsets, effects and fusion settings within the page. Timing comparisons are disabled with caching.
- Profile mode runs a separate quick device profile with GPU and storage probes disabled. To measure sustained **task** throughput it repeats uncached A on the first input until active work covers each requested budget, finishing the last pass. Predict the next matched warm RTF from total busy time divided by total new audio. Compare to a fresh pass on that same example. Signed error is prediction minus observation. A false realtime estimate means prediction ≤1 and observation >1. Missing probes stay missing. This checks short-term repeatability on one host. It cannot predict another speaker, device or load. No correction or scheduling rule follows.

## Storage and extensions

Version 1 JSON uses a UUID, UTC date, task, runner and dependency revisions, config with dataset pins, runtime, requested and observed backend, load, hardware class, starts, groups, profiles and status. Atomic checkpoints under runs/ remain interrupted until completion. A failed stage exits nonzero. Inspect failures and incomplete rows before comparing. Keep private datasets outside Git. Only publish reviewed public summaries and counts. No telemetry, audio, prompts, device identifiers or transcripts belong in the index. Keep historical and native evidence in separate collections.

For a peer-network experiment use the same catalog and hash checks with peer-frames (task network-frames). Dispatch verified binary input by kind and sequence instead of decoding WAV. Retain the same run envelope and per-case keys. Store bytes sent, delivered frames, drops and latency in results, omit speech scores and calculate paired loss rates. No plugin registry is required.

## Verify a new data revision

Run `npm run --silent verify` for the installed package or `npm run --silent verify -- ../bench-inputs` on a pinned checkout. It checks all embedded speech-transcription and audio-fusion datasets, exercises the synchronous mixer and prints the runner SHA and data pins. No model is downloaded. This verifies clock-pair's synchronous files only. Its repeated ppm drift scenario needs a separate clock experiment. The speech CLI rejects nonSpeech inputs. The command skips external datasets and unrelated tasks.

## Joint baseline

Run `node src/inventory.ts` for offline catalog coverage and repeated reference hashes. Counts describe rows, including derived recordings.

Run `npm run chain -- examples/paired-baseline.json` for the [joint investigation](https://github.com/hydra-mesh/integration-tests/issues/1). A and C always use default mixed speech. In B and D, a paired matrix row may set `control` to `microphone` (target microphone including bleed) or `equal` (mean of all captured microphones with silence in gaps). Both bypass speech processing and exclude fusion overrides. Other rows compare mixed, mask and hybrid with and without a known inverse gain. The two decoder modes share a single worker.

In cache mode the page also reuses up to 256 recent transcripts within a loaded model, keyed by SHA-256 of exact Float32 window bytes, language and decoder settings. Each target is scored separately. Inspect windows for the digest, request audit and reuse flag. Reuse has no decoder time. Repeated cells are controls, never independent observations. Disable cache for timing and repeatability checks.

## Overlap and streaming experiments

Run `node src/ami.ts` to count intersecting reference words offline. Add `--seglst` for local utterance references normalized with the runner's Unicode tokenizer. Each clip has a separate time origin. Never send these reference texts to the decoder. [AMI Meeting Corpus](https://groups.inf.ed.ac.uk/ami/corpus/license.shtml), AMI Consortium, Carletta et al., CC BY 4.0. [Source and transformations](https://github.com/hydra-mesh/benchmark-data/tree/106649f/data/ami-overlap/1.0.0).

Run `node --test test/timeline.ts` to exercise shared and simultaneous channels with real speech fusion blocks and a simulated decoder. [Replay](src/timeline.ts) stops at gaps and only confirms a time interval after all channels succeed. These tests are separate from the paired quality runner. They do not measure live Whisper latency.
