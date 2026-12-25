"""Show which names were given in the light test steps that were not perfect."""

import csv
from collections import Counter
from itertools import groupby
from statistics import median

from src.light_report import summarise
from src.light_test import DATA_DIR, MEASUREMENTS, STEPS


def name_times(rows):
    """Return {name: (percent of frames, longest unbroken time in seconds)}."""
    longest = {}
    for name, group in groupby(rows, key=lambda row: row["name"]):
        group = list(group)
        seconds = float(group[-1]["seconds"]) - float(group[0]["seconds"])
        longest[name] = max(longest.get(name, 0), seconds)
    counts = Counter(row["name"] for row in rows)
    return {name: (100 * count / len(rows), longest[name])
            for name, count in counts.most_common()}


def middle_values(rows, name):
    """Return the middle value of each measurement while this name was given."""
    values = ""
    for column in MEASUREMENTS:
        numbers = [float(row[column]) for row in rows
                   if row["name"] == name and row[column]]
        values += f"{median(numbers):>8.2f}" if numbers else f"{'-':>8}"
    return values


def main():
    paths = sorted(DATA_DIR.glob("*.csv"))
    if not paths:
        print(f"No light tests found in {DATA_DIR}")
        return

    for path in paths:
        with open(path, newline="", encoding="utf-8") as file:
            all_rows = list(csv.DictReader(file))
        print(f"\n{path.stem}")
        for step in STEPS:
            rows = [row for row in all_rows if row["step"] == step]
            if not rows:
                continue
            result = summarise(rows)
            if result["correct"] == 100:
                continue
            print(f"  {step}: correct {result['correct']:.0f}%, "
                  f"FPS {result['fps']:.1f}, brightness {result['brightness']:.0f}")
            print(f"    {'name':<11}{'frames':>7}{'longest':>9}"
                  + "".join(f"{column:>8}" for column in MEASUREMENTS))
            for name, (percent, seconds) in name_times(rows).items():
                print(f"    {name:<11}{percent:>6.0f}%{seconds:>7.1f} s"
                      + middle_values(rows, name))


if __name__ == "__main__":
    main()
