"""Derive comparable rates, observation-window indicators and separate replay packets from the snapshot."""
import json
from pathlib import Path
from math import log
from statistics import mean, pstdev, correlation
D=Path(__file__).resolve().parents[1]/"dist/data"
def metrics(a):
    valid=[i for i,v in enumerate(a) if v is not None]
    if not valid or max(a[i] for i in valid)==0:return {}
    peak=max(a[i] for i in valid); i=a.index(peak); half=None
    for j in range(i+1,len(a)-1):
        if None in a[i+1:j+2]:break
        if max(a[j:j+2])<=peak/2:
            half=j-i
            break
    later=a[i+4:i+7]
    year=a[i:i+12]
    full_year=len(year)==12 and None not in year
    pairs=[(x,y) for x,y in zip(a,a[12:]) if x is not None and y is not None]
    season=None
    if len(pairs)>=24:
        x,y=zip(*pairs)
        if pstdev(x) and pstdev(y):season=correlation(x,y)
    changes=[log(y/x) for x,y in zip(a,a[1:]) if x and y]
    revival=[j for j in range(i+3,len(a)-1) if None not in a[i:j+2] and min(a[i+1:j])<=peak/4 and a[j]>=peak/2 and a[j]>max(a[j-1],a[j+1])]
    return dict(monthsToPeak=i-valid[0],edge=i in (valid[0],valid[-1]),growth=peak/a[i-3]-1 if i>=3 and None not in a[i-3:i+1] and a[i-3] else None,
                concentration=peak/sum(year) if full_year else None,sustained=sum(x>=peak/4 for x in year) if full_year else None,
                season=season,volatility=pstdev(changes) if len(changes)>=2 else None,revival=revival,index=i,peak=peak,half=half,ret=mean(later)/peak if len(later)==3 and None not in later else None)
def build():
    data=json.loads((D/"archive.json").read_text());months=data["months"]
    res={t["id"]:{y:metrics(t["daily"][months.index(y+"-01"):]) for y in ["2016","2019","2023"]} for t in data["topics"]}
    (D/"metrics.json").write_text(json.dumps(res))
    ev=json.loads((D/"evidence.json").read_text());a=next(t for t in data["topics"] if t["id"]=="spinner");i=months.index("2017-01")
    for name,n in [("decision",5),("outcome",17)]:
        evidence=[e for e in ev if e["topic"]=="Fidget spinner" and (e["date"]<="2017-06-05")==(name=="decision")]
        (D/(name+".json")).write_text(json.dumps(dict(months=months[i:i+n],views=a["raw"][i:i+n],evidence=evidence)))
if __name__=="__main__":build()
