"""Check score sensitivity to excluding one title and to expanding the peer pool."""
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

def compare_pools():
    from ledger.twins import backtest
    archive=json.loads((DATA/'archive.json').read_text())
    ids=(DATA.parents[1]/'data/core24.txt').read_text().splitlines()
    core=[t for t in archive['topics'] if t['id'] in ids]
    assert [t['id'] for t in core]==ids and len(ids)==24
    result={}
    for w in (6,12):
        old, rows=backtest(archive['months'],core,w)
        with (DATA / f'backtest-{w}.csv').open() as f:
            full=list(csv.DictReader(f))
            same=[r for r in full if r['id'] in ids]
            added=[r for r in full if r['id'] not in ids]
        paired=[]
        for a,b in zip(rows,same,strict=True):
            assert all(a[k]==b[k] for k in ('id','origin','target'))
            assert all(a[k]==float(b[k]) for k in ('actual','level','last'))
            paired.append({k:a[k] for k in ('id','target','actual','level','last')} |
                          {'peers24':a['three'],'peers50':float(b['three'])})
        with (DATA/f'paired-{w}.csv').open('w',newline='') as f:
            writer=csv.DictWriter(f,fieldnames=list(paired[0]))
            writer.writeheader()
            writer.writerows(paired)
        errors={k:mean(abs(r[k]-r['actual'])/r['level'] for r in paired)
                for k in ('peers24','peers50','last')}
        assert old['errors']['three']==errors['peers24']
        extra={k:mean(abs(float(r[k])-float(r['actual']))/float(r['level']) for r in added)
               for k in ('three','last')}
        result[str(w)]={'n':len(rows),**errors,'added':{'n':len(added),**extra}}
    return result

if __name__ == '__main__':
    import sys
    sys.path.insert(0,str(DATA.parents[1]))
    stats=json.loads((DATA/'twins.json').read_text())['backtest']
    (DATA/'forecast.json').write_text(json.dumps({'backtest':stats},allow_nan=False,indent=2))
    pools=compare_pools()
    print(pools)
    (DATA/'cohorts.json').write_text(json.dumps(pools,allow_nan=False,indent=2))
    summary = {str(w):compare(w) for w in (6,12)}
    (DATA/'robustness.json').write_text(json.dumps(summary,allow_nan=False,indent=2))
    for w, rows in summary.items():
        print(w,sum(r['gap']<0 for r in rows),min(r['excludedGap'] for r in rows),max(r['excludedGap'] for r in rows))
