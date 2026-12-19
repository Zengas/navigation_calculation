"""Rhumb line and great circle (geodesic) calculations on the WGS84 ellipsoid.

Rhumb lines are written by hand (GeographicLib for Python has no rhumb solver);
geodesics use GeographicLib. Distances are in metres, angles in degrees.
"""
from math import atan2, atanh, cos, degrees, hypot, isfinite, log, pi, radians, sin, sqrt, tan
from typing import NamedTuple

from geographiclib.geodesic import Geodesic

from .coords import wrap_lon

A = 6378137.0                    # equatorial radius, m
F = 1 / 298.257223563            # flattening
E2 = F * (2 - F)                 # eccentricity squared
E = sqrt(E2)
NM = 1852.0                      # metres in a nautical mile

_GEOD = Geodesic.WGS84
_SMALL_DLAT = 1e-6               # radians; below this a leg is treated as along a parallel


class RhumbDirect(NamedTuple):
    lat: float        # degrees
    lon: float        # degrees, -180 < lon <= 180


class GeodesicInverse(NamedTuple):
    initial_course: float   # degrees, 0 <= course < 360
    final_course: float     # degrees, 0 <= course < 360
    distance: float         # metres


class Waypoint(NamedTuple):
    index: int
    lat: float              # degrees
    lon: float              # degrees, -180 < lon <= 180
    run: float              # metres from the departure along the great circle
    course: float           # degrees, direction of travel at this point


class RhumbInverse(NamedTuple):
    course: float     # degrees, 0 <= course < 360
    distance: float   # metres


def _check_method(method):
    if method != "exact":
        raise ValueError(f"Unknown method {method!r}; only 'exact' is available.")


def _check_point(lat, lon):
    if not (isfinite(lat) and isfinite(lon)):
        raise ValueError("Latitude and longitude must be finite numbers.")
    if abs(lat) > 90:
        raise ValueError(f"Latitude must be within ±90°, not {lat}.")
    if abs(lon) > 180:
        raise ValueError(f"Longitude must be within ±180°, not {lon}.")


def _psi(phi):
    """Isometric latitude (phi in radians)."""
    return log(tan(pi / 4 + phi / 2)) - E * atanh(E * sin(phi))


def _meridian(lat):
    """Signed meridian distance from the equator to `lat` (degrees), in metres."""
    s = _GEOD.Inverse(0.0, 0.0, lat, 0.0)["s12"]
    return s if lat >= 0 else -s


def _parallel_radius(phi):
    return A * cos(phi) / sqrt(1 - E2 * sin(phi) ** 2)


def _meridian_rate(phi):
    """dM/dphi, the radius of curvature of the meridian (phi in radians)."""
    return A * (1 - E2) / (1 - E2 * sin(phi) ** 2) ** 1.5


def rhumb_inverse(lat1, lon1, lat2, lon2, method="exact"):
    """Constant course and distance between two points along a rhumb line."""
    _check_method(method)
    _check_point(lat1, lon1)
    _check_point(lat2, lon2)
    dm = _meridian(lat2) - _meridian(lat1)
    if abs(lat1) == 90 or abs(lat2) == 90:        # a pole: only meridians lead there
        if dm == 0:
            return RhumbInverse(0.0, 0.0)
        return RhumbInverse(0.0 if dm > 0 else 180.0, abs(dm))
    p1, p2 = radians(lat1), radians(lat2)
    dl = radians(wrap_lon(lon2 - lon1))
    dpsi = _psi(p2) - _psi(p1)
    # q = dM/dpsi; for a short north-south step it equals the parallel radius.
    q = _parallel_radius((p1 + p2) / 2) if abs(p2 - p1) < _SMALL_DLAT else dm / dpsi
    return RhumbInverse(degrees(atan2(dl, dpsi)) % 360.0, hypot(dm, q * dl))


_QUARTER = _meridian(90.0)   # equator-to-pole meridian distance, m


def rhumb_direct(lat1, lon1, course, distance, method="exact"):
    """Arrival point after sailing `distance` metres on a constant `course` (degrees).

    A route that would pass a pole stops at the pole; its longitude is then undefined
    and the departure longitude is returned.
    """
    _check_method(method)
    _check_point(lat1, lon1)
    if not isfinite(course):
        raise ValueError("Course must be a finite number.")
    if not isfinite(distance) or distance < 0:
        raise ValueError("Distance must be a finite number, zero or more.")
    a = radians(course)
    m1 = _meridian(lat1)
    target = m1 + distance * cos(a)
    if abs(target) >= _QUARTER:
        return RhumbDirect(90.0 if target > 0 else -90.0, wrap_lon(lon1))
    p1 = radians(lat1)
    phi = p1 + (target - m1) / _meridian_rate(p1)
    for _ in range(30):                           # Newton: solve M(phi) = target
        phi = max(-pi / 2, min(pi / 2, phi))
        err = _meridian(degrees(phi)) - target
        phi -= err / _meridian_rate(phi)
        if abs(err) < 1e-8:
            break
    if abs(phi - p1) < _SMALL_DLAT:
        q = _parallel_radius((p1 + phi) / 2)
    else:
        q = (target - m1) / (_psi(phi) - _psi(p1))
    return RhumbDirect(degrees(phi), wrap_lon(lon1 + degrees(distance * sin(a) / q)))


def geodesic_inverse(lat1, lon1, lat2, lon2, method="exact"):
    """Great circle (geodesic): initial course, final course and distance."""
    _check_method(method)
    _check_point(lat1, lon1)
    _check_point(lat2, lon2)
    g = _GEOD.Inverse(lat1, lon1, lat2, lon2)
    return GeodesicInverse(g["azi1"] % 360.0, g["azi2"] % 360.0, g["s12"])


def waypoints(lat1, lon1, lat2, lon2, legs, method="exact"):
    """Points at equal distances along the great circle, departure and arrival included."""
    if not isinstance(legs, int) or isinstance(legs, bool) or not 1 <= legs <= 100:
        raise ValueError("Legs must be a whole number from 1 to 100.")
    az1, _, dist = geodesic_inverse(lat1, lon1, lat2, lon2, method)
    line = _GEOD.Line(lat1, lon1, az1)
    points = []
    for i in range(legs + 1):
        run = dist * i / legs
        p = line.Position(run)
        points.append(Waypoint(i, p["lat2"], wrap_lon(p["lon2"]), run, p["azi2"] % 360.0))
    return points
