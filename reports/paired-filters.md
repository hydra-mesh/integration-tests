# tiny · smoke · ok

2026-12-27T01:06:44.412Z · Chromium 156.0.8078.79 · WASM · offline · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/a221ae90e0935d5153a42400cc10f49fd4d58ffe) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/805d613e7e497877f7a71b7d07328904c1ea8410) · fleurs-smoke 1.0.0 · `5854a064-0708-4432-8655-4099ce81068a`

Model revision `5332fcc35e32a33b86612b9a57a89be7906102b1`. Worker startup in ms, in order of use — 4841.33, 4455.97, 5692.27, 5458.49, 6831.73, 6244.01.

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"separation":"mask"}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 106.90 (31/29) | 124.14 (36/29) | 131.03 (38/29) | 127.59 (37/29) | 20.69 | -20.69 |
| en | 2/2 | 67.50 (27/40) | 972.50 (389/40) | 67.50 (27/40) | 90.00 (36/40) | 22.50 | -882.50 |
| macro | — | 87.20 | 548.32 | 99.27 | 108.79 | 21.59 | -451.59 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 3/13 (2) | 5/13 (6) | 4/13 (8) | 2/13 (4) |
| nl | 1 (quiet) | 0/12 (3) | 3/12 (9) | 1/12 (9) | 3/12 (9) |
| en | 0 | 9/16 (0) | 0/16 (0) | 9/16 (0) | 1/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 0/18 (349) | 0/18 (0) | 1/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 59.81 | — | 0 | 70 |
| B | {"output":"separated","separation":"mask","inputGainDb":{"1":6}} | {} | 363.29 | — | 0 | 421 |
| C | {} | {"timestamps":true} | 67.09 | — | 0 | 82 |
| D | {"output":"separated","separation":"mask","inputGainDb":{"1":6}} | {"timestamps":true} | 75.00 | — | 0 | 63 |

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"hybridMaxGain":1}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 106.90 (31/29) | 103.45 (30/29) | 131.03 (38/29) | 120.69 (35/29) | 13.79 | -6.90 |
| en | 2/2 | 67.50 (27/40) | 92.50 (37/40) | 67.50 (27/40) | 1152.50 (461/40) | 1085.00 | 1060.00 |
| macro | — | 87.20 | 97.97 | 99.27 | 636.59 | 549.40 | 526.55 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 3/13 (2) | 4/13 (4) | 4/13 (8) | 2/13 (5) |
| nl | 1 (quiet) | 0/12 (3) | 4/12 (6) | 1/12 (9) | 3/12 (7) |
| en | 0 | 9/16 (0) | 1/16 (0) | 9/16 (0) | 1/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 2/18 (0) | 0/18 (0) | 0/18 (423) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 59.81 | — | 0 | 70 |
| B | {"output":"separated","separation":"hybrid","inputGainDb":{"1":6},"hybridMaxGain":1} | {} | 75.32 | — | 0 | 56 |
| C | {} | {"timestamps":true} | 67.09 | — | 0 | 82 |
| D | {"output":"separated","separation":"hybrid","inputGainDb":{"1":6},"hybridMaxGain":1} | {"timestamps":true} | 431.96 | — | 0 | 495 |

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"overlapHoldMs":100}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 106.90 (31/29) | 148.28 (43/29) | 131.03 (38/29) | 137.93 (40/29) | 31.03 | -34.48 |
| en | 2/2 | 67.50 (27/40) | 962.50 (385/40) | 67.50 (27/40) | 92.50 (37/40) | 25.00 | -870.00 |
| macro | — | 87.20 | 555.39 | 99.27 | 115.22 | 28.02 | -452.24 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 3/13 (2) | 1/13 (10) | 4/13 (8) | 2/13 (9) |
| nl | 1 (quiet) | 0/12 (3) | 2/12 (8) | 1/12 (9) | 2/12 (8) |
| en | 0 | 9/16 (0) | 3/16 (1) | 9/16 (0) | 1/16 (1) |
| en | 1 (quiet) | 0/18 (0) | 0/18 (349) | 0/18 (0) | 1/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 59.81 | — | 0 | 70 |
| B | {"output":"separated","separation":"hybrid","inputGainDb":{"1":6},"overlapHoldMs":100} | {} | 363.92 | — | 0 | 429 |
| C | {} | {"timestamps":true} | 67.09 | — | 0 | 82 |
| D | {"output":"separated","separation":"hybrid","inputGainDb":{"1":6},"overlapHoldMs":100} | {"timestamps":true} | 76.27 | — | 0 | 70 |


See [protocol](../README.md) for limitations. No held-out recommendation.
