import json
from pathlib import Path
import unittest
from scripts.commercial import annual


class Commercial(unittest.TestCase):
    def test_full_years(self):
        rows = annual()
        self.assertEqual(rows, json.loads(Path("dist/data/switch.json").read_text()))
        self.assertEqual([r["year"] for r in rows if r["direction"] == "Opposite"],
                         [2019, 2020, 2024])
        self.assertAlmostEqual(sum(r["sell_in_m"] for r in rows), 152.12 - 2.74)
        self.assertEqual(rows[0]["views"], 3025540)
        for key, expected in [("views", -25.9), ("sell_in_m", 39.7)]:
            self.assertEqual(round((rows[2][key]/rows[0][key]-1)*100, 1), expected)
