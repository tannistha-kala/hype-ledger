"""Render the two-page research brief with Playwright and Chromium."""
from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
base = "https://tannistha-kala.github.io/hype-ledger/"
data = json.loads((DIST / "data/archive.json").read_text())
metrics = json.loads((DIST / "data/metrics.json").read_text())
orders = json.loads((DIST / "data/orders.json").read_text())


def chart():
    pieces = ['<svg viewBox="0 0 674 189" width="100%">',
              '<rect x="221" y="12" width="90" height="145" fill="#fff08e"/>']
    for tick in range(0, 101, 25):
        y = 157 - 1.45*tick
        pieces.append(f'<path stroke="#b2bad1" d="M41 {y}H581"/><text x="35" y="{y+4}" text-anchor="end">{tick}%</text>')
    for i in range(0, 13, 2):
        pieces.append(f'<text x="{41+45*i}" y="176" text-anchor="middle">{i or "Peak"}</text>')
    for key, color, label in [('airpods','#005e60','AirPods'),('bubble','#1b3bc9','Bubble tea'),('spinner','#c41b34','Spinner')]:
        m = metrics[key]['2016']
        t = next(t for t in data['topics'] if t['id'] == key)
        pts = [(41+45*j,157-145*v/m['peak']) for j,v in enumerate(t['daily'][m['index']:m['index']+13])]
        path = ' '.join(f'{x},{y:.1f}' for x,y in pts)
        pieces.append(f'<polyline fill="none" stroke="{color}" stroke-width="3" points="{path}"/>')
        for x,y in pts:
            pieces.append(f'<circle cx="{x}" cy="{y}" r="3" fill="{color}"/>')
        pieces.append(f'<text x="594" y="{pts[-1][1]+4}" fill="{color}" font-weight="bold">{label}</text>')
    return ''.join(pieces)+'</svg>'


def banner(page):
    return f'<header><strong><img src="media/mark.svg" width="27" alt="">Hype Ledger</strong><span>December 2026</span></header><footer><a href="{base}">Open Hype Ledger online</a><span>Analyst brief &nbsp; {page} / 2</span></footer>'


def policies():
    html = ''
    for limit in [0, 50, 100, 150, 200]:
        a = min((r for r in orders['rows'] if r['low'] >= -limit*100),key=lambda r:r['regret'])
        vals = [f'${limit}' if limit<200 else 'Uncapped',str(a['order']),f"${60+3*a['order']}" if a['order'] else '$0']
        assert a['low']<=0<=a['high']
        vals.extend('$'+str(v//100) for v in [-a['low'],a['high'],a['regret']])
        html += '<tr>'+''.join(f'<td>{v}</td>' for v in vals)+'</tr>'
    return html


style = """<style>
@page{size:A4;margin:0}
@font-face{font-family:Archivo;src:url(media/archivo.woff2);font-stretch:62% 125%;font-weight:100 900}
*{box-sizing:border-box}
body{margin:0;font:14px/1.38 Archivo,sans-serif;color:#101326;background:#fff}
table,svg{font-variant-numeric:tabular-nums lining-nums}
section{position:relative;width:210mm;height:296mm;padding:12mm 15mm 13mm;break-after:page}
section:last-child{break-after:auto}
header,footer{display:flex;justify-content:space-between;align-items:center;font-size:13px}
header{border-bottom:2px solid;padding-bottom:9px}
header strong{font:880 28px/1 Archivo;font-variation-settings:"wdth" 78;letter-spacing:-.045em;display:flex;align-items:center;gap:7px}
footer{position:absolute;left:15mm;right:15mm;bottom:10mm;border-top:1px solid;padding-top:8px}
h1,h2{font:820 37px/1.05 Archivo;font-variation-settings:"wdth" 81;letter-spacing:-.03em;margin:21px 0 10px}
h2{font-size:22px;font-weight:745;font-variation-settings:"wdth" 90;margin:18px 0 7px;letter-spacing:-.025em}
p{margin:7px 0 10px}
.lead{font-size:16px;line-height:1.4}
figcaption,.small{font-size:13px;line-height:1.38;color:#383e55}
svg{display:block;margin-top:8px;font-size:13px}
a{color:#1e35b8;text-underline-offset:2px}
table{border-collapse:collapse;width:100%;text-align:right;font-size:14px;margin:12px 0 10px}
td,th{padding:8px 7px;border-bottom:1px solid #c3c9dd}th{background:#1b34b7;color:white;font-weight:600}
td:first-child,th:first-child{text-align:left}tr.focus,tbody tr:nth-child(3){background:#d9eeff;font-weight:700}
.columns{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.note{border-left:3px solid #c41b34;padding-left:13px;margin-top:18px}
</style>"""

report=f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="{DIST.as_uri()}/">
<title>Hype Ledger | Consumer attention and stock decisions</title>{style}</head>
<body><section>{banner(1)}
<h1>When does attention outlast the launch?</h1>
<p class="lead">I would use a spike in readership to decide what to investigate. Before I agreed to a purchase order, I’d want two more numbers from the shop. How fast is the stock selling, and how long will the next batch take?</p>
<h2>One year after the busiest month</h2>
<p>Average daily English Wikipedia views, expressed as a share of each article’s own high.</p>
{chart()}
<figcaption>Months since peak. Over months four to six, shaded above, AirPods retained 63.5%, bubble tea 32.4% and fidget spinners 7.8%. The three articles peaked in different years.</figcaption>
<h2>What a buyer could have missed</h2>
<p>The fidget spinner article drew 2.31 million views in May 2017. By July, its daily rate was down to 36.8% of May’s. NPD later put the wider fidget toy category’s sales peak at the end of June. A supplier who missed that month faced a very different market.</p>
<p>Nintendo provides a longer test. Between FY2018 and FY2020, annual Switch article views fell 25.9% while annual hardware sell-in rose from roughly 15.05 million to 21.03 million units. In three of seven annual comparisons, the measures moved in opposite directions. Sell-in includes shipments to retailers and direct sales. It cannot tell us what a particular shop sold.</p>
<h2>Could similar histories improve a readership forecast?</h2>
<table><thead><tr><th>History used</th><th>Three matches</th><th>Repeat last month</th><th>Same month last year</th></tr></thead>
<tbody><tr><td>6 months</td><td>23.02%</td><td>21.62%</td><td>41.29%</td></tr>
<tr class="focus"><td>12 months</td><td>23.49%</td><td>22.37%</td><td>37.17%</td></tr></tbody></table>
<p class="small">Each row covers 589 forecasts made for 2023 through 2025. Lower is better. Each absolute miss is divided by the average daily rate in its input window. Compare within rows. Repeating last month wins in both rows.</p>
<p class="small note">The sample includes 5,585 comparable monthly observations across 50 titles from 2016 to 2025. Median retention was 40.4% across 48 eligible titles. The twelve-month model won on the original 24 titles alone.</p>
<p class="small"><a href="{base}#archive">Wikimedia archive</a> &nbsp; / &nbsp; <a href="{base}docs/evidence.html">NPD and press record</a> &nbsp; / &nbsp; <a href="{base}#case">Nintendo reconciliation</a> &nbsp; / &nbsp; <a href="{base}#twins">Forecast tests</a></p>
</section><section>{banner(2)}
<h1>How much stock can a $600 shop risk?</h1>
<p class="lead">With a $100 loss limit, I’d order 96 units in this four-month simulation. That commits $348 and leaves $252 before the first sale. A round order of 100 units would break the limit by $4 in the weakest case.</p>
<h2>What the shop gives up for protection</h2>
<table><thead><tr><th>Loss limit</th><th>Units</th><th>Cash used</th><th>Worst loss</th><th>Best profit</th><th>Max. regret</th></tr></thead><tbody>{policies()}</tbody></table>
<p>For each scenario I compare the order with what the shop could have earned if it had known demand and delivery time in advance. The difference is regret. Among orders that respect the loss limit in all twelve cases, the model chooses the one with the smallest maximum regret.</p>
<div class="columns"><div><h2>When demand is weak</h2>
<p>Demand starts at 30 units. The stock arrives three months late, leaving 12 full-price sales. Of the remaining 84 units, 25 sell at clearance and 59 go to a bulk buyer.</p>
<p>Receipts of $267.50 less fees of $18.50 and the $348 commitment leave a <b>$99 loss</b>. The shop closes with $501.</p></div>
<div><h2>When demand is strong</h2>
<p>Demand starts at 80 units and delivery is immediate. All 96 units sell at full price, earning $372. In hindsight the shop could have ordered 180 units and earned $750.</p>
<p>The <b>$378 difference</b> is the largest missed profit across the twelve cases. It is the price of leaving room for a bad outcome.</p></div></div>
<h2>What would change my decision?</h2>
<p>I’d ask the supplier for evidence of delivery times and agree a return price for leftovers. If either differs materially from the assumptions, I’d rerun the cash ledger before relying on the 96-unit result.</p>
<p class="small note"><b>Model assumptions.</b> One prepaid order at $3 a unit plus $60 marketing if placed. Retail and clearance prices are $8 and $4.50, with a $0.50 fee per retail sale. At exit 30% of remaining stock clears, rounded down, and the rest recovers $1 a unit. Initial demand of 30, 55 or 80 falls 25% monthly. Delivery takes zero to three months. Demand is hypothetical and independent of pageviews. A worse outcome remains possible.</p>
<p class="small"><a href="{base}#orders">Adjust the limit</a> &nbsp; / &nbsp; <a href="{base}data/orders.csv">2,172 simulations</a> &nbsp; / &nbsp; <a href="{base}docs/order-policy.html">Calculation notes</a> &nbsp; / &nbsp; <a href="https://github.com/tannistha-kala/hype-ledger">Code and tests</a></p>
</section></body></html>"""

if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page()
        page.goto((DIST / "docs" / "finance.html").as_uri())
        page.set_content(report)
        page.evaluate('document.fonts.ready')
        assert page.evaluate('document.fonts.check("bold 36px Archivo")')
        for section in page.locator('section').all():
            assert section.evaluate('(s)=>s.lastElementChild.getBoundingClientRect().bottom<s.querySelector("footer").getBoundingClientRect().top')
        page.pdf(path=str(DIST / 'brief.pdf'),print_background=True,prefer_css_page_size=True)
        browser.close()
