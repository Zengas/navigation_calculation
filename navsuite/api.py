"""The object the app window exposes to the interface (pywebview `js_api`).

Every method returns a plain dict with `ok`; failures carry a readable `error`.
`ask_path(default_filename)` shows the save dialog and returns a path or None.
"""
import re

from .exports import waypoints_csv, waypoints_gpx
from .service import compute

_KINDS = {"csv", "gpx"}


def _filename_part(name, fallback):
    return re.sub(r"[^\w\-]+", "_", name or "").strip("_") or fallback


class Api:
    def __init__(self, ask_path):
        self._ask_path = ask_path        # underscore: pywebview must not expose it

    def compute(self, req):
        try:
            return {"ok": True, "result": compute(req)}
        except ValueError as e:
            return {"ok": False, "error": str(e)}

    def export(self, kind, req, dep_name, arr_name):
        if kind not in _KINDS:
            return {"ok": False, "error": f"Unknown export type {kind!r}."}
        try:
            rows = compute(req)["waypoints"]
        except ValueError as e:
            return {"ok": False, "error": str(e)}
        dep = (dep_name or "").strip() or "Departure"
        arr = (arr_name or "").strip() or "Arrival"
        text = waypoints_csv(rows) if kind == "csv" else waypoints_gpx(rows, dep, arr)
        path = self._ask_path(f"{_filename_part(dep, 'Departure')}_to_{_filename_part(arr, 'Arrival')}.{kind}")
        if not path:
            return {"ok": True, "cancelled": True}
        try:
            with open(path, "w", encoding="utf-8", newline="") as f:
                f.write(text)
        except OSError as e:
            return {"ok": False, "error": f"Could not save the file: {e.strerror or e}"}
        return {"ok": True, "path": path}
