// A tiny seeded random generator (mulberry32) so the same seed always builds the
// same sector: same stars, same asteroids, same drift. The game never calls
// Math.random for world building, which keeps screenshots reproducible.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from a seeded generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one item from an array with a seeded generator. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
