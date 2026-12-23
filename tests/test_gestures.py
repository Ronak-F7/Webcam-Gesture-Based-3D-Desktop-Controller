"""Check the gesture rules with typical measurements."""

import pytest

from src.gestures import classify


def make_features(index, middle, ring, little, pinch):
    return {"index": index, "middle": middle, "ring": ring,
            "little": little, "pinch": pinch}


@pytest.mark.parametrize("values, expected", [
    ((1.33, 0.65, 0.55, 0.62, 0.85), "pointing"),
    ((1.33, 1.38, 0.63, 0.62, 1.05), "peace"),
    ((1.31, 1.36, 1.37, 1.34, 0.90), "open_palm"),
    ((1.22, 0.65, 0.62, 0.68, 0.14), "pinch"),
    ((1.22, 1.36, 1.37, 1.34, 0.14), "pinch"),     # OK-sign pinch
    ((0.71, 0.64, 0.59, 0.68, 0.52), "none"),      # fist
    ((0.72, 0.64, 0.59, 0.69, 0.31), "none"),      # fist with thumb near index
    ((1.34, 1.38, 1.39, 0.75, 1.06), "none"),      # three fingers
])
def test_classify(values, expected):
    assert classify(make_features(*values)) == expected