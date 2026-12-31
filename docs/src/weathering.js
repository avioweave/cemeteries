/**
 * Age/weathering parameters for a single marker instance.
 *
 * `age` is 0..1 (0 = freshly placed, 1 = century-plus/Civil-War-era weathered), matching the
 * README's age-driven-state idea (mirrors Trees' `life` state driving which variant renders).
 * Everything here is derived deterministically from `age` + a seeded rng so a revisit of the
 * same plot reproduces identical weathering, the same seedFromLocation guarantee Trees/Boulders/
 * Surfaces give for their own variation.
 */
import { makeRng } from './rng.js';

/**
 * @param {number} age 0..1
 * @param {object} rng  a makeRng() instance (already seeded by the caller for this marker)
 * @returns {{
 *   age:number, tiltX:number, tiltZ:number, sinkY:number,
 *   mossAmount:number, lichenAmount:number, stainAmount:number,
 *   stoneTint:[number,number,number], legible:number, cracked:boolean
 * }}
 */
export function weatheringState(age, rng = makeRng(1)) {
  const a = Math.max(0, Math.min(1, age));
  // Older stones lean more (settling ground, frost heave) - small amount even when "fresh" (install tolerance).
  const leanBase = a * a; // weighted toward older end
  const tiltX = (rng.next() - 0.5) * (0.02 + leanBase * 0.22);
  const tiltZ = (rng.next() - 0.5) * (0.02 + leanBase * 0.22);
  // Older/settled markers sink slightly into the ground.
  const sinkY = -a * rng.range(0.0, 0.08);
  // Moss/lichen/mineral staining all scale with age but with per-instance jitter so a plot of
  // same-age stones doesn't look identical.
  const mossAmount = Math.max(0, a * rng.range(0.7, 1.3) - 0.03);
  const lichenAmount = Math.max(0, (a * a) * rng.range(0.6, 1.4));
  const stainAmount = Math.max(0, a * rng.range(0.5, 1.1));
  // Fresh granite is dark gray/near-black or pale gray; century-old stone weathers lighter/yellowed
  // or darker with mineral staining depending on the per-instance draw.
  const warmth = rng.bool(0.5) ? 1 : -1;
  const stoneTint = [
    0.72 + warmth * a * 0.12,
    0.70 + warmth * a * 0.1 - mossAmount * 0.22,
    0.68 - warmth * a * 0.16 - stainAmount * 0.28,
  ].map((c) => Math.max(0.05, Math.min(0.95, c)));
  const legible = Math.max(0, 1 - a * rng.range(0.5, 1.1)); // epitaph legibility fades with age
  const cracked = a > 0.55 && rng.bool(0.25 + (a - 0.55) * 0.6);
  return { age: a, tiltX, tiltZ, sinkY, mossAmount, lichenAmount, stainAmount, stoneTint, legible, cracked };
}

/** Preset age bands so callers/demo UI can pick a name instead of a raw 0..1 number. */
export const AGE_PRESETS = {
  new: 0.02,
  recent: 0.15,
  decades: 0.45,
  century: 0.75,
  civil_war: 0.97,
};
