"""Replicate the Historical Twins exhibits from the local archive: python ledger/twins.py."""
import argparse
import csv
import json
import math
from dataclasses import dataclass
from pathlib import Path
from statistics import mean, median

ROOT = Path(__file__).resolve().parents[1]
TRAIN_END = "2022-12"
METHODS = ("one", "three", "last", "seasonal")


def month_number(label):
    year, month = map(int, label.split("-"))
    if not 1 <= month <= 12 or label != f"{year:04d}-{month:02d}":
        raise ValueError(f"Invalid month: {label}")
    return year * 12 + month - 1


def validate_panel(months, topics):
    numbers = [month_number(month) for month in months]
    if not numbers or any(b != a + 1 for a, b in zip(numbers, numbers[1:])):
        raise ValueError("Use a continuous monthly calendar.")
    if not topics or len({t["id"] for t in topics}) != len(topics):
        raise ValueError("Expected distinct topic IDs.")
    for topic in topics:
        rates = topic["daily"]
        if len(rates) != len(months) or any(x is not None and (
                type(x) not in (int, float) or not math.isfinite(x) or x < 0) for x in rates):
            raise ValueError(f"Invalid series for {topic['id']}")


def scale(values):
    if not values or None in values:
        return None
    level = sum(values) / len(values)
    if level <= 0:
        return None
    return tuple(v / level for v in values)


def rmse(left, right):
    if not left or len(left) != len(right):
        raise ValueError("Expected nonempty equal-length windows.")
    return math.sqrt(sum((a - b) ** 2 for a, b in zip(left, right)) / len(left))


def change(values):
    return values[-1] / values[0] - 1 if values[0] > 0 else None


def match_record(key, distance, months, start, end, query_start, query_end, peer, target):
    return {"id": key, "distance": distance, "start": months[start], "end": months[end],
            "queryStart": months[query_start], "queryEnd": months[query_end],
            "queryChange": change(target), "peerChange": change(peer)}


def descriptive_matches(months, topics, start):
    end = len(months) - 1
    segments = {t["id"]: t["daily"][start:end + 1] for t in topics}
    shapes = {key: scale(values) for key, values in segments.items()}
    matches = {}
    for key, target in shapes.items():
        if target is None:
            matches[key] = []
            continue
        ranked = sorted((rmse(target, shape), other) for other, shape in shapes.items()
                        if other != key and shape is not None)
        matches[key] = [match_record(other, d, months, start, end, start, end,
                                     segments[other], segments[key]) for d, other in ranked[:3]]
    return matches


@dataclass(frozen=True)
class Donor:
    key: str
    end: int
    shape: tuple
    following_ratio: float


def donor_library(topics, length, latest_observation):
    if length < 1:
        raise ValueError("Window length must be positive.")
    pool = []
    for topic in topics:
        rates = topic["daily"]
        # end < latest_observation guarantees the follow-up also fits the historical library.
        for end in range(length - 1, latest_observation):
            values = rates[end - length + 1:end + 1]
            shape = scale(values)
            following = rates[end + 1]
            if shape is not None and following is not None:
                pool.append(Donor(topic["id"], end, shape, following / mean(values)))
    return pool


def nearest(topic, origin, length, pool):
    if origin < length - 1:
        return []
    sequence = topic["daily"][origin - length + 1:origin + 1]
    query = scale(sequence)
    if query is None:
        return []
    level = mean(sequence)
    best = {}
    for donor in pool:
        if donor.key == topic["id"] or donor.end + 1 > origin:
            continue
        candidate = (rmse(query, donor.shape), donor.end, donor.following_ratio * level)
        # First compare shape, then prefer the earliest of two exactly tied windows.
        if donor.key not in best or candidate < best[donor.key]:
            best[donor.key] = candidate
    return sorted((d, key, end, forecast) for key, (d, end, forecast) in best.items())[:3]


def asof_matches(months, topics):
    length = 6
    series = {t["id"]: t["daily"] for t in topics}
    pool = donor_library(topics, length, len(months) - 1)
    results = {}
    for origin, month in enumerate(months):
        if month < "2017-06" or month[-2:] not in ("06", "12") or origin < length - 1:
            continue
        profiles = {}
        start = origin - length + 1
        for topic in topics:
            target = topic["daily"][start:origin + 1]
            profiles[topic["id"]] = [
                match_record(key, d, months, end - length + 1, end, start, origin,
                             series[key][end - length + 1:end + 1], target)
                for d, key, end, _ in nearest(topic, origin, length, pool)
            ]
        results[month] = profiles
    return results


def backtest(months, topics, length):
    rows = []
    if TRAIN_END in months:
        cutoff = months.index(TRAIN_END)
        pool = donor_library(topics, length, cutoff)
        for origin in range(cutoff, len(months) - 1, 3):
            if origin < max(length - 1, 11):
                continue
            for topic in topics:
                rates = topic["daily"]
                actual, seasonal = rates[origin + 1], rates[origin - 11]
                peers = nearest(topic, origin, length, pool)
                if actual is None or seasonal is None or len(peers) < 3:
                    continue
                rows.append({"id": topic["id"], "origin": months[origin], "target": months[origin + 1],
                             "actual": actual, "level": mean(rates[origin - length + 1:origin + 1]),
                             "one": peers[0][3], "three": median(v[3] for v in peers),
                             "last": rates[origin], "seasonal": seasonal})
    errors = {method: mean(abs(r[method] - r["actual"]) / r["level"] for r in rows)
              if rows else None for method in METHODS}
    return {"n": len(rows), "topics": len({r["id"] for r in rows}), "errors": errors,
            "trainingEnd": TRAIN_END, "firstTarget": rows[0]["target"] if rows else None,
            "lastTarget": rows[-1]["target"] if rows else None, "horizonMonths": 1,
            "originSpacingMonths": 3, "queryMonths": length}, rows


def build(source, output):
    archive = json.loads(source.read_text())
    months, topics = archive["months"], archive["topics"]
    validate_panel(months, topics)
    windows = {s[:4]: s for s in ("2016-01", "2019-01", "2023-01") if s in months}
    if not windows:
        windows = {months[0][:4]: months[0]}
    output.parent.mkdir(parents=True, exist_ok=True)
    stats = {}
    for length in (6, 12):
        stats[str(length)], rows = backtest(months, topics, length)
        with (output.parent / f"backtest-{length}.csv").open("w", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=["id", "origin", "target", "actual", "level", *METHODS])
            writer.writeheader()
            writer.writerows(rows)
    output.write_text(json.dumps({
        "windows": windows,
        "descriptive": {key: descriptive_matches(months, topics, months.index(start))
                        for key, start in windows.items()},
        "asOf": asof_matches(months, topics), "backtest": stats,
        "notes": {"distance": "RMSE between curves divided by their own window means. Smaller values indicate closer shapes.",
                  "asOf": "Each historical donor has an observed next month by the selected date. Each peer is a different topic.",
                  "error": "Average absolute one-month error divided by each target's trailing positive query-window mean.",
                  "series": "Monthly mean English Wikipedia views per day. Forecasts only describe this attention measure."}
    }, separators=(",", ":"), allow_nan=False))
    return stats


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ROOT / "dist/data/archive.json")
    parser.add_argument("--output", type=Path, default=ROOT / "dist/data/twins.json")
    args = parser.parse_args()
    print(json.dumps(build(args.source, args.output), indent=2))
