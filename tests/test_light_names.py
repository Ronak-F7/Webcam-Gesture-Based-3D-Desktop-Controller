from src.light_names import name_times


def make_rows(names):
    """Frames 0.1 s apart."""
    return [{"seconds": str(i / 10), "name": name} for i, name in enumerate(names)]


def test_gives_the_share_of_each_name():
    result = name_times(make_rows(["fist", "none", "none", "none"]))
    assert result["fist"][0] == 25
    assert result["none"][0] == 75


def test_a_break_restarts_the_time():
    names = ["fist"] * 3 + ["none"] + ["fist"] * 5
    assert round(name_times(make_rows(names))["fist"][1], 3) == 0.4


def test_most_common_name_comes_first():
    assert list(name_times(make_rows(["fist", "pinch", "pinch"]))) == ["pinch", "fist"]
