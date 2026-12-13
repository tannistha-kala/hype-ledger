# Hype Ledger

[Open the website](https://tannistha-kala.github.io/hype-ledger/) · [Nintendo case](https://tannistha-kala.github.io/hype-ledger/#case) · [Methods](docs/twins-methodology.md)

How much does a spike in attention tell a buyer about the next order? This independent, AI-assisted student project by Tannistha Kala separates three questions.

* **Attention.** A Python pipeline follows 24 English Wikipedia articles from 2016 through 2025. Historical Twins tests one-month readership forecasts on 278 eligible observations per lookback. With a twelve-month window, the median of three matches scored 20.18% scaled error against 22.20% for carrying forward the last observation. With six months the simpler forecast won.
* **Sales.** Across eight full fiscal years, Switch hardware sell-in and article views changed in opposite directions three times. See [the joined data](dist/data/switch.csv), [Nintendo’s cumulative figures on page 22](https://www.nintendo.co.jp/ir/pdf/2026/261106e.pdf#page=22) and [the calculation](scripts/commercial.py).
* **Profit.** A four-month model tracks inventory, receipts and cash. Try changing delivery time on the same order. Demand is a scenario input. No pageview is converted into a sale.

## Run locally

Use Python 3.12 and Node.js 22 or newer for the browser parity tests. From the repository root run:

~~~sh
python -m unittest discover -s tests -v
python scripts/package_source.py
python -m http.server 8000 --directory dist
~~~

Visit http://localhost:8000. Static hosts can serve dist directly.

## Reproduce the data offline

~~~sh
python scripts/build_archive.py
python scripts/build_metrics.py
python ledger/twins.py
python scripts/robustness.py
python scripts/commercial.py
~~~

Cached Wikimedia responses and receipts live in data/raw. The archive build checks their hashes. To rebuild articles after editing the Markdown, install Pandoc and run python scripts/render_docs.py. Repackage after edits with python scripts/package_source.py.

Read the [source register](docs/evidence.md), [forecast limitations](docs/twins-methodology.md) and [inventory equations](docs/finance.md). Image and font credits and licenses are in dist/media. The selected sample is retrospective. Forecast performance may change on new titles or dates.
