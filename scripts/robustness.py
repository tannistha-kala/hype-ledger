"""Check whether one title dominates the aggregate model ranking. No forecasts are refit."""
from collections import defaultdict
import csv
import json
from pathlib import Path
from statistics import mean

DATA = Path(__file__).resolve().parents[1] / 'dist' / 'data'

def compare(window):
    groups = defaultdict(list)
    with (DATA / f'backtest-{window}.csv').open() as f:
        for row in csv.DictReader(f):
            actual, level = float(row['actual']), float(row['level'])
            peer = abs(float(row['three']) - actual) / level
            last = abs(float(row['last']) - actual) / level
            groups[row['id']].append((peer,last))
    rows = []
    for key, pairs in groups.items():
        peer, last = zip(*pairs)
        other_gaps = [a-b for name, values in groups.items() if name != key for a,b in values]
        rows.append(dict(id=key, n=len(pairs), peers=mean(peer), baseline=mean(last),
                         gap=mean(peer)-mean(last), excludedGap=mean(other_gaps)))
    return sorted(rows,key=lambda row:row['gap'])

if __name__ == '__main__':
    summary = {str(w):compare(w) for w in (6,12)}
    (DATA/'robustness.json').write_text(json.dumps(summary,allow_nan=False,indent=2))
    for w, rows in summary.items():
        print(w,sum(r['gap']<0 for r in rows),min(r['excludedGap'] for r in rows),max(r['excludedGap'] for r in rows))
