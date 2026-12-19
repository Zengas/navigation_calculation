# Navigation Suite v2 Rebuild Plan (updated 18 Dec 2026)

**Goal:** Rebuild the suite from scratch as a Windows app with an exact WGS84 core, a tested coordinate layer, and the Combo (mockup 17) interface.
**Skills:** brainstorming, writing-plans, frontend-design, test-driven-development, verification-before-completion.

## Status
- Phase 0 done: v1 files copied to `old/`, commit tagged `v1-legacy`. Nothing committed or pushed yet.
- Layout chosen: mockup 17 (Combo), in `mockups/mockup-17-combo.html`.
- Done 18 Dec: mockup 17 departure changed to Aveiro (Aveiro to Funchal: rhumb 623.4 NM at 219.7 deg, great circle 623.2 NM, initial 222.3 deg). Map decision: hybrid, offline Natural Earth plus optional online OSM/OpenSeaMap.
- Next: a few layout improvements to the mockup, before any build starts.

## First-release features (accepted 18 Dec 2026, shown in mockup 18)
- Place and drag points on the Chart; in Arrival point, dragging the arrival pin sets distance and azimuth.
- Chart zoom and pan: wheel or +/- buttons, drag to pan, Fit route, scale bar, adaptive graticule; worldwide coastline in two detail levels (coarse world, detailed North Atlantic) that switch with zoom.
- Routes: save named routes, reopen them, and a recent list that fills itself; stored locally.
- Paste coordinates into any Departure or Arrival block (degrees and minutes, degrees minutes seconds, decimal; N/S/E/W letters or signs).
- Input checks: red field plus one clear message, Calculate disabled, results greyed until fixed.
- Course tab: speed field, reciprocal course, passage time, great circle comparison. Arrival tab: decimal degrees, reciprocal course, passage time.
- Later (not first release): multi-leg routes, PDF passage sheet, unit switch, show-working in Math used.

## Phase 1: Finish the design (next session)
- Apply the user's remaining layout improvements to mockup 17.
- Polish known flaws: Scope label over the route line, clipped map labels.
- Restyle About and Math used pages to match the Combo look.
- User signs off the final mockup; no code before that.

## Phase 2: Core library (tests first, no GUI)
- `coords.py`: degrees and decimal minutes to decimal and back, one validated copy.
- `geo.py`: ellipsoidal rhumb direct and inverse written by hand (GeographicLib for Python has no rhumb solver); geodesic and waypoints via GeographicLib.
- Calculation functions take a `method` argument; only "exact" exists for now.
- Tests: published reference values, tight tolerances, round trips, antimeridian, both hemispheres, near-pole, identical points, Direct as well as Inverse.
- Check the v1 gap: rhumb distance on the sample route is 515.40 NM; v1 gave 517.10 NM.

## Phase 3: Map data (hybrid)
- Default, offline: bundle Natural Earth coastlines (public domain), simplified for size. Our own renderer draws them in the Chart, Scope and 3D views, so the Combo design is kept.
- Optional "Online map" toggle: OpenStreetMap base layer plus OpenSeaMap seamarks, shown only when there is internet. Route, waypoints and compass are drawn on top, and the app falls back to the offline map if the connection drops.
- Tile source to decide: the public OSM tile servers forbid heavy use by apps, so use a free-tier provider key (MapTiler, Stadia or CARTO) or our own tiles. Attribution is shown on the map. Any API key is not committed to the repo.
- Calculations never depend on the map; they stay exact WGS84. The online layer is display only.
- One projection module feeds all views; the online layer uses Web Mercator, where the rhumb line is straight and the great circle curves.
- Open question: Scope and 3D views stay on the offline data; check whether the online layer works in Chart only.

## Phase 4: Windows app
- Python core, HTML/CSS/JS interface in a pywebview window, packaged as one .exe with PyInstaller.
- Chart view first and default; Scope and 3D views follow as separate steps.
- Features: three calculators, scrolling waypoint table, CSV and GPX export, night mode, Math used page, About page.
- Compass arrow always follows the calculated course.
- Review focus: routes across 180° longitude, near a pole, bad or out-of-range input, very long rhumb legs, zero distance.

## Phase 5: Project hygiene
- `requirements.txt`, `.gitignore`, README with install steps, CI test run.
- Version by git tag; GUI entry point behind `__main__`; paths relative to the script.

## Phase 6: GitHub replacement (Zengas/navigation_calculation)
- `old/` is committed so v1 stays visible; v2 goes at the repo root, built on a new branch and then merged.
- Keep history, no force-push; `v1-legacy` tag already created locally.
- The .exe goes on a GitHub Release.
- Nothing is pushed without the user's explicit go-ahead.

## Deferred: course-method mode
- v1 matched the hand methods from the Patrão de Alto Mar course; the exact method is not known yet.
- Add later from the user's solved exercises; their answers become the reference tests.
- Until then the UI shows no method switch and Math used covers the exact method only.
