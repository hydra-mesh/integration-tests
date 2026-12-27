# tiny · smoke · ok

2026-12-27T01:01:27.996Z · Chromium 156.0.8078.79 · WASM · offline · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/fd5645c9c1c5aef2868aa0d5cc3afa114a3ece00) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/805d613e7e497877f7a71b7d07328904c1ea8410) · fleurs-smoke 1.0.0 · `72fd479d-792f-4922-81ec-152a5b100c61`

Model revision `5332fcc35e32a33b86612b9a57a89be7906102b1`. Worker startup in ms, in order of use — 4529.06, 3524.88, 4470.69, 4204.88.

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 106.90 (31/29) | 106.90 (31/29) | 131.03 (38/29) | 113.79 (33/29) | 6.90 | -17.24 |
| en | 2/2 | 67.50 (27/40) | 57.50 (23/40) | 67.50 (27/40) | 57.50 (23/40) | -10.00 | 0.00 |
| macro | — | 87.20 | 82.20 | 99.27 | 85.65 | -1.55 | -8.62 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 3/13 (2) | 2/13 (1) | 4/13 (8) | 4/13 (5) |
| nl | 1 (quiet) | 0/12 (3) | 2/12 (6) | 1/12 (9) | 2/12 (6) |
| en | 0 | 9/16 (0) | 14/16 (2) | 9/16 (0) | 14/16 (2) |
| en | 1 (quiet) | 0/18 (0) | 1/18 (0) | 0/18 (0) | 1/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 59.81 | — | 0 | 70 |
| B | {"output":"separated","separation":"hybrid"} | {} | 56.01 | — | 0 | 65 |
| C | {} | {"timestamps":true} | 67.09 | — | 0 | 82 |
| D | {"output":"separated","separation":"hybrid"} | {"timestamps":true} | 54.43 | — | 0 | 71 |

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"inputGainDb":{"1":6}}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 106.90 (31/29) | 110.34 (32/29) | 131.03 (38/29) | 113.79 (33/29) | 6.90 | -20.69 |
| en | 2/2 | 67.50 (27/40) | 970.00 (388/40) | 67.50 (27/40) | 92.50 (37/40) | 25.00 | -877.50 |
| macro | — | 87.20 | 540.17 | 99.27 | 103.15 | 15.95 | -449.09 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 3/13 (2) | 5/13 (8) | 4/13 (8) | 4/13 (3) |
| nl | 1 (quiet) | 0/12 (3) | 5/12 (6) | 1/12 (9) | 3/12 (7) |
| en | 0 | 9/16 (0) | 1/16 (0) | 9/16 (0) | 1/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 0/18 (349) | 0/18 (0) | 1/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 59.81 | — | 0 | 70 |
| B | {"output":"separated","separation":"hybrid","inputGainDb":{"1":6}} | {} | 363.92 | — | 0 | 424 |
| C | {} | {"timestamps":true} | 67.09 | — | 0 | 82 |
| D | {"output":"separated","separation":"hybrid","inputGainDb":{"1":6}} | {"timestamps":true} | 74.37 | — | 0 | 61 |


See [protocol](../README.md) for limitations. No held-out recommendation.
