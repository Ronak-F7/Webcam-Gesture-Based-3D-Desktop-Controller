"""Name a hand gesture from its finger and pinch measurements."""

# Chosen from clips of one person (p1), both hands, in bright light.
STRAIGHT_FINGER = 1.05   # curled fingers reached 0.93, straight ones started at 1.17
FIST_FINGER = 0.80       # a resting hand looked like a fist for 1.2 s at 0.85, 0 s at 0.80
PINCH_START = 0.25       # relaxed hands were named pinch at 0.30, but not at 0.25
PINCH_HOLD = 0.45        # other straight-index gestures started at 0.68
PINCH_CURLED = 0.95      # to start a pinch, the other three fingers must be below this

NO_GESTURE = "none"

# Which fingers are straight: (index, middle, ring, little)
PATTERNS = {
    (True, False, False, False): "pointing",
    (True, True, False, False): "peace",
    (True, True, True, True): "open_palm",
}


def pinch_limit(current):
    """Return (largest gap, straightest other finger) allowed for a pinch.

    Be strict about starting a pinch, but relaxed about keeping one.
    """
    if current == "pinch":
        return PINCH_HOLD, STRAIGHT_FINGER
    return PINCH_START, PINCH_CURLED


def classify(features, pinch=(PINCH_START, PINCH_CURLED), fist_limit=FIST_FINGER):
    """Return the gesture name for one hand, or "none" if nothing matches."""
    ratios = [features[name] for name in ("index", "middle", "ring", "little")]
    fingers = tuple(ratio > STRAIGHT_FINGER for ratio in ratios)
    index_straight = fingers[0]
    largest_gap, curled_limit = pinch

    # Check pinch first, because it can have the same fingers as pointing.
    # The other fingers must be curled, or a resting hand looks like a pinch.
    if (index_straight and features["pinch"] < largest_gap
            and max(ratios[1:]) < curled_limit):
        return "pinch"
    # A fist needs every finger tightly curled, not just bent like a resting hand.
    if max(ratios) < fist_limit:
        return "fist"
    return PATTERNS.get(fingers, NO_GESTURE)