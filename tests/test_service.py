import pytest

from navsuite.service import compute

AVEIRO = {"lat": 40 + 38.4 / 60, "lon": -(8 + 39.0 / 60)}
SANTA_CRUZ = {"lat": 39 + 27.3 / 60, "lon": -(31 + 11.1 / 60)}


def test_course_request_returns_rhumb_great_circle_and_saving():
    r = compute({"mode": "course", "dep": AVEIRO, "arr": SANTA_CRUZ, "legs": 12})
    assert r["rhumb"]["course"] == pytest.approx(266.0856, abs=1e-4)
    assert r["rhumb"]["distance_nm"] == pytest.approx(1040.7288, abs=1e-4)
    assert r["gc"]["distance_nm"] == pytest.approx(1037.9284, abs=1e-4)
    assert r["gc"]["initial_course"] == pytest.approx(273.4419, abs=1e-4)
    assert r["gc"]["final_course"] == pytest.approx(258.8310, abs=1e-4)
    assert r["saving_nm"] == pytest.approx(2.8004, abs=1e-4)
    assert r["arr"] == pytest.approx(SANTA_CRUZ)


def test_waypoint_table_has_one_row_per_leg_plus_one_in_nautical_miles():
    r = compute({"mode": "gc", "dep": AVEIRO, "arr": SANTA_CRUZ, "legs": 12})
    rows = r["waypoints"]
    assert len(rows) == 13
    assert rows[0]["index"] == 0 and rows[-1]["index"] == 12
    assert rows[1]["run_nm"] == pytest.approx(86.5, abs=0.05)
    assert rows[-1]["run_nm"] == pytest.approx(1037.9284, abs=1e-4)
    assert rows[0]["course"] == pytest.approx(273.4419, abs=1e-4)


def test_path_has_65_points_ending_on_the_arrival():
    r = compute({"mode": "course", "dep": AVEIRO, "arr": SANTA_CRUZ, "legs": 12})
    assert len(r["path"]) == 65
    assert r["path"][0] == pytest.approx(AVEIRO)
    assert r["path"][-1] == pytest.approx(SANTA_CRUZ)


def test_arrival_request_rounds_the_arrival_to_a_tenth_of_a_minute():
    r = compute({"mode": "arrive", "dep": AVEIRO, "course": 266.0856, "distance_nm": 1040.7288, "legs": 12})
    assert r["arr"]["lat"] == pytest.approx(SANTA_CRUZ["lat"], abs=0.1 / 60)
    assert r["arr"]["lon"] == pytest.approx(SANTA_CRUZ["lon"], abs=0.1 / 60)
    assert round(r["arr"]["lat"] * 600, 6) == round(r["arr"]["lat"] * 600)
    assert round(r["arr"]["lon"] * 600, 6) == round(r["arr"]["lon"] * 600)
    assert r["rhumb"]["distance_nm"] == pytest.approx(1040.7288, abs=0.1)


def test_identical_points_give_zero_everything_and_no_saving():
    r = compute({"mode": "course", "dep": AVEIRO, "arr": AVEIRO, "legs": 4})
    assert r["rhumb"]["distance_nm"] == 0.0
    assert r["gc"]["distance_nm"] == 0.0
    assert r["saving_nm"] == 0.0


@pytest.mark.parametrize("bad", [
    {"mode": "course", "dep": {"lat": 95, "lon": 0}, "arr": SANTA_CRUZ, "legs": 12},
    {"mode": "course", "dep": AVEIRO, "arr": {"lat": 0, "lon": 190}, "legs": 12},
    {"mode": "course", "dep": AVEIRO, "arr": SANTA_CRUZ, "legs": 0},
    {"mode": "arrive", "dep": AVEIRO, "course": 90, "distance_nm": -5, "legs": 12},
    {"mode": "nonsense", "dep": AVEIRO, "arr": SANTA_CRUZ, "legs": 12},
    {"mode": "course", "dep": AVEIRO, "legs": 12},
    {"mode": "course", "dep": {"lat": "x", "lon": 0}, "arr": SANTA_CRUZ, "legs": 12},
])
def test_bad_requests_raise_value_error(bad):
    with pytest.raises(ValueError):
        compute(bad)
