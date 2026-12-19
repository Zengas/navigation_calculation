import pytest
from navsuite.coords import CoordError, to_decimal, to_dm, wrap_lon


def test_aveiro_latitude_to_decimal():
    assert to_decimal(40, 38.4, "N") == pytest.approx(40.64, abs=1e-12)


def test_west_and_south_are_negative():
    assert to_decimal(8, 39.0, "W") == pytest.approx(-8.65, abs=1e-12)
    assert to_decimal(32, 38.0, "S") == pytest.approx(-(32 + 38 / 60), abs=1e-12)


def test_east_and_north_are_positive():
    assert to_decimal(12, 30.0, "E") == pytest.approx(12.5)
    assert to_decimal(0, 0.0, "N") == 0.0


@pytest.mark.parametrize("deg,minutes,hemi", [
    (91, 0, "N"), (90, 0.1, "S"), (181, 0, "E"), (180, 0.1, "W"),
    (10, 60, "N"), (10, -1, "N"), (-5, 10, "N"),
])
def test_out_of_range_input_is_rejected(deg, minutes, hemi):
    with pytest.raises(CoordError):
        to_decimal(deg, minutes, hemi)


def test_limits_are_accepted_with_zero_minutes():
    assert to_decimal(90, 0, "N") == 90.0
    assert to_decimal(180, 0, "W") == -180.0


def test_unknown_hemisphere_is_rejected():
    with pytest.raises(CoordError):
        to_decimal(10, 0, "X")


def test_non_finite_input_is_rejected():
    with pytest.raises(CoordError):
        to_decimal(float("nan"), 0, "N")
    with pytest.raises(CoordError):
        to_decimal(10, float("inf"), "N")


def test_to_dm_latitude_and_longitude():
    assert to_dm(40.64, "lat") == (40, 38.4, "N")
    assert to_dm(-8.65, "lon") == (8, 39.0, "W")
    assert to_dm(-(32 + 38 / 60), "lat") == (32, 38.0, "S")


def test_to_dm_carries_when_minutes_round_up_to_60():
    assert to_dm(10.99999, "lat") == (11, 0.0, "N")


def test_to_dm_zero_is_north_and_east():
    assert to_dm(0.0, "lat") == (0, 0.0, "N")
    assert to_dm(0.0, "lon") == (0, 0.0, "E")


@pytest.mark.parametrize("value,axis", [
    (40.64, "lat"), (-31 - 11.1 / 60, "lon"), (-32.63333333, "lat"), (179.9, "lon"),
])
def test_round_trip_within_display_precision(value, axis):
    d, m, h = to_dm(value, axis)
    assert to_decimal(d, m, h) == pytest.approx(value, abs=0.05 / 60 + 1e-9)


def test_to_dm_rejects_out_of_range():
    with pytest.raises(CoordError):
        to_dm(90.5, "lat")
    with pytest.raises(CoordError):
        to_dm(200, "lon")


@pytest.mark.parametrize("raw,expected", [
    (0, 0), (180, 180), (-180, 180), (190, -170), (-190, 170), (540, 180), (-8.65, -8.65),
])
def test_wrap_lon(raw, expected):
    assert wrap_lon(raw) == pytest.approx(expected)
