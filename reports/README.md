# Reference runs

[Can silence protect short interruptions?](serialization.md) The six-scene experiment ran on GitHub Actions. The older checks below used the cloud host.

Reviewed public counts from one Linux x64 cloud environment (quota equivalent to four CPUs, 16 GiB memory limit) in headless Chromium. No physical GPU was exposed through /dev/dri. No competing LLM was launched. Background activity such as dependency installation and builds was uncontrolled. The order was fixed. These smoke inputs have prior benchmark exposure. No historical or native measurements enter these tables.

| Experiment | Results | Interpretation |
|---|---|---|
| [Turbo, eight signal paths](../examples/paired-baseline.json) | [Analysis](turbo-controls.md) · [Counts](paired-baseline.md) · [JSON](paired-baseline.json) | One model load. Separate microphone, mean, mix, mask and hybrid with gain and timestamp controls. |
| [Tiny, unequal microphones](../examples/paired.json) | [Report](paired.md) · [JSON](paired.json) | [Per-voice comparison and Turbo pilot](paired-study.md). |
| [Tiny, separation filters](../examples/paired-filters.json) | [Report](paired-filters.md) · [JSON](paired-filters.json) | Mask, gain limit and shorter hold with correction. |
| [Tiny, low cut](../examples/lowcut.json) | [Report](lowcut.md) · [JSON](lowcut.json) | Same eight original tracks, highpassHz set to zero in B and D. |
| [Tiny, package input](../examples/smoke.json) | [Report](package-smoke.md) · [JSON](package-smoke.json) | Diagnostic, eight original FLEURS tracks from the installed package. |
| [Tiny, paired and sustained](https://github.com/hydra-mesh/integration-tests/blob/caa0c39992b2b6e249f25b83f6d6bf1c36772db7/examples/profile.json) | [Report](tiny.md) · [JSON](tiny.json) | Diagnostic, four Dutch and four US English FLEURS recordings with a delayed derived channel. |
| [Large V3 Turbo](https://github.com/hydra-mesh/integration-tests/blob/caa0c39992b2b6e249f25b83f6d6bf1c36772db7/examples/turbo.json) | [Report](turbo.md) · [JSON](turbo.json) | First NL and EN recordings only, delayed derived channel, Q8 WASM. |
| [Room](https://github.com/hydra-mesh/integration-tests/blob/caa0c39992b2b6e249f25b83f6d6bf1c36772db7/examples/room.json) | [Report](room.md) · [JSON](room.json) | Tiny, two simulated microphones, no valid word order. PCM cache enabled. |
| [Silence](https://github.com/hydra-mesh/integration-tests/blob/caa0c39992b2b6e249f25b83f6d6bf1c36772db7/examples/silence.json) | [Report](silence.md) · [JSON](silence.json) | Tiny, 12 seconds of zero samples, paced input. |

Disabling the 93.75 Hz low cut reduced plain Dutch word errors from 260 to 59. On the fourth recording alone, insertions fell from 201 to 7. The other three recordings combined worsened from 39 to 42 edits. With timestamps, Dutch errors rose from 57 to 65. English errors stayed at 36 without timestamps and rose from 34 to 36 with them. Both control arms reproduced every word edit count of the package run. Keep the low cut enabled by default. Overlapping workloads preclude speed comparisons here.

The package run completed all 32 cells. The fourth Dutch baseline produced 201 insertions, driving Dutch WER above 100%. The earlier two-track run used an additional delayed channel. The change in scores cannot be attributed to the loader.

Turbo completed all eight cells. Suppression alone left word error counts unchanged. Requesting timestamps added one English deletion with either fusion setting. D − A was +2.63 macro percentage points with zero observed interaction. Aggregate RTF ranged from 6.06 to 6.38 across arms. This small feasibility test did not sustain real time. Full Large V3, physical WebGPU and concurrent LLM workloads remain untested. The different sample counts rule out comparing the two model averages directly.

With the delayed channel, Tiny completed all 32 cells. D lowered macro WER by 13.44 points versus A. The fourth Dutch case alone had 199 insertions in B and 244 in C. That explains the extreme interaction. Averages from these inputs cannot justify changing either library. The 10, 30 and 60 s repeat probes all finished, with no missing measurements or false admissions in three comparisons. They use the same warm Dutch clip to predict its next pass. More devices, independent sessions, interleaved repetitions and documented competing loads are needed to select a budget.

With two simulated microphones, Tiny produced 18 words in A and 444 in each other arm over 6.482 seconds. Treat the latter as a warning. Without a trusted reference sequence this cannot quantify repetitions or speaker losses. The C and D cache hits have no end-to-end speed score.

On 12 seconds of digital silence, Tiny produced eight words in each plain run and zero in both timestamp runs. Each arm formed one window. The peak pending duration includes all 12 seconds before the first result. Each p95 here therefore represents only one completion.

The FLEURS source is Google FLEURS, Conneau et al. (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [benchmark-data](https://github.com/hydra-mesh/benchmark-data) for input provenance and conversion. The shared runs contain only experiment metadata, hashed case keys, scores and timings. Use the runner SHA inside each file for exact reproduction. Render with the report command on main.

## Catalog compatibility

[Package verification](package-check.json) covers all five embedded audio datasets using [the TypeScript package](https://github.com/hydra-mesh/benchmark-data/commit/805d613e7e497877f7a71b7d07328904c1ea8410). A separate checkout at that revision produced identical tracks, start samples, references and case keys across 13 cases and 15 tracks. The older reports retain their original data pins and configurations.

[Embedded verification](compatibility.json) exercised 13 cases and 15 tracks on [benchmark-data 4110f39](https://github.com/hydra-mesh/benchmark-data/commit/4110f397e421551c528e88a18335fab47a170680) with [runner 8fbdf51](https://github.com/hydra-mesh/integration-tests/commit/8fbdf515e80536956999dda796fed963c908e77d). All five embedded audio manifests passed. The original smoke manifest hash was unchanged. No external corpora or non-audio tasks were exercised here. The data protocol assigns one input to speech-transcription and two to audio-fusion. Leave secondTrack off for room-pair.
