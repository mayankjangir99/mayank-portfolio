/**
 * Seeded PRNG (mulberry32) so the forest, rocks, and noise fallback are
 * identical on every load.
 */
export function createRandom(seed = 2026) {
  let state = seed >>> 0;
  return function mulberry32() {
    let t = (state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const random = createRandom(1337);

/**
 * Random float in [min, max].
 */
export function randomRange(min, max, rnd = random) {
  return min + (max - min) * rnd();
}
