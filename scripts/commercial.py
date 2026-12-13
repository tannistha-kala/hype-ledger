"""Align the Switch article with Nintendo fiscal years, using complete years only.

Source: https://www.nintendo.co.jp/ir/pdf/2026/261106e.pdf#page=22
Read 2026-12-13. PDF SHA256 d4f626d18a1626a2d20223807dfbae802254ddc4bbf84eeef1b335c0a46814f0
"""
import csv
import json
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist/data"


def annual():
    panel = json.loads((OUT / "archive.json").read_text())
    switch = next(t for t in panel["topics"] if t["id"] == "switch")
    views = dict(zip(panel["months"], switch["raw"], strict=True))
    with (ROOT / "data/switch_sell_in.csv").open() as source:
        total = {int(y): Decimal(n) for y, n in list(csv.reader(source))[1:]}
    rows = []
    for year in range(2018, 2026):
        months = [f"{year-1+i//12}-{i%12+1:02}" for i in range(3, 15)]
        count = sum(views[m] for m in months)
        units = float(total[year] - total[year-1])
        direction = "Base"
        if rows:
            last = rows[-1]
            sign = (units-last["sell_in_m"]) * (count-last["views"])
            direction = "Opposite" if sign < 0 else "Same" if sign else "Flat"
        rows.append(dict(year=year, views=count, sell_in_m=units, direction=direction))
    return rows


if __name__ == "__main__":
    result = annual()
    (OUT / "switch.json").write_text(json.dumps(result, indent=2))
    with (OUT / "switch.csv").open("w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=result[0])
        writer.writeheader()
        writer.writerows(result)
