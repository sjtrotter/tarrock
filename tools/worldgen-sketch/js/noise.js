// Seeded 3D gradient noise, evaluated at points on the unit sphere (times a frequency), so it has no
// latitude-longitude structure, no seam and nothing special at the poles.
import { makeRng } from './rng.js';

const G = [1,1,0, -1,1,0, 1,-1,0, -1,-1,0, 1,0,1, -1,0,1, 1,0,-1, -1,0,-1, 0,1,1, 0,-1,1, 0,1,-1, 0,-1,-1];

export function makeNoise(seedU32) {
  const rng = makeRng(seedU32);
  const p = new Uint8Array(512);
  const perm = new Uint8Array(256);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  // a random offset so different streams do not share the lattice origin
  const ox = rng.next() * 256, oy = rng.next() * 256, oz = rng.next() * 256;
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h, x, y, z) => { const g = (h % 12) * 3; return G[g] * x + G[g + 1] * y + G[g + 2] * z; };
  function noise(x, y, z) {
    x += ox; y += oy; z += oz;
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    x -= X; y -= Y; z -= Z;
    const xi = X & 255, yi = Y & 255, zi = Z & 255;
    const u = fade(x), v = fade(y), w = fade(z);
    const A = p[xi] + yi, AA = p[A] + zi, AB = p[A + 1] + zi;
    const B = p[xi + 1] + yi, BA = p[B] + zi, BB = p[B + 1] + zi;
    const l = (a, b, t) => a + t * (b - a);
    return l(
      l(l(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u), l(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
      l(l(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u), l(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v),
      w);
  }
  // fractal sum, roughly in [-1, 1]
  function fbm(x, y, z, freq, oct = 4, gain = 0.5) {
    let s = 0, a = 1, n = 0, f = freq;
    for (let o = 0; o < oct; o++) { s += a * noise(x * f, y * f, z * f); n += a; a *= gain; f *= 2.03; }
    return s / n * 1.6;
  }
  // ridged fractal in [0, 1]: sharp crests where the noise crosses zero
  function ridged(x, y, z, freq, oct = 4) {
    let s = 0, a = 1, n = 0, f = freq, w = 1;
    for (let o = 0; o < oct; o++) {
      let r = 1 - Math.abs(noise(x * f, y * f, z * f) * 1.4);
      r = r * r * w; w = Math.min(1, r * 1.5);
      s += a * r; n += a; a *= 0.5; f *= 2.03;
    }
    return s / n;
  }
  return { noise, fbm, ridged };
}
