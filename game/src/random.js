// A small seeded random number generator (mulberry32) plus the helpers the game draws from
// it. The same seed gives the same run — the same obstacles, the same corn — which is what
// makes the screenshot scenes repeatable and a shared seed a shared race.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from the generator. */
export function randRange(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] from the generator. */
export function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/**
 * A deterministic hash of an integer, in [0, 1). The renderer uses it to scatter clouds,
 * pumpkins and dirt speckles by ground segment: the same segment always grows the same
 * pumpkin, with no state kept and no part in the game's own randomness.
 */
export function hash01(n) {
  let x = Math.imul(n ^ (n >>> 16), 2246822519);
  x = Math.imul(x ^ (x >>> 13), 3266489917);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
