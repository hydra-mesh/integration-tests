# Which voice reaches the decoder?

One Dutch pair and one US English pair from [FLEURS](README.md) were
replayed with the [two-microphone simulation](../README.md#paired-voices-and-unequal-microphones).
Seat 1 speaks more quietly **and** its microphone captures both voices
6 dB lower. Correction compensates only the microphone. The same source
samples and references feed every comparison. The simulated gain is known.
The [four-device calibration study](https://github.com/hydra-mesh/audio-fusion/blob/32365a8/research/rooms/calibration.md)
separately tests estimating it from a common sound.

Each score counts words exclusive to one reference, capped at their
reference counts, anywhere in the clip including solo tails. This misses
ordering errors and cannot establish the speaker's identity. Other voices
and decoder repetitions can both contribute to insertions. Read the
edit counts alongside the hits. All runs used Chromium, one WASM thread,
Q8 and forced language. Caching and concurrent jobs rule out comparing speed.

## Tiny

[Calibration results](paired.md) cover 32 decoder calls and
[filter results](paired-filters.md) cover another 48. A and C are the
same uncorrected mix throughout. B and D use the indicated separation
settings. Only C and D request timestamps. Compare rows within a column
to isolate the effect of correction or filtering.

| Processing | Quiet NL plain /12 | Quiet NL timed /12 | Quiet EN plain /18 | Quiet EN timed /18 |
|---|---:|---:|---:|---:|
| Mix | 0 | 1 | 0 | 0 |
| Hybrid | 2 | 2 | 1 | 1 |
| Hybrid +6 dB | 5 | 3 | 0 | 1 |
| Mask +6 dB | 3 | 3 | 0 | 1 |
| Hybrid +6 dB, max gain 1 | 4 | 3 | 2 | 0 |
| Hybrid +6 dB, hold 100 ms | 2 | 2 | 0 | 1 |

The corrected hybrid improves the Dutch quiet score from 2 to 5 in
plain mode. The English loud score falls from 14/16 to 1/16. The quiet
English output has 349 insertions with the corrected hybrid, the mask
and the shorter hold. Limiting gain removes those insertions in plain
mode but yields 423 with timestamps. No setting wins consistently.

## Large V3 Turbo pilot

[Replay configuration](../examples/paired-turbo.json) for the corrected
row. The comparison changes both separation and gain correction together.
It cannot isolate the contribution of either. The mix and separated
channels use identical decoder settings within each comparison.

| Target | Mix | Corrected hybrid | Mix timed | Corrected hybrid timed |
|---|---:|---:|---:|---:|
| NL 0 | 12/13 | 12/13 | 12/13 | 12/13 |
| NL 1 | 0/12 | 11/12 | 0/12 | 11/12 |
| EN 0 | 15/16 | 15/16 | 14/16 | 14/16 |
| EN 1 | 0/18 | 16/18 | 0/18 | 16/18 |

The quiet English hybrid output has two substitutions and zero
insertions in both modes. The quiet Dutch hybrid output still has
seven insertions in plain mode and eight with timestamps. The louder
voice keeps its score in each comparison. Mixed audio alone gives no
exclusive quiet words in these four decodes, even with this larger model.

This is exploratory evidence from three browser processes. The plain
measurements used a development checkout with calibrated fusion. That
run was stopped after all eight plain results were checkpointed and
is marked failed. Two separate processes used the a221ae9 runner
with a local selector, one per timed arm. All 16 results used matching
input hashes per case, model revision
`360ebcde2559d60bb474678be3c1de9ef347d01a` and matching effective fusion
settings within each output mode. Only aggregate counts are reported here.
Use the command below for a single uninterrupted replication.

```sh
npm run chain -- examples/paired-turbo.json
```

These two pairs justify evaluating separation on more rooms. They
cannot establish performance across players or automatic gain changes.
Keep the existing defaults until independent cases confirm the gain
without extra edits or loss of the louder voice.
