import csv
import json
from collections import Counter
from statistics import mean, median
from pathlib import Path
import unittest
from scripts.robustness import compare
from ledger.finance import Terms, simulate

class Review(unittest.TestCase):
    def test_published_punctuation(self):
        from html import unescape
        import re
        long_marks = re.compile(r"[\u2012-\u2015\u2212\u2e3a\u2e3b\ufe31\ufe32\ufe58]")
        for source in Path("dist").rglob("*"):
            if source.suffix not in {".html", ".js", ".css", ".svg", ".txt", ".json", ".csv"}:
                continue
            with self.subTest(source=source):
                content = source.read_text(encoding="utf-8")
                if source.suffix == ".json":
                    content = json.dumps(json.loads(content), ensure_ascii=False)
                self.assertIsNone(long_marks.search(unescape(content)), str(source))

    def test_bundled_typefaces(self):
        from hashlib import sha256
        media = Path("dist/media")
        manifest = json.loads((media / "font-credits.json").read_text())
        files = {p.name for p in media.glob("*.woff2")}
        self.assertEqual({face["asset"] for face in manifest}, files)
        for face in manifest:
            self.assertEqual(sha256((media / face["asset"]).read_bytes()).hexdigest(),
                             face["source_sha256"])
            self.assertTrue((media / face["licence_url"]).is_file())

    def test_cover(self):
        self.assertEqual(simulate(Terms(order=100))['profit'],39000)
        self.assertEqual(simulate(Terms(order=100,lead=3))['profit'],-4150)

    def test_influence(self):
        saved=json.loads(Path('dist/data/robustness.json').read_text())
        for w in (6,12):
            rows=compare(w)
            self.assertEqual(saved[str(w)],rows)
            self.assertEqual(len(rows),50)
            self.assertEqual(sum(r['n'] for r in rows),589)
            self.assertEqual(sum(r['gap']<0 for r in rows),16 if w==6 else 19)
            gaps=[r['excludedGap'] for r in rows]
            self.assertGreater(min(gaps),0)

    def test_collections(self):
        folder=Path('dist/data')
        titles=json.loads((folder/'archive.json').read_text())['topics']
        counts=Counter(t['category'] for t in titles)
        self.assertEqual(sorted(counts.values()),[10]*5)
        self.assertEqual(len({t['article'] for t in titles}),50)
        with (folder/'monthly.csv').open() as f:
            cells=Counter(r['status'] for r in csv.DictReader(f))
        self.assertEqual(cells,dict(comparable=5585,unobserved=383,excluded_after_merge=32))
        metrics=json.loads((folder/'metrics.json').read_text())
        rates=[m['2016']['ret'] for m in metrics.values() if m['2016']['ret'] is not None]
        self.assertEqual(len(rates),48)
        self.assertEqual(round(median(rates)*100,1),40.4)
        self.assertEqual(len(json.loads((folder/'verification.json').read_text())),6)

    def test_expansion(self):
        folder=Path('dist/data')
        scores=json.loads((folder/'cohorts.json').read_text())
        report=json.loads((folder/'forecast.json').read_text())['backtest']
        self.assertEqual(report,json.loads((folder/'twins.json').read_text())['backtest'])
        for w,orig in [('6',21.97),('12',20.18)]:
            with (folder/f'paired-{w}.csv').open() as f:
                paired=list(csv.DictReader(f))
            self.assertEqual(len({(r['id'],r['target']) for r in paired}),278)
            self.assertEqual(len({r['id'] for r in paired}),24)
            c=scores[w]
            for key in ('peers24','peers50','last'):
                value=mean(abs(float(r[key])-float(r['actual']))/float(r['level']) for r in paired)
                self.assertAlmostEqual(value,c[key])
            self.assertEqual(round(100*c['peers24'],2),orig)
            self.assertEqual(c['peers50']<c['last'],w=='12')
            self.assertEqual(c['n']+c['added']['n'],report[w]['n'])
            for method,key in [('three','peers50'),('last','last')]:
                combined=(c['n']*c[key]+c['added']['n']*c['added'][method])/report[w]['n']
                self.assertAlmostEqual(combined,report[w]['errors'][method])
