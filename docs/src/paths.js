/**
 * Winding path network: builds a flat ribbon mesh along a polyline (gravel or dirt), with a
 * slightly irregular edge (not a perfect rectangle) and vertex-color variation so it reads as a
 * worn surface rather than a flat-shaded strip.
 */
import * as THREE from 'three';
import { makeRng } from './rng.js';

const SURFACE_COLORS = {
  gravel: [0.62, 0.60, 0.56],
  dirt: [0.42, 0.33, 0.24],
};

/**
 * @param {Array<[number,number]>} points  polyline in XZ (ground plane)
 * @param {object} [opts]
 * @param {number} [opts.width=1.0]
 * @param {'gravel'|'dirt'} [opts.surface='gravel']
 * @param {number} [opts.seed=1]
 */
export function buildPath(points, opts = {}) {
  const width = opts.width ?? 1.0;
  const surface = opts.surface || 'gravel';
  const rng = makeRng(opts.seed ?? 1);
  const segs = Math.max(1, points.length - 1);
  // Subdivide each segment a bit so edge jitter doesn't look like a straight-edged ribbon.
  const divisions = 6;
  const centerline = [];
  for (let i = 0; i < segs; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[i + 1];
    for (let d = 0; d < divisions; d++) {
      const t = d / divisions;
      centerline.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
    }
  }
  centerline.push(points[points.length - 1]);

  const positions = [];
  const colors = [];
  const indices = [];
  const baseColor = SURFACE_COLORS[surface] || SURFACE_COLORS.gravel;

  for (let i = 0; i < centerline.length; i++) {
    const [x, y] = centerline[i];
    const prev = centerline[Math.max(0, i - 1)];
    const next = centerline[Math.min(centerline.length - 1, i + 1)];
    let dx = next[0] - prev[0], dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const nx = -dy, ny = dx; // perpendicular
    const wobble = (rng.next() - 0.5) * width * 0.12;
    const halfW = width / 2 + wobble;
    positions.push(x + nx * halfW, 0, y + ny * halfW);
    positions.push(x - nx * halfW, 0, y - ny * halfW);
    const shade = 1 - rng.next() * 0.18;
    colors.push(baseColor[0] * shade, baseColor[1] * shade, baseColor[2] * shade);
    colors.push(baseColor[0] * shade, baseColor[1] * shade, baseColor[2] * shade);
  }
  for (let i = 0; i < centerline.length - 1; i++) {
    const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
    indices.push(a, c, b, b, c, d);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = `cemetery-path-${surface}`;
  mesh.position.y = 0.012; // sit just above the ground plane to avoid z-fighting
  mesh.userData = { surface, width };
  return mesh;
}

/** Builds every path in a planCemetery() plan's `paths` array into one group. */
export function buildPaths(planPaths, opts = {}) {
  const group = new THREE.Group();
  group.name = 'cemetery-paths';
  planPaths.forEach((p, i) => {
    const surface = p.kind === 'main' ? (opts.mainSurface || 'gravel') : (opts.crossSurface || opts.mainSurface || 'dirt');
    group.add(buildPath(p.points, { width: p.width, surface, seed: (opts.seed ?? 1) + i }));
  });
  return group;
}
