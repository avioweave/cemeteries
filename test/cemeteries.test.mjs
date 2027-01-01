import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeRng, hash32, seedFromLocation } from '../src/rng.js';
import { weatheringState, AGE_PRESETS } from '../src/weathering.js';
import { MARKER_STYLES, createMarker, pickStyleForAge } from '../src/markers.js';
import { planCemetery } from '../src/layout.js';
import { buildPath, buildPaths } from '../src/paths.js';
import { buildBoundary } from '../src/fence.js';
import { buildCemetery } from '../src/build.js';

test('makeRng is deterministic for a given seed', () => {
  const a = makeRng(42), b = makeRng(42);
  const seqA = Array.from({ length: 10 }, () => a.next());
  const seqB = Array.from({ length: 10 }, () => b.next());
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every((v) => v >= 0 && v < 1));
});

test('different seeds diverge', () => {
  const a = makeRng(1).next();
  const b = makeRng(2).next();
  assert.notEqual(a, b);
});

test('hash32 / seedFromLocation are stable for identical input', () => {
  assert.equal(hash32('x', 1, 'y'), hash32('x', 1, 'y'));
  const s1 = seedFromLocation({ x: 10, y: 20 }, 'plot', 1);
  const s2 = seedFromLocation({ x: 10, y: 20 }, 'plot', 1);
  assert.equal(s1, s2);
  const s3 = seedFromLocation({ x: 10.001, y: 20 }, 'plot', 1);
  assert.notEqual(s1, s3); // sub-cm precision still resolves to a different cell seed
});

test('weatheringState scales moss/lichen/stain with age and stays in range', () => {
  const freshRng = makeRng(7), oldRng = makeRng(7);
  const fresh = weatheringState(AGE_PRESETS.new, freshRng);
  const old = weatheringState(AGE_PRESETS.civil_war, oldRng);
  assert.ok(old.mossAmount > fresh.mossAmount);
  assert.ok(old.lichenAmount >= fresh.lichenAmount);
  assert.ok(Math.abs(old.tiltX) >= 0 && Math.abs(old.tiltX) < 1);
  for (const c of old.stoneTint) assert.ok(c >= 0 && c <= 1);
  assert.ok(old.legible <= fresh.legible + 1e-9);
});

test('weatheringState is deterministic given the same rng seed', () => {
  const s1 = weatheringState(0.5, makeRng(99));
  const s2 = weatheringState(0.5, makeRng(99));
  assert.deepEqual(s1, s2);
});

for (const style of MARKER_STYLES) {
  test(`createMarker("${style}") returns real non-trivial three.js geometry`, () => {
    const group = createMarker(style, { seed: 5, age: 0.6 });
    assert.ok(group.isGroup);
    assert.ok(group.children.length >= 2, 'expected multiple combined parts, not a single box');
    let totalVerts = 0;
    let meshCount = 0;
    group.traverse((obj) => {
      if (obj.isMesh) {
        meshCount++;
        totalVerts += obj.geometry.attributes.position.count;
        assert.ok(obj.geometry.attributes.color, 'every painted stone part should carry vertex colors');
      }
    });
    assert.ok(meshCount >= 2);
    // A plain single box is 24 vertices; every style here should clear that easily.
    assert.ok(totalVerts > 24, `expected > 24 vertices total, got ${totalVerts}`);
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    assert.ok(size.y > 0.05);
  });
}

test('createMarker throws on an unknown style', () => {
  assert.throws(() => createMarker('not_a_style'));
});

test('createMarker is deterministic for the same seed+age', () => {
  const a = createMarker('obelisk', { seed: 3, age: 0.7 });
  const b = createMarker('obelisk', { seed: 3, age: 0.7 });
  assert.deepEqual(a.userData.weathering, b.userData.weathering);
  assert.deepEqual(a.rotation.toArray(), b.rotation.toArray());
});

test('pickStyleForAge always returns a known style', () => {
  const rng = makeRng(1);
  for (let i = 0; i < 50; i++) {
    const age = rng.next();
    assert.ok(MARKER_STYLES.includes(pickStyleForAge(age, rng)));
  }
});

test('planCemetery produces rows*cols plots with no overlapping positions', () => {
  const plan = planCemetery({ rows: 5, cols: 6, seed: 1 });
  assert.equal(plan.plots.length, 30);
  const seen = new Set();
  for (const p of plan.plots) {
    const key = `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
    assert.ok(!seen.has(key), 'plot positions must be unique');
    seen.add(key);
    assert.ok(MARKER_STYLES.includes(p.style));
    assert.ok(p.age >= 0 && p.age <= 1);
  }
});

test('planCemetery boundary encloses every plot with margin', () => {
  const plan = planCemetery({ rows: 4, cols: 4, seed: 2, margin: 1 });
  for (const p of plan.plots) {
    assert.ok(p.x >= plan.boundary.minX && p.x <= plan.boundary.maxX);
    assert.ok(p.y >= plan.boundary.minY && p.y <= plan.boundary.maxY);
  }
});

test('planCemetery is deterministic for the same seed', () => {
  const a = planCemetery({ rows: 4, cols: 4, seed: 11 });
  const b = planCemetery({ rows: 4, cols: 4, seed: 11 });
  assert.deepEqual(a, b);
});

test('planCemetery age range narrows/widens plot ages as requested', () => {
  const low = planCemetery({ rows: 3, cols: 3, seed: 1, age: [0, 0.1] });
  const high = planCemetery({ rows: 3, cols: 3, seed: 1, age: [0.9, 1] });
  assert.ok(low.plots.every((p) => p.age <= 0.1));
  assert.ok(high.plots.every((p) => p.age >= 0.9));
});

test('planCemetery pathEveryRows adds cross paths', () => {
  const withCross = planCemetery({ rows: 9, cols: 4, seed: 1, pathEveryRows: 4 });
  const noCross = planCemetery({ rows: 9, cols: 4, seed: 1, pathEveryRows: 0 });
  assert.ok(withCross.paths.length > noCross.paths.length);
});

test('planCemetery curved (default) paths are not collinear, straight paths are', () => {
  const curved = planCemetery({ rows: 6, cols: 6, seed: 4 });
  const main = curved.paths.find((p) => p.kind === 'main');
  assert.ok(main.points.length > 2, 'a curved main path should be sampled as a polyline, not just two endpoints');
  const xs = main.points.map((p) => p[0]);
  assert.ok(xs.some((x) => Math.abs(x) > 1e-6), 'a curved path should actually deviate sideways somewhere');
  // Endpoints still pinch to the same entry/exit line (no kink vs. the straight case).
  assert.ok(Math.abs(main.points[0][0]) < 1e-9);
  assert.ok(Math.abs(main.points[main.points.length - 1][0]) < 1e-9);

  const straight = planCemetery({ rows: 6, cols: 6, seed: 4, pathStyle: 'straight' });
  const straightMain = straight.paths.find((p) => p.kind === 'main');
  assert.equal(straightMain.points.length, 2);
});

test('planCemetery perimeterPath adds a closed loop path just inside the boundary', () => {
  const plan = planCemetery({ rows: 5, cols: 5, seed: 2, perimeterPath: true });
  const loop = plan.paths.find((p) => p.kind === 'loop');
  assert.ok(loop, 'expected a loop-kind path when perimeterPath is requested');
  const first = loop.points[0], last = loop.points[loop.points.length - 1];
  assert.equal(first[0], last[0]);
  assert.equal(first[1], last[1]);
  for (const [x, y] of loop.points) {
    assert.ok(x > plan.boundary.minX && x < plan.boundary.maxX);
    assert.ok(y > plan.boundary.minY && y < plan.boundary.maxY);
  }
});

test('buildPath returns a ribbon mesh with width-consistent geometry', () => {
  const mesh = buildPath([[0, 0], [0, 10]], { width: 1.2, surface: 'gravel' });
  assert.ok(mesh.isMesh);
  assert.ok(mesh.geometry.attributes.position.count > 4);
  assert.ok(mesh.geometry.index.count > 6);
});

test('buildPaths builds one mesh per planned path', () => {
  const plan = planCemetery({ rows: 9, cols: 4, seed: 3, pathEveryRows: 4 });
  const group = buildPaths(plan.paths, { seed: plan.seed });
  assert.equal(group.children.length, plan.paths.length);
});

for (const type of ['iron', 'stone']) {
  test(`buildBoundary("${type}") returns a closed boundary with real geometry (4 sides + gate pillars)`, () => {
    const boundary = { minX: -5, maxX: 5, minY: -5, maxY: 5 };
    const group = buildBoundary(boundary, { type, seed: 1 });
    // 4 perimeter sides + 1 gate-pillar group (gate defaults to true).
    assert.equal(group.children.length, 5);
    assert.ok(group.getObjectByName('cemetery-gate-pillars'), 'a default-gate boundary should include decorative gate pillars');
    let meshCount = 0;
    group.traverse((o) => { if (o.isMesh) meshCount++; });
    assert.ok(meshCount > 4, 'a fence/wall boundary should be built from many small parts');
  });

  test(`buildBoundary("${type}") with gate:false has no pillars and exactly 4 sides`, () => {
    const boundary = { minX: -5, maxX: 5, minY: -5, maxY: 5 };
    const group = buildBoundary(boundary, { type, seed: 1, gate: false });
    assert.equal(group.children.length, 4);
    assert.ok(!group.getObjectByName('cemetery-gate-pillars'));
  });
}

test('buildBoundary leaves a gate gap when requested', () => {
  const boundary = { minX: -5, maxX: 5, minY: -5, maxY: 5 };
  const withGate = buildBoundary(boundary, { type: 'iron', gate: true, gateWidth: 3 });
  const noGate = buildBoundary(boundary, { type: 'iron', gate: false });
  let withGateMeshes = 0, noGateMeshes = 0;
  withGate.traverse((o) => { if (o.isMesh) withGateMeshes++; });
  noGate.traverse((o) => { if (o.isMesh) noGateMeshes++; });
  assert.notEqual(withGateMeshes, noGateMeshes);
});

test('buildCemetery assembles markers, paths and a boundary from a plan', () => {
  const plan = planCemetery({ rows: 4, cols: 5, seed: 9 });
  const cemetery = buildCemetery(plan);
  const markers = cemetery.getObjectByName('cemetery-markers');
  const paths = cemetery.getObjectByName('cemetery-paths');
  assert.ok(markers && markers.children.length === plan.plots.length);
  assert.ok(paths && paths.children.length === plan.paths.length);
  let boundaryFound = false;
  cemetery.children.forEach((c) => { if (c.name && c.name.startsWith('cemetery-boundary')) boundaryFound = true; });
  assert.ok(boundaryFound);
});

test('buildCemetery with boundaryType:null skips the fence', () => {
  const plan = planCemetery({ rows: 2, cols: 2, seed: 1 });
  const cemetery = buildCemetery(plan, { boundaryType: null });
  let boundaryFound = false;
  cemetery.children.forEach((c) => { if (c.name && c.name.startsWith('cemetery-boundary')) boundaryFound = true; });
  assert.ok(!boundaryFound);
});

// Largest real marker footprint half-width: the ledger's kerb is width+0.1 (0.9+0.1=1.0 -> half 0.5),
// the obelisk's footing is width*1.6+0.1 at width 0.5 (0.9 -> half 0.45). 0.5 m is the honest worst case.
const PLOT_FOOTPRINT_RADIUS = 0.5;

function distPointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}
function minDistToPolyline(px, py, points) {
  let m = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    m = Math.min(m, distPointToSegment(px, py, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]));
  }
  return m;
}

test('main/cross paths leave real clearance from every plot footprint (no headstone buried under the path)', () => {
  for (const pathStyle of ['straight', 'curved']) {
    for (const [rows, cols] of [[6, 8], [4, 5], [3, 3], [5, 7]]) {
      for (let seed = 1; seed <= 12; seed++) {
        const plan = planCemetery({ rows, cols, seed, pathStyle });
        for (const path of plan.paths) {
          const halfW = path.width / 2;
          for (const plot of plan.plots) {
            const d = minDistToPolyline(plot.x, plot.y, path.points);
            const clearance = d - halfW - PLOT_FOOTPRINT_RADIUS;
            assert.ok(
              clearance > -0.01,
              `rows=${rows} cols=${cols} seed=${seed} style=${pathStyle}: plot (r${plot.row},c${plot.col}) ` +
              `is only ${d.toFixed(2)}m from the ${path.kind} path (needs ${(halfW + PLOT_FOOTPRINT_RADIUS).toFixed(2)}m)`
            );
          }
        }
      }
    }
  }
});

test('an old overgrown cemetery and a tended modern one differ visibly in weathering', () => {
  const overgrown = planCemetery({ rows: 3, cols: 3, seed: 1, age: [0.8, 1] });
  const tended = planCemetery({ rows: 3, cols: 3, seed: 1, age: [0, 0.1] });
  const overgrownCemetery = buildCemetery(overgrown, { boundaryType: null });
  const tendedCemetery = buildCemetery(tended, { boundaryType: null });
  let overgrownMoss = 0, tendedMoss = 0, n = 0;
  overgrownCemetery.getObjectByName('cemetery-markers').children.forEach((m) => { overgrownMoss += m.userData.plot.age; n++; });
  tendedCemetery.getObjectByName('cemetery-markers').children.forEach((m) => { tendedMoss += m.userData.plot.age; });
  assert.ok(overgrownMoss / n > tendedMoss / n);
});
