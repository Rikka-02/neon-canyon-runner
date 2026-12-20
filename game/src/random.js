// random.js — a tiny seeded generator.
// One job: deterministic randomness, so screenshot scenes and test runs
// can replay the exact same canyon every time.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      // xorshift32: fast, seedable, good enough for rock placement.
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    pick(items) {
      return items[Math.floor(this.next() * items.length) % items.length];
    },
  };
}
