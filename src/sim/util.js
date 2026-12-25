export const { sin, cos, abs, min, max, sign, floor, ceil, round, sqrt, atan2, hypot, PI } = Math;
export const TAU = PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const mod = (a, n) => ((a % n) + n) % n;
// Small fast seeded random numbers: every stage looks the same on every phone.
export function random(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (x, y) => x + (y - x) * r();
  r.int = (x, y) => floor(r.range(x, y + 1));
  r.pick = (list) => list[floor(r() * list.length)];
  r.sign = () => (r() < 0.5 ? -1 : 1);
  return r;
}

