"""Compare fist limits: how long does each clip look like a fist without a break?"""

from src.check_data import DATA_DIR, load_clip
from src.gestures import classify, pinch_limit
from src.smoothing import GestureSmoother

PERSON = "p1"    # p2 is locked test data, so it must not affect the choice
LIMITS = [1.05, 1.00, 0.95, 0.90, 0.85, 0.80]
FRAMES_PER_SECOND = 30


def longest_fist(frames, limit):
    """Return the longest unbroken fist in seconds, after smoothing."""
    smoother = GestureSmoother()
    longest = run = 0
    for features in frames:
        name = smoother.update(classify(features, pinch_limit(smoother.current), limit))
        run = run + 1 if name == "fist" else 0
        longest = max(longest, run)
    return longest / FRAMES_PER_SECOND


def main():
    print("Longest unbroken fist in seconds, for each limit (1.0 or more resets)")
    print(f"{'recorded as':<12} {'hand':<6} {'time':<7}"
          + "".join(f"{limit:>7.2f}" for limit in LIMITS))
    for path in sorted(DATA_DIR.glob(f"{PERSON}_*.csv")):
        label, frames = load_clip(path)
        results = [longest_fist(frames, limit) for limit in LIMITS]
        # Always show real fists. Show other clips only if they look like one.
        if label == "fist" or max(results) > 0:
            print(f"{label:<12} {path.stem.split('_')[1]:<6} {path.stem[-6:]:<7}"
                  + "".join(f"{result:>7.1f}" for result in results))


if __name__ == "__main__":
    main()
