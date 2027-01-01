/**
 * Grave marker geometry: five real procedural forms (not placeholder boxes) - each built from
 * several combined primitives with proportions driven by width/height/depth, then weathered via
 * per-vertex color painting (moss near the base, lichen patches, mineral staining) plus a small
 * settling tilt/sink transform, driven by `weatheringState()`.
 *
 * Every builder returns a THREE.Group positioned so y=0 sits at the ground plane; callers place/
 * rotate the whole group per-plot.
 */
import * as THREE from 'three';
import { makeRng } from './rng.js';
import { weatheringState } from './weathering.js';

export const MARKER_STYLES = ['upright_slab', 'ledger', 'obelisk', 'cross', 'military_flat', 'crypt'];

/** Deterministic 0..1 pseudo-noise from a 2D point + seed, for lichen/moss patch shapes. */
function patchNoise(x, y, seed) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** Paints a vertex-color attribute onto `geometry` from the stone tint + moss/lichen/stain state. */
function paintStone(geometry, state, { mossBias = 0 } = {}) {
  const pos = geometry.attributes.position;
  const n = pos.count;
  const colors = new Float32Array(n * 3);
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const h = Math.max(1e-4, bb.max.y - bb.min.y);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const heightFrac = (y - bb.min.y) / h; // 0 at base, 1 at top
    let [r, g, b] = state.stoneTint;
    // Moss climbs from the base (ground contact / shade) - stronger low, fading upward.
    const mossHere = state.mossAmount * Math.max(0, 1 - heightFrac * 1.6 + mossBias) * (0.5 + 0.5 * patchNoise(x * 3, z * 3, 11));
    g += mossHere * 0.38; r -= mossHere * 0.22; b -= mossHere * 0.28;
    // Lichen: blotchy pale-gray/green patches anywhere on the stone.
    const lichenPatch = patchNoise(x * 5 + y * 2, z * 5 - y * 2, 29);
    if (lichenPatch > 1 - state.lichenAmount * 0.6) {
      const k = (lichenPatch - (1 - state.lichenAmount * 0.6)) * 2.2;
      r += k * 0.28; g += k * 0.32; b += k * 0.22;
    }
    // Mineral staining: dark vertical streaks from the top down, classic rain-wash weathering.
    const streak = patchNoise(x * 9, 0.4, 53);
    const streakFrac = Math.max(0, heightFrac - (1 - streak));
    r -= state.stainAmount * streakFrac * 0.4;
    g -= state.stainAmount * streakFrac * 0.35;
    b -= state.stainAmount * streakFrac * 0.28;
    colors[i * 3] = Math.max(0, Math.min(1, r));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, g));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, b));
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function stoneMaterial() {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02 });
}

function applySettling(group, state) {
  group.rotation.x = state.tiltX;
  group.rotation.z = state.tiltZ;
  group.position.y += state.sinkY;
  return group;
}

function resolveState(opts) {
  const rng = opts.rng || makeRng(opts.seed ?? 1);
  return { rng, state: opts.state || weatheringState(opts.age ?? 0, rng) };
}

/** A footing/base course shared by several upright styles: a low wide block the marker sits on. */
function footing(width, depth, mat, state, h = 0.08) {
  const geo = new THREE.BoxGeometry(width, h, depth);
  geo.translate(0, h / 2, 0);
  paintStone(geo, state, { mossBias: 0.4 });
  return new THREE.Mesh(geo, mat);
}

/** 1. Upright slab / tablet headstone, with a rounded (arched) top and a recessed epitaph panel. */
export function createUprightSlab(opts = {}) {
  const { width = 0.7, height = 1.1, depth = 0.14 } = opts;
  const { rng, state } = resolveState(opts);
  const mat = opts.material || stoneMaterial();
  const group = new THREE.Group();
  group.userData = { style: 'upright_slab', width, height, depth, weathering: state };

  group.add(footing(width + 0.08, depth + 0.08, mat, state));
  const baseH = 0.08;
  const slabH = height - baseH;
  // Arched top: an extruded shape (rectangle + semicircle cap) reads as a real tablet silhouette.
  const shape = new THREE.Shape();
  const hw = width / 2, r = hw;
  const straight = slabH - r * 0.9;
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, straight);
  shape.absarc(0, straight, r, Math.PI, 0, true);
  shape.lineTo(hw, 0);
  shape.closePath();
  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 10 });
  slabGeo.translate(0, baseH, -depth / 2);
  paintStone(slabGeo, state);
  const slab = new THREE.Mesh(slabGeo, mat);
  group.add(slab);

  // Recessed epitaph panel (a thin inset plane) - legibility fades with age via opacity/material darkening.
  if (state.legible > 0.08) {
    const panelGeo = new THREE.PlaneGeometry(width * 0.62, straight * 0.72);
    const panelColor = new THREE.Color(...state.stoneTint).lerp(new THREE.Color(0.08, 0.08, 0.08), state.legible);
    const colors = new Float32Array(panelGeo.attributes.position.count * 3);
    for (let i = 0; i < panelGeo.attributes.position.count; i++) {
      colors[i * 3] = panelColor.r; colors[i * 3 + 1] = panelColor.g; colors[i * 3 + 2] = panelColor.b;
    }
    panelGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const panelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    const panel = new THREE.Mesh(panelGeo, panelMat);
    panel.position.set(0, baseH + straight * 0.5, depth / 2 + 0.002);
    group.add(panel);
  }
  return applySettling(group, state);
}

/** 2. Ledger: a flat stone slab laid directly over the grave, with a low border/kerb. */
export function createLedger(opts = {}) {
  const { width = 0.9, height = 1.9, depth = 0.12 } = opts; // height = length along the grave
  const { rng, state } = resolveState(opts);
  const mat = opts.material || stoneMaterial();
  const group = new THREE.Group();
  group.userData = { style: 'ledger', width, height, depth, weathering: state };

  const kerbGeo = new THREE.BoxGeometry(width + 0.1, 0.05, height + 0.1);
  kerbGeo.translate(0, 0.025, 0);
  paintStone(kerbGeo, state, { mossBias: 0.3 });
  group.add(new THREE.Mesh(kerbGeo, mat));

  const slabGeo = new THREE.BoxGeometry(width, depth, height);
  slabGeo.translate(0, 0.05 + depth / 2, 0);
  paintStone(slabGeo, state, { mossBias: 0.2 }); // ledgers lie flat, moss covers more of the top
  group.add(new THREE.Mesh(slabGeo, mat));
  return applySettling(group, state);
}

/** 3. Obelisk: stepped pedestal + tapered shaft + pyramidion cap. */
export function createObelisk(opts = {}) {
  const { width = 0.5, height = 2.4, depth = 0.5 } = opts;
  const { rng, state } = resolveState(opts);
  const mat = opts.material || stoneMaterial();
  const group = new THREE.Group();
  group.userData = { style: 'obelisk', width, height, depth, weathering: state };

  const baseW = width * 1.6, baseH = height * 0.12;
  group.add(footing(baseW + 0.1, depth * 1.6 + 0.1, mat, state));
  const baseGeo = new THREE.BoxGeometry(baseW, baseH, depth * 1.6);
  baseGeo.translate(0, 0.08 + baseH / 2, 0);
  paintStone(baseGeo, state, { mossBias: 0.3 });
  group.add(new THREE.Mesh(baseGeo, mat));

  const pedH = height * 0.18;
  const pedY = 0.08 + baseH;
  const pedGeo = new THREE.BoxGeometry(width * 1.15, pedH, depth * 1.15);
  pedGeo.translate(0, pedY + pedH / 2, 0);
  paintStone(pedGeo, state, { mossBias: 0.15 });
  group.add(new THREE.Mesh(pedGeo, mat));

  const shaftY = pedY + pedH;
  const shaftH = height * 0.58;
  const topW = width * 0.55, topD = depth * 0.55;
  // Tapered shaft via CylinderGeometry with 4 radial segments (a true square taper, not a plain box).
  const shaftGeo = new THREE.CylinderGeometry(topW / Math.SQRT2, (width * 1.0) / Math.SQRT2, shaftH, 4, 1);
  shaftGeo.rotateY(Math.PI / 4);
  shaftGeo.translate(0, shaftY + shaftH / 2, 0);
  paintStone(shaftGeo, state);
  group.add(new THREE.Mesh(shaftGeo, mat));

  const capY = shaftY + shaftH;
  const capH = height * 0.12;
  const capGeo = new THREE.ConeGeometry((topW * 1.02) / Math.SQRT2 * Math.SQRT2 * 0.92, capH, 4, 1);
  capGeo.rotateY(Math.PI / 4);
  capGeo.translate(0, capY + capH / 2, 0);
  paintStone(capGeo, state);
  group.add(new THREE.Mesh(capGeo, mat));
  return applySettling(group, state);
}

/** 4. Cross (Latin, with an optional Celtic ring ~40% of the time for visual variety). */
export function createCross(opts = {}) {
  const { width = 0.9, height = 1.6, depth = 0.16 } = opts;
  const { rng, state } = resolveState(opts);
  const mat = opts.material || stoneMaterial();
  const group = new THREE.Group();
  const celtic = opts.celtic ?? rng.bool(0.4);
  group.userData = { style: 'cross', width, height, depth, celtic, weathering: state };

  const baseW = width * 1.1;
  group.add(footing(baseW + 0.08, depth + 0.1, mat, state));

  const beamW = width * 0.22;
  const vGeo = new THREE.BoxGeometry(beamW, height, depth);
  vGeo.translate(0, 0.08 + height / 2, 0);
  paintStone(vGeo, state, { mossBias: 0.35 });
  group.add(new THREE.Mesh(vGeo, mat));

  const armY = 0.08 + height * 0.62;
  const hGeo = new THREE.BoxGeometry(width, beamW, depth);
  hGeo.translate(0, armY, 0);
  paintStone(hGeo, state);
  group.add(new THREE.Mesh(hGeo, mat));

  if (celtic) {
    const ringGeo = new THREE.TorusGeometry(width * 0.42, beamW * 0.42, 8, 20);
    ringGeo.translate(0, armY, 0);
    paintStone(ringGeo, state);
    group.add(new THREE.Mesh(ringGeo, mat));
  }
  return applySettling(group, state);
}

/** 5. Military flat/government marker: a small flush bronze-or-granite plaque on a thin footer. */
export function createMilitaryFlatMarker(opts = {}) {
  const { width = 0.33, height = 0.53, depth = 0.1 } = opts; // height = length (flat marker lies down)
  const { rng, state } = resolveState(opts);
  const mat = opts.material || stoneMaterial();
  const group = new THREE.Group();
  group.userData = { style: 'military_flat', width, height, depth, weathering: state };

  const footerGeo = new THREE.BoxGeometry(width + 0.03, depth * 0.4, height + 0.03);
  footerGeo.translate(0, depth * 0.2, 0);
  paintStone(footerGeo, state, { mossBias: 0.4 });
  group.add(new THREE.Mesh(footerGeo, mat));

  // Beveled top face via a short box + slightly inset top plate (government markers are flush, beveled edges).
  const plateGeo = new THREE.BoxGeometry(width, depth * 0.55, height);
  plateGeo.translate(0, depth * 0.4 + depth * 0.275, 0);
  paintStone(plateGeo, state, { mossBias: 0.5 }); // flat markers accumulate the most moss/lichen (ground level)
  group.add(new THREE.Mesh(plateGeo, mat));
  return applySettling(group, state);
}

/**
 * 6. Crypt: a compact single-family stone vault (gabled roof, inset door, footings) — the catalog's
 * "Crypt" burial-structure item, sized to fit one plot footprint so it drops into the same grid the
 * other markers do. NOT a full walk-in mausoleum (no interior) — that larger building form stays a
 * sibling-repo building type per the README's "Why this repo" section.
 */
export function createCrypt(opts = {}) {
  const { width = 1.05, height = 1.55, depth = 1.0 } = opts;
  const { rng, state } = resolveState(opts);
  const mat = opts.material || stoneMaterial();
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x1c1b18, roughness: 0.8, metalness: 0.15 });
  const group = new THREE.Group();
  group.userData = { style: 'crypt', width, height, depth, weathering: state };

  group.add(footing(width + 0.12, depth + 0.12, mat, state, 0.1));

  const wallH = height * 0.62;
  const wallGeo = new THREE.BoxGeometry(width, wallH, depth);
  wallGeo.translate(0, 0.1 + wallH / 2, 0);
  paintStone(wallGeo, state, { mossBias: 0.3 });
  group.add(new THREE.Mesh(wallGeo, mat));

  // Inset door (dark recessed panel, like the epitaph panel on upright_slab).
  const doorW = width * 0.38, doorH = wallH * 0.62;
  const doorGeo = new THREE.PlaneGeometry(doorW, doorH);
  const doorColors = new Float32Array(doorGeo.attributes.position.count * 3).fill(0.11); // flat dark bronze/wood tone
  doorGeo.setAttribute('color', new THREE.BufferAttribute(doorColors, 3));
  doorGeo.translate(0, 0.1 + doorH / 2 + wallH * 0.06, depth / 2 + 0.002);
  group.add(new THREE.Mesh(doorGeo, new THREE.MeshStandardMaterial({ vertexColors: true, color: doorMat.color, roughness: 0.8, metalness: 0.15 })));

  // Small name plaque above the door.
  const plaqueGeo = new THREE.BoxGeometry(width * 0.34, 0.1, 0.02);
  const plaqueColor = new THREE.Color(...state.stoneTint).lerp(new THREE.Color(0.1, 0.1, 0.1), state.legible * 0.6);
  const pc = new Float32Array(plaqueGeo.attributes.position.count * 3);
  for (let i = 0; i < plaqueGeo.attributes.position.count; i++) { pc[i * 3] = plaqueColor.r; pc[i * 3 + 1] = plaqueColor.g; pc[i * 3 + 2] = plaqueColor.b; }
  plaqueGeo.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  plaqueGeo.translate(0, 0.1 + wallH * 0.82, depth / 2 + 0.015);
  group.add(new THREE.Mesh(plaqueGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));

  // Gabled roof: two sloped slabs meeting at a ridge along the depth axis.
  const roofAngle = Math.PI / 5.5;
  const roofH = height - wallH - 0.1;
  const slopeLen = (width / 2) / Math.cos(roofAngle) + 0.06;
  const roofOverhangZ = 0.08;
  for (const side of [-1, 1]) {
    const panelGeo = new THREE.BoxGeometry(slopeLen, 0.05, depth + roofOverhangZ);
    paintStone(panelGeo, state, { mossBias: 0.2 });
    const panel = new THREE.Mesh(panelGeo, mat);
    panel.rotation.z = side * roofAngle;
    panel.position.set(side * (width / 4), 0.1 + wallH + roofH * 0.5, 0);
    group.add(panel);
  }
  const ridgeGeo = new THREE.BoxGeometry(0.06, 0.06, depth + roofOverhangZ);
  paintStone(ridgeGeo, state);
  const ridge = new THREE.Mesh(ridgeGeo, mat);
  ridge.position.set(0, 0.1 + wallH + roofH, 0);
  group.add(ridge);

  return applySettling(group, state);
}

const BUILDERS = {
  upright_slab: createUprightSlab,
  ledger: createLedger,
  obelisk: createObelisk,
  cross: createCross,
  military_flat: createMilitaryFlatMarker,
  crypt: createCrypt,
};

/** Build any marker style by name; throws on an unknown style. */
export function createMarker(style, opts = {}) {
  const fn = BUILDERS[style];
  if (!fn) throw new Error(`Unknown marker style "${style}". Expected one of: ${MARKER_STYLES.join(', ')}`);
  return fn(opts);
}

/** Pick a marker style weighted by age: newer plots skew granite tablet/ledger/military, older skew obelisk/cross/weathered slab; crypts stay rare at every age (a family vault, not a common choice). */
export function pickStyleForAge(age, rng) {
  const a = Math.max(0, Math.min(1, age));
  const weights = {
    upright_slab: 1,
    ledger: 0.5 + (1 - a) * 0.6,
    obelisk: 0.25 + a * 0.6,
    cross: 0.3 + a * 0.5,
    military_flat: 0.35,
    crypt: 0.06 + a * 0.08,
  };
  const entries = Object.entries(weights);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let roll = rng.next() * total;
  for (const [name, w] of entries) {
    if (roll < w) return name;
    roll -= w;
  }
  return entries[entries.length - 1][0];
}
