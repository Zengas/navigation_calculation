import pytest

from navsuite.geo import NM, geodesic_inverse, rhumb_inverse, waypoints

AVEIRO = (40 + 38.4 / 60, -(8 + 39.0 / 60))
FUNCHAL = (32 + 38.0 / 60, -(16 + 54.5 / 60))
SANTA_CRUZ = (39 + 27.3 / 60, -(31 + 11.1 / 60))


def test_published_geographiclib_example_wellington_to_salamanca():
    # Example from the GeographicLib documentation (Karney).
    az1, _, dist = geodesic_inverse(-41.32, 174.81, 40.96, -5.50)
    assert dist == pytest.approx(19959679.267, abs=0.01)
    assert az1 == pytest.approx(161.06766, abs=1e-4)


def test_aveiro_to_santa_cruz_das_flores():
    az1, az2, dist = geodesic_inverse(*AVEIRO, *SANTA_CRUZ)
    assert dist == pytest.approx(1922243.432, abs=0.01)
    assert dist / NM == pytest.approx(1037.9284, abs=1e-4)
    assert az1 == pytest.approx(273.44187, abs=1e-4)
    assert az2 == pytest.approx(258.83096, abs=1e-4)


def test_aveiro_to_funchal():
    az1, az2, dist = geodesic_inverse(*AVEIRO, *FUNCHAL)
    assert dist / NM == pytest.approx(623.2317, abs=1e-4)
    assert az1 == pytest.approx(222.279, abs=1e-3)
    assert az2 == pytest.approx(217.334, abs=1e-3)


def test_great_circle_is_never_longer_than_the_rhumb_line():
    for p2 in [SANTA_CRUZ, FUNCHAL, (-33.9, 18.4), (60, -140), (0, 30)]:
        _, _, gc = geodesic_inverse(*AVEIRO, *p2)
        _, rh = rhumb_inverse(*AVEIRO, *p2)
        assert gc <= rh + 1e-6


def test_reverse_direction_swaps_the_courses():
    a1, a2, d = geodesic_inverse(*AVEIRO, *SANTA_CRUZ)
    b1, b2, e = geodesic_inverse(*SANTA_CRUZ, *AVEIRO)
    assert e == pytest.approx(d, abs=1e-6)
    assert b1 == pytest.approx((a2 + 180) % 360, abs=1e-6)
    assert b2 == pytest.approx((a1 + 180) % 360, abs=1e-6)


def test_courses_are_in_0_to_360():
    for p2 in [(10, 10), (10, -10), (-10, 10), (-10, -10)]:
        a1, a2, _ = geodesic_inverse(0, 0, *p2)
        assert 0 <= a1 < 360 and 0 <= a2 < 360


def test_identical_points_give_zero_distance():
    assert geodesic_inverse(40.64, -8.65, 40.64, -8.65)[2] == 0.0


def test_nearly_antipodal_points_do_not_fail():
    _, _, dist = geodesic_inverse(0, 0, 0.5, 179.7)
    assert 19_900_000 < dist < 20_100_000


def test_out_of_range_input_and_method_are_rejected():
    with pytest.raises(ValueError):
        geodesic_inverse(91, 0, 0, 0)
    with pytest.raises(ValueError):
        geodesic_inverse(0, 0, 0, 181)
    with pytest.raises(ValueError):
        geodesic_inverse(0, 0, 1, 1, method="course")


# ---- waypoints ----

def test_twelve_legs_give_thirteen_points_from_departure_to_arrival():
    pts = waypoints(*AVEIRO, *SANTA_CRUZ, 12)
    assert len(pts) == 13
    assert [p.index for p in pts] == list(range(13))
    assert (pts[0].lat, pts[0].lon) == pytest.approx(AVEIRO)
    assert (pts[-1].lat, pts[-1].lon) == pytest.approx(SANTA_CRUZ, abs=1e-6)


def test_run_is_equal_steps_up_to_the_total_distance():
    az1, az2, dist = geodesic_inverse(*AVEIRO, *SANTA_CRUZ)
    pts = waypoints(*AVEIRO, *SANTA_CRUZ, 12)
    assert pts[0].run == 0.0
    assert pts[-1].run == pytest.approx(dist, abs=1e-6)
    steps = [b.run - a.run for a, b in zip(pts, pts[1:])]
    assert all(s == pytest.approx(dist / 12, abs=1e-6) for s in steps)


def test_first_and_last_course_match_initial_and_final_course():
    az1, az2, _ = geodesic_inverse(*AVEIRO, *SANTA_CRUZ)
    pts = waypoints(*AVEIRO, *SANTA_CRUZ, 12)
    assert pts[0].course == pytest.approx(az1, abs=1e-6)
    assert pts[-1].course == pytest.approx(az2, abs=1e-6)


def test_table_matches_the_values_shown_in_the_mockup():
    pts = waypoints(*AVEIRO, *SANTA_CRUZ, 12)
    assert pts[1].run / NM == pytest.approx(86.5, abs=0.05)
    assert pts[1].lat == pytest.approx(40 + 42.7 / 60, abs=0.05 / 60)
    assert pts[1].lon == pytest.approx(-(10 + 32.5 / 60), abs=0.05 / 60)
    assert pts[1].course == pytest.approx(272.2, abs=0.05)


def test_every_point_lies_on_the_great_circle():
    _, _, dist = geodesic_inverse(*AVEIRO, *SANTA_CRUZ)
    for p in waypoints(*AVEIRO, *SANTA_CRUZ, 20):
        _, _, d1 = geodesic_inverse(*AVEIRO, p.lat, p.lon)
        assert d1 == pytest.approx(p.run, abs=1e-5)


def test_single_leg_is_just_the_two_end_points():
    pts = waypoints(*AVEIRO, *SANTA_CRUZ, 1)
    assert len(pts) == 2


def test_route_across_the_antimeridian_keeps_longitudes_in_range():
    pts = waypoints(35, 170, 40, -170, 10)
    assert all(-180 < p.lon <= 180 for p in pts)
    assert any(p.lon < 0 for p in pts) and any(p.lon > 0 for p in pts)


def test_identical_points_give_identical_waypoints():
    pts = waypoints(10, 20, 10, 20, 4)
    assert all((p.lat, p.lon) == pytest.approx((10, 20)) for p in pts)


@pytest.mark.parametrize("bad", [0, -1, 101, 2.5, True, "12"])
def test_leg_count_must_be_a_whole_number_from_1_to_100(bad):
    with pytest.raises(ValueError):
        waypoints(*AVEIRO, *SANTA_CRUZ, bad)


def test_hundred_legs_are_allowed():
    assert len(waypoints(*AVEIRO, *SANTA_CRUZ, 100)) == 101
