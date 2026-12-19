import csv
import io
import xml.etree.ElementTree as ET

import pytest

from navsuite.exports import waypoints_csv, waypoints_gpx
from navsuite.service import compute

AVEIRO = {"lat": 40 + 38.4 / 60, "lon": -(8 + 39.0 / 60)}
SANTA_CRUZ = {"lat": 39 + 27.3 / 60, "lon": -(31 + 11.1 / 60)}
ROWS = compute({"mode": "gc", "dep": AVEIRO, "arr": SANTA_CRUZ, "legs": 12})["waypoints"]
NS = {"g": "http://www.topografix.com/GPX/1/1"}


def test_csv_has_a_header_and_one_line_per_waypoint():
    parsed = list(csv.reader(io.StringIO(waypoints_csv(ROWS))))
    assert parsed[0] == ["Leg", "Latitude (deg)", "Longitude (deg)", "Run (NM)", "Course (deg)"]
    assert len(parsed) == 14
    assert parsed[1][0] == "0"


def test_csv_values_are_decimal_degrees_with_south_and_west_negative():
    parsed = list(csv.reader(io.StringIO(waypoints_csv(ROWS))))
    assert float(parsed[1][1]) == pytest.approx(40.64, abs=1e-6)
    assert float(parsed[1][2]) == pytest.approx(-8.65, abs=1e-6)
    assert float(parsed[13][3]) == pytest.approx(1037.93, abs=0.01)
    assert float(parsed[1][4]) == pytest.approx(273.4, abs=0.05)


def test_csv_uses_a_dot_decimal_separator():
    assert "40.640000" in waypoints_csv(ROWS)


def test_gpx_is_valid_xml_with_a_named_route():
    root = ET.fromstring(waypoints_gpx(ROWS, "Aveiro", "Santa Cruz das Flores"))
    assert root.tag == "{http://www.topografix.com/GPX/1/1}gpx"
    assert root.get("version") == "1.1"
    assert root.get("creator")
    assert root.find("g:rte/g:name", NS).text == "Aveiro to Santa Cruz das Flores"


def test_gpx_route_points_match_the_waypoints():
    root = ET.fromstring(waypoints_gpx(ROWS, "Aveiro", "Santa Cruz das Flores"))
    pts = root.findall("g:rte/g:rtept", NS)
    assert len(pts) == 13
    assert float(pts[0].get("lat")) == pytest.approx(40.64, abs=1e-6)
    assert float(pts[0].get("lon")) == pytest.approx(-8.65, abs=1e-6)
    assert float(pts[-1].get("lat")) == pytest.approx(SANTA_CRUZ["lat"], abs=1e-6)
    assert [p.find("g:name", NS).text for p in (pts[0], pts[1], pts[-1])] == ["Aveiro", "WP01", "Santa Cruz das Flores"]


def test_gpx_escapes_special_characters_in_names():
    root = ET.fromstring(waypoints_gpx(ROWS, "A & B", "<C>"))
    assert root.find("g:rte/g:name", NS).text == "A & B to <C>"


def test_gpx_has_no_timestamps_so_the_output_is_repeatable():
    assert waypoints_gpx(ROWS, "A", "B") == waypoints_gpx(ROWS, "A", "B")
