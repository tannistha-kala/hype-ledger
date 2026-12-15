# Historical Twins, with a pencil and a tiny example

Imagine one article gets 10 and then 20 pageviews per day on average. Another gets 50 and then 100. Five times as many views, exactly the same doubling. Divide each curve by its own mean, 15 for the first and 75 for the second. Both become roughly 0.667 and 1.333. Their distance is zero. That tells you something about how readership changed. It says nothing about how much either business made.

What if a third article stayed flat at 20? Its scaled values are 1 and 1. The first article sits about 0.333 below the flat line in month one and 0.333 above it in month two. Squaring stops them cancelling, averaging gives each month equal weight, and taking the square root returns the answer to relative-level units. The distance is 0.333. It isn’t a 33% chance of anything.

At a terminal in the project folder, start `python` or, on Windows, `py -3.12`. Try these lines.

```python
from ledger.twins import scale, rmse
print(scale([10, 20]))
print(rmse(scale([10, 20]), scale([50, 100])))  # 0.0
print(round(rmse(scale([10, 20]), scale([20, 20])), 3))  # 0.333
print(scale([10, None]))  # cannot tell what happened that month
print(scale([0, 0]))      # cannot divide by a zero mean
```

## What happened next?

Say the historical example went 10 → 20 → 30. Its first two months averaged 15. The next month was twice that level. Your target, so far, went 20 → 40. It averaged 30. Transferring the same multiplier gives a next-month prediction of 60. The example uses two months for easy arithmetic; actual as-of matches use six. When three different matched topics imply 36, 48 and 180, the three-peer prediction is the middle value, 48.

You can only use that historical donor if the follow-up was already known by your cutoff. Otherwise you have just tipped off the buyer about something nobody could have known then. For a retrospective comparison you can use the full history, provided you label it as a different question.

A model predicts 70 when the eventual observation is 50, and the target's average before the prediction was 100. Its error on this case is 20 ÷ 100 = 0.20. That is a miss equal to one fifth of recently observed readership. The test compares every eligible case with carrying the last number forward and reusing the value from the same month a year earlier.

## Rebuild and check your own example

From the repository root run `python ledger/twins.py`. Then enter Python and paste this:

```python
import csv
from pathlib import Path

with Path("dist/data/backtest-6.csv").open() as f:
    rows = list(csv.DictReader(f))
row = rows[0]
for method in ("one", "three", "last", "seasonal"):
    score = abs(float(row[method]) - float(row["actual"])) / float(row["level"])
    print(row["id"], row["target"], method, round(score, 4))
```

Look up a case where the three donors lose to carrying forward the previous reading. Find another where they win. Is there an explanation in the data or would you need a dated news story? If you want to try a different distance function, change `rmse()` in a project copy. Write down the expected ranking for a toy example first, run the tests, and rebuild under the same evaluation dates. A forecast that looks plausible can still lose to simply guessing last month’s number.

## Results from the archived cohort

For June 2018, the closest as-of match to the fidget-spinner article was Pokémon Go in the second half of 2017. Over their respective six months, daily views fell by about 56.8% for fidget spinners and 49.6% for Pokémon Go. Their scaled RMSE was 0.056. Moving the spinner cutoff back to June 2017 leaves too few observed months for a match.

| Query window | Eligible cases | One donor | Median of three | Last month | Same month last year |
| --- | ---: | ---: | ---: | ---: | ---: |
| Six months | 589 | 27.07% | 23.02% | **21.62%** | 41.29% |
| Twelve months | 589 | 27.39% | 23.49% | **22.37%** | 37.17% |

Each row contains 589 eligible one-month forecasts across 50 topics, with target months from January 2023 to October 2025. Read across a row, because the error denominator changes when you change the window. Carrying forward the last observation had the smallest mean error in each row. This ranking held when we omitted the errors for any single title, keeping all forecasts fixed.

Using six months of history for the spinner in January 2023, three peers predicted about **515 daily views** and the archive recorded **533**. Carrying December forward predicted **472**. In April, the three peers predicted **759**, March carried forward predicted **689**, and the article recorded **525**. A historical match can improve one call and worsen the next.

## What changed when the archive grew?

A larger archive changes two things. There are more histories to match against and more titles on which to test the forecasts. To separate them, keep the original targets fixed first. Then score the additional titles on their own.

| History | Targets | Cases | Three matches from 24 | Three matches from 50 | Last month |
| --- | --- | ---: | ---: | ---: | ---: |
| Six months | Original 24 | 278 | 21.97% | 22.41% | 21.52% |
| Six months | Added 26 | 311 | Outside original sample | 23.57% | 21.72% |
| Twelve months | Original 24 | 278 | 20.18% | 20.75% | 22.20% |
| Twelve months | Added 26 | 311 | Outside original sample | 25.93% | 22.52% |

With twelve months of inputs, adding more candidate histories made the model a little worse on the same cases. It still won on the original 24. The reversal came when the new titles entered the test. A fresh sample would be needed to tell whether the result holds more broadly.

Download the paired [six-month forecasts](../data/paired-6.csv) and [twelve-month forecasts](../data/paired-12.csv). The original study made no forecasts for the additional titles.
