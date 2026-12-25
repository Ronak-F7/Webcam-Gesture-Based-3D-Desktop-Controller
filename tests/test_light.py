from src.light_report import summarise
from src.light_test import GET_READY_SECONDS, HOLD_SECONDS, STEPS, find_step


def make_rows(step, names):
    """Frames 0.1 s apart. None means the hand was not found."""
    return [{"step": step, "seconds": str(i / 10), "brightness": "100",
             "hand_found": "0" if name is None else "1",
             "name": name or "none"} for i, name in enumerate(names)]


def test_step_starts_with_get_ready_time():
    assert find_step(0) == (0, False)


def test_step_records_after_get_ready_time():
    assert find_step(GET_READY_SECONDS + 0.1) == (0, True)


def test_next_step_follows():
    assert find_step(GET_READY_SECONDS + HOLD_SECONDS + 0.1) == (1, False)


def test_test_ends_after_last_step():
    total = len(STEPS) * (GET_READY_SECONDS + HOLD_SECONDS)
    assert find_step(total + 0.1) == (None, False)


def test_missing_hand_counts_as_wrong():
    result = summarise(make_rows("peace", ["peace", "peace", None, "none"]))
    assert result["correct"] == 50
    assert result["found"] == 75


def test_moving_pinch_must_stay_a_pinch():
    result = summarise(make_rows("moving pinch", ["pinch", "pointing"]))
    assert result["correct"] == 50


def test_resting_hand_must_not_control_anything():
    names = ["none", "open_palm", "pinch", "fist"]
    assert summarise(make_rows("resting hand", names))["correct"] == 50


def test_fps_comes_from_the_frame_times():
    assert round(summarise(make_rows("fist", ["fist"] * 11))["fps"], 3) == 10
