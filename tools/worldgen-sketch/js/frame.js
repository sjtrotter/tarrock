// Local tangent frames on the sphere and smooth sampling of per-cell fields at arbitrary points.
import { RADIUS_KM } from './grid.js';

export function localFrame(grid, cell) {
  const p0 = [grid.pts[3 * cell], grid.pts[3 * cell + 1], grid.pts[3 * cell + 2]];
  let E = Math.abs(p0[2]) > 0.999 ? [0, 1, 0] : [-p0[1], p0[0], 0]; // z x p0
  const l = Math.sqrt(E[0] * E[0] + E[1] * E[1] + E[2] * E[2]); E = E.map((v) => v / l);
  const Nn = [p0[1] * E[2] - p0[2] * E[1], p0[2] * E[0] - p0[0] * E[2], p0[0] * E[1] - p0[1] * E[0]];
  return { p0, E, N: Nn };
}
// gnomonic: metres east/north of the frame's centre to a unit vector
export function toSphere(F, u, v) {
  const s = 1 / (RADIUS_KM * 1000);
  const x = F.p0[0] + (u * F.E[0] + v * F.N[0]) * s, y = F.p0[1] + (u * F.E[1] + v * F.N[1]) * s, z = F.p0[2] + (u * F.E[2] + v * F.N[2]) * s;
  const l = Math.sqrt(x * x + y * y + z * z); return [x / l, y / l, z / l];
}
export function toLocal(F, p) {
  const d = p[0] * F.p0[0] + p[1] * F.p0[1] + p[2] * F.p0[2];
  if (d <= 0.05) return null;
  const s = RADIUS_KM * 1000 / d;
  return [(p[0] * F.E[0] + p[1] * F.E[1] + p[2] * F.E[2]) * s, (p[0] * F.N[0] + p[1] * F.N[1] + p[2] * F.N[2]) * s];
}
// smooth kernel interpolation of a per-cell field around a point (nearest cell plus its ring)
export function makeSampler(grid) {
  const { pts, start, nbr } = grid;
  const rr = grid.spacing * 1.6, r2 = rr * rr;
  let hint = -1;
  const ws = new Float64Array(64), cs = new Int32Array(64);
  const stamp = new Int32Array(grid.N); let tick = 0;
  let n = 0, near = -1;
  return {
    at(p) { // prepares weights over the nearest cell and two rings of neighbours; returns the nearest cell
      near = grid.nearest(p[0], p[1], p[2], hint); hint = near; n = 0; tick++;
      const add = (j) => {
        if (stamp[j] === tick) return; stamp[j] = tick;
        const dx = pts[3 * j] - p[0], dy = pts[3 * j + 1] - p[1], dz = pts[3 * j + 2] - p[2];
        const t = 1 - (dx * dx + dy * dy + dz * dz) / r2;
        if (t > 0 && n < 64) { ws[n] = t * t; cs[n] = j; n++; }
      };
      add(near);
      for (let e = start[near]; e < start[near + 1]; e++) {
        const j = nbr[e]; add(j);
        for (let f = start[j]; f < start[j + 1]; f++) add(nbr[f]);
      }
      if (n === 0) { ws[0] = 1; cs[0] = near; n = 1; }
      return near;
    },
    val(f) { let s = 0, t = 0; for (let k = 0; k < n; k++) { s += ws[k] * f[cs[k]]; t += ws[k]; } return s / t; },
    valFn(fn) { let s = 0, t = 0; for (let k = 0; k < n; k++) { s += ws[k] * fn(cs[k]); t += ws[k]; } return s / t; },
    // a cell picked in proportion to its weight, by a number u in [0,1): soft borders for categories
    pick(u) { let t = 0; for (let k = 0; k < n; k++) t += ws[k]; let a = u * t; for (let k = 0; k < n; k++) { a -= ws[k]; if (a <= 0) return cs[k]; } return cs[n - 1]; },
    get near() { return near; },
    reset() { hint = -1; },
  };
}
export const surfaceAt = (w) => (j) => w.land[j] ? (w.lake[j] ? w.water[j] : w.h[j]) : Math.min(0, w.h[j]);

