// Seeded RNG (mulberry32) so demo play, particles and attract mode are
// reproducible from a fixed seed. Every round resets the seed.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The one RNG the game uses for anything visible. Live play re-seeds it
// every round; screenshot staging sets it to a fixed seed.
const rng = {
  fn: mulberry32(20261129),
  seed(s) { this.fn = mulberry32(s >>> 0); },
  next() { return this.fn(); },
  range(a, b) { return a + this.fn() * (b - a); },
  pick(arr) { return arr[Math.floor(this.fn() * arr.length)]; },
};
