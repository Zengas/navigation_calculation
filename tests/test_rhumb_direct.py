import pytest
from math import radians

from navsuite.geo import NM, rhumb_direct, rhumb_inverse
from tests import reference as ref

AVEIRO = (40 + 38.4 / 60, -(8 + 39.0 / 60))
SANTA_CRUZ = (39 + 27.3 / 60, -(31 + 11.1 / 60))


def test_aveiro_course_and_distance_lead_to_santa_cruz_das_flores():
    lat, lon = rhumb_direct(*AVEIRO, 266.085626, 1927429.818)
    assert lat == pytest.approx(SANTA_CRUZ[0], abs=1e-6)
    assert lon == pytest.approx(SANTA_CRUZ[1], abs=1e-6)


def test_due_east_one_degree_on_the_equator():
    lat, lon = rhumb_direct(0, 0, 90, 111319.4908)
    assert lat == pytest.approx(0.0, abs=1e-9)
    assert lon == pytest.approx(1.0, abs=1e-8)


def test_due_west_on_a_parallel():
    lat, lon = rhumb_direct(60, 10, 270, radians(1) * ref.parallel_radius(radians(60)))
    assert lat == pytest.approx(60.0, abs=1e-9)
    assert lon == pytest.approx(9.0, abs=1e-8)


def test_due_north_from_equator_for_the_quarter_meridian_reaches_the_pole():
    lat, _ = rhumb_direct(0, 10, 0, ref.QUARTER_MERIDIAN)
    assert lat == pytest.approx(90.0, abs=1e-7)


def test_due_south_follows_the_meridian_arc():
    lat, lon = rhumb_direct(50, 5, 180, ref.meridian_arc(radians(50)) - ref.meridian_arc(radians(20)))
    assert lat == pytest.approx(20.0, abs=1e-8)
    assert lon == pytest.approx(5.0, abs=1e-9)


def test_distance_past_the_pole_stops_at_the_pole():
    lat, lon = rhumb_direct(80, 0, 0, 2_000_000)
    assert lat == 90.0
    assert -180 < lon <= 180
    lat, _ = rhumb_direct(-80, 0, 180, 2_000_000)
    assert lat == -90.0


def test_oblique_course_that_would_pass_the_pole_stops_at_the_pole():
    lat, _ = rhumb_direct(80, 0, 10, 5_000_000)
    assert lat == 90.0


def test_crossing_the_antimeridian_wraps_the_longitude():
    lat, lon = rhumb_direct(0, 179.5, 90, 111319.4908)
    assert lon == pytest.approx(-179.5, abs=1e-8)
    lat, lon = rhumb_direct(0, -179.5, 270, 111319.4908)
    assert lon == pytest.approx(179.5, abs=1e-8)


def test_zero_distance_returns_the_start():
    assert rhumb_direct(40.64, -8.65, 123.0, 0.0) == pytest.approx((40.64, -8.65))


def test_course_is_accepted_outside_0_to_360():
    a = rhumb_direct(10, 10, 45, 100_000)
    assert rhumb_direct(10, 10, 405, 100_000) == pytest.approx(a)
    assert rhumb_direct(10, 10, -315, 100_000) == pytest.approx(a)


def test_courses_next_to_due_east_vary_smoothly():
    base = rhumb_direct(35, -20, 90, 500_000)
    for course in (89.9999999, 90.0000001, 89.99999999999, 90.00000000001):
        lat, lon = rhumb_direct(35, -20, course, 500_000)
        assert lat == pytest.approx(base[0], abs=1e-4)
        assert lon == pytest.approx(base[1], abs=1e-4)


@pytest.mark.parametrize("start,course,dist_nm", [
    ((40.64, -8.65), 219.7, 623.4),
    ((-30, 20), 45, 800),
    ((5, -20), 200, 900),
    ((70, -100), 250, 400),
    ((-60, 170), 80, 1500),
    ((0, 0), 90, 5000),
    ((45, 179), 90, 300),
    ((89.5, 10), 135, 10),
])
def test_round_trip_through_inverse(start, course, dist_nm):
    end = rhumb_direct(*start, course, dist_nm * NM)
    c, d = rhumb_inverse(*start, *end)
    assert d == pytest.approx(dist_nm * NM, abs=1e-3)
    assert c == pytest.approx(course, abs=1e-6)


def test_out_of_range_input_is_rejected():
    with pytest.raises(ValueError):
        rhumb_direct(95, 0, 0, 10)
    with pytest.raises(ValueError):
        rhumb_direct(0, 200, 0, 10)
    with pytest.raises(ValueError):
        rhumb_direct(0, 0, float("nan"), 10)
    with pytest.raises(ValueError):
        rhumb_direct(0, 0, 0, -1)
    with pytest.raises(ValueError):
        rhumb_direct(0, 0, 0, float("inf"))


def test_only_the_exact_method_exists():
    with pytest.raises(ValueError):
        rhumb_direct(0, 0, 90, 10, method="course")
