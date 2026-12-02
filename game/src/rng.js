// Seeded randomness (mulberry32) so a ?seed=N run replays exactly: the
// same seed always deals the same sky, which is what the screenshot scenes
// and any later replay depend on.
export function seededRandom(seed) {
  let a = (seed >>> 0) || 0x6d2b79f5;
  function float() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    float,
    span(low, high) {
      return low + float() * (high - low);
    },
    whole(low, high) {
      return Math.floor(low + float() * (high - low + 1));
    },
    choose(list) {
      return list[Math.floor(float() * list.length)];
    },
  };
}
