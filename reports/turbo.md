# large-v3-turbo · smoke · ok

2026-12-26T16:47:45.717Z · Chromium 156.0.8078.79 · WASM · offline · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/5e0d98f1d4793b16ba88f54c0caa68ccbd38116b) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/7cda989cf66093f63bf5edc0386a76bc1dc09055) · fleurs-smoke 1.0.0 · `1d0f7e4f-9deb-4d53-8269-88c6a94cba24`

Model revision `360ebcde2559d60bb474678be3c1de9ef347d01a`. Worker startup in ms, in order of use — 19445.23, 10704.41.

## Input `{"gain":1,"noise":0,"secondTrack":true}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 1/1 | 13.33 (2/15) | 13.33 (2/15) | 13.33 (2/15) | 13.33 (2/15) | 0.00 | 0.00 |
| en | 1/1 | 5.26 (1/19) | 5.26 (1/19) | 10.53 (2/19) | 10.53 (2/19) | 5.26 | 0.00 |
| macro | — | 9.30 | 9.30 | 11.93 | 11.93 | 2.63 | 0.00 |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 1.79 | 6.38 | 2 | 35 |
| B | {"suppression":0} | {} | 1.79 | 6.06 | 2 | 35 |
| C | {} | {"timestamps":true} | 2.98 | 6.29 | 2 | 34 |
| D | {"suppression":0} | {"timestamps":true} | 2.98 | 6.29 | 2 | 34 |


See [protocol](../README.md) for limitations. No held-out recommendation.
