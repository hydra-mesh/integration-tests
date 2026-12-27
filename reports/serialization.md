# Do pauses protect interruptions?

**Keep the second turn as a separate decoder request for now.** Share the loaded model. A single input worked well with two complete, clean sentences. Inserting a short phrase inside an ongoing sentence often erased the phrase even with clean isolated audio. A quiet point did not reliably mark a linguistic boundary.

[Protocol and reproduction](serialization-protocol.md) · [Primary run](https://github.com/hydra-mesh/integration-tests/actions/runs/52158770849) · [Replication and number check](https://github.com/hydra-mesh/integration-tests/actions/runs/52167190601) · [Per-case counts](serialization.json)

## Four interruptions

- The default mix recovered 0/7 words exclusive to the interrupting speaker. With the detector's estimated span, decoding the two buffers separately recovered 4/7. Inserting the secondary buffer recovered 1/7 for **every** pause from 0 to 500 ms. Neither path had to identify a person. Both assumed known microphone roles.
- Clean isolated sources removed the separation problem. Separate decoding and appending at the end both retained three complete interruptions out of four. Inserting at a low-energy point retained at most one. For the Dutch two-word turn, even 500 ms of silence on both sides did not preserve the phrase. The clean end-of-sentence version had no edits on that scene.
- The last four words of the main voice survived all four detected insertions at every gap. This check can miss damage near the splice. The main failure here was losing the interruption while continuing the sentence.
- Full independent microphone decodes repeated common speech. They introduced 84 insertions across 100 reference words. With the detected secondary lane only, separate decoding had one insertion. Supplying the shared material only once matters.
- The hybrid splice on en-3 produced **427 insertions** and 430 excess repeated triples with either 0 or 100 ms. At 250 ms the loop disappeared but the interruption was still lost. These are two variants of one failure scene. They do not establish its frequency.

### Did Whisper recognize the roll?

The primary tokenizer counts the Dutch word for eighteen and the digits 18 as different tokens. A second full run checked both forms in nl-3. Only three of the 36 variants contained either form, all as digits. These were separate requests for dry, mask and hybrid with the known time slot. **No splice recovered the number.** Separate decoding with automatically detected boundaries also missed it. In this clip the detector marked only 380 ms of splits during a 1.115 s source clip. This suggests checking endpoint selection and padding before drawing conclusions about the decoder alone.

Counting the digits as a match raises the separate dry score from 6 to 7 of 7 secondary words, mask from 5 to 6 and hybrid from 4 to 5. All detected-span scores stay unchanged. These are token-presence checks on one roll. They cannot establish semantic correctness or attribution. The tables retain the original strict metric.

## Two longer overlaps

With isolated sources the edit count stayed at 5/69 for separate calls, all four gaps and reversed order. With hybrid separation and known boundaries, 250 and 500 ms both gave 5/69 versus 6/69 separately. With detector boundaries, separate calls gave 7/69 versus 8–10/69 after serialization. Reversing the raw overlap order raised the count from 5 to 26 at 100 ms. The clean result does not transfer uniformly to microphone captures.

## Decision and limitations

AudioFusion can emit common audio once, plus a second buffer only where needed. Transcription can schedule both through one model and preserve the original times. Keep the public interface small. This experiment does not require two permanently active recognizers. Preserve the clock internally so delayed text can be placed back near the interruption and stale or duplicate speech can be recognized.

A candidate for further study is to serialize only complete turns when a clear boundary is available within a bounded wait. Otherwise decode the secondary lane independently. Deferring a turn to the end of a test clip is an offline control, not a way to guarantee low latency. The low-energy search uses lookahead and the detector span uses hindsight. No production default was changed.

These six synthetic scenes use two languages, four short turns with one repeated English phrase, and known seat assignments. They cannot establish a universal pause duration, speaker identity, context carryover, or live performance. Verify on independently annotated spontaneous interruptions before adoption. Test missing and repeated numbers, false splits and a stuck decoder. A repeated-output detector should flag suspect results for recovery, not blindly delete repetitions from genuine speech.

## Verification

The local run was interrupted. Its 74 complete comparisons matched the primary workflow on every logged count and submitted length. Both full GitHub runs produced the same 216 score rows, including the extreme repetition. These replications check reproducibility on the same fixtures, not generalization. The JSON is a compact export of the score logs. Run the [workflow](../.github/workflows/serialized-quality.yml) manually for the full input hashes and splice positions. It exports counts without transcripts.

## Reading the counts

Turbo Q8, WASM, single thread per worker, greedy forced language, timestamps off. The primary run used Chrome 159.0.8154.58 with two independent workers for quality. 231 unique audio requests yielded 216 complete comparisons. Repeated inputs are reused. The two workers are a laboratory scheduling choice. No timing conclusions follow.

One reference per conversation. **Edits** gives the minimum edit distance when the entire interruption may occur anywhere in the main speaker's ordered words. This forgiving diagnostic is not conventional WER. S / D / I are substitutions, deletions and insertions. Hits are exact normalized words exclusive to each reference, capped at reference counts. B intact requires the complete phrase verbatim after normalization. A ending checks the last four words. Extra triples count excess repeated word trigrams. See the [signal paths](serialization-protocol.md#signal-paths) for the distinction between known and detected intervals.

### Short turns in order nl-2, nl-3, en-2, en-3

| Path | Edits | S / D / I | A hits | B hits | B intact | A ending | Extra triples | Edits by scene |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| mixed | 11/100 | 3 / 8 / 0 | 89/93 | 0/7 | 0/4 | 4/4 | 0 | 2/2/4/3 |
| dry-separate | 6/100 | 5 / 1 / 0 | 88/93 | 6/7 | 3/4 | 4/4 | 0 | 1/2/2/1 |
| dry-0 | 10/100 | 4 / 6 / 0 | 88/93 | 2/7 | 1/4 | 4/4 | 0 | 3/3/3/1 |
| dry-100 | 9/100 | 3 / 6 / 0 | 89/93 | 2/7 | 1/4 | 4/4 | 0 | 3/2/3/1 |
| dry-250 | 12/100 | 4 / 8 / 0 | 88/93 | 0/7 | 0/4 | 4/4 | 0 | 3/3/3/3 |
| dry-500 | 9/100 | 3 / 6 / 0 | 89/93 | 2/7 | 1/4 | 4/4 | 0 | 2/3/3/1 |
| dry-end | 5/100 | 3 / 2 / 0 | 89/93 | 6/7 | 3/4 | 4/4 | 0 | 0/2/2/1 |
| dry-immediate | 8/100 | 2 / 6 / 0 | 90/93 | 2/7 | 1/4 | 4/4 | 0 | 2/2/3/1 |
| raw-separate | 8/100 | 5 / 1 / 2 | 89/93 | 5/7 | 2/4 | 4/4 | 0 | 1/4/2/1 |
| raw-0 | 10/100 | 2 / 8 / 0 | 90/93 | 0/7 | 0/4 | 4/4 | 0 | 2/2/3/3 |
| raw-100 | 10/100 | 2 / 8 / 0 | 90/93 | 0/7 | 0/4 | 4/4 | 0 | 2/2/3/3 |
| raw-250 | 10/100 | 2 / 8 / 0 | 90/93 | 0/7 | 0/4 | 4/4 | 0 | 2/2/3/3 |
| raw-500 | 12/100 | 4 / 8 / 0 | 88/93 | 0/7 | 0/4 | 4/4 | 0 | 2/3/4/3 |
| raw-end | 12/100 | 4 / 8 / 0 | 88/93 | 0/7 | 0/4 | 4/4 | 0 | 3/2/4/3 |
| raw-immediate | 10/100 | 2 / 8 / 0 | 90/93 | 0/7 | 0/4 | 4/4 | 0 | 2/2/3/3 |
| mask-separate | 6/100 | 5 / 1 / 0 | 89/93 | 5/7 | 2/4 | 4/4 | 0 | 1/2/2/1 |
| mask-0 | 9/100 | 5 / 4 / 0 | 90/93 | 1/7 | 0/4 | 4/4 | 0 | 2/2/3/2 |
| mask-100 | 11/100 | 5 / 6 / 0 | 88/93 | 1/7 | 0/4 | 4/4 | 0 | 2/4/3/2 |
| mask-250 | 9/100 | 3 / 6 / 0 | 90/93 | 1/7 | 0/4 | 4/4 | 0 | 2/2/3/2 |
| mask-500 | 9/100 | 3 / 6 / 0 | 89/93 | 2/7 | 1/4 | 3/4 | 0 | 2/3/3/1 |
| mask-end | 10/100 | 5 / 5 / 0 | 88/93 | 2/7 | 1/4 | 4/4 | 0 | 2/3/4/1 |
| mask-immediate | 10/100 | 4 / 6 / 0 | 89/93 | 1/7 | 0/4 | 4/4 | 0 | 2/2/4/2 |
| hybrid-separate | 7/100 | 6 / 1 / 0 | 89/93 | 4/7 | 1/4 | 4/4 | 0 | 1/2/3/1 |
| hybrid-0 | 444/100 | 14 / 3 / 427 | 83/93 | 0/7 | 0/4 | 3/4 | 430 | 3/2/4/435 |
| hybrid-100 | 443/100 | 11 / 5 / 427 | 84/93 | 0/7 | 0/4 | 3/4 | 430 | 2/2/4/435 |
| hybrid-250 | 11/100 | 3 / 8 / 0 | 89/93 | 0/7 | 0/4 | 4/4 | 0 | 2/2/4/3 |
| hybrid-500 | 9/100 | 3 / 6 / 0 | 89/93 | 2/7 | 1/4 | 4/4 | 0 | 2/2/4/1 |
| hybrid-end | 10/100 | 6 / 4 / 0 | 87/93 | 3/7 | 1/4 | 4/4 | 0 | 3/2/4/1 |
| hybrid-immediate | 11/100 | 3 / 8 / 0 | 89/93 | 0/7 | 0/4 | 4/4 | 0 | 2/2/4/3 |
| detected-separate | 8/100 | 5 / 2 / 1 | 89/93 | 4/7 | 1/4 | 4/4 | 0 | 2/3/2/1 |
| detected-0 | 10/100 | 6 / 4 / 0 | 89/93 | 1/7 | 0/4 | 4/4 | 0 | 3/2/3/2 |
| detected-100 | 10/100 | 5 / 5 / 0 | 89/93 | 1/7 | 0/4 | 4/4 | 0 | 3/2/3/2 |
| detected-250 | 10/100 | 5 / 5 / 0 | 89/93 | 1/7 | 0/4 | 4/4 | 0 | 2/2/4/2 |
| detected-500 | 10/100 | 5 / 5 / 0 | 89/93 | 1/7 | 0/4 | 4/4 | 0 | 2/2/4/2 |
| raw-full | 95/100 | 11 / 0 / 84 | 89/93 | 0/7 | 0/4 | 4/4 | 81 | 24/22/35/14 |
| raw-detected | 11/100 | 3 / 8 / 0 | 89/93 | 0/7 | 0/4 | 4/4 | 0 | 2/2/4/3 |

### Longer turns in order nl-0, en-0

| Path | Edits | S / D / I | A hits | B hits | B intact | A ending | Extra triples | Edits by scene |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| mixed | 37/69 | 3 / 34 / 0 | 27/29 | 0/30 | 0/2 | 0/2 | 0 | 15/22 |
| dry-separate | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| dry-0 | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| dry-100 | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| dry-250 | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| dry-500 | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| dry-end | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| dry-reverse | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| raw-separate | 6/69 | 5 / 0 / 1 | 27/29 | 27/30 | 0/2 | 0/2 | 0 | 3/3 |
| raw-0 | 6/69 | 5 / 0 / 1 | 27/29 | 27/30 | 0/2 | 0/2 | 0 | 3/3 |
| raw-100 | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| raw-250 | 8/69 | 5 / 0 / 3 | 27/29 | 27/30 | 0/2 | 0/2 | 0 | 5/3 |
| raw-500 | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| raw-end | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| raw-reverse | 26/69 | 2 / 21 / 3 | 27/29 | 12/30 | 1/2 | 0/2 | 0 | 4/22 |
| mask-separate | 8/69 | 6 / 1 / 1 | 27/29 | 25/30 | 0/2 | 0/2 | 0 | 3/5 |
| mask-0 | 9/69 | 6 / 2 / 1 | 27/29 | 24/30 | 1/2 | 0/2 | 0 | 2/7 |
| mask-100 | 8/69 | 6 / 1 / 1 | 27/29 | 25/30 | 1/2 | 0/2 | 0 | 2/6 |
| mask-250 | 7/69 | 5 / 1 / 1 | 27/29 | 26/30 | 1/2 | 0/2 | 0 | 2/5 |
| mask-500 | 9/69 | 7 / 1 / 1 | 27/29 | 24/30 | 0/2 | 0/2 | 0 | 3/6 |
| mask-end | 8/69 | 6 / 1 / 1 | 27/29 | 25/30 | 1/2 | 0/2 | 0 | 2/6 |
| mask-reverse | 8/69 | 6 / 1 / 1 | 27/29 | 25/30 | 0/2 | 0/2 | 0 | 3/5 |
| hybrid-separate | 6/69 | 5 / 0 / 1 | 27/29 | 27/30 | 0/2 | 0/2 | 0 | 3/3 |
| hybrid-0 | 6/69 | 4 / 0 / 2 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 3/3 |
| hybrid-100 | 6/69 | 5 / 0 / 1 | 27/29 | 27/30 | 0/2 | 0/2 | 0 | 3/3 |
| hybrid-250 | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| hybrid-500 | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| hybrid-end | 6/69 | 5 / 0 / 1 | 27/29 | 27/30 | 0/2 | 0/2 | 0 | 3/3 |
| hybrid-reverse | 7/69 | 5 / 0 / 2 | 27/29 | 27/30 | 0/2 | 0/2 | 0 | 4/3 |
| detected-separate | 7/69 | 4 / 2 / 1 | 27/29 | 26/30 | 1/2 | 0/2 | 0 | 2/5 |
| detected-0 | 9/69 | 7 / 1 / 1 | 27/29 | 24/30 | 0/2 | 0/2 | 0 | 3/6 |
| detected-100 | 9/69 | 7 / 1 / 1 | 27/29 | 24/30 | 0/2 | 0/2 | 0 | 3/6 |
| detected-250 | 8/69 | 6 / 1 / 1 | 27/29 | 25/30 | 0/2 | 0/2 | 0 | 3/5 |
| detected-500 | 10/69 | 7 / 2 / 1 | 27/29 | 23/30 | 0/2 | 0/2 | 0 | 3/7 |
| raw-full | 5/69 | 4 / 0 / 1 | 27/29 | 28/30 | 1/2 | 0/2 | 0 | 2/3 |
| raw-detected | 6/69 | 5 / 0 / 1 | 27/29 | 27/30 | 0/2 | 0/2 | 0 | 3/3 |

For the long cases the 100 ms and end rows are the same input. A zero ending score can reflect a consistent spelling or recognition mismatch in the isolated control. It does not imply truncation.
