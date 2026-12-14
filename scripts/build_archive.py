"""Generate the browser archive and tidy CSV using only integrity-checked local caches."""
import calendar
import csv
import hashlib
import json
from pathlib import Path
from shutil import copyfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data'
RAW=DATA/'raw'
OUT=ROOT/'dist'/'data'
MONTHS=[f'{y}-{m:02}' for y in range(2016,2026) for m in range(1,13)]
CHECKS={'spinner':'2017-05','switch':'2017-03','airfryer':'2020-12','maggi':'2020-04','crocs':'2023-09','whatsapp':'2021-01'}


def cached(stem):
    raw=(RAW/(stem+'.json')).read_bytes()
    receipt=json.loads((RAW/(stem+'.receipt.json')).read_text())
    if hashlib.sha256(raw).hexdigest()!=receipt['sha256']:
        raise ValueError('Checksum mismatch: '+stem)
    return json.loads(raw),receipt


def dump(file, value):
    file.write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    topics=list(csv.DictReader((DATA/'topics.csv').read_text().splitlines()))
    for key, group in [('identities',topics[:24]),('identities-extra',topics[24:])]:
        pages=cached(key)[0]['query']
        redirects={r['from']:r['to'] for r in pages.get('redirects',[])}
        assert redirects==({'Air fryer':'Convection oven'} if key=='identities' else {})
        assert {p['title'].replace(' ','_') for p in pages['pages'].values() if 'missing' not in p} == {'Convection_oven' if t['id']=='airfryer' else t['article'] for t in group}
    origins, checks=[],[]
    with (OUT/'monthly.csv').open('w', newline='') as stream:
        writer=csv.writer(stream)
        writer.writerow(('id','article','month','raw_views','views_per_day','status'))
        for topic in topics:
            body,meta=cached(topic['id'])
            lookup={}
            for row in body['items']:
                key=row['timestamp'][:4]+'-'+row['timestamp'][4:6]
                assert key in MONTHS and key not in lookup
                assert row['article'].replace(' ','_')==topic['article']
                assert (row['project'],row['access'],row['agent'],row['granularity'])==('en.wikipedia','all-access','user','monthly')
                assert type(row['views']) is int and row['views']>=0
                lookup[key]=row['views']
            topic['url']=meta['url']
            topic['raw']=[]
            topic['daily']=[]
            for month in MONTHS:
                count=lookup.get(month)
                status='unobserved' if count is None else 'comparable'
                if topic['id']=='airfryer' and month>='2023-05':
                    status='excluded_after_merge'
                days=calendar.monthrange(int(month[:4]),int(month[5:]))[1]
                rate=count/days if status=='comparable' else None
                topic['raw'].append(count)
                topic['daily'].append(rate)
                writer.writerow((topic['id'],topic['article'],month,count,rate,status))
            origins.append({'id':topic['id'],**meta,'project':'en.wikipedia','access':'all-access',
                            'agent':'user','coverage':'English Wikipedia worldwide','unit':'pageviews',
                            'license':'CC0 1.0','observation_start':'2016-01','observation_end':'2025-12'})
            if topic['id'] in CHECKS:
                month=CHECKS[topic['id']]
                body,receipt=cached('check-'+topic['id'])
                days=calendar.monthrange(int(month[:4]),int(month[5:]))[1]
                dates=[]
                values=[]
                for row in body['items']:
                    assert row['granularity']=='daily' and row['agent']=='user' and row['access']=='all-access'
                    assert row['article'].replace(' ','_')==topic['article']
                    dates.append(row['timestamp'][:8])
                    values.append(row['views'])
                assert len(dates)==days and set(dates)=={month.replace('-','')+f'{d:02}' for d in range(1,days+1)}
                assert sum(values)==lookup[month]
                checks.append({'id':topic['id'],'month':month,'sum_daily':sum(values),'days':days,**receipt})
    dump(OUT/'archive.json',{'months':MONTHS,'topics':topics})
    dump(OUT/'sources.json',origins)
    dump(OUT/'verification.json',checks)
    copyfile(DATA/'evidence.json',OUT/'evidence.json')
    copyfile(DATA/'topics.csv',OUT/'topics.csv')
    copyfile(__file__,OUT/'build_archive.txt')
    with ZipFile(OUT/'raw.zip','w') as z:
        for path in sorted(RAW.glob('*.json')):
            z.writestr(ZipInfo('raw/'+path.name),path.read_bytes(),compress_type=ZIP_DEFLATED)


if __name__=='__main__':
    main()
