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

| Item | Category | Status | Notes |
|---|---|---|---|
| Casket | Service mechanisms | vision | Likely only ever seen mid-interment-scene, not as a standalone placed object. |
| Hearse | Service mechanisms | vision | A vehicle; may belong with AvioWeave Sim's vehicle set rather than being modeled here. |
| Grave-lowering device | Service mechanisms | vision | The mechanism that lowers a casket into the grave at an interment. |
| Interment canopy | Service mechanisms | vision | Portable canopy for graveside services in rain/snow. |
| Crypt | Burial structures | vision | |
| Mausoleum | Burial structures | external (buildings) | Candidate building type for `avioweave/buildings`' catalog; this repo places instances. |
| Graves (general) | Grave types & markers | vision | The base plot/grave concept before marker type is chosen. |
| Markers (general) | Grave types & markers | vision | Umbrella term; see specific marker forms below. |
| Headstones | Grave types & markers | vision | Base mesh form; see README's shared-mesh approach. |
| Statues | Statuary & monuments | vision | Includes weathered angel statues specifically called out. |
| Iron fence | Perimeter & access | vision | |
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
| Ledger slabs | Burial structures / Grave types | vision | Flat grave-covering stone slabs. |
| Obelisks | Grave types & markers | vision | Base mesh form. |
| Celtic crosses | Grave types & markers | vision | Base mesh form. |
| Weathered wooden markers | Grave types & markers | vision | Older/historic plots; pairs with the age-driven weathering approach in the README. |
| Family plot curbing | Grave types & markers | vision | Low stone border around a grouped family plot. |
| Fresh earth mounds | Grave types & markers | vision | Recent graves. |
| Sunken earth mounds | Grave types & markers | vision | Settled/older graves; contrast case with fresh mounds. |
| Entrance gates | Perimeter & access | vision | |
| Pillars | Perimeter & access | vision | Gate/entrance pillars. |
| Perimeter stone walls | Perimeter & access | vision | |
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
| Gravel paths | Pathways | vision | |
| Dirt paths | Pathways | vision | |
| General weathering/aging | Weathering & aging | vision | Umbrella: cracks, moss streaks, lichen, aged stonework, epitaphs, puddles — see README's weathering-variant approach. |
| Winding gravel/stone path network | Pathways | vision | The path-network system as a whole, not a single path segment. |

**58 distinct line items** from Lewis's list (some collapse into the same real-world mesh category, e.g. "statues"
and "weathered angels" — noted above rather than silently merged). None are built yet; this file is the running
status tracker as the library grows past vision/scope.
