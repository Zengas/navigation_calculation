"""Waypoint table exports: CSV and GPX 1.1 route."""
import csv
import io
import xml.etree.ElementTree as ET

_GPX_NS = "http://www.topografix.com/GPX/1/1"


def waypoints_csv(rows, excel=False):
    """CSV text: decimal degrees (south and west negative), run in NM, course in degrees.

    With `excel=True` the separator is a semicolon and decimals use a comma, which is what
    Excel expects with Portuguese and many other European regional settings.
    """
    out = io.StringIO()
    w = csv.writer(out, delimiter=";" if excel else ",")
    w.writerow(["Leg", "Latitude (deg)", "Longitude (deg)", "Run (NM)", "Course (deg)"])
    for r in rows:
        values = [f"{r['lat']:.6f}", f"{r['lon']:.6f}", f"{r['run_nm']:.2f}", f"{r['course']:.1f}"]
        if excel:
            values = [v.replace(".", ",") for v in values]
        w.writerow([r["index"], *values])
    return out.getvalue()


def waypoints_gpx(rows, dep_name, arr_name):
    """GPX 1.1 text holding one route; no timestamps, so output is repeatable."""
    ET.register_namespace("", _GPX_NS)
    q = lambda tag: f"{{{_GPX_NS}}}{tag}"
    root = ET.Element(q("gpx"), version="1.1", creator="Navigation Suite")
    rte = ET.SubElement(root, q("rte"))
    ET.SubElement(rte, q("name")).text = f"{dep_name} to {arr_name}"
    last = len(rows) - 1
    ET.SubElement(rte, q("desc")).text = (
        f"Great circle, {rows[-1]['run_nm']:.1f} NM in {last} leg{'' if last == 1 else 's'}")
    for i, r in enumerate(rows):
        pt = ET.SubElement(rte, q("rtept"), lat=f"{r['lat']:.6f}", lon=f"{r['lon']:.6f}")
        ET.SubElement(pt, q("name")).text = dep_name if i == 0 else arr_name if i == last else f"WP{i:02d}"
    ET.indent(root, space="  ")
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding="unicode") + "\n"
