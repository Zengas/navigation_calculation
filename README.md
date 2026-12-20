# Navigation Suite

Navigation calculators for offshore passage planning, built while studying for the Portuguese recreational boating license *Patrão de Alto Mar* (Ocean Skipper), the highest recreational license in Portugal. Writing the calculations as a program was my way of checking that I understood them.

Version 2 is a Windows app. Every result uses the WGS84 ellipsoid, the same earth model GPS uses, not a perfect sphere.

## What it does

- **Course and distance.** Course to steer and distance along a rhumb line (constant course) between two positions, with the reciprocal course, passage time at your speed, and the great circle for comparison.
- **Arrival point.** Where you arrive, given a starting position, a course and a distance.
- **Great circle.** The shortest route between two positions, split into 1 to 100 legs with the position and course at each point. Export the table as CSV, as a CSV for Excel (semicolons and decimal commas, which Excel expects with Portuguese regional settings), or as a GPX route.
- **Chart, Scope and 3D views.** Click the chart to place points, drag a pin to move it, zoom and pan. Offline Natural Earth coastlines are built in.
- **Routes.** Save named routes and reopen them. Recent routes are kept for you.
- **Paste coordinates.** Degrees and decimal minutes, degrees minutes seconds, or decimal degrees, with N/S/E/W letters or signs.
- **Night mode.** Red on black, to keep your night vision.

The *Math used* page inside the app lists every formula, with a worked example (Aveiro to Santa Cruz das Flores).

## Run it

**The app.** Download `NavigationSuite-v<version>.exe` (for example `NavigationSuite-v2.0.3.exe`) from the latest [Release](../../releases) and run it. Nothing to install. It needs Windows 10 or 11 with the Microsoft Edge WebView2 runtime, which Windows 11 includes. Because the file is not code-signed, Windows SmartScreen may ask you to confirm: choose *More info*, then *Run anyway*.

**From source.** Needs Python 3 (developed and tested on 3.15).

```
pip install -r requirements.txt
python -m navsuite
```

## Build the .exe

```
pip install -r requirements-dev.txt
python build_exe.py
```

The result is `dist\NavigationSuite-v<version>.exe`, for example `NavigationSuite-v2.0.3.exe`. The version number comes from `navsuite/__init__.py` and also appears in the Windows file properties and in the window title.

## Test

```
pip install -r requirements-dev.txt
python -m pytest
```

The tests check the calculations against published and independently computed values, including routes across the 180° meridian, near a pole, and in both hemispheres.

## How it works

- `navsuite/geo.py`: rhumb line (written by hand, ellipsoidal) and great circle (GeographicLib).
- `navsuite/coords.py`: degrees and minutes to decimal degrees and back, with range checks.
- `navsuite/service.py`, `api.py`, `exports.py`: the calculation service, the bridge to the window, and the CSV and GPX writers.
- `navsuite/web/`: the interface (HTML, CSS and JavaScript) shown in a [pywebview](https://pywebview.flowrl.com/) window.

## Please check your work

This is a learning and planning aid. It does not replace charts, a proper navigation system, or your own judgement on the water. Check important results against a second source.

## Version 1

The first version, a set of Tkinter modules, is kept in the [`old/`](old) folder. It used the simplified formulas from the course, which differ slightly from the exact ellipsoidal results (2 to 3 NM too long on passages of 600 to 1000 NM).

## License

GNU General Public License v3.0. See [LICENSE](LICENSE).

Developed by Ricardo Carvalho.
