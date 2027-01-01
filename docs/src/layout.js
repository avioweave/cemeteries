/**
 * Plot layout + path planning: pure data (no three.js), so it's safe to run off the main thread or
 * in tests, mirroring Boulders' planBoulders()/Surfaces' planRocks() pattern (see this repo's README
 * open questions - this resolves that one: planning is separate from the three.js draw step).
 */
import { makeRng, seedFromLocation } from './rng.js';
import { MARKER_STYLES, pickStyleForAge } from './markers.js';

/**
 * @param {object} opts
 * @param {number} [opts.rows=6] @param {number} [opts.cols=8]
 * @param {number} [opts.rowSpacing=1.8] @param {number} [opts.colSpacing=1.4]
 * @param {number} [opts.seed=1]
 * @param {number|[number,number]} [opts.age=0.5]  fixed age (0..1) or a [min,max] range sampled per plot
 * @param {number} [opts.pathEveryRows=4]  a cross path is inserted every N rows (0 disables cross paths)
 * @param {'straight'|'curved'} [opts.pathStyle='curved']  main-path shape: a ruler-straight line, or a gentle,
 *   seed-driven S-curve (real cemetery paths rarely run arrow-straight down the whole grid)
 * @param {boolean} [opts.perimeterPath=false]  add a path looping just inside the boundary (fits larger cemeteries)
 * @param {number} [opts.margin=1.2]  boundary/fence margin beyond the outermost plot centers
 * @param {string} [opts.style]  force one MARKER_STYLES name for every plot instead of age-weighted pick
 * @param {boolean} [opts.familyPlots=false]  group consecutive plots within a row into shared-age "family" clusters
 */
// The main longitudinal path runs down the middle of the column grid, so (unlike cross paths,
// which land in the already-widened gap between row bands) it needs its OWN reserved gap between
// the two center columns, sized for the path's own width, the widest real marker footprint, room
// for the curved-path sideways excursion, and a small safety margin -- otherwise the path mesh
// visibly runs through (or under) headstones in the columns nearest the center aisle. See
// test/cemeteries.test.mjs "main/cross paths leave real clearance from every plot footprint".
const MAIN_PATH_WIDTH = 1.1; // must match planPaths' `main` path width below
const MAIN_PATH_CURVE_AMPLITUDE = 0.3; // cap used by curvedPolyline for the main path (down from 0.5)
// Largest real marker footprint half-width: the ledger's kerb is width+0.1 (0.9+0.1=1.0 -> half 0.5),
// the obelisk's footing is width*1.6+0.1 at width 0.5 (0.9 -> half 0.45). 0.5 m is the honest worst case.
const PLOT_FOOTPRINT_RADIUS = 0.5;
const AISLE_CLEARANCE_MARGIN = 0.15;
const AISLE_HALF_WIDTH = MAIN_PATH_WIDTH / 2 + PLOT_FOOTPRINT_RADIUS + MAIN_PATH_CURVE_AMPLITUDE + AISLE_CLEARANCE_MARGIN;

export function planCemetery(opts = {}) {
  const rows = opts.rows ?? 6;
  const cols = opts.cols ?? 8;
  const rowSpacing = opts.rowSpacing ?? 1.8;
  const colSpacing = opts.colSpacing ?? 1.4;
  const seed = opts.seed ?? 1;
  const pathEveryRows = opts.pathEveryRows ?? 4;
  const pathStyle = opts.pathStyle || 'curved';
  const perimeterPath = !!opts.perimeterPath;
  const margin = opts.margin ?? 1.2;
  const familyPlots = !!opts.familyPlots;
  const ageRange = Array.isArray(opts.age) ? opts.age : [opts.age ?? 0.5, opts.age ?? 0.5];

  const rng = makeRng(hashSeed(seed));
  const plots = [];
  let familyAge = ageRange[0];
  let rowOffsetY = 0;
  const rowYs = [];
  for (let r = 0; r < rows; r++) {
    // A cross path lands at the midpoint of the gap BEFORE row r (between r-1 and r), so the extra
    // depth that makes room for it must be added going INTO row r, not after it — adding it after
    // (the original bug: checked using r but applied post-push) widened the wrong gap, one row off
    // from where planPaths actually places the crossing, leaving the real gap at the old spacing.
    if (r > 0) {
      const extra = pathEveryRows > 0 && r % pathEveryRows === 0 ? rowSpacing * 0.65 : 0;
      rowOffsetY += rowSpacing + extra;
    }
    rowYs.push(rowOffsetY);
  }
  const totalDepth = rowYs[rows - 1] ?? 0;

  // Reserve a real aisle gap for the main path at the center column split (mirrors the row logic
  // above): columns on/after `splitCol` get pushed outward by `colExtra` so the path running down
  // the middle always has AISLE_HALF_WIDTH of clearance on each side, however tight colSpacing is.
  const totalWidthBase = (cols - 1) * colSpacing;
  const splitCol = Math.ceil(cols / 2);
  const colExtra = Math.max(0, AISLE_HALF_WIDTH * 2 - colSpacing);
  const totalWidth = totalWidthBase + colExtra;

  for (let r = 0; r < rows; r++) {
    if (familyPlots && (r % 3 === 0)) familyAge = rng.range(ageRange[0], ageRange[1]);
    for (let c = 0; c < cols; c++) {
      const xRaw = c * colSpacing + (c >= splitCol ? colExtra : 0);
      const x = xRaw - totalWidth / 2;
      const y = rowYs[r] - totalDepth / 2;
      const plotSeed = seedFromLocation({ x, y }, 'plot', seed);
      const plotRng = makeRng(plotSeed);
      const age = familyPlots ? familyAge : plotRng.range(ageRange[0], ageRange[1]);
      const style = opts.style && MARKER_STYLES.includes(opts.style) ? opts.style : pickStyleForAge(age, plotRng);
      const rotation = (plotRng.next() - 0.5) * 0.08; // plots aren't perfectly machine-aligned
      plots.push({ row: r, col: c, x, y, age, style, seed: plotSeed, rotation });
    }
  }

  const pathRng = makeRng(hashSeed(seed) ^ 0x7a3c19);
  // The aisle gap sits between columns splitCol-1 and splitCol; its midpoint is only x=0 when cols
  // is even (equal columns either side). For odd cols, one side has an extra column, so the real
  // midpoint is offset from 0 — the main path must follow that actual midpoint, not an assumed center.
  const leftAisleColX = (splitCol - 1) * colSpacing - totalWidth / 2;
  const rightAisleColX = splitCol * colSpacing + colExtra - totalWidth / 2;
  const aisleCenterX = cols > 1 ? (leftAisleColX + rightAisleColX) / 2 : 0;
  const paths = planPaths({ rows, cols, rowYs, totalWidth, totalDepth, pathEveryRows, colSpacing, pathStyle, rng: pathRng, aisleCenterX });
  const boundary = {
    minX: -totalWidth / 2 - margin, maxX: totalWidth / 2 + margin,
    minY: -totalDepth / 2 - margin, maxY: totalDepth / 2 + margin,
  };
  if (perimeterPath) {
    const inset = margin * 0.45;
    paths.push({
      kind: 'loop',
      width: 0.8,
      points: [
        [boundary.minX + inset, boundary.minY + inset], [boundary.maxX - inset, boundary.minY + inset],
        [boundary.maxX - inset, boundary.maxY - inset], [boundary.minX + inset, boundary.maxY - inset],
        [boundary.minX + inset, boundary.minY + inset],
      ],
    });
  }
  return { plots, paths, boundary, rows, cols, seed };
}

/** Samples a gently curving polyline between two points, offset sideways by a seeded sine wave — a
 * winding path reads as more natural than a single ruler-straight segment. */
function curvedPolyline(p0, p1, amplitude, rng) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len; // perpendicular to the segment
  const phase = rng.range(0, Math.PI * 2);
  const waves = rng.range(1.1, 1.8);
  const steps = 10;
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = [p0[0] + dx * t, p0[1] + dy * t];
    const edgeTaper = Math.sin(Math.PI * t); // pinch to exactly the endpoints, no kink at the ends
    const offset = Math.sin(phase + t * Math.PI * waves) * amplitude * edgeTaper;
    points.push([x + nx * offset, y + ny * offset]);
  }
  return points;
}

function planPaths({ rows, cols, rowYs, totalWidth, totalDepth, pathEveryRows, colSpacing, pathStyle, rng, aisleCenterX = 0 }) {
  const paths = [];
  const halfW = totalWidth / 2 + colSpacing * 0.5;
  // One longitudinal path down the middle of the grid, straight or gently winding, centered on the
  // REAL aisle gap (aisleCenterX), not an assumed x=0 — see planCemetery's aisleCenterX comment.
  const mainStart = [aisleCenterX, -totalDepth / 2 - 0.6], mainEnd = [aisleCenterX, totalDepth / 2 + 0.6];
  const mainPoints = pathStyle === 'curved'
    ? curvedPolyline(mainStart, mainEnd, MAIN_PATH_CURVE_AMPLITUDE, rng)
    : [mainStart, mainEnd];
  paths.push({ kind: 'main', points: mainPoints, width: 1.1 });
  if (pathEveryRows > 0) {
    for (let r = pathEveryRows; r < rows; r += pathEveryRows) {
      const y = (rowYs[r] + rowYs[r - 1]) / 2 - totalDepth / 2;
      const crossStart = [-halfW, y], crossEnd = [halfW, y];
      const crossPoints = pathStyle === 'curved'
        ? curvedPolyline(crossStart, crossEnd, Math.min(0.4, colSpacing * 0.3), rng)
        : [crossStart, crossEnd];
      paths.push({ kind: 'cross', points: crossPoints, width: 0.9 });
    }
  }
  return paths;
}

function hashSeed(seed) {
  return typeof seed === 'number' ? seed >>> 0 : seedFromLocation({ x: 0, y: 0 }, String(seed), 0);
}
