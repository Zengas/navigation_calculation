"""One-call calculation service used by the app window.

`compute` takes a plain dict (what the interface sends) and returns a plain dict of
everything the three calculators and the three views need. It raises ValueError with a
readable message for any bad input.
"""
from .geo import NM, geodesic_inverse, rhumb_direct, rhumb_inverse, waypoints

_MODES = ("course", "arrive", "gc")
_PATH_LEGS = 64                      # smooth curve drawn on the maps: 65 points


def _number(d, key):
    try:
        return float(d[key])
    except (KeyError, TypeError, ValueError):
        raise ValueError(f"Missing or invalid number: {key}.") from None


def _point(req, key):
    p = req.get(key)
    if not isinstance(p, dict):
        raise ValueError(f"Missing position: {key}.")
    return _number(p, "lat"), _number(p, "lon")


def _tenth_minute(x):
    return round(x * 600) / 600


def _points(pts, arr):
    return [{"lat": p.lat, "lon": p.lon} for p in pts[:-1]] + [{"lat": arr[0], "lon": arr[1]}]


def compute(req):
    mode = req.get("mode")
    if mode not in _MODES:
        raise ValueError(f"Unknown mode {mode!r}.")
    dep = _point(req, "dep")
    legs = req.get("legs", 12)
    if mode == "arrive":
        end = rhumb_direct(*dep, _number(req, "course"), _number(req, "distance_nm") * NM)
        arr = (_tenth_minute(end.lat), _tenth_minute(end.lon))
    else:
        arr = _point(req, "arr")
    rh = rhumb_inverse(*dep, *arr)
    gc = geodesic_inverse(*dep, *arr)
    rows = waypoints(*dep, *arr, legs)
    path = waypoints(*dep, *arr, _PATH_LEGS)
    return {
        "arr": {"lat": arr[0], "lon": arr[1]},
        "rhumb": {"course": rh.course, "distance_nm": rh.distance / NM},
        "gc": {"initial_course": gc.initial_course, "final_course": gc.final_course,
               "distance_nm": gc.distance / NM},
        "saving_nm": max(0.0, (rh.distance - gc.distance) / NM),
        "waypoints": [{"index": p.index, "lat": p.lat, "lon": p.lon, "run_nm": p.run / NM,
                       "course": p.course} for p in rows],
        "path": _points(path, arr),
    }
