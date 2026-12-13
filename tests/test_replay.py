import json
import unittest
from pathlib import Path
from scripts.build_metrics import metrics
D=Path(__file__).resolve().parents[1]/"dist/data"
class Replay(unittest.TestCase):
    def test_cutoff(self):
        p=json.loads((D/"decision.json").read_text())
        self.assertEqual(p["months"][-1],"2017-05")
        self.assertEqual(p["views"][-1],2313025)
        self.assertTrue(all(e["date"]<="2017-06-05" for e in p["evidence"]))
        self.assertTrue(all(e["date"]>"2017-06-05" for e in json.loads((D/"outcome.json").read_text())["evidence"]))
    def test_gaps(self):
        self.assertIsNone(metrics([100,50,None,20,10])["half"])
        self.assertEqual(metrics([100,70,50,45])["half"],2)
        self.assertIsNone(metrics([100,50])["ret"])
