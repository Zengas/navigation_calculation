# Navigation Suite: handoff notes

Read this first when continuing the project from GitHub. Current release: **v2.0.3** (all test items closed).

## What it is
Windows app for navigation calculations (rhumb line, great circle, arrival point). Python core plus HTML/CSS/JS interface in a pywebview window, packaged with PyInstaller as one exe. The first version (Tkinter) is in `old/`.

## Layout
- `navsuite/` Python core: `coords.py`, `geo.py` (exact WGS84 rhumb written by hand; great circle via GeographicLib), `service.py` (`compute`), `exports.py` (CSV, Excel CSV, GPX), `api.py` (bridge to the window), `app.py`. The version lives only in `navsuite/__init__.py`.
- `navsuite/web/` interface (`app.js` holds the chart, 3D, scope, routes and fit logic).
- `tests/` pytest (147 tests). `tools/chart_layout_check.py` headless-Chrome layout check (needs Chrome).
- `mockups/` design mockups; mockup 18 is the approved final layout.
- `build_exe.py` builds `dist/NavigationSuite-v<version>.exe`.

## Commands
- Tests: `python -m pytest -q`
- Layout check: `python tools/chart_layout_check.py` (expect `PROBLEMS: 0`)
- Build: `python build_exe.py`
- Install: `pip install -r requirements-dev.txt`

## Rules the owner set
- The exe is always named `NavigationSuite-v<version>.exe`, with the `v`.
- Exact WGS84 methods only for now. A "course method" mode matching the *Patrão de Alto Mar* hand math is wanted later; it needs the owner's solved exercises.
- Write tests first (TDD). Keep the owner's personal details out of the repo and out of outside services. Commit as `Zengas` with the noreply address.
- Commit, push, merge and release only when the owner says so.

## Release flow used so far
Branch `vX.Y.Z`, commit, PR to `main`, wait for CI, merge commit, rebuild the exe from merged `main`, smoke test it, tag, GitHub Release with the exe and its SHA-256. A branch and tag share a name, so push the tag as `git push origin refs/tags/vX:refs/tags/vX`.

## Standard check route
Aveiro (40°38.4′N 008°39.0′W) to Santa Cruz das Flores (39°27.3′N 031°11.1′W): rhumb 1040.7288 NM at 266.0856°, great circle 1037.9284 NM, initial course 273.4419°, final 258.8310°.

## Verified by the owner
Excel CSV, plain CSV and GPX exports; the exe on a PC without Python or WebView2. The SmartScreen warning (no code signing) is accepted.

## Ideas for next versions
Optional online map, multi-leg routes, PDF passage sheet, course-method mode.
