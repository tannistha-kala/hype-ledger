# Historical Twins methods

The input is a monthly series of mean daily English Wikipedia article pageviews. The archive retains monthly counts separately. An eligible window has all observations present and a positive mean. A recorded zero is valid within such a window. The code validates the continuous monthly calendar and checks topic identities, non-negative rates and lengths.

## What the distance measures

For a length-L window, divide each observation by the mean of that window. Calculate the square root of the average squared difference between corresponding scaled values in the two windows. Every calendar month receives the same weight. A smaller distance means that the two paths had more similar relative levels at the same positions. Distance carries no probability interpretation. It ignores scale, penalises large deviations and remains sensitive to timing.

**Full-period comparisons** use the same complete calendar interval for both topics. Available starts are January 2016, 2019 and 2023, all ending at the archive boundary. An incomplete subject receives an empty result. These comparisons can use years of future observations relative to any earlier decision.

**As-of comparisons** use the six-month query ending at a June or December cutoff. A historical donor supplies a complete six-month run plus an observed following month, all available by that cutoff. Only the six months enter distance ranking. The target cannot donate to itself. Keep the best run per other topic and the three closest distinct topics overall. Equal distances within one topic resolve to the earliest matching window. Each match identifies both date ranges, both endpoint changes and the distance. A zero starting level leaves endpoint percentage change undefined.

**Alternative methods considered.** Feature vectors could rank growth, retention and volatility but require weights and rules for unavailable features. A pair of runs can grow by exactly the same amount with wildly different intervening months. Cosine measures direction in vector space; scaled RMSE instead gives the typical gap in relative-level units. Dynamic time warping permits shifting an event in time, even when a month of supplier delay matters. Clustering introduces choices about the number and interpretation of groups. These are design assessments. Empirical comparisons in this release cover aligned-distance methods and the two controls below.

## Chronological check

1. Freeze the donor library at December 2022. Both the donor history and the next-month outcome must fit inside the library.
2. Forecast the next month from the December 2022 origin and then every third month. Query observations can update with time. The donor library stays frozen.
3. Multiply the target’s own trailing mean by the donor's subsequent observation divided by its window mean. The single-donor prediction uses the closest match. The three-donor prediction uses the median of three different topics’ implied predictions.
4. Evaluate the same cases against carrying forward the last month and using the observed value 12 months before the target. Exclude cases without a complete query, actual, seasonal comparator or three eligible peers.
5. Compute absolute miss divided by the query-window mean, then average across eligible topic-origin cases. Report six- and twelve-month versions separately. Their denominators differ between rows. Compare methods **within each row**. The case-level CSVs include unscaled forecasts, actuals and denominators so the calculation can be inspected.

The cohort was chosen retrospectively. Source records were retrieved later and may include revisions. Repeated forecasts for one topic are correlated. This tests attention one month ahead in eligible windows, and gives no direct measurement of future sales. Comparing multiple window lengths on the same holdout is exploratory. A fresh period is needed to confirm any apparent advantage.

## Expanding the sample

Run the 24-title backtest again using only the IDs in data/core24.txt. Pair each result with its 50-title equivalent by title and target month. Check that both runs agree on the actual, window mean and last reading. Calculate the two errors over those identical targets and separately score the added titles under the expanded model. The cutoff and forecast dates stay fixed. Since the original results were known before expansion, this is an exploratory comparison.

## Reproduce

Run `python ledger/twins.py` after building `dist/data/archive.json`. It writes `dist/data/twins.json` and `dist/data/backtest-6.csv` and `backtest-12.csv`. Run `python scripts/robustness.py` to regenerate the paired forecasts, sensitivity checks and summary data for the site. The optional `--source` and `--output` arguments support rerunning on independent files. The script uses the Python standard library only. Run `python -m unittest discover -s tests -p test_twins.py -v` for the targeted regression checks.
