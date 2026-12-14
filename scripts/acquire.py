"""Fetch historic Wikimedia measurements sequentially; keep retrieval receipts beside the bytes."""
import calendar
import csv
from datetime import datetime, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import time
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw'
AGENT = os.getenv('HYPE_LEDGER_USER_AGENT', 'HypeLedger/1.0 (https://tannisthakala.netlify.app/) urllib')
API = 'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/'
CHECKS = {'spinner':'201705', 'switch':'201703', 'airfryer':'202012','maggi':'202004','crocs':'202309','whatsapp':'202101'}


def fetch(stem, url):
    body = RAW / (stem + '.json')
    receipt = RAW / (stem + '.receipt.json')
    if body.exists() and receipt.exists():
        meta = json.loads(receipt.read_text())
        if meta['url'] == url and sha256(body.read_bytes()).hexdigest() == meta['sha256']:
            return
        raise ValueError(f'Corrupt cache: {stem}. Archive the old vintage before refetching.')
    for attempt in range(3):
        try:
            with urlopen(Request(url,headers={'User-Agent': AGENT}),timeout=30) as response:
                data = response.read()
            parsed = json.loads(data)
            if 'items' not in parsed and 'query' not in parsed:
                raise ValueError('Invalid API response')
            break
        except (OSError,ValueError):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)
    meta = {'url':url, 'retrieved_utc':datetime.now(timezone.utc).isoformat(),
            'sha256':sha256(data).hexdigest()}
    for path, binary in ((body,data),(receipt,json.dumps(meta,indent=2).encode())):
        tmp=path.with_suffix('.tmp')
        tmp.write_bytes(binary)
        tmp.replace(path)
    print('Cached',stem,flush=True)


def main():
    RAW.mkdir(parents=True,exist_ok=True)
    topics=list(csv.DictReader((ROOT/'data/topics.csv').read_text().splitlines()))
    for t in topics:
        title=quote(t['article'],safe='')
        fetch(t['id'], f'{API}{title}/monthly/20160101/20251231')
    for t in topics:
        if t['id'] in CHECKS:
            month=CHECKS[t['id']]
            end=calendar.monthrange(int(month[:4]),int(month[4:]))[1]
            title=quote(t['article'],safe='')
            fetch('check-'+t['id'],f'{API}{title}/daily/{month}01/{month}{end}')
    for key, group in [('identities',topics[:24]),('identities-extra',topics[24:])]:
        params={'action':'query','format':'json','titles':'|'.join(t['article'] for t in group),
                'prop':'pageprops','ppprop':'wikibase_item','redirects':'1'}
        fetch(key,'https://en.wikipedia.org/w/api.php?'+urlencode(params))
    params={'action':'query','format':'json','titles':'Air fryer','prop':'revisions',
            'rvstart':'2023-05-07T00:00:00Z','rvend':'2023-05-01T00:00:00Z',
            'rvprop':'ids|timestamp|comment','rvlimit':'max'}
    fetch('airfryer-history','https://en.wikipedia.org/w/api.php?'+urlencode(params))


if __name__=='__main__':
    main()
