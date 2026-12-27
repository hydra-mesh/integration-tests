# tiny · smoke · ok

2026-12-27T01:13:17.461Z · Chromium 156.0.8078.79 · WASM · offline · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/a221ae90e0935d5153a42400cc10f49fd4d58ffe) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/805d613e7e497877f7a71b7d07328904c1ea8410) · fleurs-smoke 1.0.0 · `fbc4d123-ff16-467f-a2ea-56694543ddb3`

Model revision `5332fcc35e32a33b86612b9a57a89be7906102b1`. Worker startup in ms, in order of use — 10143.06, 4449.95.

## Input `{"gain":1,"noise":0,"secondTrack":false}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 4/4 | 351.35 (260/74) | 79.73 (59/74) | 77.03 (57/74) | 87.84 (65/74) | -263.51 | 282.43 |
| en | 4/4 | 40.91 (36/88) | 40.91 (36/88) | 38.64 (34/88) | 40.91 (36/88) | 0.00 | 2.27 |
| macro | — | 196.13 | 60.32 | 57.83 | 64.37 | -131.76 | 142.35 |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | 50.60 | — | 0 | 380 |
| B | {"highpassHz":0} | {} | 123.31 | — | 0 | 172 |
| C | {} | {"timestamps":true} | 37.44 | — | 0 | 160 |
| D | {"highpassHz":0} | {"timestamps":true} | 35.51 | — | 0 | 187 |


See [protocol](../README.md) for limitations. No held-out recommendation.
