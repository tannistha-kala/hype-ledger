# One order, twelve possible outcomes

A small retailer has $600. A supplier charges $3 per unit and marketing costs $60 if the shop places an order. That leaves room for 180 units. Including the option to pass, the buyer can choose among 181 quantities.

## Which risk matters?

Two things can go wrong. Unsold stock can lose money. A timid order can sell out so early that the shop misses an unusually strong month. A **loss limit** controls the first risk. **Regret** measures the second, as well as the cost of buying too much.

For each combination of initial demand (30, 55 or 80 units) and delivery delay (zero through three months), Python runs the [cash ledger](finance.md) for every order size. The 12 cases are deliberately chosen stress tests with no assigned odds. Revenue excludes unmet demand. There are no backorders.

1. Calculate the best cash-feasible profit in each case, as if the shop knew what was coming.
2. Subtract the profit of each order from that benchmark in the same case. This difference is regret, measured in dollars.
3. Exclude orders that lose more than the buyer allows in any of the twelve cases.
4. Compare the largest regret of each surviving order. Pick the smallest of those values. If two quantities tie, use the lower one.

The benchmark has the same $600 budget. It can choose a different quantity for each known outcome, while the real decision must work across all twelve. A loss limit is a scenario constraint, never a guarantee about untested outcomes.

## Why the answer changes

| Allowed loss | Units selected | Upfront cash | Worst loss | Best profit | Largest regret |
|---:|---:|---:|---:|---:|---:|
| $0 | 0 | $0 | $0 | $0 | $750 |
| $50 | 52 | $216 | $50 | $174 | $576 |
| $100 | 96 | $348 | $99 | $372 | $378 |
| $150 | 142 | $486 | $149 | $579 | $171 |
| No ceiling | 146 | $498 | $154 | $597 | $154 |

The default $100 ceiling is a teaching example. Raising it to $154 admits the least-regret order, 146 units. Further increases leave that choice unchanged.

## Check the $99 loss by hand

Assume demand begins at 30 units and declines 25% each month. The exact monthly path, rounded down after compounding, is 30, 22, 16 and 12. A three-month wait leaves only the final 12 customers. Of the 84 remaining units, 25 sell at clearance and 59 go to a bulk buyer.

| Cash item | Calculation | Amount |
|---|---|---:|
| Regular receipts | 12 × $8 | $96.00 |
| Clearance receipts | 25 × $4.50 | $112.50 |
| Bulk recovery | 59 × $1 | $59.00 |
| Less retail fees | 37 × $0.50 | $18.50 |
| Less purchase and marketing costs | 96 × $3 + $60 | $348.00 |
| Operating loss | Total | **$99.00** |

Opening cash of $600 falls to $252, then closes at $501. Buying 100 units would lose $104 in the same case. With immediate delivery and demand starting at 80 units, buying 180 earns $750, compared with $372 for 96 units. The $378 gap is the selected order’s largest regret.

## Reproduce the decision

Run `python -m ledger.orders` from the repository root. The [result file](../data/orders.csv) contains 2,172 rows, one per order, starting demand and delay. Money columns use cents. In a spreadsheet, group by order, take the minimum profit and maximum regret, then filter and sort using the rules above.

Changing the first-month demand cases in `ledger/orders.py` changes the set of futures. Other changes worth testing include the clearance share and fee in `ledger/finance.py`. Update the corresponding browser defaults, labels and tests when changing the published assumptions.

The [interactive model](../index.html#orders) uses fixed prices and a single prepaid order. The [simulator](../index.html#lab) permits a second purchase and different terms. Its edits apply only to the simulator.
