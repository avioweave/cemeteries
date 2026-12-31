/**
 * Assembles a full cemetery THREE.Group from a planCemetery() plan: markers at every plot, the
 * path network, and a boundary fence/wall. This is the only file that needs three.js imported
 * alongside layout.js's pure plan - keeps planning worker-safe per the README's open question.
 */
import * as THREE from 'three';
import { createMarker } from './markers.js';
import { buildPaths } from './paths.js';
import { buildBoundary } from './fence.js';

/**
 * @param {ReturnType<import('./layout.js').planCemetery>} plan
 * @param {object} [opts]
 * @param {'iron'|'stone'|null} [opts.boundaryType='iron']  pass null to skip the boundary
 * @param {'gravel'|'dirt'} [opts.pathSurface='gravel']
 * @param {{width?:number,height?:number,depth?:number}} [opts.markerSize]  overrides per-style defaults
 */
export function buildCemetery(plan, opts = {}) {
  const group = new THREE.Group();
  group.name = 'cemetery';

  const markers = new THREE.Group();
  markers.name = 'cemetery-markers';
  for (const plot of plan.plots) {
    const marker = createMarker(plot.style, { seed: plot.seed, age: plot.age, ...(opts.markerSize || {}) });
    marker.position.set(plot.x, 0, plot.y);
    marker.rotation.y += plot.rotation;
    marker.userData.plot = plot;
    markers.add(marker);
  }
  group.add(markers);

  group.add(buildPaths(plan.paths, { mainSurface: opts.pathSurface || 'gravel', seed: plan.seed }));

  const boundaryType = opts.boundaryType === undefined ? 'iron' : opts.boundaryType;
  if (boundaryType) {
    group.add(buildBoundary(plan.boundary, { type: boundaryType, seed: plan.seed }));
  }

  group.userData.plan = plan;
  return group;
}
