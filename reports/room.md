# tiny · smoke · ok

2026-12-26T16:55:31.848Z · Chromium 156.0.8078.79 · WASM · offline · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/8fbdf515e80536956999dda796fed963c908e77d) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/e281cf0f5f74e087abe5b8b512ee0485a1e4fd0f) · room-pair 1.0.0 · `4f6e1b4a-877d-44d7-8c62-2cb8afa26495`

Model revision `5332fcc35e32a33b86612b9a57a89be7906102b1`. Worker startup in ms, in order of use — 4003.96, 1822.57.

## Input `{"gain":1,"noise":0,"secondTrack":false}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 0/1 | — (0/0) | — (0/0) | — (0/0) | — (0/0) | — | — |
| en | 0/0 | — (0/0) | — (0/0) | — (0/0) | — (0/0) | — | — |
| macro | — | — | — | — | — | — | — |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | — | — | 0 | 18 |
| B | {"suppression":0} | {} | — | — | 0 | 444 |
| C | {} | {"timestamps":true} | — | — | 0 | 444 |
| D | {"suppression":0} | {"timestamps":true} | — | — | 0 | 444 |


See [protocol](../README.md) for limitations. No held-out recommendation.
