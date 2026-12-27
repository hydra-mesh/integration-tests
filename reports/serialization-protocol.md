# Does an interruption survive a single Whisper input?

An experiment for [the joint investigation](https://github.com/hydra-mesh/integration-tests/issues/1). The test isolates recognition quality. No live performance target, user-facing API or production setting is chosen here.

## Reproduce

From the repository root on Node 24, with Chromium and curl installed, run

```sh
npm ci
npm test
node src/serial-run.ts
node src/serial-score.ts > runs-serial.json
```

[Runner](../src/serial-run.ts) uses the pinned [Transcription worker](https://github.com/hydra-mesh/transcription/blob/f4c34b5/bench/integration-worker.js) in Chromium. Each inference uses Large V3 Turbo Q8, one WASM thread, forced NL or EN, greedy decoding, no timestamps or prompts. No previous text is passed to the next request. Each submitted PCM fits one 30 s input. JOBS=1 is the default. JOBS=3 distributes independent quality requests over three copies of the model on a large host. Do not compare elapsed time, memory or RTF across strategies with this harness.

The runner caches public fixture hypotheses in the ignored local .cache directory, keyed by PCM bytes and language inside a versioned experiment. Re-running the command resumes missing work. The scorer normally fails on any missing result. Use --partial only for local progress. Publish counts and hashes only. No human session data is needed.

## Six development scenes

[Generator](../src/serialize.ts) loads FLEURS smoke and tabletop-lines 1.0.0. Voice A is normalized to RMS 0.065 and B to 0.032. A delayed 20% copy arrives at the other microphone 2 ms later. Microphone 1 captures both signals at −6 dB. The microphones are near their respective voices by construction. Real tables may have no such mapping.

- nl-0 and en-0 use the first two FLEURS clips in each language, B starting 500 ms after A. These repeat the earlier [pair geometry](turbo-controls.md). Compare A then B to B then A at a 100 ms gap.
- nl-2 and nl-3 interrupt the third and fourth Dutch clips with the tabletop turn and result. en-2 and en-3 interrupt the third and fourth English clips with the same attack phrase. B starts about 35% into A. The short lines are assembled dictionary recordings. They test specific words, not spontaneous interaction.

Google FLEURS, Conneau et al. (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Tabletop words by GerardM and Dvortygirl, Wikimedia Commons, edited and assembled under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). [Individual credits](https://github.com/hydra-mesh/benchmark-data/blob/106649f/data/tabletop-lines/1.0.0/manifest.json).

## Signal paths

- **mixed** sends the default speech mix once. **raw-full** decodes both entire microphone captures independently, retaining all duplicates.
- **dry** uses isolated sources before capture. **raw** uses microphone A and the known B interval from microphone B, including bleed. These paths bypass DSP.
- **mask** and **hybrid** use separated speech with known +6 dB input correction. Main receives common blocks once and focus 0 on splits. The second buffer carries focus 1 on splits and silence otherwise. It is cropped to the known B interval. This tests scheduling on matched PCM, with the advantage of knowing the slot. The older per-target pilot repeated common blocks for each target, so its counts cannot be combined with these.
- **detected** uses mask with the whole span from first through last detected split, preserving internal gaps. **raw-detected** uses the same slot on unfiltered microphones with 100 ms guards. Neither needs the true B boundaries to choose the slot. These are offline tests with known microphone roles and a single interruption. Finding the last split uses hindsight. A split can end before a word does. No streaming endpoint predictor is implied.

**separate** decodes main and secondary individually. Only scoring joins their texts in main-first order. Serialized paths feed the same pieces into one call. Long scenes append B. Short scenes place B at the lowest-energy 40 ms region on A within 600 ms after the end of B's buffer, searched in 10 ms steps. This is a quiet point, not necessarily a word boundary. Silence of 0, 100, 250 or 500 ms is inserted at every join. For short interruptions also test immediate insertion at B's end and deferral to the end of A, each with 100 ms guards. All other samples remain in order within their lane. No silence is a guaranteed instruction to Whisper.

## Scoring and limits

[Scorer](../src/serial-score.ts) uses the existing Unicode tokenizer. Count reference words once per scene. Keep A and B in their own word order. Try all placements of B as one contiguous phrase between A words, including either end, and take the minimum edit count. Ties use the earliest placement. This **optimistic edit rate** permits a legitimate interruption and treats every strategy equally. It also forgives misplaced turns. It is neither standard WER nor evidence of correct timing or speaker identity. Check alongside

- Exclusive word hits for each voice, capped at reference counts. Shared terms excluded.
- Exact contiguous recovery of the short phrase, irrespective of placement, and of A's final four words. The latter is a coarse check for a lost ending.
- Insertions and repeated three-word sequences above reference multiplicity. These are warnings, not verified hallucinations. A repeated single word may escape the sequence measure.
- Submitted sample counts and splice positions. Duration alone cannot predict runtime for a padded Whisper window.

Do not count parameter variants as independent sessions. No tuning on AMI evaluation data. Validate the selected approach with more speakers, spontaneous interruptions, source movement, false splits, real reverberation, timestamps, context carryover, long windows and bounded waiting before changing the live architecture.
