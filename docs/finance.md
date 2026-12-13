# Follow one order through the shop

The shop has four selling months. You pay the supplier when an order is placed. An order with zero lead time arrives before that month’s sales. A two-month lead means the first order arrives in month three. Each month’s unfilled demand expires. Both the demand and the decline rate are your assumptions.

## A worked example

Start with $600. Order 100 units at $3 each and spend $60 on marketing. That leaves $240 before the first sale. Demand starts at 55 units and falls by 25% per month. Multiply 55 by 0.75 raised to the number of months elapsed, and round down. This gives 55, 41, 30 and 23.

| Month | Units sold at $8 | Stock left | Closing cash |
|---|---:|---:|---:|
| 1 | 55 | 45 | $652.50 |
| 2 | 41 | 4 | $960.00 |
| 3 | 4 | 0 | $990.00 |
| 4 | 0 | 0 | $990.00 |

Every retail sale incurs a $0.50 fee. Revenue is $800. Subtract $300 of inventory cost for $500 gross profit, then $50 of fees for $450 contribution. After the campaign, operating profit is $390. Cash rises by the same amount because no paid inventory remains.

## Now delay delivery

Change supplier lead time to two months. Demand in the first two months goes unfilled. The shop sells 53 units at full price, 14 more at $4.50 clearance and 33 to a bulk buyer for $1 each. Revenue is $520 and selling fees are $33.50. Deduct $300 of product cost and the $60 campaign to get $126.50 operating profit. Every amount belongs to a fictional scenario.

## Why cash can differ from profit

A second order that has yet to arrive at the end of month four is paid for and recorded as inventory at cost. Its value stays out of cost of sales. With no opening inventory, cash change plus closing inventory equals operating profit. If cash goes negative, the additional funding requirement shows the largest shortfall, including the moment before receipts arrive. Interest, tax, rent, returns, storage and owner pay are outside this model.

## Break-even and sensitivity

The model tries every possible full-price unit count from zero through delivered stock. It splits leftovers into markdown sales and bulk recovery, rounds fractional clearance units down, and charges a fee on regular and markdown sales. The first count that covers costs is the volume threshold. Available demand may prevent reaching it.

The price threshold holds quantities fixed. For the default 100 regular sales, $410 of product, campaign and selling costs requires $4.10 per unit. A lower price may also require a lower clearance price to satisfy the form. The demand table changes only initial demand and gives each case equal visibility without assigning probabilities.

## Try it in Python

```python
from ledger.finance import Terms, simulate, break_even_units
terms = Terms(lead=2)
result = simulate(terms)
print(result['profit'] / 100)
print(break_even_units(terms))
assert result['profit'] == result['cash_flow'] + result['ending_inventory']
```

The Python model uses cents to keep money exact. Compare its result with the web form, then change one assumption at a time.
