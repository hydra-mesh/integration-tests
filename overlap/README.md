# Does an overlap score penalize a valid interruption?

A single stream can correctly place a player's interjection before or after a simultaneous DM utterance. [MeetEval](https://github.com/fgnt/meeteval) MIMO-WER can assign a different order to whole utterances from different speakers while preserving order within each speaker. With one output it cannot verify who spoke, exact timing or arbitrary interleaving within one utterance. Even a grossly mistimed phrase can receive full credit. Use an additional time-constrained check once the decoder emits reliable audio times.

Run the optional offline checks after `npm ci` in the repository root. Python 3.12 with a C++ compiler was tested. The browser pipeline does not depend on Python.

```sh
python3 -m venv .cache/metrics
CC=gcc CXX=g++ .cache/metrics/bin/pip install meeteval==0.4.3
.cache/metrics/bin/python overlap/check.py
```

[Checks](check.py) accept valid reorderings, penalize invalid order, omitted turns, duplicate words and a changed number. A reference-only round trip checks all eight AMI clips using the [normalized utterances](../src/ami.ts). This tests the scoring method. It provides no recognition score. Do not feed reference vocabulary into the decoder. Keep microphone variants paired by interval and analyze uncertainty by source meeting.

[AMI Meeting Corpus](https://groups.inf.ed.ac.uk/ami/corpus/license.shtml), AMI Consortium, Carletta et al. CC BY 4.0. [Annotation extraction](https://github.com/hydra-mesh/benchmark-data/tree/106649f/data/ami-overlap/1.0.0). [MeetEval paper](https://doi.org/10.21437/CHiME.2023-6).
