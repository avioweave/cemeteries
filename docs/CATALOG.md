# Cemeteries catalog

Every cemetery element Lewis asked this repo to scope, one row per item, with a status. All items are currently
**vision** (described/researched, no geometry yet) unless noted. See the main [README](../README.md) for how
these group into categories, the shared-mesh/weathering-variant approach, and which items are owned by sibling
repos instead (buildings, trees, plants).

Status key:
- **vision** — named and scoped in this doc; no design or code yet.
- **planned** — has a concrete design decision (data shape, mesh approach) written down, still no code.
- **built** — real, working geometry/code exists in this repo.
- **external** — owned by a sibling AvioWeave repo; this repo only places instances of it.

**v0.1.0 shipped:** five marker styles (`upright_slab`, `ledger`, `obelisk`, `cross` incl. Celtic ring, `military_flat`
via `src/markers.js`), plot-grid layout + family plots (`src/layout.js`), a path network (`src/paths.js`), an iron
fence / stone wall boundary (`src/fence.js`), and age/weathering (moss, lichen, mineral staining, tilt, sink,
epitaph legibility — `src/weathering.js`). See the main README's "What's shipped" section for the public API.

| Item | Category | Status | Notes |
|---|---|---|---|
| Casket | Service mechanisms | vision | Likely only ever seen mid-interment-scene, not as a standalone placed object. |
| Hearse | Service mechanisms | vision | A vehicle; may belong with AvioWeave Sim's vehicle set rather than being modeled here. |
| Grave-lowering device | Service mechanisms | vision | The mechanism that lowers a casket into the grave at an interment. |
| Interment canopy | Service mechanisms | vision | Portable canopy for graveside services in rain/snow. |
| Crypt | Burial structures | built | `crypt` style in `src/markers.js` — compact single-family stone vault (gabled roof, inset door, name plaque), sized to one plot. Not a walk-in building; a full walk-in mausoleum interior stays a sibling-repo building type. |
| Mausoleum | Burial structures | external (buildings) | Candidate building type for `avioweave/buildings`' catalog; this repo places instances. |
| Graves (general) | Grave types & markers | vision | The base plot/grave concept before marker type is chosen. |
| Markers (general) | Grave types & markers | vision | Umbrella term; see specific marker forms below. |
| Headstones | Grave types & markers | built | `upright_slab` style in `src/markers.js` — arched tablet, recessed epitaph panel, age-driven weathering. |
| Statues | Statuary & monuments | vision | Includes weathered angel statues specifically called out. |
| Iron fence | Perimeter & access | built | `buildBoundary(boundary, {type:'iron'})` in `src/fence.js` — posts, rails, pickets, spiked tops, optional gate gap. |
| Old Civil War graves | Historical reference | vision | See Prospect Hill Cemetery (Front Royal, VA) in the README as the concrete real-world target. |
| Mosby's cavalry connection | Historical reference | vision | Grounding reference, not a mesh category — see README. |
| Prospect Hill (landmark) | Historical reference | vision | Real site researched in README: cannon-flanked monument, Soldiers' Circle, 1802+ graves. |
| Cannons as cemetery monuments | Statuary & monuments | vision | Modeled after Prospect Hill's two 30-pounder Parrott rifles. |
| Wreaths | Mourning objects | vision | |
| Flags | Mourning objects | vision | Includes veteran grave flags. |
| Flowers | Mourning objects | vision | |
| Church | Site structures | external (buildings) | `avioweave/buildings` building type; this repo places instances. |
| Administrative building | Site structures | external (buildings) | `avioweave/buildings` building type; this repo places instances. |
| Urn | Service mechanisms | vision | Cremation urn, as a small placeable object (niche/columbarium context). |
| Crematorium | Site structures | vision (location TBD) | Open question in README: may not sit inside a cemetery parcel at all. |
| Funeral home | Site structures | vision (location TBD) | Same open question as crematorium. |
| Ledger slabs | Burial structures / Grave types | built | `ledger` style in `src/markers.js` — flat slab over the grave + a low kerb border. |
| Obelisks | Grave types & markers | built | `obelisk` style in `src/markers.js` — stepped pedestal, tapered shaft, pyramidion cap. |
| Celtic crosses | Grave types & markers | built | `cross` style in `src/markers.js` with `celtic:true` (or a random 40% draw) adds the ring. |
| Weathered wooden markers | Grave types & markers | vision | Older/historic plots; pairs with the age-driven weathering approach in the README. |
| Family plot curbing | Grave types & markers | vision | Low stone border around a grouped family plot. |
| Fresh earth mounds | Grave types & markers | vision | Recent graves. |
| Sunken earth mounds | Grave types & markers | vision | Settled/older graves; contrast case with fresh mounds. |
| Entrance gates | Perimeter & access | built | A gate-width gap in `buildBoundary`'s south side (`src/fence.js`), now flanked by decorative entrance pillars (see "Pillars" row) so it reads as a real gate, not just a break in the fence line. |
| Pillars | Perimeter & access | built | `buildBoundary`'s gate gap (`src/fence.js`, `buildGatePillars`) adds taller iron posts with ball finials (iron boundary) or stone piers with capstones (stone boundary) flanking the gate. |
| Perimeter stone walls | Perimeter & access | built | `buildBoundary(boundary, {type:'stone'})` in `src/fence.js` — jittered top, capstones, optional gate gap. |
| Caretaker sheds | Site structures | external (buildings) | `avioweave/buildings` building type; this repo places instances. |
| Groundskeeper buildings | Site structures | external (buildings) | Same as caretaker sheds; may be the same catalog type. |
| Cypress trees | Grounds/vegetation | external (trees) | Owned by `avioweave/trees`; this repo places at cemetery-appropriate density. |
| Hedges | Grounds/vegetation | external (plants) | Owned by `avioweave/plants` (or wherever shrubs live there). |
| Weeping willows | Grounds/vegetation | external (trees) | Owned by `avioweave/trees`. |
| Gnarled/dead trees | Grounds/vegetation | external (trees) | Covered by Trees' existing `life` states (snag, leaning, fallen). |
| Grass tufts | Grounds detail | vision | |
| Weeds | Grounds detail | vision | |
| Moss clumps | Grounds detail | vision | |
| Fallen leaves | Grounds detail | vision | May reuse Trees' leaf-litter system rather than a new one. |
| Root networks lifting/cracking headstones | Grounds detail | vision | A specific age/damage effect tying grounds detail to marker weathering. |
| Whisper phone | Memorial technology | vision | Researched in README as a real object (more commonly "wind phone"); modeled as a static placed kiosk, not interactive. |
| Stone benches | Furniture & tools | vision | |
| Wrought-iron lanterns | Furniture & tools | vision | |
| Gas lanterns | Furniture & tools | vision | |
| Flower vases | Mourning objects | vision | |
| Wilted bouquets | Mourning objects | vision | Contrast case with fresh wreaths/flowers for age-of-visit variety. |
| Candles | Mourning objects | vision | |
| Shovels | Furniture & tools | vision | Groundskeeping implement. |
| Wheelbarrows | Furniture & tools | vision | Groundskeeping implement. |
| Watering cans | Furniture & tools | vision | Groundskeeping implement. |
| Weathered plaques | Weathering & aging | vision | |
| Statues (angels, weathered) | Statuary & monuments | vision | Duplicate entry with "Statues" above for Lewis's explicit angel callout — same mesh category. |
| Mud | Weathering & aging | vision | Ground-surface condition, possibly via `avioweave/surfaces` rather than built fresh here. |
| Gravel paths | Pathways | built | `buildPath(points, {surface:'gravel'})` in `src/paths.js`. |
| Dirt paths | Pathways | built | `buildPath(points, {surface:'dirt'})` in `src/paths.js`. |
| General weathering/aging | Weathering & aging | built | `weatheringState(age, rng)` in `src/weathering.js` drives moss/lichen/mineral-staining/tilt/sink/legibility from one `age` parameter; puddles/mud/plaques specifically still vision. |
| Winding gravel/stone path network | Pathways | built | `planCemetery()` + `buildPaths()` (`src/layout.js`, `src/paths.js`) — a gently curved main path (default; `pathStyle:'straight'` for the old ruler-straight line) plus periodic curved cross paths, and an optional `perimeterPath` loop just inside the boundary for larger layouts. |

**58 distinct line items** from Lewis's list (some collapse into the same real-world mesh category, e.g. "statues"
and "weathered angels" — noted above rather than silently merged). 13 are built as of v0.2.0 (headstones,
obelisks, Celtic crosses, ledger slabs, crypt, iron fence, perimeter stone walls, entrance-gate gap, entrance
pillars, gravel paths, dirt paths, the path network, and general weathering/aging); this file is the running
status tracker as the library grows.
