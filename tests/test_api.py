import xml.etree.ElementTree as ET

from navsuite.api import Api

AVEIRO = {"lat": 40 + 38.4 / 60, "lon": -(8 + 39.0 / 60)}
SANTA_CRUZ = {"lat": 39 + 27.3 / 60, "lon": -(31 + 11.1 / 60)}
REQ = {"mode": "gc", "dep": AVEIRO, "arr": SANTA_CRUZ, "legs": 12}


class Picker:
    """Stands in for the save dialog: remembers what it was asked and answers with `path`."""
    def __init__(self, path):
        self.path, self.asked = path, []

    def __call__(self, filename):
        self.asked.append(filename)
        return self.path


def test_compute_returns_ok_and_the_result():
    out = Api(Picker(None)).compute(REQ)
    assert out["ok"] is True
    assert round(out["result"]["gc"]["distance_nm"], 4) == 1037.9284


def test_compute_reports_a_readable_error_instead_of_raising():
    out = Api(Picker(None)).compute({**REQ, "legs": 0})
    assert out["ok"] is False and "Legs" in out["error"]


def test_export_csv_writes_the_file_with_windows_line_endings(tmp_path):
    target = tmp_path / "route.csv"
    pick = Picker(str(target))
    out = Api(pick).export("csv", REQ, "Aveiro", "Santa Cruz das Flores")
    assert out == {"ok": True, "path": str(target)}
    assert pick.asked == ["Aveiro_to_Santa_Cruz_das_Flores.csv"]
    data = target.read_bytes()
    assert data.startswith(b"Leg,Latitude (deg)") and b"\r\n" in data
    assert data.count(b"\n") == 14


def test_export_gpx_is_utf8_and_keeps_accented_names(tmp_path):
    target = tmp_path / "route.gpx"
    out = Api(Picker(str(target))).export("gpx", REQ, "Aveiro", "Ponta Delgada ç")
    assert out["ok"] is True
    root = ET.fromstring(target.read_bytes())
    ns = {"g": "http://www.topografix.com/GPX/1/1"}
    assert root.find("g:rte/g:name", ns).text == "Aveiro to Ponta Delgada ç"


def test_blank_names_fall_back_to_departure_and_arrival(tmp_path):
    pick = Picker(str(tmp_path / "x.gpx"))
    Api(pick).export("gpx", REQ, "", "")
    assert pick.asked == ["Departure_to_Arrival.gpx"]


def test_filename_drops_characters_windows_does_not_allow(tmp_path):
    pick = Picker(str(tmp_path / "x.csv"))
    Api(pick).export("csv", REQ, 'A/B:"C"', "D*?")
    assert pick.asked == ["A_B_C_to_D.csv"]


def test_cancelling_the_dialog_writes_nothing_and_is_not_an_error(tmp_path):
    out = Api(Picker(None)).export("csv", REQ, "A", "B")
    assert out == {"ok": True, "cancelled": True}


def test_unknown_export_kind_and_bad_request_are_reported(tmp_path):
    target = tmp_path / "never.csv"
    api = Api(Picker(str(target)))
    assert api.export("pdf", REQ, "A", "B")["ok"] is False
    assert api.export("csv", {**REQ, "legs": 500}, "A", "B")["ok"] is False
    assert not target.exists()


def test_unwritable_path_is_reported(tmp_path):
    out = Api(Picker(str(tmp_path / "missing_folder" / "x.csv"))).export("csv", REQ, "A", "B")
    assert out["ok"] is False and out["error"]


def test_excel_export_writes_a_semicolon_file_with_its_own_name(tmp_path):
    target = tmp_path / "x.csv"
    pick = Picker(str(target))
    out = Api(pick).export("csv-excel", REQ, "Aveiro", "Santa Cruz das Flores")
    assert out == {"ok": True, "path": str(target)}
    assert pick.asked == ["Aveiro_to_Santa_Cruz_das_Flores_Excel.csv"]
    first = target.read_bytes().split(b"\r\n")[1]
    assert first == b"0;40,640000;-8,650000;0,00;273,4"
