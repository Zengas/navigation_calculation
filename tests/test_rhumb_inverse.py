import pytest
from math import radians

from navsuite.geo import NM, rhumb_inverse
from tests import reference as ref

AVEIRO = (40 + 38.4 / 60, -(8 + 39.0 / 60))
FUNCHAL = (32 + 38.0 / 60, -(16 + 54.5 / 60))
SANTA_CRUZ = (39 + 27.3 / 60, -(31 + 11.1 / 60))


def test_aveiro_to_santa_cruz_das_flores():
    course, dist = rhumb_inverse(*AVEIRO, *SANTA_CRUZ)
    assert course == pytest.approx(266.085626, abs=1e-6)
    assert dist == pytest.approx(1927429.818, abs=0.01)


def test_aveiro_to_funchal():
    course, dist = rhumb_inverse(*AVEIRO, *FUNCHAL)
    assert course == pytest.approx(219.6864, abs=6e-5)
    assert dist / NM == pytest.approx(623.4247, abs=6e-5)


def test_nautical_mile_is_1852_metres():
    assert NM == 1852.0


def test_due_north_from_equator_to_pole_is_the_quarter_meridian():
    course, dist = rhumb_inverse(0, 10, 90, 10)
    assert course == 0.0
    assert dist == pytest.approx(ref.QUARTER_MERIDIAN, abs=1e-3)


def test_due_south_course_is_180_and_distance_matches_meridian_arc():
    course, dist = rhumb_inverse(50, 5, 20, 5)
    assert course == pytest.approx(180.0)
    expected = ref.meridian_arc(radians(50)) - ref.meridian_arc(radians(20))
    assert dist == pytest.approx(expected, abs=1e-3)


def test_one_degree_east_on_the_equator():
    course, dist = rhumb_inverse(0, 0, 0, 1)
    assert course == pytest.approx(90.0)
    assert dist == pytest.approx(111319.4908, abs=1e-3)


def test_due_west_on_a_parallel_uses_the_parallel_radius():
    course, dist = rhumb_inverse(60, 10, 60, 9)
    assert course == pytest.approx(270.0)
    assert dist == pytest.approx(radians(1) * ref.parallel_radius(radians(60)), abs=1e-6)


def test_identical_points_give_zero_distance():
    assert rhumb_inverse(40.64, -8.65, 40.64, -8.65) == (0.0, 0.0)


def test_route_across_the_antimeridian_takes_the_short_way():
    course, dist = rhumb_inverse(0, 179.5, 0, -179.5)
    assert course == pytest.approx(90.0)
    assert dist == pytest.approx(111319.4908, abs=1e-3)
    course, dist = rhumb_inverse(0, -179.5, 0, 179.5)
    assert course == pytest.approx(270.0)


def test_a_point_at_the_pole_gives_a_meridian_course():
    course, dist = rhumb_inverse(0, 0, 90, 123)
    assert course == 0.0
    assert dist == pytest.approx(ref.QUARTER_MERIDIAN, abs=1e-3)
    course, dist = rhumb_inverse(90, 0, 0, 77)
    assert course == 180.0


def test_both_points_at_the_same_pole_give_zero():
    assert rhumb_inverse(90, 10, 90, -170) == (0.0, 0.0)


def test_near_the_pole_on_a_parallel():
    course, dist = rhumb_inverse(89.9, 0, 89.9, 90)
    assert course == pytest.approx(90.0)
    assert dist == pytest.approx(radians(90) * ref.parallel_radius(radians(89.9)), abs=1e-6)


@pytest.mark.parametrize("p1,p2", [
    ((-30, 20), (-10, 40)),    # southern hemisphere, north-east
    ((-10, 40), (-30, 20)),
    ((5, -20), (-15, 10)),     # crosses the equator
    ((70, -100), (55, -140)),  # high latitude, north-west
    ((-60, 170), (-45, -170)), # southern, across the antimeridian
])
def test_matches_independent_numerical_reference(p1, p2):
    course, dist = rhumb_inverse(*p1, *p2)
    rc, rd = ref.rhumb_inverse(*p1, *p2)
    assert course == pytest.approx(rc, abs=1e-6)
    assert dist == pytest.approx(rd, abs=0.01)


def test_course_is_always_in_0_to_360():
    for p2 in [(10, 10), (10, -10), (-10, 10), (-10, -10), (0, 90), (0, -90)]:
        course, _ = rhumb_inverse(0, 0, *p2)
        assert 0.0 <= course < 360.0


def test_out_of_range_input_is_rejected():
    with pytest.raises(ValueError):
        rhumb_inverse(91, 0, 0, 0)
    with pytest.raises(ValueError):
        rhumb_inverse(0, 0, 0, 181)
    with pytest.raises(ValueError):
        rhumb_inverse(float("nan"), 0, 0, 0)


def test_only_the_exact_method_exists():
    assert rhumb_inverse(0, 0, 0, 1, method="exact")[1] > 0
    with pytest.raises(ValueError):
        rhumb_inverse(0, 0, 0, 1, method="course")
