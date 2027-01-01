/**
 * Low fence/wall cemetery boundary: an iron picket fence or a stone wall around a rectangular
 * boundary (from planCemetery's `boundary`), with gate gaps on request.
 */
import * as THREE from 'three';
import { makeRng } from './rng.js';

function ironMaterial() { return new THREE.MeshStandardMaterial({ color: 0x1b1f22, roughness: 0.5, metalness: 0.65 }); }
function stoneMaterial() { return new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.95, metalness: 0.02 }); }

/**
 * @param {{minX,maxX,minY,maxY}} boundary  boundary.y is treated as world Z (ground plane)
 * @param {object} [opts]
 * @param {'iron'|'stone'} [opts.type='iron']
 * @param {number} [opts.height=1.1]
 * @param {number} [opts.postSpacing=1.6]
 * @param {number} [opts.seed=1]
 * @param {boolean} [opts.gate=true]  leave a gate gap centered on the south (max Y) side
 * @param {number} [opts.gateWidth=2.4]
 */
export function buildBoundary(boundary, opts = {}) {
  const type = opts.type || 'iron';
  const height = opts.height ?? (type === 'stone' ? 0.75 : 1.1);
  const postSpacing = opts.postSpacing ?? 1.6;
  const rng = makeRng(opts.seed ?? 1);
  const gate = opts.gate ?? true;
  const gateWidth = opts.gateWidth ?? 2.4;
  const group = new THREE.Group();
  group.name = `cemetery-boundary-${type}`;

  const corners = [
    [boundary.minX, boundary.minY], [boundary.maxX, boundary.minY],
    [boundary.maxX, boundary.maxY], [boundary.minX, boundary.maxY],
  ];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    const isSouth = a[1] === boundary.maxY && b[1] === boundary.maxY;
    const isGateSide = isSouth && gate;
    const seg = type === 'stone' ? buildStoneSegment(a, b, height, isGateSide ? gateWidth : 0, rng)
      : buildIronSegment(a, b, height, postSpacing, isGateSide ? gateWidth : 0, rng);
    group.add(seg);
    if (isGateSide) {
      const { angle, mid } = segmentBasics(a, b);
      group.add(buildGatePillars(mid, angle, gateWidth, height, type));
    }
  }
  return group;
}

/**
 * Decorative piers flanking the gate gap — the catalog's "Pillars" / "Entrance gates (decorative
 * structure)" items: taller than the regular fence posts/wall, with a capstone, so the gate reads
 * as a real entrance rather than just a gap in the line.
 */
function buildGatePillars(mid, angle, gateWidth, fenceHeight, type) {
  const mat = type === 'stone' ? stoneMaterial() : ironMaterial();
  const pillarH = fenceHeight * (type === 'stone' ? 1.55 : 1.7);
  const pillarW = type === 'stone' ? 0.32 : 0.14;
  const group = new THREE.Group();
  group.name = 'cemetery-gate-pillars';
  group.position.set(mid[0], 0, mid[1]);
  group.rotation.y = -angle;
  for (const side of [-1, 1]) {
    const x = side * (gateWidth / 2);
    const shaftGeo = type === 'stone'
      ? new THREE.BoxGeometry(pillarW, pillarH, pillarW)
      : new THREE.CylinderGeometry(pillarW / 2, pillarW / 2 * 1.1, pillarH, 8);
    const shaft = new THREE.Mesh(shaftGeo, mat);
    shaft.position.set(x, pillarH / 2, 0);
    group.add(shaft);
    const capGeo = type === 'stone'
      ? new THREE.BoxGeometry(pillarW + 0.1, 0.12, pillarW + 0.1)
      : new THREE.SphereGeometry(pillarW * 0.55, 8, 6);
    const cap = new THREE.Mesh(capGeo, mat);
    cap.position.set(x, pillarH + (type === 'stone' ? 0.06 : pillarW * 0.5), 0);
    group.add(cap);
  }
  return group;
}

function segmentBasics(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return { length, angle, mid };
}

function buildIronSegment(a, b, height, postSpacing, gateGap, rng) {
  const { length, angle, mid } = segmentBasics(a, b);
  const mat = ironMaterial();
  const group = new THREE.Group();
  group.position.set(mid[0], 0, mid[1]);
  group.rotation.y = -angle;

  const usable = gateGap > 0 ? (length - gateGap) / 2 : length;
  const spans = gateGap > 0 ? [[-length / 2, -length / 2 + usable], [length / 2 - usable, length / 2]] : [[-length / 2, length / 2]];
  for (const [s0, s1] of spans) {
    const span = s1 - s0;
    const postCount = Math.max(2, Math.round(span / postSpacing) + 1);
    const step = span / (postCount - 1);
    for (let i = 0; i < postCount; i++) {
      const x = s0 + i * step;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, height, 8), mat);
      post.position.set(x, height / 2, 0);
      group.add(post);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 6), mat);
      tip.position.set(x, height + 0.035, 0);
      group.add(tip);
    }
    const railH1 = height * 0.3, railH2 = height * 0.82;
    for (const ry of [railH1, railH2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.03, 0.025), mat);
      rail.position.set((s0 + s1) / 2, ry, 0);
      group.add(rail);
    }
    // Vertical pickets between rails, spaced finer than the posts.
    const picketSpacing = 0.14;
    const picketCount = Math.max(0, Math.floor(span / picketSpacing));
    for (let i = 1; i < picketCount; i++) {
      const x = s0 + i * picketSpacing;
      const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, railH2 - railH1 + 0.1, 6), mat);
      picket.position.set(x, (railH1 + railH2) / 2, 0);
      group.add(picket);
    }
  }
  return group;
}

function buildStoneSegment(a, b, height, gateGap, rng) {
  const { length, angle, mid } = segmentBasics(a, b);
  const mat = stoneMaterial();
  const group = new THREE.Group();
  group.position.set(mid[0], 0, mid[1]);
  group.rotation.y = -angle;
  const thickness = 0.28;
  const usable = gateGap > 0 ? (length - gateGap) / 2 : length;
  const spans = gateGap > 0 ? [[-length / 2, -length / 2 + usable], [length / 2 - usable, length / 2]] : [[-length / 2, length / 2]];
  for (const [s0, s1] of spans) {
    const span = s1 - s0;
    if (span <= 0.05) continue;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(span, height, thickness), mat);
    wall.position.set((s0 + s1) / 2, height / 2, 0);
    // slight random irregularity so a stone wall doesn't read as a perfect extrusion
    wall.geometry = jitterTop(wall.geometry, rng, height);
    group.add(wall);
    // capstones
    const cap = new THREE.Mesh(new THREE.BoxGeometry(span, 0.06, thickness + 0.06), mat);
    cap.position.set((s0 + s1) / 2, height + 0.03, 0);
    group.add(cap);
  }
  return group;
}

function jitterTop(geometry, rng, height) {
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > height / 2 - 1e-4) {
      pos.setY(i, pos.getY(i) + rng.range(-0.015, 0.015));
    }
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}
