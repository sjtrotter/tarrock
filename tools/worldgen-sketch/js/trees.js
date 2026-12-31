// Individual trees around a point: a jittered lattice in the local frame, thinned by the woods' cover,
// with fine clumps and glades from the dressing seed, bigger trees spaced apart, scrub at edges, and
// alder and willow lining the streams. Symbols, not the game's art. Deterministic from the dressing seed.
import { hash3, subSeed } from './rng.js';
import { makeNoise } from './noise.js';
import { toSphere, makeSampler } from './frame.js';
import { TREE, SOIL } from './world.js';

export const LATTICE_M = 30;

// rivers: optional { segs: [[[x,y,q],...]...], toPx(u,v) } in map pixels, to line streams with trees
export function treesAround(grid, w, cell, halfM, F, rivers) {
  const seed = subSeed(w.seeds.dress, 'trees');
  const nFine = makeNoise(subSeed(w.seeds.dress, 'fineclumps'));
  const nGlade = makeNoise(subSeed(w.seeds.dress, 'glades'));
  const S = makeSampler(grid);
  const n = Math.ceil(halfM / LATTICE_M);
  const cap = (2 * n + 1) * (2 * n + 1);
  const u = new Float32Array(cap), v = new Float32Array(cap), kind = new Uint8Array(cap), big = new Uint8Array(cap), scrub = new Uint8Array(cap);
  const coverF = (j) => (w.land[j] && !w.lake[j] ? w.cover[j] : 0);
  // a stream index in pixel space for the lining rule
  let near = null;
  if (rivers) {
    const B = 16, grid2 = new Map();
    for (const seg of rivers.segs) for (let k = 1; k < seg.length; k++) {
      const a = seg[k - 1], b = seg[k];
      const key = Math.floor((a[0] + b[0]) / 2 / B) + ',' + Math.floor((a[1] + b[1]) / 2 / B);
      if (!grid2.has(key)) grid2.set(key, []); grid2.get(key).push(a, b);
    }
    near = (px, py, r) => {
      const bx = Math.floor(px / B), by = Math.floor(py / B);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const L = grid2.get((bx + dx) + ',' + (by + dy)); if (!L) continue;
        for (let k = 0; k < L.length; k += 2) { if (segDist(px, py, L[k], L[k + 1]) < r) return true; }
      }
      return false;
    };
  }
  const val = (gx, gy) => hash3(seed, gx, gy);
  let m = 0;
  for (let gy = -n; gy <= n; gy++) for (let gx = -n; gx <= n; gx++) {
    const h0 = val(gx, gy);
    const jx = hash3(seed ^ 0x51ed27, gx, gy) - 0.5, jy = hash3(seed ^ 0x2c1b3c6d, gx, gy) - 0.5;
    const uu = (gx + jx * 0.9) * LATTICE_M, vv = (gy + jy * 0.9) * LATTICE_M;
    const p = toSphere(F, uu, vv);
    const c = S.at(p);
    if (!w.land[c] || w.lake[c]) continue;
    const so = w.soil[c];
    if (so === SOIL.ICE || so === SOIL.BARE || w.ice[c] === 2) continue;
    const cov = S.valFn(coverF);
    // stands and gaps at 100-300 m: dense where the fine field is high, open where it is low
    const fine = Math.max(0, Math.min(1, 0.5 + 0.6 * nFine.fbm(p[0], p[1], p[2], 110, 3)));
    const glade = nGlade.fbm(p[0], p[1], p[2], 70, 3) > 0.28;
    let D = glade ? 0 : cov * (0.15 + 1.1 * fine * fine);
    let k = 0, isScrub = 0;
    // streams lined with alder and willow
    if (near && w.T[c] > 0) {
      const px = rivers.toPx(uu, vv);
      if (near(px[0], px[1], 2.2) && h0 < 0.5) { k = TREE.ALDER; D = 1; }
    }
    if (!k) {
      if (h0 < D * 0.92) k = w.wood[S.pick(hash3(seed ^ 0x7f4a7c15, gx, gy))] || w.wood[c] || w.kindPot[c];
      else if (D > 0.04 && D < 0.45 && h0 < D + 0.25) { k = w.wood[c] || w.kindPot[c] || TREE.BIRCH; isScrub = 1; }
    }
    if (!k) continue;
    // big trees: the highest value among the lattice neighbours, so they stand apart
    let isBig = !isScrub && D > 0.3;
    if (isBig) for (let dy = -1; dy <= 1 && isBig; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && hash3(seed ^ 0x3c6ef372, gx + dx, gy + dy) > hash3(seed ^ 0x3c6ef372, gx, gy)) { isBig = false; break; }
    u[m] = uu; v[m] = vv; kind[m] = k; big[m] = isBig ? 1 : 0; scrub[m] = isScrub; m++;
  }
  return { n: m, u, v, kind, big, scrub };
}
function segDist(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L2));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
}
