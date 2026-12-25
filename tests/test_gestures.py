"""Check the gesture rules with typical measurements."""

import pytest

from src.gestures import classify, pinch_limit


def make_features(index, middle, ring, little, pinch):
    return {"index": index, "middle": middle, "ring": ring,
            "little": little, "pinch": pinch}


@pytest.mark.parametrize("values, expected", [
    ((1.33, 0.65, 0.55, 0.62, 0.85), "pointing"),
    ((1.33, 1.38, 0.63, 0.62, 1.05), "peace"),
    ((1.31, 1.36, 1.37, 1.34, 0.90), "open_palm"),
    ((1.22, 0.65, 0.62, 0.68, 0.14), "pinch"),
    ((1.20, 1.25, 1.26, 1.26, 0.22), "open_palm"),  # resting hand, thumb near index
    ((0.71, 0.64, 0.59, 0.68, 0.52), "fist"),
    ((0.72, 0.64, 0.59, 0.69, 0.31), "fist"),      # fist with thumb near index
    ((0.78, 0.86, 0.79, 0.75, 0.90), "none"),      # relaxed, half-curled hand
    ((1.34, 1.38, 1.39, 0.75, 1.06), "none"),      # three fingers
    ((0.71, 0.64, 1.20, 0.68, 0.52), "none"),      # one finger not curled
])
def test_classify(values, expected):
    assert classify(make_features(*values)) == expected


def test_loose_gap_keeps_a_pinch_but_does_not_start_one():
    loose = make_features(1.22, 0.65, 0.62, 0.68, 0.35)
    assert classify(loose, pinch_limit("none")) != "pinch"
    assert classify(loose, pinch_limit("pinch")) == "pinch"


def test_wide_gap_ends_a_pinch():
    wide = make_features(1.22, 0.65, 0.62, 0.68, 0.60)
    assert classify(wide, pinch_limit("pinch")) != "pinch"


def test_half_curled_fingers_keep_a_pinch_but_do_not_start_one():
    half = make_features(1.22, 1.00, 1.00, 1.00, 0.20)
    assert classify(half, pinch_limit("none")) != "pinch"
    assert classify(half, pinch_limit("pinch")) == "pinch"


def test_straight_fingers_end_a_pinch():
    straight = make_features(1.23, 1.25, 1.25, 1.27, 0.20)
    assert classify(straight, pinch_limit("pinch")) == "open_palm"
