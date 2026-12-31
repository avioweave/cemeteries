/**
 * Deterministic seeded PRNG + location hashing, matching the pattern used across
 * AvioWeave Trees/Surfaces/Boulders (seedFromLocation-style hashing so a given plot's
 * marker looks the same on every revisit, independent of generation order).
 */

/** mulberry32: small, fast, good-enough statistical quality for placement/variation. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Wraps mulberry32 behind the same tiny RNG object shape ({next(), int(a,b), pick(arr)}) used elsewhere. */
export function makeRng(seed) {
  const next = mulberry32(hash32(seed));
  const self = {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, max) { return Math.floor(self.range(min, max + 1)); },
    pick(arr) { return arr[Math.floor(next() * arr.length) % arr.length]; },
    bool(p = 0.5) { return next() < p; },
  };
  return self;
}

/** Stable 32-bit integer hash of arbitrary primitive inputs (string/number), for seeding. */
export function hash32(...parts) {
  const s = parts.map((p) => (typeof p === 'number' ? p.toFixed(4) : String(p))).join('|');
  let h = 2166136261 >>> 0; // FNV-1a
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Quantized-coordinate seed, mirroring Trees' seedFromLocation(coords, kind, salt):
 * revisiting the same plot cell/row/col always reproduces the identical marker.
 */
export function seedFromLocation(coords, kind = '', salt = 0) {
  const x = Math.round((coords.x ?? 0) * 10000) / 10000;
  const y = Math.round((coords.y ?? coords.z ?? 0) * 10000) / 10000;
  return hash32(x, y, kind, salt);
}
