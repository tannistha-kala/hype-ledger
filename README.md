# Hype Ledger

**[Open Hype Ledger](https://tannistha-kala.github.io/hype-ledger/) · [Read the two-page brief](https://tannistha-kala.github.io/hype-ledger/brief.pdf) · [Test an order](https://tannistha-kala.github.io/hype-ledger/#orders)**

How much stock should a retailer commit to a craze when the shipment could arrive after the peak?

This independent, AI-assisted research project by Tannistha Kala combines a decade of English Wikipedia data, a commercial case study and a four-month inventory model. Each answers a different part of the buying decision.

## Three findings worth checking

* **A forecast can lose to a simple rule.** A twelve-month matching model beat the last reading on the original 24 titles. With 50 titles across five collections and 589 eligible forecasts, the simpler rule won with 22.37% scaled error against 23.49% for the model. [Compare the two samples](docs/twins-learning.md). [Inspect the backtest](docs/twins-methodology.md).
* **Attention and sales diverged.** From FY2018 to FY2020, Nintendo Switch pageviews fell 25.9% while annual hardware sell-in rose roughly 39.7%. The two measures moved in opposite directions in three of seven annual comparisons. [Check the fiscal years](dist/data/switch.csv) against [Nintendo’s cumulative figures on page 22](https://www.nintendo.co.jp/ir/pdf/2026/261106e.pdf#page=22).
* **The loss budget changes the order.** On hypothetical terms, a $600 shop that can tolerate a $100 loss selects 96 units. Accepting up to $154 allows 146. The model evaluates 181 quantities across twelve cases using a minimax regret rule. [Reconcile the cash by hand](https://tannistha-kala.github.io/hype-ledger/docs/order-policy.html).

## Research design

~~~mermaid
flowchart LR
    A[Wikimedia responses] --> B[Checked monthly panel]
    B --> C[Retention and historical matches]
    B --> D[April to March totals]
    E[Nintendo fiscal disclosures] --> F[Commercial comparison]
    D --> F
    G[Hypothetical retail terms] --> H[Cash and inventory ledger]
    H --> I[Order policy under loss limits]
    C --> J[Static research site]
    F --> J
    I --> J
~~~

The sample is retrospective. Wikipedia counts visits, including repeat views. It cannot identify buyers. Nintendo sell-in includes sales to partners who may still hold stock. No pageview feeds the shop demand assumption. There are no probability estimates or claims of realised commercial returns.

[Data dictionary](https://tannistha-kala.github.io/hype-ledger/docs/dictionary.html) · [Sources](https://tannistha-kala.github.io/hype-ledger/docs/evidence.html) · [Research report](https://tannistha-kala.github.io/hype-ledger/docs/research-report.html) · [Financial equations](docs/finance.md) · [Release notes](PROJECT_LOG.md)

## Run and test

The calculation pipeline uses the Python standard library. Tests also use Node.js to compare JavaScript and Python. From the repository root run the following commands with Python 3.12 and Node.js 22 or newer.

~~~sh
python -m unittest discover -s tests -v
python -m http.server 8000 --directory dist
~~~

Open http://localhost:8000. The tests include all 2,172 case profits, every selectable loss limit and full ledger checks. The static website ships with the computed data, local fonts and illustrations. See dist/media for asset attribution and licenses.

## Reproduce the calculations offline

~~~sh
python scripts/build_archive.py
python scripts/build_metrics.py
python ledger/twins.py
python scripts/robustness.py
python scripts/commercial.py
python -m ledger.orders
~~~

The archive checks hashes against acquisition receipts in data/raw. To refresh the source responses, first read scripts/acquire.py and keep the current snapshot separate from any new data vintage.

## Optional publication checks

* Run `python scripts/render_docs.py` with Pandoc installed to rebuild articles from Markdown.
* Use Python Playwright 1.62.0 with Chromium for `python scripts/check_site.py` and `python scripts/brief.py`. Set CHROMIUM to the browser executable path if needed. The former checks navigation and the main interactions at fourteen viewport widths. The latter regenerates the PDF, whose prose and tables should be reviewed if the inputs change.
* GitHub Pages serves the root of the gh-pages branch. The published tree matches dist on main. After review, publish the contents of dist to that branch. The data acquisition scripts and raw cache stay on main.
