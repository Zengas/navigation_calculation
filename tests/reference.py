"""Independent reference calculations for the tests.

These use brute-force numerical integration (Simpson), a different method from
the library, so a shared mistake cannot hide.
"""
from math import atan2, atanh, cos, degrees, log, pi, radians, sin, sqrt, tan

A = 6378137.0
F = 1 / 298.257223563
E2 = F * (2 - F)
E = sqrt(E2)
NM = 1852.0
QUARTER_MERIDIAN = 10001965.729230  # equator to pole on WGS84, metres


def psi(phi):
    return log(tan(pi / 4 + phi / 2)) - E * atanh(E * sin(phi))


def meridian_arc(phi, n=20000):
    """Signed meridian distance from the equator to latitude phi (radians)."""
    g = lambda x: A * (1 - E2) / (1 - E2 * sin(x) ** 2) ** 1.5
    h = phi / n
    s = g(0.0) + g(phi) + sum((4 if i % 2 else 2) * g(i * h) for i in range(1, n))
    return s * h / 3


def parallel_radius(phi):
    return A * cos(phi) / sqrt(1 - E2 * sin(phi) ** 2)


def rhumb_inverse(lat1, lon1, lat2, lon2):
    p1, p2 = radians(lat1), radians(lat2)
    dl = radians((lon2 - lon1 + 180) % 360 - 180)
    if dl == -pi:
        dl = pi
    if abs(p2 - p1) < 1e-14:
        return (90.0 if dl > 0 else 270.0), abs(dl) * parallel_radius(p1)
    al = atan2(dl, psi(p2) - psi(p1))
    dm = meridian_arc(p2) - meridian_arc(p1)
    return degrees(al) % 360, abs(dm) / abs(cos(al))
