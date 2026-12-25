"""Compare the saved light tests: bright against dim."""

import csv

from src.light_test import DATA_DIR, STEPS

LIGHTS = ["bright", "dim"]
# Names that count as correct when they differ from the step's own name.
# A resting hand may read as open_palm, because that only lets go.
CORRECT_NAMES = {
    "moving pinch": {"pinch"},
    "resting hand": {"none", "open_palm"},
}


def summarise(rows):
    """Return the results for all frames of one step in one run."""
    step = rows[0]["step"]
    good = CORRECT_NAMES.get(step, {step})
    correct = sum(row["hand_found"] == "1" and row["name"] in good for row in rows)
    found = sum(row["hand_found"] == "1" for row in rows)
    seconds = float(rows[-1]["seconds"]) - float(rows[0]["seconds"])
    return {
        "correct": 100 * correct / len(rows),
        "found": 100 * found / len(rows),
        "fps": (len(rows) - 1) / seconds if seconds > 0 else 0,
        "brightness": sum(float(row["brightness"]) for row in rows) / len(rows),
    }


def average(results, name):
    return sum(result[name] for result in results) / len(results)


def make_cell(results):
    """Return one light's part of a table line."""
    if not results:
        return f"{'no data':>24}"
    return (f"{average(results, 'correct'):>9.0f}%"
            f"{average(results, 'found'):>7.0f}%"
            f"{average(results, 'fps'):>6.1f}")


def main():
    results = {}    # (light, hand, step) -> one result per run
    for path in sorted(DATA_DIR.glob("*.csv")):
        light, hand, _ = path.stem.split("_")
        with open(path, newline="", encoding="utf-8") as file:
            rows = list(csv.DictReader(file))
        for step in STEPS:
            step_rows = [row for row in rows if row["step"] == step]
            if step_rows:
                results.setdefault((light, hand, step), []).append(summarise(step_rows))
    if not results:
        print(f"No light tests found in {DATA_DIR}")
        return

    print(f"{'':<20}" + "".join(f"{light:>24}" for light in LIGHTS))
    print(f"{'gesture':<14}{'hand':<6}" + f"{'correct':>10}{'found':>8}{'FPS':>6}" * 2)
    for step in STEPS:
        for hand in ("right", "left"):
            cells = [make_cell(results.get((light, hand, step))) for light in LIGHTS]
            print(f"{step:<14}{hand:<6}" + "".join(cells))

    for light in LIGHTS:
        everything = [result for key, values in results.items()
                      if key[0] == light for result in values]
        if everything:
            print(f"{light}: correct {average(everything, 'correct'):.1f}%, "
                  f"found {average(everything, 'found'):.1f}%, "
                  f"FPS {average(everything, 'fps'):.1f}, "
                  f"brightness {average(everything, 'brightness'):.0f} of 255")


if __name__ == "__main__":
    main()
