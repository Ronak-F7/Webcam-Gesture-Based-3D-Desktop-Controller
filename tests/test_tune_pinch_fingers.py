"""Check that the comparison applies the curled-fingers limit."""

from src.tune_pinch_fingers import NO_RULE, name_frames


def make_clip(others):
    return [{"index": 1.2, "middle": others, "ring": others,
             "little": others, "pinch": 0.2}] * 10


def test_no_rule_accepts_straight_fingers():
    assert set(name_frames(make_clip(1.25), NO_RULE)) == {"pinch"}


def test_limit_rejects_straight_fingers():
    assert set(name_frames(make_clip(1.25), 0.95)) == {"open_palm"}


def test_limit_keeps_a_curled_pinch():
    assert set(name_frames(make_clip(0.65), 0.95)) == {"pinch"}


def test_missing_hand_gives_no_name():
    assert set(name_frames([None] * 10, 0.95)) == {"none"}
