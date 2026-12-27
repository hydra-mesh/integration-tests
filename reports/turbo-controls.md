# What happened to the quiet voice?

**On two simulated scenes the quiet voice was still recognizable at its microphone.** The individual microphones and corrected mask each retained 28/30 exclusive quiet words in plain mode. The individual microphones produced five total word edits across all four targets, compared with thirteen for corrected mask. The simple average and both adaptive mixes retained zero of those 30 quiet words. This difference calls for a microphone control in every future separation experiment.

[Counts, WER and CER](paired-baseline.md) · [Run JSON](paired-baseline.json) · [Original configuration](https://github.com/hydra-mesh/integration-tests/blob/7394fd6/examples/paired-baseline.json) · [Earlier pilot](paired-study.md)

## Read the table

Each cell gives **exclusive reference words recovered / available · inserted words** for a target. The two voices share some other words. A hit can occur anywhere in the clip, including a solo tail, up to reference multiplicity. Insertions may include real words from the other person. There is no transcript of the room in a known correct order. The per-target WER and output word counts in the detailed report count a common decode once for each reference.

| Signal | Decode | NL loud | NL quiet | EN loud | EN quiet |
|---|---|---:|---:|---:|---:|
| microphone | plain | 12/13 · 1 | 12/12 · 0 | 15/16 · 0 | 16/18 · 0 |
| microphone | timed | 12/13 · 1 | 12/12 · 0 | 14/16 · 0 | 16/18 · 0 |
| equal | plain | 12/13 · 1 | 0/12 · 2 | 15/16 · 0 | 0/18 · 0 |
| equal | timed | 12/13 · 1 | 0/12 · 2 | 15/16 · 0 | 0/18 · 0 |
| mixed | plain | 12/13 · 1 | 0/12 · 2 | 15/16 · 0 | 0/18 · 0 |
| mixed | timed | 12/13 · 1 | 0/12 · 2 | 14/16 · 0 | 0/18 · 0 |
| mixed +6 dB | plain | 12/13 · 1 | 0/12 · 2 | 15/16 · 0 | 0/18 · 0 |
| mixed +6 dB | timed | 12/13 · 0 | 0/12 · 1 | 15/16 · 0 | 0/18 · 0 |
| mask | plain | 12/13 · 1 | 10/12 · 6 | 15/16 · 0 | 13/18 · 3 |
| mask | timed | 12/13 · 1 | 10/12 · 6 | 15/16 · 0 | 13/18 · 3 |
| mask +6 dB | plain | 12/13 · 1 | 12/12 · 8 | 15/16 · 0 | 16/18 · 0 |
| mask +6 dB | timed | 12/13 · 1 | 12/12 · 8 | 14/16 · 0 | 15/18 · 0 |
| hybrid | plain | 12/13 · 0 | 8/12 · 7 | 15/16 · 0 | 15/18 · 0 |
| hybrid | timed | 12/13 · 1 | 8/12 · 9 | 14/16 · 0 | 15/18 · 0 |
| hybrid +6 dB | plain | 12/13 · 1 | 11/12 · 7 | 15/16 · 0 | 16/18 · 0 |
| hybrid +6 dB | timed | 12/13 · 1 | 11/12 · 8 | 14/16 · 0 | 16/18 · 0 |

## What the controls isolate

- **Mixing.** The simulated microphones already contain bleed. Their target at seat 1 remained intelligible to Whisper. Equal averaging loses the quiet target on both examples. Default mixed processing does not recover it. Neither result isolates the behavior of Whisper on dry stems.
- **Correction.** Capture attenuated both voices at microphone 1 by 6 dB. Undoing this known error on mixed audio recovered no exclusive quiet words. For plain mask it raised quiet hits from 23 to 28, for plain hybrid from 23 to 27. This tests an exact inverse gain. A calibration estimator would have to infer it.
- **Separation.** Corrected mask and hybrid each produced 13 edits over 69 reference words in plain mode. Mask had four substitutions, zero deletions and nine insertions. Hybrid had five substitutions, zero deletions and eight insertions. Dutch quiet insertions account for eight and seven respectively. Both delivered 27 of 29 loud exclusive words. The additional Dutch hits therefore need review for duplicate speech before using this in a session log.
- **Timestamps.** Corrected mask lost one English quiet hit. Corrected hybrid preserved its quiet count but added a Dutch insertion. Both produced 15 total edits with timestamps. The earlier pilot's 16 exclusive hit counts for default mixed and corrected hybrid all replicated. This sample gives no consistent quality advantage to timestamps. It does not evaluate the accuracy of the times.
- **Decision.** Retain defaults. Compare separate microphones, mixed, mask and hybrid on independent rooms including same-voice pickup at multiple microphones. Test changes of speaker position, dropout and a third microphone. Measure duplicate turns, interruptions and end-to-end capacity before accepting the additional streams. The target microphone here is known in advance. Hydra cannot assume this correspondence during play.

## Reproduce

Use the runner at `7394fd69053587e455d1699e194b2f1c29685b16`, install with `npm ci`, then run `npm run chain -- examples/paired-baseline.json`. Check the example at that revision for the historical data pin. FLEURS smoke 1.0.0, Google FLEURS, Conneau et al. (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [pair recipe](../src/pairs.ts) scales the sources to RMS 0.065 and 0.032, staggers them by 500 ms and adds a delayed 20% copy at the opposite microphone. No extra noise. One Dutch and one English pair. Public smoke material with prior exposure.

One uninterrupted headless Chromium 156.0.8078.79 run on Linux x64, Xeon Platinum 8370C cloud host with a four-CPU quota. Transformers.js 4.3.1, Turbo Q8 WASM, one thread, one model load, greedy forced language, no hints. All 112 target evaluations succeeded. Only 52 distinct window requests reached Whisper. The other 60 reused a result for the identical PCM, language and decoder settings. Each plain/timed pair used identical input bytes. Two scenes are the only experimental units. The cache and background development activity rule out throughput comparisons. The worker served one target at a time. No live multi-stream, physical microphone, WebGPU, long-session or held-out claims.
