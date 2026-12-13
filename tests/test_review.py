import json
from pathlib import Path
import unittest
from scripts.robustness import compare
from ledger.finance import Terms, simulate

class Review(unittest.TestCase):
    def test_cover(self):
        self.assertEqual(simulate(Terms(order=100))['profit'],39000)
        self.assertEqual(simulate(Terms(order=100,lead=3))['profit'],-4150)

    def test_influence(self):
        saved=json.loads(Path('dist/data/robustness.json').read_text())
        for w in (6,12):
            rows=compare(w)
            self.assertEqual(saved[str(w)],rows)
            self.assertEqual(len(rows),24)
            self.assertEqual(sum(r['n'] for r in rows),278)
            self.assertEqual(sum(r['gap']<0 for r in rows),10 if w==6 else 15)
            gaps=[r['excludedGap'] for r in rows]
            self.assertLess(min(gaps),0)
            self.assertEqual(max(gaps)<0,w==12)
