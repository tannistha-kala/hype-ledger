# Data dictionary

Each download has its own unit of observation. Blank readership cells represent unavailable or excluded data. They carry no assumption about how much interest a product received that month.

## Article records

[Monthly panel](../data/monthly.csv) has 6,000 rows, one for every pairing of a selected article and a calendar month from January 2016 through December 2025.

| Field | Meaning |
|---|---|
| id | Stable project key, also used in the [topic list](../data/topics.csv) |
| article | English Wikipedia title used in the API call |
| month | Calendar month, YYYY-MM, UTC |
| raw_views | Wikimedia’s returned user pageviews across access channels, worldwide |
| views_per_day | Monthly count divided by the calendar days in that month, when eligible |
| status | 5,585 comparable, 383 unobserved and 32 excluded_after_merge |

The Air fryer article merged in May 2023. All 32 subsequent monthly slots including May retain the returned raw values but exclude the daily rate. Months in which a new article first appeared can be partial. [Source URLs and checksums](../data/sources.json) document the extract.

## Readership forecasts

The [six-month](../data/backtest-6.csv) and [twelve-month](../data/backtest-12.csv) files each contain 589 eligible one-month forecasts. All level and forecast columns measure average daily pageviews.

| Field | Meaning |
|---|---|
| id, origin, target | Article key, last month visible to the model and following month |
| actual | Target month’s observed rate |
| level | Mean daily rate across the input months, with equal weight per month |
| one, three | Forecast from the closest historical match and the median forecast from three matches |
| last, seasonal | Rate in the origin month and rate twelve months before the target |

For each row, divide the absolute difference between the forecast and actual by level. Average these ratios to obtain the reported error. The two input windows have different denominators.

## Original and expanded samples

The paired files for [six months](../data/paired-6.csv) and [twelve months](../data/paired-12.csv) hold the same 278 title and target-month pairs from the original sample. The columns peers24 and peers50 give the median of the three closest matches from each pool of titles. The target article cannot match itself. Actual, level and last stay fixed. The [comparison summary](../data/cohorts.json) reports the scaled errors on the paired sample and separately on 311 additional cases per window.

## Nintendo Switch

The [annual comparison](../data/switch.csv) uses eight fiscal years. The year field names the March year-end. Views sum the preceding April through that March. Sell_in_m represents the difference in rounded cumulative worldwide hardware sell-in, in millions of units. Direction compares the signs of the two annual changes. The first year establishes a base.

## Inventory policy

[Order outcomes](../data/orders.csv) has one row for each of the 181 quantities in each of 12 hypothetical cases. Money fields ending in _cents use integer US cents.

| Field | Meaning |
|---|---|
| order_units | Quantity paid for in month one, from 0 to 180 |
| month_one_demand | Starting demand in units, set to 30, 55 or 80 |
| lead_months | Months from payment to delivery, from 0 to 3 |
| profit_cents | Four-month operating profit after fees, cost of sales and marketing |
| best_units, best_profit_cents | Smallest quantity maximising profit in this case and the resulting profit |
| regret_cents | Best profit in this case less the profit from this row’s order |

See the [worked example](order-policy.md) for the decision rule and a complete cash reconciliation.
