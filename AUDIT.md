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
