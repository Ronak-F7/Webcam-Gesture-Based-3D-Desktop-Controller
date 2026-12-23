"""Name a hand gesture from its finger and pinch measurements."""

# Chosen from clips of one person (p1), both hands, in bright light.
STRAIGHT_FINGER = 1.05   # curled fingers reached 0.93, straight ones started at 1.17
PINCH_GAP = 0.45         # pinches reached 0.28, other straight-index poses started at 0.68

NO_GESTURE = "none"

# Which fingers are straight: (index, middle, ring, little)
PATTERNS = {
    (True, False, False, False): "pointing",
    (True, True, False, False): "peace",
    (True, True, True, True): "open_palm",
}


def classify(features):
    """Return the gesture name for one hand, or "none" if nothing matches."""
    fingers = tuple(
        features[name] > STRAIGHT_FINGER
        for name in ("index", "middle", "ring", "little")
    )
    index_straight = fingers[0]

    # Check pinch first, because it can have the same fingers as pointing.
    if index_straight and features["pinch"] < PINCH_GAP:
        return "pinch"
    return PATTERNS.get(fingers, NO_GESTURE)