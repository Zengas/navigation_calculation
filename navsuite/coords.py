"""Coordinate conversion: degrees and decimal minutes <-> decimal degrees."""
from math import isfinite


class CoordError(ValueError):
    """Raised when a coordinate is out of range or malformed."""


_SIGN = {"N": 1, "E": 1, "S": -1, "W": -1}
_LIMIT = {"N": 90, "S": 90, "E": 180, "W": 180}


def to_decimal(deg, minutes, hemi):
    """Return signed decimal degrees (S and W negative); validate ranges."""
    hemi = str(hemi).upper()
    if hemi not in _SIGN:
        raise CoordError(f"Hemisphere must be N, S, E or W, not {hemi!r}.")
    if not (isfinite(deg) and isfinite(minutes)):
        raise CoordError("Degrees and minutes must be finite numbers.")
    if deg < 0 or minutes < 0:
        raise CoordError("Degrees and minutes must not be negative; use the hemisphere letter.")
    if minutes >= 60:
        raise CoordError("Minutes must be below 60.")
    limit = _LIMIT[hemi]
    if deg > limit or (deg == limit and minutes > 0):
        raise CoordError(f"{'Latitude' if limit == 90 else 'Longitude'} must not exceed {limit}°.")
    return _SIGN[hemi] * (deg + minutes / 60)


def to_dm(value, axis, decimals=1):
    """Return (degrees, minutes, hemisphere letter) rounded to `decimals` minute places."""
    if axis not in ("lat", "lon"):
        raise CoordError("axis must be 'lat' or 'lon'.")
    limit = 90 if axis == "lat" else 180
    if not isfinite(value) or abs(value) > limit:
        raise CoordError(f"Value out of range for {axis}: {value!r}.")
    hemi = ("N" if value >= 0 else "S") if axis == "lat" else ("E" if value >= 0 else "W")
    a = abs(value)
    deg = int(a)
    minutes = round((a - deg) * 60, decimals)
    if minutes >= 60:
        deg, minutes = deg + 1, 0.0
    return deg, minutes, hemi


def wrap_lon(lon):
    """Wrap a longitude into (-180, 180]."""
    r = (lon + 180.0) % 360.0 - 180.0
    return 180.0 if r == -180.0 else r
