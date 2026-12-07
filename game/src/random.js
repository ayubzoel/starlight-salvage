// Starlight Salvage — a tiny seeded random generator (mulberry32).
// The starfield, nebula blobs, craters and crystal spots all come from fixed
// seeds, so the game looks identical on every load and every machine.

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

// Pick `count` values in [min, max) from a seeded stream.
export function seededRange(seed, count, min, max) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < count; i++) out.push(min + rnd() * (max - min));
  return out;
}

// Deterministic 1-D value noise for terrain: smooth hills from a seed.
export function makeHills(seed, points, amp, base) {
  const rnd = mulberry32(seed);
  const peaks = [];
  const n = 7;
  for (let i = 0; i < n; i++) peaks.push(rnd());
  const out = [];
  for (let i = 0; i < points; i++) {
    const t = (i / (points - 1)) * (n - 1);
    const i0 = Math.floor(t);
    const i1 = Math.min(n - 1, i0 + 1);
    const f = t - i0;
    const smooth = f * f * (3 - 2 * f);
    const v = peaks[i0] * (1 - smooth) + peaks[i1] * smooth;
    out.push(base - v * amp);
  }
  return out;
}
