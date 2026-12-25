"""Compare how curled the other fingers must be before a pinch can start."""

import csv

from src import check_data, light_test
from src.gestures import (NO_GESTURE, PINCH_HOLD, PINCH_START, STRAIGHT_FINGER,
                          classify)
from src.smoothing import NEEDED_FRAMES, GestureSmoother

PERSON = "p1"    # p2 is locked test data, so it must not affect the choice
NO_RULE = float("inf")
LIMITS = [NO_RULE, 1.05, 1.00, 0.95, 0.90, 0.85, 0.80]
HARMLESS = {NO_GESTURE, "open_palm"}
PINCHES = {"pinch", "moving pinch"}
NOT_CONTROLS = {"other", "resting hand"}


def name_frames(frames, limit):
    """Return the smoothed names for one clip. None means no hand was found."""
    smoother = GestureSmoother()
    names = []
    for features in frames:
        if smoother.current != "pinch":
            pinch = (PINCH_START, limit)
        else:
            pinch = (PINCH_HOLD, NO_RULE if limit == NO_RULE else STRAIGHT_FINGER)
        raw = classify(features, pinch) if features else NO_GESTURE
        names.append(smoother.update(raw))
    # The smoother needs a few frames before it can give any name.
    return names[NEEDED_FRAMES - 1:]


def load_clips():
    """Return (label, clip name, frames) for p1's clips and light tests."""
    clips = []
    for path in sorted(check_data.DATA_DIR.glob(f"{PERSON}_*.csv")):
        label, frames = check_data.load_clip(path)
        clips.append((label, path.stem.split("_")[1] + " " + path.stem[-6:], frames))

    for path in sorted(light_test.DATA_DIR.glob("*.csv")):
        light, hand, _ = path.stem.split("_")
        steps = {}
        with open(path, newline="", encoding="utf-8") as file:
            for row in csv.DictReader(file):
                features = None
                if row["hand_found"] == "1":
                    features = {name: float(row[name])
                                for name in light_test.MEASUREMENTS}
                steps.setdefault(row["step"], []).append(features)
        clips += [(step, f"{light} {hand}", frames) for step, frames in steps.items()]
    return [clip for clip in clips if len(clip[2]) >= NEEDED_FRAMES]


def print_table(title, clips, wanted):
    """Print the percent of frames whose name is wanted, for each limit."""
    print(f"\n{title}")
    print(f"{'recorded as':<14}{'clip':<14}" + "".join(
        f"{'no rule' if limit == NO_RULE else f'{limit:.2f}':>9}" for limit in LIMITS))
    for label, clip_name, frames in clips:
        line = f"{label:<14}{clip_name:<14}"
        for limit in LIMITS:
            names = name_frames(frames, limit)
            line += f"{100 * sum(map(wanted, names)) / len(names):>8.0f}%"
        print(line)


def main():
    clips = load_clips()
    print_table("Real pinches: percent named pinch (higher is better)",
                [clip for clip in clips if clip[0] in PINCHES],
                lambda name: name == "pinch")
    print_table("Resting and other hands: percent named any control (lower is better)",
                [clip for clip in clips if clip[0] in NOT_CONTROLS],
                lambda name: name not in HARMLESS)


if __name__ == "__main__":
    main()
