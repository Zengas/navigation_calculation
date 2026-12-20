import pytest

import build_exe
from navsuite import __version__


def test_read_version_matches_the_package_version():
    assert build_exe.read_version() == __version__


@pytest.mark.parametrize("text,expected", [("2.0.2", (2, 0, 2, 0)), ("10.20.30", (10, 20, 30, 0))])
def test_version_tuple_has_four_numbers_for_windows(text, expected):
    assert build_exe.version_tuple(text) == expected


@pytest.mark.parametrize("bad", ["2.0", "2.0.2.1", "v2.0.2", "2.x.2", ""])
def test_version_tuple_rejects_anything_but_three_numbers(bad):
    with pytest.raises(ValueError):
        build_exe.version_tuple(bad)


def test_exe_name_carries_the_version_with_a_leading_v():
    assert build_exe.exe_name("2.0.3") == "NavigationSuite-v2.0.3"
    assert build_exe.exe_name("10.0.0") == "NavigationSuite-v10.0.0"


def test_version_file_describes_the_exe_in_windows_properties():
    text = build_exe.version_file_text("2.0.2")
    assert "filevers=(2, 0, 2, 0)" in text and "prodvers=(2, 0, 2, 0)" in text
    assert "StringStruct('FileVersion', '2.0.2')" in text
    assert "StringStruct('ProductVersion', '2.0.2')" in text
    assert "StringStruct('OriginalFilename', 'NavigationSuite-v2.0.2.exe')" in text
    assert "StringStruct('ProductName', 'Navigation Suite')" in text
