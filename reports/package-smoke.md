# tiny · smoke · ok

2026-12-26T17:31:17.612Z · Chromium 156.0.8078.79 · WASM · offline · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/ca9366703462017e678091f68da3ed284969c0f7) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/805d613e7e497877f7a71b7d07328904c1ea8410) · fleurs-smoke 1.0.0 · `0177831c-b1bc-409a-a2be-8a2bb43e3eb6`

Model revision `5332fcc35e32a33b86612b9a57a89be7906102b1`. Worker startup in ms, in order of use — 3074.89, 1897.46.

## Input `{"gain":1,"noise":0,"secondTrack":false}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 4/4 | 351.35 (260/74) | 68.92 (51/74) | 77.03 (57/74) | 74.32 (55/74) | -277.03 | 279.73 |
| en | 4/4 | 40.91 (36/88) | 38.64 (34/88) | 38.64 (34/88) | 34.09 (30/88) | -6.82 | -2.27 |
| macro | — | 196.13 | 53.78 | 57.83 | 54.21 | -141.92 | 138.73 |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 50.60 | 0.42 | 8 | 380 |
| B | {"suppression":0} | {} | 25.24 | 0.27 | 8 | 177 |
| C | {} | {"timestamps":true} | 37.44 | 0.28 | 8 | 160 |
| D | {"suppression":0} | {"timestamps":true} | 26.21 | 0.27 | 8 | 177 |


See [protocol](../README.md) for limitations. No held-out recommendation.
