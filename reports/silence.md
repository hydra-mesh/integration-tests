# tiny · smoke · ok

2026-12-26T16:56:19.746Z · Chromium 156.0.8078.79 · WASM · paced 20 ms frames · no injected load

[Runner](https://github.com/hydra-mesh/integration-tests/commit/8fbdf515e80536956999dda796fed963c908e77d) · [Dataset](https://github.com/hydra-mesh/benchmark-data/tree/e281cf0f5f74e087abe5b8b512ee0485a1e4fd0f) · silence 1.0.0 · `01d3a11c-d618-4fc6-bdc2-bd235a0646e4`

Model revision `5332fcc35e32a33b86612b9a57a89be7906102b1`. Worker startup in ms, in order of use — 2249.40, 1783.53.

## Input `{"gain":1,"noise":0,"secondTrack":false}`

WER (%) on complete pairs. Counts are edits / reference words. Changes in percentage points.

| Language | Paired / total | A | B | C | D | D − A | Interaction |
|---|---:|---:|---:|---:|---:|---:|---:|
| nl | 0/1 | — (0/0) | — (0/0) | — (0/0) | — (0/0) | — | — |
| en | 0/0 | — (0/0) | — (0/0) | — (0/0) | — (0/0) | — | — |
| macro | — | — | — | — | — | — | — |

| Arm | Fusion overrides | Decoder overrides | CER (%) | RTF | Timed cases | Output words |
|---|---|---|---:|---:|---:|---:|
| A | {} | {} | — | 0.23 | 1 | 8 |
| B | {"suppression":0} | {} | — | 0.21 | 1 | 8 |
| C | {} | {"timestamps":true} | — | 0.25 | 1 | 0 |
| D | {"suppression":0} | {"timestamps":true} | — | 0.19 | 1 | 0 |

| Arm | Peak backlog (ms) | Worst case p95 window lag (ms) | Worst feed slip (ms) |
|---|---:|---:|---:|
| A | 12000.00 | 2655.30 | 47.46 |
| B | 12000.00 | 2556.09 | 2.39 |
| C | 12000.00 | 2970.45 | 22.98 |
| D | 12000.00 | 2280.42 | 8.16 |

The phase 1 worker has no commit events. Window lag is measured at decoder completion.


See [protocol](../README.md) for limitations. No held-out recommendation.
