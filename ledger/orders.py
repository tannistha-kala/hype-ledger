"""Minimax regret under a cash limit and an explicit maximum loss.

Run python -m ledger.orders to regenerate both public data files.
All money fields are integer US cents. Scenarios have no probability weights.
"""
from dataclasses import replace
from pathlib import Path
import csv
import json
from ledger.finance import Terms, simulate

OUT = Path(__file__).resolve().parents[1] / 'dist/data'


def grid():
    base = Terms()
    cap = (base.capital - base.marketing) // base.cost
    cases = []
    for demand in (30, 55, 80):
        for lead in range(4):
            profits = []
            for order in range(cap + 1):
                plan = replace(base, order=order, demand=demand, lead=lead)
                result = simulate(plan)
                if result['shortfall'] or result['transit']:
                    raise ValueError('Plan exceeds cash or time limit')
                profits.append(result['profit'])
            best = max(profits)
            cases.append(dict(demand=demand, lead=lead, best=best,
                              units=profits.index(best), profits=profits))
    return cases


def evaluate(cases):
    """Compare each order against the best cash-feasible order in each case."""
    return [dict(order=q, low=min(p), high=max(p),
                 regret=max(c['best'] - value for c, value in zip(cases, p)))
            for q, p in enumerate(zip(*(case['profits'] for case in cases), strict=True))]


def choose(rows, loss_limit):
    # A zero order qualifies even when the loss budget is zero.
    return min((r for r in rows if r['low'] >= -loss_limit),
               key=lambda r: (r['regret'], r['order']))


def build():
    cases = grid()
    rows = evaluate(cases)
    (OUT / 'orders.json').write_text(json.dumps(dict(cases=cases, rows=rows),
                                                separators=(',', ':')))
    with (OUT / 'orders.csv').open('w', newline='') as file:
        writer = csv.writer(file, lineterminator='\n')
        writer.writerow(['order_units', 'month_one_demand', 'lead_months',
                         'profit_cents', 'best_units', 'best_profit_cents', 'regret_cents'])
        for c in cases:
            for q, value in enumerate(c['profits']):
                writer.writerow([q, c['demand'], c['lead'], value, c['units'],
                                 c['best'], c['best'] - value])


if __name__ == '__main__':
    build()
