# tiny · smoke · ok

2026-12-26T16:43:57.833Z · Chromium 156.0.8078.79 · WASM · offline · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/5e0d98f1d4793b16ba88f54c0caa68ccbd38116b) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/7cda989cf66093f63bf5edc0386a76bc1dc09055) · fleurs-smoke 1.0.0 · `784d80b6-4086-481c-ac19-edd2b03a62e9`

Model revision `5332fcc35e32a33b86612b9a57a89be7906102b1`. Worker startup in ms, in order of use — 2668.36, 2039.14.

## Input `{"gain":1,"noise":0,"secondTrack":true}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 4/4 | 87.84 (65/74) | 345.95 (256/74) | 405.41 (300/74) | 68.92 (51/74) | -18.92 | -594.59 |
| en | 4/4 | 38.64 (34/88) | 30.68 (27/88) | 43.18 (38/88) | 30.68 (27/88) | -7.95 | -4.55 |
| macro | — | 63.24 | 188.31 | 224.29 | 49.80 | -13.44 | -299.57 |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 34.90 | 0.31 | 8 | 182 |
| B | {"suppression":0} | {} | 45.05 | 0.40 | 8 | 368 |
| C | {} | {"timestamps":true} | 108.21 | 0.45 | 8 | 419 |
| D | {"suppression":0} | {"timestamps":true} | 24.52 | 0.31 | 8 | 170 |

## Warm repeat prediction on the first input

| Budget (s) | Active (s) | Elapsed (s) | Passes | Predicted RTF | Next RTF | Signed error | Absolute error | False admission |
|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 10 | 11.44 | 11.47 | 5 | 0.3525 | 0.3706 | -0.0181 | 0.0181 | false |
| 30 | 31.17 | 31.26 | 14 | 0.3431 | 0.3362 | 0.0070 | 0.0070 | false |
| 60 | 60.76 | 60.90 | 27 | 0.3468 | 0.3353 | 0.0115 | 0.0115 | false |

See [protocol](../README.md) for limitations. No held-out recommendation.
