"""Builds dist/NavigationSuite-v<version>.exe with PyInstaller (for example NavigationSuite-v2.0.3.exe).

Run from the project folder:  python build_exe.py
The version comes from navsuite/__init__.py, so the file name and the Windows file
properties (right-click, Properties, Details) always match.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read_version():
    text = (ROOT / "navsuite" / "__init__.py").read_text(encoding="utf-8")
    m = re.search(r'__version__\s*=\s*"(\d+\.\d+\.\d+)"', text)
    if not m:
        raise ValueError("No __version__ = \"x.y.z\" found in navsuite/__init__.py")
    return m.group(1)


def version_tuple(version):
    parts = version.split(".")
    if len(parts) != 3 or not all(p.isdigit() for p in parts):
        raise ValueError(f"Version must look like 2.0.2, not {version!r}")
    return (*map(int, parts), 0)


def exe_name(version):
    return f"NavigationSuite-v{version}"


def version_file_text(version):
    """Windows version resource in the format PyInstaller's --version-file expects."""
    nums = version_tuple(version)
    return f"""VSVersionInfo(
  ffi=FixedFileInfo(filevers={nums}, prodvers={nums}, mask=0x3f, flags=0x0, OS=0x40004, fileType=0x1, subtype=0x0, date=(0, 0)),
  kids=[
    StringFileInfo([StringTable('040904B0', [
      StringStruct('CompanyName', ''),
      StringStruct('FileDescription', 'Navigation Suite'),
      StringStruct('FileVersion', '{version}'),
      StringStruct('InternalName', 'NavigationSuite'),
      StringStruct('LegalCopyright', 'GNU General Public License v3.0'),
      StringStruct('OriginalFilename', '{exe_name(version)}.exe'),
      StringStruct('ProductName', 'Navigation Suite'),
      StringStruct('ProductVersion', '{version}')])]),
    VarFileInfo([VarStruct('Translation', [1033, 1200])])
  ])
"""


def main():
    version = read_version()
    build = ROOT / "build"
    build.mkdir(exist_ok=True)
    info = build / "version_info.txt"
    info.write_text(version_file_text(version), encoding="utf-8")
    subprocess.run([
        sys.executable, "-m", "PyInstaller", "--noconfirm", "--clean", "--onefile", "--windowed",
        "--name", exe_name(version),
        "--icon", str(ROOT / "assets" / "compass256.ico"),
        "--version-file", str(info),
        "--add-data", f"{ROOT / 'navsuite' / 'web'};navsuite/web",
        "--specpath", str(build), "--workpath", str(build / "work"), "--distpath", str(ROOT / "dist"),
        str(ROOT / "run_app.py"),
    ], check=True, cwd=ROOT)
    print(f"Built dist/{exe_name(version)}.exe")


if __name__ == "__main__":
    main()
