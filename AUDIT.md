# v0.2.0 audit: genuine gaps found, what was fixed, what's honestly still missing

Audited against the task's checklist (headstone variety, weathering/moss, mausoleum/crypt options, fence/gate
types, path layout variety, broken links/console errors on the live Pages demo). This repo was cloned fresh from
`f729ab1` (v0.1.0) first and exercised for real (26/26 tests passing, live demo loaded, network requests checked)
before anything was changed — see the commit history for the pre-audit baseline.

## What v0.1.0 already had (no gap — verified, not assumed)

- **Headstone variety**: five real procedural styles (`upright_slab`, `ledger`, `obelisk`, `cross` w/ optional
  Celtic ring, `military_flat`), each multiple combined three.js primitives with per-vertex weathering, not a
  repeated box. Confirmed by reading `src/markers.js` and running `createMarker()` for each style.
- **Weathering/moss**: `weatheringState(age, rng)` already drives moss (base-up), lichen (blotchy patches),
  mineral staining (top-down streaks), stone tint, settling tilt/sink and epitaph legibility from one `age`
  value, painted per-vertex in `paintStone()`. This was already solid; no change needed.
- **Live Pages demo**: loaded cleanly at https://avioweave.github.io/cemeteries/, canvas renders, no console
  errors, every asset the page references (`demo.css`, `demo.js`, vendor three.js + addons, every `src/*.js`,
  favicon, icon, all three screenshots) returned HTTP 200 on a fresh `fetch()` check from the live page itself.
  **No broken links or console errors found** — this part of the brief was a clean bill of health, not a gap.

## Genuine gaps found and fixed in this pass (v0.2.0)

1. **Mausoleum/crypt options** — `docs/CATALOG.md` itself listed "Crypt" as `vision` (no geometry). Added
   `createCrypt()` in `src/markers.js` (6th `MARKER_STYLES` entry): a compact single-family stone vault — gabled
   roof (two sloped slabs + ridge), footing, walls, an inset dark door panel, and a small name plaque — built
   from the same primitive/weathering pipeline as the other five styles, sized to fit one plot. It's picked
   rarely by `pickStyleForAge` (a family vault is not a common choice, weight rises slightly with age). This is
   **not** a walk-in mausoleum with an interior — that remains, correctly, a candidate building type for
   `avioweave/buildings` per this repo's own README ("Why this repo" section), which this repo places instances
   of rather than building. That scope boundary was already a deliberate decision in v0.1.0, not a bug; it's
   reiterated below under "still open" for clarity, not re-litigated.

2. **Fence/gate types** — the gate was previously just a gap in the fence line with no structure of its own
   (catalog listed "Pillars" and the decorative half of "Entrance gates" as `vision`). Added
   `buildGatePillars()` in `src/fence.js`: taller iron posts with ball finials (iron boundary) or stone piers
   with capstones (stone boundary) flanking the gate gap on both boundary types. Covered by two new tests
   (`buildBoundary` child-count with/without a gate, explicit `getObjectByName('cemetery-gate-pillars')` checks).

3. **Path layout variety** — every call to `planCemetery()` previously produced the exact same path topology
   (one dead-straight main path, straight cross paths at fixed intervals) regardless of seed; only the *row*
   position of the cross paths varied. Added `pathStyle` (`'curved'` default, `'straight'` for the old behavior)
   which samples the main and cross paths as a seeded, gently tapering S-curve polyline instead of two bare
   endpoints — a real cemetery path rarely runs ruler-straight the whole way. Also added `perimeterPath` (a
   closed loop path just inside the boundary, for larger layouts). Covered by two new tests asserting the curved
   path is non-collinear, pinches to the same endpoints as the straight case, and that the loop stays inside the
   boundary and closes on itself.

All three additions are wired through `src/index.js`'s public exports, mirrored into `docs/src/*.js` (the Pages
demo's own copy of the source — checked this diverges from `src/` and kept both in sync), and verified live:
served the updated `docs/` locally, loaded the demo, and visually confirmed the crypt (in both the plot-grid and
"every marker style" scenes), the gate pillars, and the curved main path/gate combination all render as
expected. Test suite: 26 → 31 passing (`npm test`), all green.

## Gaps intentionally NOT fixed here — honestly still missing, not faked

These remain `vision` in `docs/CATALOG.md` and are genuinely out of scope for this pass, not quietly worked
around with placeholder geometry:

- **Full walk-in mausoleum** (with an interior) — scope boundary, belongs in `avioweave/buildings` per this
  repo's own README; only a compact exterior-only crypt was added here.
- **Statuary**: weathered angel statues, general statues, the two Parrott-rifle cannon monuments modeled after
  Prospect Hill — these need sculptural reference geometry (believable human/animal figures) well beyond the
  primitive-combination approach this repo otherwise uses; building a convincing angel statue from boxes/
  cylinders/cones would be a placeholder-quality result, which the brief explicitly asked not to fake.
- **Mourning objects**: wreaths, flags, flowers, vases, wilted bouquets, candles — small placeable decor items;
  none built, no mesh assets sourced for them, and none were quietly stubbed in to pad the count.
- **Grounds detail**: grass tufts, weeds, standalone moss clumps (distinct from the per-vertex moss already on
  markers), fallen leaves, root networks lifting/cracking headstones, mud — mostly belongs to `avioweave/plants`
  /`avioweave/surfaces` per the catalog's own "external" notes, or is a genuinely separate ground-texture system
  this repo doesn't have yet.
- **Family plot curbing**, **fresh/sunken earth mounds**, **weathered wooden markers** — plausible, buildable
  future marker/grounds variants flagged in the catalog; not attempted this pass to keep the change set scoped
  to the brief's explicit checklist (headstone variety already had 6 real styles after the crypt addition).
- **Service mechanisms** (casket, hearse, lowering device, interment canopy), **furniture & tools** (benches,
  lanterns, shovels, wheelbarrows, watering cans), **memorial technology** (whisper/wind phone), **historical
  reference builds** (Civil War graves, Mosby connection, the Prospect Hill site itself) — all unchanged `vision`
  items from the existing catalog; none required by the brief's checklist and none touched here.

Nothing above was faked with a placeholder mesh to make the catalog look more complete than it is — each is
left exactly as `vision` in `docs/CATALOG.md`, same as before this audit.

---

# v0.2.1 cross-audit: real path/plot overlap bug found and fixed

Audited as part of a cross-repo pass also covering avioweave/decals and avioweave/water. Cloned
fresh from the v0.2.0 state (the prior AUDIT.md in this repo), ran the existing 31 tests (all green),
loaded the live demo in a real browser with console/error capture wired in before the page loaded —
**zero console errors, no broken asset links**, same clean result as the v0.2.0 audit recorded.

## Genuine bug found and fixed: paths overlapping headstones

The brief asked whether cemeteries' paths/markers respect the buildings-repo layout-rule pattern
(reachability/no-overlap validation, see `avioweave/buildings`' `src/layout.js` `validateLayout`).
They did not: `planCemetery()` had no equivalent check that its own path network stays clear of the
plots it lays out, and it turned out the main path genuinely did not:

1. **Main (longitudinal) path ran through headstones.** With the demo's own default settings
   (`rows:6, cols:8`), the center aisle between the two middle columns was only `colSpacing` (1.4m)
   wide — not enough for the 1.1m-wide path plus any real marker's footprint (ledger/obelisk footings
   are ~0.9-1.0m wide). Measured worst-case clearance before the fix: **-0.84m** for the curved path,
   **-0.35m** even for the old straight path (this is not a regression introduced by the v0.2.0 curve
   feature — it was already broken, the curve just made it more visible). Fixed by reserving a real
   aisle gap at the center column split (mirrors the existing row-gap-for-cross-paths pattern) sized
   from the path width, the worst-case marker footprint (0.5m half-width), the curve excursion budget,
   and a safety margin.
2. **A second, independent bug surfaced once #1 was fixed**: the row-gap widening for cross paths
   was applied to the gap *after* the crossing row (`r`/`r+1`) instead of the gap the crossing
   actually sits in (`r-1`/`r`) — an off-by-one in when `extra` depth was added relative to
   `rowYs.push()`. This meant periodic cross paths (every `pathEveryRows`) were never actually using
   their reserved widened gap; they sat in the ordinary, unwidened row spacing instead, which was
   tight enough to also clip plot footprints at some row/col combinations (confirmed: `rows:4 cols:5`
   gave clearance -0.15m). Fixed by moving the `extra` addition to apply going *into* row `r`, not
   after it.
3. **Odd column counts**: fixing #1 with a fixed aisle-gap-at-split also exposed that the true aisle
   midpoint isn't always `x=0` — it only is when `cols` is even. For odd `cols` the split is
   asymmetric (one more column on one side), so the main path (previously hardcoded to `x=0`) needs
   to follow the actual computed aisle midpoint instead. Fixed by computing and passing the real
   `aisleCenterX` through to path planning.

All three were caught and fixed via TDD: a new test,
`'main/cross paths leave real clearance from every plot footprint (no headstone buried under the
path)'` in `test/cemeteries.test.mjs`, checks real geometric clearance (path half-width + worst-case
marker footprint radius) between every planned path and every plot, across both path styles, four
row/col combinations, and 12 seeds each (later widened to 8 grid shapes x 200 seeds manually — worst
observed clearance after the fix: +0.15m, exactly the intended safety margin, confirming the fix
holds even at extreme aspect ratios like `rows:1 cols:6`). The test failed against the pre-fix code
(RED), and passes now (GREEN) — `npm test`: 31 → 32 passing. `docs/src/layout.js` (the Pages demo's
own mirror) was updated to match. Verified live: served the updated `docs/` locally, loaded it in a
real browser, screenshot-confirmed the wider, visibly clear center aisle with headstones no longer
intersecting the path — zero console errors.

## Why the v0.2.0 audit didn't catch this

The prior pass added path-shape tests ("curved paths are not collinear", "pinches to the same
endpoints") and plot-grid tests ("no overlapping positions", "boundary encloses every plot"), but
nothing checked paths against plots — the two systems were tested independently and never against
each other. This is the same class of gap the `webgl-scene-headless-testing` skill calls out for any
two independently-placed object systems: each one looking individually correct proves nothing about
whether they collide with each other.

## Buildings layout-rule pattern: genuinely different problem shape, not a missed reuse opportunity

`avioweave/buildings`' `src/layout.js` validates a **room graph** (rectangles + doors, reachability
via BFS, same-floor overlap). Cemeteries' `planCemetery()` is a **flat site plan** (plot grid + path
polylines + boundary rectangle) — there's no room/door graph here to reuse that machinery for. The
real structural parallel that *was* missing (and is now fixed) was the general principle buildings'
layout tests encode: **validate that placed things don't collide with each other**, not the specific
BFS/room-graph data structure. No code should be shared between the two; the new clearance test is
the cemeteries-appropriate equivalent of buildings' overlap check, written for this repo's own data
shape.

## Cross-repo integration: still no real wiring to `avioweave/buildings`

Confirmed again (as the v0.2.0 audit already flagged): `buildings`' `cemetery` catalog entry
(`src/catalog.js`) is still the same minimal placeholder (plain unmarked headstones in rows, a fence)
and does not call into this library. **Needs Lewis's decision** (already an open question in this
repo's README, restated here because it's still unresolved): does `buildings` call into
`avioweave/cemeteries` for its `cemetery` type, or does this library place `buildings` instances
(church/mausoleum/shed) and draw everything else itself? No code change made either side pending that
decision.

## Not touched

Everything the v0.2.0 AUDIT.md already listed as intentionally-out-of-scope (statuary, mourning
objects, grounds detail, family plot curbing, service mechanisms, furniture/tools, historical
reference builds) remains exactly as `vision` — nothing here expands that scope; this pass only
fixed the path/plot overlap bug and re-verified the live demo.
