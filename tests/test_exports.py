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


# ---- Excel CSV (semicolon separator, decimal comma, as Portuguese Excel expects) ----

def test_excel_csv_uses_semicolons_and_decimal_commas():
    text = waypoints_csv(ROWS, excel=True)
    lines = text.split("\r\n")
    assert lines[0] == "Leg;Latitude (deg);Longitude (deg);Run (NM);Course (deg)"
    assert lines[1] == "0;40,640000;-8,650000;0,00;273,4"
    assert all(line.count(";") == 4 for line in lines if line)
    assert "." not in "".join(lines[1:])


def test_excel_csv_has_the_same_rows_and_values_as_the_plain_csv():
    plain = list(csv.reader(io.StringIO(waypoints_csv(ROWS))))
    excel = list(csv.reader(io.StringIO(waypoints_csv(ROWS, excel=True)), delimiter=";"))
    assert len(excel) == len(plain) == 14
    for p, e in zip(plain[1:], excel[1:]):
        assert [float(x) for x in p] == [float(x.replace(",", ".")) for x in e]


def test_plain_csv_is_unchanged_by_the_excel_option_existing():
    assert waypoints_csv(ROWS) == waypoints_csv(ROWS, excel=False)
    assert ";" not in waypoints_csv(ROWS)


# ---- GPX readability and description ----

def test_gpx_is_indented_over_many_lines():
    text = waypoints_gpx(ROWS, "Aveiro", "Santa Cruz das Flores")
    assert text.count("\n") > 30
    assert "\n    <rtept " in text or "\n  <rtept " in text


def test_gpx_route_has_a_description_with_distance_and_legs():
    root = ET.fromstring(waypoints_gpx(ROWS, "Aveiro", "Santa Cruz das Flores"))
    assert root.find("g:rte/g:desc", NS).text == "Great circle, 1037.9 NM in 12 legs"
    names = [c.tag.split("}")[1] for c in root.find("g:rte", NS)][:2]
    assert names == ["name", "desc"]          # GPX 1.1 order: name, then desc, then points


def test_gpx_description_uses_the_singular_for_one_leg():
    one = compute({"mode": "gc", "dep": AVEIRO, "arr": SANTA_CRUZ, "legs": 1})["waypoints"]
    root = ET.fromstring(waypoints_gpx(one, "A", "B"))
    assert root.find("g:rte/g:desc", NS).text == "Great circle, 1037.9 NM in 1 leg"
