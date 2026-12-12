// random.js — small seeded randomness so every garden, decoration and screenshot
// is reproducible from a number. No Math.random anywhere in the game: a seed plus a
// garden index always builds the same maze.

/** mulberry32: a tiny fast PRNG with good enough spread for maze carving. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mix several integers into one seed (garden seed, cell decor seed, ...). */
export function mixSeed(...parts) {
  let h = 2166136261;
  for (const part of parts) {
    let x = part >>> 0;
    for (let i = 0; i < 4; i++) {
      h ^= x & 0xff;
      h = Math.imul(h, 16777619);
      x >>>= 8;
    }
  }
  return h >>> 0;
}

/** Integer in [0, max). */
export function randInt(rng, max) {
  return Math.floor(rng() * max);
}

/** Pick one element, or undefined for an empty list. */
export function pick(rng, list) {
  return list.length ? list[randInt(rng, list.length)] : undefined;
}

/** In-place Fisher-Yates shuffle driven by the seeded rng. */
export function shuffle(rng, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Deterministic 0..1 value for a cell, used for stable decorations. */
export function cellNoise(seed, x, y, salt = 0) {
  return makeRng(mixSeed(seed, x * 73856093, y * 19349663, salt))();
}
