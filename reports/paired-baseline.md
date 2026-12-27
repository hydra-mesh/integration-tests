# large-v3-turbo · smoke · ok

2026-12-27T13:25:09.655Z · Chromium 156.0.8078.79 · WASM · offline · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/7394fd69053587e455d1699e194b2f1c29685b16) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/c3be62fdcfc165cc8016e795e46d56112cc2d132) · fleurs-smoke 1.0.0 · `992ae561-b85c-4d7e-9029-efa30fc1d3a9`

Model revision `360ebcde2559d60bb474678be3c1de9ef347d01a`. Worker startup in ms, in order of use — 27828.57.

## Input `{"control":"microphone","captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 62.07 (18/29) | 6.90 (2/29) | 62.07 (18/29) | 6.90 (2/29) | -55.17 | 0.00 |
| en | 2/2 | 52.50 (21/40) | 7.50 (3/40) | 55.00 (22/40) | 10.00 (4/40) | -42.50 | 0.00 |
| macro | — | 57.28 | 7.20 | 58.53 | 8.45 | -48.84 | -0.00 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 12/13 (1) | 12/13 (1) | 12/13 (1) | 12/13 (1) |
| nl | 1 (quiet) | 0/12 (2) | 12/12 (0) | 0/12 (2) | 12/12 (0) |
| en | 0 | 15/16 (0) | 15/16 (0) | 14/16 (0) | 14/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 16/18 (0) | 0/18 (0) | 16/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 45.25 | — | 0 | 70 |
| B | "microphone" | {} | 1.90 | — | 0 | 70 |
| C | {} | {"timestamps":true} | 45.89 | — | 0 | 68 |
| D | "microphone" | {"timestamps":true} | 2.53 | — | 0 | 69 |

## Input `{"control":"equal","captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 62.07 (18/29) | 62.07 (18/29) | 62.07 (18/29) | 62.07 (18/29) | 0.00 | 0.00 |
| en | 2/2 | 52.50 (21/40) | 52.50 (21/40) | 55.00 (22/40) | 52.50 (21/40) | 0.00 | -2.50 |
| macro | — | 57.28 | 57.28 | 58.53 | 57.28 | 0.00 | -1.25 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 12/13 (1) | 12/13 (1) | 12/13 (1) | 12/13 (1) |
| nl | 1 (quiet) | 0/12 (2) | 0/12 (2) | 0/12 (2) | 0/12 (2) |
| en | 0 | 15/16 (0) | 15/16 (0) | 14/16 (0) | 15/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 0/18 (0) | 0/18 (0) | 0/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 45.25 | — | 0 | 70 |
| B | "equal" | {} | 45.25 | — | 0 | 70 |
| C | {} | {"timestamps":true} | 45.89 | — | 0 | 68 |
| D | "equal" | {"timestamps":true} | 45.25 | — | 0 | 70 |

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"output":"mixed","inputGainDb":{"1":6}}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 62.07 (18/29) | 62.07 (18/29) | 62.07 (18/29) | 55.17 (16/29) | -6.90 | -6.90 |
| en | 2/2 | 52.50 (21/40) | 52.50 (21/40) | 55.00 (22/40) | 52.50 (21/40) | 0.00 | -2.50 |
| macro | — | 57.28 | 57.28 | 58.53 | 53.84 | -3.45 | -4.70 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 12/13 (1) | 12/13 (1) | 12/13 (1) | 12/13 (0) |
| nl | 1 (quiet) | 0/12 (2) | 0/12 (2) | 0/12 (2) | 0/12 (1) |
| en | 0 | 15/16 (0) | 15/16 (0) | 14/16 (0) | 15/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 0/18 (0) | 0/18 (0) | 0/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 45.25 | — | 0 | 70 |
| B | {"output":"mixed","inputGainDb":{"1":6}} | {} | 45.25 | — | 0 | 70 |
| C | {} | {"timestamps":true} | 45.89 | — | 0 | 68 |
| D | {"output":"mixed","inputGainDb":{"1":6}} | {"timestamps":true} | 45.25 | — | 0 | 68 |

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"output":"separated","separation":"mask"}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 62.07 (18/29) | 37.93 (11/29) | 62.07 (18/29) | 37.93 (11/29) | -24.14 | 0.00 |
| en | 2/2 | 52.50 (21/40) | 22.50 (9/40) | 55.00 (22/40) | 22.50 (9/40) | -30.00 | -2.50 |
| macro | — | 57.28 | 30.22 | 58.53 | 30.22 | -27.07 | -1.25 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 12/13 (1) | 12/13 (1) | 12/13 (1) | 12/13 (1) |
| nl | 1 (quiet) | 0/12 (2) | 10/12 (6) | 0/12 (2) | 10/12 (6) |
| en | 0 | 15/16 (0) | 15/16 (0) | 14/16 (0) | 15/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 13/18 (3) | 0/18 (0) | 13/18 (3) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 45.25 | — | 0 | 70 |
| B | {"output":"separated","separation":"mask"} | {} | 17.72 | — | 0 | 79 |
| C | {} | {"timestamps":true} | 45.89 | — | 0 | 68 |
| D | {"output":"separated","separation":"mask"} | {"timestamps":true} | 17.72 | — | 0 | 79 |

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"output":"separated","separation":"mask","inputGainDb":{"1":6}}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 62.07 (18/29) | 34.48 (10/29) | 62.07 (18/29) | 34.48 (10/29) | -27.59 | 0.00 |
| en | 2/2 | 52.50 (21/40) | 7.50 (3/40) | 55.00 (22/40) | 12.50 (5/40) | -40.00 | 2.50 |
| macro | — | 57.28 | 20.99 | 58.53 | 23.49 | -33.79 | 1.25 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 12/13 (1) | 12/13 (1) | 12/13 (1) | 12/13 (1) |
| nl | 1 (quiet) | 0/12 (2) | 12/12 (8) | 0/12 (2) | 12/12 (8) |
| en | 0 | 15/16 (0) | 15/16 (0) | 14/16 (0) | 14/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 16/18 (0) | 0/18 (0) | 15/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 45.25 | — | 0 | 70 |
| B | {"output":"separated","separation":"mask","inputGainDb":{"1":6}} | {} | 13.29 | — | 0 | 78 |
| C | {} | {"timestamps":true} | 45.89 | — | 0 | 68 |
| D | {"output":"separated","separation":"mask","inputGainDb":{"1":6}} | {"timestamps":true} | 14.56 | — | 0 | 77 |

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"output":"separated","separation":"hybrid"}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 62.07 (18/29) | 41.38 (12/29) | 62.07 (18/29) | 55.17 (16/29) | -6.90 | 13.79 |
| en | 2/2 | 52.50 (21/40) | 10.00 (4/40) | 55.00 (22/40) | 12.50 (5/40) | -40.00 | 0.00 |
| macro | — | 57.28 | 25.69 | 58.53 | 33.84 | -23.45 | 6.90 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 12/13 (1) | 12/13 (0) | 12/13 (1) | 12/13 (1) |
| nl | 1 (quiet) | 0/12 (2) | 8/12 (7) | 0/12 (2) | 8/12 (9) |
| en | 0 | 15/16 (0) | 15/16 (0) | 14/16 (0) | 14/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 15/18 (0) | 0/18 (0) | 15/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 45.25 | — | 0 | 70 |
| B | {"output":"separated","separation":"hybrid"} | {} | 15.19 | — | 0 | 76 |
| C | {} | {"timestamps":true} | 45.89 | — | 0 | 68 |
| D | {"output":"separated","separation":"hybrid"} | {"timestamps":true} | 17.41 | — | 0 | 78 |

## Input `{"captureGainDb":{"1":-6},"gain":1,"noise":0,"secondTrack":false,"audioFusion":{"output":"separated","separation":"hybrid","inputGainDb":{"1":6}}}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 2/2 | 62.07 (18/29) | 34.48 (10/29) | 62.07 (18/29) | 37.93 (11/29) | -24.14 | 3.45 |
| en | 2/2 | 52.50 (21/40) | 7.50 (3/40) | 55.00 (22/40) | 10.00 (4/40) | -42.50 | 0.00 |
| macro | — | 57.28 | 20.99 | 58.53 | 23.97 | -33.32 | 1.72 |

Exclusive reference hits per target across the full clip, followed by word insertions in parentheses. Microphone 1 is quieter. Each target is scored separately, so insertions can include the other voice.

| Language | Target | A | B | C | D |
|---|---|---:|---:|---:|---:|
| nl | 0 | 12/13 (1) | 12/13 (1) | 12/13 (1) | 12/13 (1) |
| nl | 1 (quiet) | 0/12 (2) | 11/12 (7) | 0/12 (2) | 11/12 (8) |
| en | 0 | 15/16 (0) | 15/16 (0) | 14/16 (0) | 14/16 (0) |
| en | 1 (quiet) | 0/18 (0) | 16/18 (0) | 0/18 (0) | 16/18 (0) |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 45.25 | — | 0 | 70 |
| B | {"output":"separated","separation":"hybrid","inputGainDb":{"1":6}} | {} | 13.61 | — | 0 | 77 |
| C | {} | {"timestamps":true} | 45.89 | — | 0 | 68 |
| D | {"output":"separated","separation":"hybrid","inputGainDb":{"1":6}} | {"timestamps":true} | 14.56 | — | 0 | 77 |


See [protocol](../README.md) for limitations. No held-out recommendation.
