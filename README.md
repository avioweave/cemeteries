<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" height="32" alt="AvioWeave" align="left"></a>

# AvioWeave Cemeteries

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


A procedural library for cemetery geometry: grave markers, plot layout, burial structures, mourning and
maintenance objects, and the winding paths and weathering that make a graveyard read as old or recent, cared-for
or overgrown — for three.js scenes in a browser flight sim + county sim. Part of the
[AvioWeave](https://github.com/avioweave) family. All AvioWeave libraries: https://github.com/avioweave (site:
https://avioweave.github.io/)

**Status: real, working v0.1.0.** Five procedural marker styles, plot-grid layout, a path network, a boundary
fence/wall, and a single age/weathering parameter that drives the same generator from a freshly-placed modern
plot to a century-weathered, moss-streaked one — all built, tested and demoed below. The catalog/vision sections
further down still describe the larger scope (mourning objects, statuary, historical reference material) that
isn't built yet; see [docs/CATALOG.md](docs/CATALOG.md) for the per-item status as that grows.

## What's shipped (v0.1.0)

- **Marker styles** (`src/markers.js`, `MARKER_STYLES`): `upright_slab` (arched tablet with a recessed epitaph
  panel), `ledger` (flat slab + kerb), `obelisk` (stepped pedestal + tapered shaft + pyramidion cap), `cross`
  (Latin, optionally Celtic with a ring), `military_flat` (flush government-style marker), `crypt` (compact
  single-family stone vault: gabled roof, inset door, name plaque — sized to one plot, not a walk-in building).
  Every style is built from several combined three.js primitives (`BoxGeometry`/`CylinderGeometry`/
  `ConeGeometry`/`ExtrudeGeometry`/`TorusGeometry`), not a single placeholder box.
- **Age/weathering** (`src/weathering.js`, `weatheringState(age, rng)`): one `age` value (0 = new, 1 = Civil
  War-era) drives moss (climbs from the base), lichen (blotchy patches), mineral staining (streaks from the
  top down), stone tint, settling tilt/sink, and epitaph legibility — all painted as per-vertex color so the
  *same generator* produces a tended modern plot or an old overgrown one. `AGE_PRESETS` gives named bands
  (`new`, `recent`, `decades`, `century`, `civil_war`).
- **Plot layout** (`src/layout.js`, `planCemetery(opts)`): a pure, worker-safe planning function (no three.js) —
  rows/cols grid, per-plot age sampling (fixed or a `[min,max]` range), age-weighted style selection
  (`pickStyleForAge`), optional `familyPlots` age clustering, a longitudinal path (gently curved by default, or
  `pathStyle:'straight'`) plus periodic cross paths, an optional `perimeterPath` loop just inside the boundary,
  and a boundary rectangle with margin. This resolves the README's old open question: planning is separate from
  the three.js draw step, the same way Boulders/Surfaces split `planBoulders()`/`planRocks()` from their draw
  calls.
- **Paths** (`src/paths.js`, `buildPath`/`buildPaths`): a ribbon mesh along a polyline with a jittered edge and
  per-vertex shading (gravel or dirt), not a flat-shaded rectangle. The polyline itself now varies by layout
  (curved main path, optional perimeter loop), not just one fixed straight-line topology.
- **Boundary** (`src/fence.js`, `buildBoundary`): a low iron picket fence (posts, two rails, pickets, spiked
  tops) or a stone wall (irregular jittered top, capstones), around a rectangular boundary, with an optional
  gate gap flanked by decorative entrance pillars (taller iron posts with ball finials, or stone piers with
  capstones) so the gate reads as a real entrance rather than just a break in the line.
- **`buildCemetery(plan, opts)`** (`src/build.js`): assembles markers + paths + boundary from a `planCemetery()`
  plan into one `THREE.Group`.
- **Deterministic seeding** (`src/rng.js`): `seedFromLocation`-style hashing, the same pattern Trees/Surfaces/
  Boulders use, so a given plot reproduces an identical marker/weathering on every revisit.

### Install / use

```js
import { planCemetery, buildCemetery } from '@lewismoten/avioweave-cemeteries';

const plan = planCemetery({ rows: 6, cols: 8, seed: 7, age: [0, 0.1] }); // tended/modern
// const plan = planCemetery({ rows: 6, cols: 8, seed: 7, age: [0.75, 1] }); // old/overgrown
const cemetery = buildCemetery(plan, { boundaryType: 'iron' }); // or 'stone' / null
scene.add(cemetery);
```

### Demo

Live: **https://avioweave.github.io/cemeteries/** (`docs/index.html`). Orbit a plot grid, switch to "every
marker style" or "same style, every age band", and try the Tended/modern vs. Old/overgrown presets.

| Tended / modern (iron fence, age 0–0.12) | Old / overgrown (stone wall, age 0.75–1) |
|---|---|
| ![tended](docs/screenshots/tended-iron-fence.png) | ![overgrown](docs/screenshots/overgrown-stone-wall.png) |

| Marker styles close-up (slab, obelisk, cross visible) |
|---|
| ![marker styles](docs/screenshots/marker-styles.png) |

### Tests

`npm test` — 31 unit tests (`test/cemeteries.test.mjs`): deterministic seeding, weathering scales with age and
stays in range, every marker style (including `crypt`) builds real multi-part geometry with vertex colors (not a
24-vertex box), layout has no overlapping plots and stays inside its own boundary, curved vs. straight path
sampling, the perimeter loop path, paths/boundary build the expected part counts, gate pillars appear exactly
when a gate does, and an explicit check that an old/overgrown plan's average age is higher than a tended one's.

## Why this repo, and what it supersedes

[avioweave/buildings](https://github.com/avioweave/buildings) already has a `cemetery` building type in its
catalog (`src/catalog.js`):

```js
cemetery: { label: 'Cemetery', category: 'open', zoning: 'institutional', ..., features: ['headstones', 'fence'],
  open: true, size: [60, 40, 2], note: 'plain headstones in rows (no text), fence and gate' }
```

That's deliberately minimal: one generic footprint type so a cemetery-zoned parcel isn't a blank lot, with plain
unmarked headstones in rows and a fence — a placeholder, not a cemetery-generation system. This repo is where the
real depth goes: grave and marker *variety* (not one headstone shape repeated), plot layout and family groupings,
burial structures beyond a fence (crypts, mausoleums, ledger slabs), mourning objects, path networks, age-driven
weathering, and the historical references Lewis asked for (Civil War-era plots, a cannon monument, a wind/whisper
phone). **This repo feeds detail into that placeholder rather than duplicating it** — once it has real geometry,
`buildings`' `cemetery` type should call into this library the way it already defers tall structures and silos to
other layers (see `NOT_HERE` in its catalog), and `buildings`' own README/catalog note should point here. That
hand-off is tracked as an open question below, not done yet.

## Catalog (organized from Lewis's list)

Every item below came from Lewis directly. Grouped into categories for scannability; see
[docs/CATALOG.md](docs/CATALOG.md) for the same list with a one-row-per-item status table.

| Category | Items |
|---|---|
| **Burial structures** | crypt, mausoleum, ledger slabs (flat grave-covering stone slabs) |
| **Grave types & markers** | graves, markers (general), headstones, obelisks, Celtic crosses, weathered wooden markers (older/historic plots), family plot curbing (low stone borders around a grouped family plot), fresh earth mounds (recent graves), sunken earth mounds (settled/older graves) |
| **Statuary & monuments** | statues (incl. weathered angels), cannons as cemetery monuments (see Prospect Hill, below) |
| **Mourning objects** | wreaths, flags, flowers, wilted bouquets, flower vases, candles |
| **Site structures (cemetery-adjacent, not owned here — see Coordination)** | church, administrative building, caretaker shed, groundskeeper building, mausoleum (shared with Burial structures above), crematorium, funeral home |
| **Perimeter & access** | iron fence, perimeter stone walls, entrance gates, pillars |
| **Service mechanisms** | hearse, grave-lowering device (the mechanism that lowers a casket into the grave), interment canopy (for rain/snow graveside services), casket, urn |
| **Memorial technology** | whisper phone (cemetery audio memorial intercom — see below) |
| **Grounds & vegetation (not owned here — see Coordination)** | cypress trees, weeping willows, hedges, gnarled/dead trees |
| **Grounds detail (owned here)** | grass tufts, weeds, moss clumps, fallen leaves, root networks lifting/cracking older headstones |
| **Pathways** | winding gravel/stone path network, gravel paths, dirt paths |
| **Furniture & tools** | stone benches, wrought-iron lanterns, gas lanterns, shovels, wheelbarrows, watering cans |
| **Weathering & aging (applies across the above)** | cracks, moss streaks, lichen, aged stonework, worn/legible epitaphs, puddles, mud, weathered plaques |
| **Historical reference (sourcing target, not a mesh category)** | old Civil War graves, Mosby's cavalry connection, Prospect Hill (Front Royal, VA) as a real local landmark with a cannon-flanked monument |

Everything in this table is **vision/scope** right now — nothing is built. See
[docs/CATALOG.md](docs/CATALOG.md) for per-item status as the library grows.

## The shared-material/weathering-variant approach

This project family already solved "how do you get believable variety without authoring a unique mesh for every
instance," twice, and this repo should reuse that pattern rather than invent a third:

- **[avioweave/decals](https://github.com/avioweave/decals)**: a small catalog of reusable shapes (road markings,
  tiedowns, hold lines) stored once and placed by reference — `{catalog_id, position, rotation, scale, color}` —
  instead of a unique shape per placement. "Few shapes, reused widely" is the project's explicit rule there.
- **[avioweave/buildings](https://github.com/avioweave/buildings)**: one procedural catalog (`CATALOG` in
  `src/catalog.js`) of building *types*, each a parametric recipe (footprint/height/roof/era/zoning → walls, roof,
  trims, type-specific features) rather than a fixed model per building.

Headstones and other markers here should follow the same idea: a small set of **base marker meshes** (a slab
shape, an obelisk shape, a Celtic-cross shape, a rounded-top tablet, a ledger slab, a wooden-marker silhouette —
roughly one per real-world marker *form*, not one per grave) combined with:

- **Weathering texture variants** (lichen coverage, moss streaking, crack decals, epitaph legibility, stone color/
  mineral-staining) painted in code the way Trees/Plants paint their bark and leaf textures, so the same obelisk
  mesh reads as freshly-cut granite in one plot and a century-weathered, moss-streaked stone in another.
- **Per-instance seeded variation** (`seedFromLocation`-style hashing, the same pattern Trees/Surfaces/Boulders
  already use) so a given plot's headstone looks the same on every revisit, without needing a database of unique
  meshes.
- **Age-driven state**, similar to how Trees carries a `life` state (`alive`/`snag`/`fallen`/...): a marker's age
  (recent vs. decades vs. Civil War-era) should drive which weathering variant and which base mesh (newer plots
  skew toward polished granite tablets/ledger slabs; older/historic plots skew toward weathered wooden markers,
  hand-cut obelisks, and lichen-heavy stone) rather than needing separate authored content per era.

This keeps the draw-call and authoring cost where Trees/Boulders/Decals already proved it works: a handful of base
shapes, instanced/placed heavily, read as "a real cemetery" through pattern and weathering variety — not through
every grave being a unique model.

## Coordination with other AvioWeave repos (avoid duplicating geometry)

This repo's job is the cemetery-*specific* content: markers, graves, plot layout, mourning/maintenance objects,
paths, and the historical references below. It explicitly does **not** own:

- **Buildings**: church, mausoleum, administrative building, and caretaker/groundskeeper shed are building
  *types* that belong in [avioweave/buildings](https://github.com/avioweave/buildings)' catalog (per the
  family's standing rule to reuse that generator for any "a building" need — see `avioweave-family-expansion`
  skill). If those types don't exist yet there, they should be added to `buildings`' `CATALOG` following its
  existing pattern (a feature function per distinguishing detail), not built fresh here. This repo places
  instances of those building types within a cemetery layout; it does not generate the buildings themselves.
- **Vegetation**: cypress trees, weeping willows, gnarled/dead trees belong to
  [avioweave/trees](https://github.com/avioweave/trees) (species + life-state system already covers dead/
  snag/leaning forms); hedges belong to [avioweave/plants](https://github.com/avioweave/plants) or wherever
  hedges/shrubs end up living in that repo. This repo places them at cemetery-appropriate density/arrangement
  (rows along a perimeter, a willow over an older section) but does not duplicate their mesh generation.
- **Rock-type materials** (stone wall, obelisk granite, etc.), if and when a second consumer need arises, follow
  [avioweave/materials](https://github.com/avioweave/materials)' promotion rule (used in 2+ repos or generic) the
  same way `avioweave/boulders` defers its rock-type PBR presets there rather than shipping its own.

## Historical reference: Prospect Hill Cemetery, Front Royal, VA

Lewis specifically called out old Civil War graves, a Mosby's cavalry connection, and a cannon as a cemetery
monument. Researched briefly to ground this instead of guessing:

**Prospect Hill Cemetery**, Front Royal, Virginia (Warren County — the same county AvioWeave Sim models) is a real,
documented site matching exactly this description:

- At its entrance stands the **Mosby's Men Monument** (erected 1899 by survivors of Mosby's Command), flanked by
  **two 30-pounder Parrott rifled cannons**. It memorializes seven of Mosby's Rangers executed as prisoners of war
  near the site in September 1864, during the Mosby–Sheridan feud of the Civil War.
- A circular plot called **Soldiers' Circle** holds the remains of 276 Confederate soldiers, one representing
  each Confederate state — a real precedent for a dedicated historic/Civil War section within a cemetery layout,
  distinct from the newer plots around it.
- The hill itself was used as a Confederate observation/artillery position during the May 23, 1862 Battle of
  Front Royal (the opening battle of Stonewall Jackson's Valley Campaign).
- Oldest marked grave on record dates to 1802, giving the site genuine old-stone-to-new-stone age range to model
  (weathered 1800s stones through contemporary granite).

This is a strong, real-world reference for the "old Civil War graves" category above — a cannon-flanked monument,
a circular historic-soldier plot, and a clear age gradient across the grounds — and should be the concrete target
when that section of the catalog gets built, rather than an invented generic "old graves" area. Source: Prospect
Hill Cemetery's own site (prospectcemetery.org) and Civil War marker trackers (stonesentinels.com, hmdb.org); not
yet cross-checked against a second independent source for every date/number above — flag before treating any
specific figure (cannon caliber, soldier count) as load-bearing for content.

## Historical reference: the "whisper phone" / wind phone

Lewis's "whisper phone" is a real, if still fairly new and uncommon, cemetery feature — more commonly called a
**wind phone** (from the Japanese *kaze no denwa*, "telephone of the wind"): a disconnected rotary phone in a
booth or box, meant for speaking to someone who has died, with no dial tone or line on the other end. The original
was installed in a private garden in Otsuchi, Japan by Itaru Sasaki in 2010 and opened to the public after the
2011 earthquake/tsunami; the idea has since spread to cemeteries and grief-support sites worldwide, including a
wind phone at Historic Oakwood Cemetery in Raleigh, NC. "Whisper phone" turns up as a real alternate name for the
same object in at least one first-hand account of finding one in a cemetery. Treat this as a **memorial object
type**, not a working building — a small booth/kiosk with an old-style phone, meant to be placed, not interacted
with mechanically.

## Open questions

- Exact hand-off mechanism to `avioweave/buildings`' `cemetery` catalog entry now that this repo has real
  geometry — does `buildings` call into this library, or does this library's cemetery-layout function place
  `buildings` instances for church/mausoleum/shed and draw everything else itself? Still undecided; `buildings`'
  `cemetery` catalog entry is unchanged for now.
- Base-mesh count per marker form (how many obelisk variants, how many headstone silhouettes) before visible
  repetition shows at cemetery scale — same open question Boulders has for rock shapes; v0.1.0 ships one base
  mesh per style plus weathering/tint variety; a second visual pass once a full cemetery is on screen at scale
  may add more base silhouettes per style.
- Where crematorium and funeral home end up: they are cemetery-*adjacent* in Lewis's list but may not sit inside
  a cemetery parcel at all (a funeral home is often a separate commercial lot). Candidate home is
  `avioweave/buildings` as ordinary commercial/institutional building types, with this repo only handling the
  case where one sits on cemetery grounds. Not yet decided.

## License

MIT.
