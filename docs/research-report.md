# What can a buyer learn from a spike in attention?

*Hype Ledger research note · English Wikipedia · January 2016 through December 2025*

In May 2017, an English Wikipedia article about fidget spinners received 2.31 million views. By July, its daily reading rate had fallen to about 37% of May's. A buyer might have read that decline as a reason to stop ordering. Retail evidence complicates the decision. NPD later placed the sales peak for the wider family of fidget toys at the end of June. A shop's margins depended on who actually bought one, the price they paid and whether stock arrived in time. A pageview answers none of those questions by itself. [Pageview observations](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Fidget_spinner/monthly/20170401/20170831) · [NPD year-end review](https://www.prweb.com/releases/toy_sales_globally_and_in_the_u_s_both_grow_by_1_percent_in_2017_reports_the_npd_group/prweb15132897.htm)

## Cohort and measurements

The archive follows 50 deliberately selected titles, ten each in toys, kitchen products, digital culture, fashion and footwear, and social apps. The apps provide examples of attention cycles outside physical retail. Of 6,000 possible title-months, the API returned 5,617 raw observations. It continued returning data for the Air fryer title after its May 2023 merge, so 32 values from the transition month onward are preserved in the raw column and excluded from the comparable series. This leaves **5,585 comparable measurements** and 37 titles with complete ten-year histories. Each topic counts once in the summary. The archive captures repeat requests to English Wikipedia worldwide. It cannot identify individual shoppers or their location. [Cohort](../data/topics.csv) · [Source policy](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/concepts/page-views.html)

The observed peak is the month with the most views per calendar day, over all available comparable months. Retention is the mean of monthly daily rates in months four, five and six after the observed peak, divided by the peak rate. Median retention was **40.4% across 48 eligible articles**. The dataset ends too soon for a full follow-up on Matcha or Rainbow Loom. For GoPro and Dalgona coffee, the maximum falls in the first comparable month, so the earlier rise is outside the data.

| Collection | Eligible titles | Median retention |
| --- | ---: | ---: |
| Digital culture | 10 | 44.9% |
| Kitchen shelf | 9 | 42.3% |
| Fashion & footwear | 10 | 39.5% |
| Social apps | 10 | 36.2% |
| Toy cupboard | 9 | 29.3% |

Even within toys, the range runs from 7.8% for Fidget spinner to 69.7% for Rubik’s Cube. The median describes these particular articles. A toy buyer would need much more evidence to apply it to a new launch.

## Three commercial cases

| Article | Peak monthly rate | Retention four to six months later | Separately documented outcome |
| --- | --- | ---: | --- |
| Fidget spinner | May 2017, 74,614 views/day | 7.8% | NPD placed the wider fidget-toy sales high at the end of June in its tracked markets. |
| Nintendo Switch | March 2017, 26,979 views/day | 28.5% | Nintendo shipped 2.74m consoles worldwide through March 2017 and reported global hardware sales of 15.05m units in the following fiscal year. |
| Air fryer | November 2018, 4,445 views/day | 43.7% | NPD recorded 25.6m U.S. unit purchases from January 2020 through December 2021. |

**What the spinner buyer knew.** By 5 June 2017, May's measurement window had closed. An Ohio wholesaler had publicly described a delayed reorder, while a Michigan retailer had described stockouts. These anecdotes indicate both demand and supply risk. They do not determine a new store's order size. The subsequent drop in readership and NPD's later category review belong on the reveal side of the decision. [Dated contemporary reporting and later releases](evidence.md)

**What the console launch tells us.** Nintendo Switch readership dipped below half its March 2017 daily rate in April and stayed below half in May. Nintendo's subsequent fiscal-year total documents a substantial flow of hardware sales after that attention spike. For a retailer considering accessories, the missing link is how many local Switch owners buy a case, at what price and when. [Nintendo launch briefing](https://www.nintendo.co.jp/ir/pdf/2017/170428_2e.pdf) · [Fiscal-year unit sales](https://www.nintendo.co.jp/ir/pdf/2018/180426e.pdf)

**Why the appliance curve ends.** November 2018 attracted 133,362 views in 30 days. December drew 136,999 in 31 days. November's daily rate was marginally higher. NPD's 25.6m U.S. sales total covered a different, later 24-month interval and cannot identify its busiest month. After the article merged into Convection oven on 5 May 2023, the old page title measured a different entry point. Calling that drop a collapse in sales would be a false commercial finding. [NPD release](https://www.prweb.com/releases/over-25-million-air-fryers-sold-the-last-two-years-making-it-a-must-have-kitchen-appliance-850781321.html) · [Article history](https://en.wikipedia.org/w/index.php?title=Air_fryer&action=history&year=2023&month=5)

## Sensitivity to two choices

**How long is a month?** Using raw monthly counts instead of per-day rates changes the peak date for four of the 50 articles. Air fryer and AirPods move from November to December, Google Glass moves from February to March and WhatsApp moves from April 2024 to August 2022. The remaining 46 peak in the same month.

**When does the clock start?** Moving the start from January 2016 to January 2019 changes the observed peak for 20 titles. Pokémon Go, Instagram and Fidget spinner have the three highest peak daily rates in the full window. In the shorter window the three are Instagram, Barbie and TikTok. Fidget spinner's highest remaining rate is 3,965 views per day in January 2024, just 5.3% of its 2017 high.

## Do more examples help predict attention?

For the original 24 titles, matching a year of readership to three other histories beat repeating the latest reading. The advantage held when the model could choose matches from 50 titles on the same 278 forecasts. Its scaled error was 20.75% against 22.20% for the simple rule.

For the 26 additions, the model missed by 25.93% on average against 22.52% for the simple rule across 311 forecasts. Combining the two groups reversed the ranking. The simpler rule won across 589 forecasts with both six and twelve months of history. See the [paired results](twins-learning.md) and [evaluation design](twins-methodology.md).

## What the result can support

The archive's best use is to expose a decision's dependence on timing. A buyer can ask what happens to cash if the stock arrives a month later or if only half the units sell at the original price. A numerical answer requires explicit cost and customer-demand assumptions. These three sales records provide specific commercial context. They cannot estimate a stable conversion from Wikipedia readership to product demand.

The selection favours recognizable products with English-language articles. Products that never earned an article, quiet commercial failures and phenomena known mainly under local-language names are underrepresented. Some articles cover whole product families. Others cover a company or a single device. Cases were selected with hindsight. These figures describe the 50 chosen titles and supply no estimate of how often a new viral product will succeed.

To reproduce the source checks, run the acquisition and build commands in the repository. The download receipts retain the observations and their original URLs. The six daily reconciliation checks compare individual days with the matching monthly responses in the same underlying Wikimedia system. [Raw API cache](../data/raw.zip) · [Offline data builder](../data/build_archive.txt)

### Rerun the sensitivity checks

From the repository root, run `python scripts/build_archive.py` followed by this Python example. Only months eligible for comparison enter either peak calculation.

```python
import json
from statistics import mean, median

with open("dist/data/archive.json") as archive_file:
    archive = json.load(archive_file)
months = archive["months"]
retentions = []
count_date_changes = 0
window_date_changes = 0
for topic in archive["topics"]:
    rate = topic["daily"]
    eligible = [i for i, value in enumerate(rate) if value is not None]
    rate_peak = max(eligible, key=lambda i: rate[i])
    count_peak = max(eligible, key=lambda i: topic["raw"][i])
    later = [i for i in eligible if months[i] >= "2019-01"]
    later_peak = max(later, key=lambda i: rate[i])
    count_date_changes += count_peak != rate_peak
    window_date_changes += later_peak != rate_peak
    follow_up = rate[rate_peak + 4:rate_peak + 7]
    if len(follow_up) == 3 and all(v is not None for v in follow_up):
        retentions.append(mean(follow_up) / rate[rate_peak])
print(count_date_changes, window_date_changes, len(retentions), median(retentions))
# 3, 13, 22, 0.38853
```
