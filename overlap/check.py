"""Offline scorer acceptance tests. No model or evaluation hypotheses."""
import json
from pathlib import Path
import subprocess
import unittest

from meeteval.wer.wer.mimo import mimo_word_error_rate


class Overlap(unittest.TestCase):
    def score(self, hypothesis):
        """One anonymous output, two speakers, three utterances."""
        return mimo_word_error_rate(
            {"A": ["blue dragon", "takes five"], "B": ["stop"]},
            [hypothesis], reference_sort=False, hypothesis_sort=False,
        )

    def test_interleaving(self):
        for text in ("stop blue dragon takes five", "blue dragon stop takes five"):
            self.assertEqual(self.score(text).errors, 0)
        self.assertGreater(self.score("takes five stop blue dragon").errors, 0)
        self.assertGreater(self.score("dragon blue stop takes five").errors, 0)

    def test_missing_and_duplicate(self):
        missing = self.score("blue dragon takes five")
        self.assertEqual((missing.length, missing.errors, missing.deletions), (5, 1, 1))
        duplicate = self.score("blue dragon stop stop takes five")
        self.assertEqual((duplicate.errors, duplicate.insertions), (1, 1))
        self.assertEqual(self.score("blue dragon stop takes nine").substitutions, 1)

    def test_reference_round_trip(self):
        """Check segmentation and normalization only. Never feed truth into ASR."""
        root = Path(__file__).resolve().parents[1]
        segments = json.loads(subprocess.check_output(
            ["node", "src/ami.ts", "--seglst"], cwd=root,
        ))
        clips = {}
        for segment in segments:
            clips.setdefault(segment["session_id"], []).append(segment)
        self.assertEqual(len(clips), 8)
        for group in clips.values():
            speakers = {}
            for row in sorted(group, key=lambda x: x["start_time"]):
                speakers.setdefault(row["speaker"], []).append(row["words"])
            text = " ".join(u for turns in speakers.values() for u in turns)
            result = mimo_word_error_rate(
                speakers, [text], reference_sort=False, hypothesis_sort=False,
            )
            self.assertEqual((result.errors, result.length), (0, len(text.split())))


if __name__ == "__main__":
    unittest.main()
