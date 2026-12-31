// Drawing into plain RGBA buffers, shared by the page and the node checks (so what node renders is what the
// page shows). Nothing here feeds a world; it may use Math.sin and friends freely.
import { RADIUS_KM, cubeLookup } from './grid.js';
import { SOIL, TREE } from './world.js';
import { makeNoise } from './noise.js';
import { subSeed } from './rng.js';
import { treesAround } from './trees.js';
import { localFrame, toSphere, toLocal, makeSampler, surfaceAt } from './frame.js';
export { localFrame, toSphere, toLocal, makeSampler, surfaceAt };

// ------------------------------------------------------------------ palettes
const ramp = (stops) => (v) => {
  if (v <= stops[0][0]) return stops[0][1];
  for (let k = 1; k < stops.length; k++) if (v <= stops[k][0]) {
    const [a, ca] = stops[k - 1], [b, cb] = stops[k], t = (v - a) / (b - a);
    return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
  }
  return stops[stops.length - 1][1];
};
export const landRamp = ramp([[0, [88, 122, 68]], [90, [108, 136, 78]], [240, [142, 146, 94]], [420, [152, 132, 98]], [650, [138, 120, 108]], [900, [176, 170, 164]], [1200, [226, 226, 224]]]);
export const seaRamp = ramp([[-900, [12, 30, 62]], [-400, [20, 48, 88]], [-120, [32, 76, 116]], [0, [52, 108, 138]]]);
export const rainRamp = ramp([[0, [150, 112, 70]], [250, [196, 180, 112]], [700, [126, 170, 112]], [1300, [62, 140, 164]], [2200, [44, 78, 172]], [3500, [100, 50, 160]]]);
export const SEA_ICE = [200, 218, 232], SNOW = [236, 240, 245], LAKE = [58, 118, 156], RIVER = [72, 142, 196];
export const SOIL_COLORS = [[0, 0, 0], [158, 146, 120], [124, 88, 52], [84, 74, 84], [196, 160, 92], [216, 204, 136], [68, 58, 42], [118, 118, 122], [236, 240, 245]];
export const TREE_COLORS = [[0, 0, 0], [70, 112, 40], [124, 150, 50], [52, 104, 78], [38, 84, 56], [178, 190, 104], [26, 62, 58]];
export const BOUNDARY_COLORS = [null, [235, 84, 60], [70, 210, 230], [240, 200, 70]];
export const PLACE_COLOR = [255, 244, 214];
export const REQUIRED_COLOR = [140, 214, 255]; // required places: pale blue diamonds

function hsl(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
export function plateColor(k, crust) { return hsl((k * 0.618034 + 0.08) % 1, 0.32, crust > 0 ? 0.6 : 0.36); }

// ------------------------------------------------------------------ per-cell colour layers
export const GLOBE_LAYERS = ['terrain', 'plates', 'rain', 'soil', 'woods'];

export function cellColors(grid, w, layer) {
  const { N } = grid;
  const col = new Uint8ClampedArray(3 * N);
  const set = (i, c) => { col[3 * i] = c[0]; col[3 * i + 1] = c[1]; col[3 * i + 2] = c[2]; };
  const bigQ = w.riverQ * 2;
  for (let i = 0; i < N; i++) {
    let c;
    if (layer === 'plates') {
      c = plateColor(w.plate[i], w.cont[i]);
      if (w.bType[i]) c = BOUNDARY_COLORS[w.bType[i]];
      else if (w.land[i]) c = mix(c, [255, 255, 255], 0.12);
    } else if (!w.land[i]) {
      c = w.ice[i] ? SEA_ICE : seaRamp(w.h[i]);
      if (layer === 'rain') c = mix(c, rainRamp(w.rain[i]), 0.35);
    } else if (w.lake[i]) {
      c = w.ice[i] ? SEA_ICE : LAKE;
    } else if (layer === 'terrain') {
      c = w.ice[i] === 2 ? SNOW : landRamp(w.h[i]);
      if (w.Q[i] > bigQ) c = RIVER;
    } else if (layer === 'rain') {
      c = rainRamp(w.rain[i]);
    } else if (layer === 'soil') {
      c = SOIL_COLORS[w.soil[i]] || SNOW;
      if (w.Q[i] > bigQ) c = RIVER;
    } else { // woods
      const g = w.ice[i] === 2 ? SNOW : mix(landRamp(w.h[i]), [196, 186, 150], 0.45);
      c = w.wood[i] ? mix(g, TREE_COLORS[w.wood[i]], Math.min(1, 0.25 + w.cover[i])) : g;
      if (w.Q[i] > bigQ) c = RIVER;
    }
    set(i, c);
  }
  return col;
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// relief normals (exaggerated) for the globe's view-fixed light; day factor from the sun's point
export function globeShading(grid, w, exaggeration = 7) {
  const { N, pts, start, nbr } = grid;
  const nrm = new Float32Array(3 * N), day = new Float32Array(N);
  const surf = (i) => w.land[i] ? (w.lake[i] ? w.water[i] : w.h[i]) : 0;
  const k = exaggeration / (RADIUS_KM * 1000);
  for (let i = 0; i < N; i++) {
    const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
    let gx = 0, gy = 0, gz = 0, dd = 0; const hi = surf(i);
    for (let e = start[i]; e < start[i + 1]; e++) {
      const j = nbr[e]; let dx = pts[3 * j] - x, dy = pts[3 * j + 1] - y, dz = pts[3 * j + 2] - z;
      const dp = dx * x + dy * y + dz * z; dx -= dp * x; dy -= dp * y; dz -= dp * z;
      const l2 = dx * dx + dy * dy + dz * dz; const dh = (surf(j) - hi) * k;
      gx += dh * dx; gy += dh * dy; gz += dh * dz; dd += l2;
    }
    gx *= 2 / dd; gy *= 2 / dd; gz *= 2 / dd;
    nrm[3 * i] = gx; nrm[3 * i + 1] = gy; nrm[3 * i + 2] = gz;
    day[i] = smooth(-0.30, 0.06, w.cz[i]);
  }
  // soften the per-cell gradients over the neighbours (two passes), then make normals
  for (let pass = 0; pass < 2; pass++) {
    const src = nrm.slice();
    for (let i = 0; i < N; i++) {
      let ax = src[3 * i] * 2, ay = src[3 * i + 1] * 2, az = src[3 * i + 2] * 2, c = 2;
      for (let e = start[i]; e < start[i + 1]; e++) { const j = nbr[e]; ax += src[3 * j]; ay += src[3 * j + 1]; az += src[3 * j + 2]; c++; }
      nrm[3 * i] = ax / c; nrm[3 * i + 1] = ay / c; nrm[3 * i + 2] = az / c;
    }
  }
  for (let i = 0; i < N; i++) {
    const nx = pts[3 * i] - nrm[3 * i], ny = pts[3 * i + 1] - nrm[3 * i + 1], nz = pts[3 * i + 2] - nrm[3 * i + 2];
    const l = Math.hypot(nx, ny, nz); nrm[3 * i] = nx / l; nrm[3 * i + 1] = ny / l; nrm[3 * i + 2] = nz / l;
  }
  return { nrm, day };
}
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ the globe
// view: 3x3 rotation (rows = screen right, screen up, toward viewer) applied to world vectors
export function viewMatrix(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // world -> view: first yaw about world z (north), then pitch about screen x
  const r0 = [-sy, cy, 0];
  const r1 = [-cy * sp, -sy * sp, cp];
  const r2 = [cy * cp, sy * cp, sp];
  return [r0, r1, r2];
}

// Draw several worlds that share a grid and a view: the pixel-to-cell map is worked out once.
// layers: [{ col, nrm, day, places?, roads?, sun? }]. Returns RGBA buffers (size x size).
export function renderGlobes(grid, cube, layers, view, size) {
  const n = size * size;
  const outs = layers.map(() => new Uint8ClampedArray(4 * n));
  const [r0, r1, r2] = view;
  const rad = size * 0.44, cx = size / 2, cy = size / 2;
  // light from the upper left, a little toward the viewer (view coordinates)
  let L = [-0.55, 0.6, 0.58]; const ll = Math.hypot(...L); L = L.map((v) => v / ll);
  const Lw = [r0[0] * L[0] + r1[0] * L[1] + r2[0] * L[2], r0[1] * L[0] + r1[1] * L[1] + r2[1] * L[2], r0[2] * L[0] + r1[2] * L[1] + r2[2] * L[2]];
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const sx = (px + 0.5 - cx) / rad, sy = (cy - py - 0.5) / rad;
    const d2 = sx * sx + sy * sy;
    const o = 4 * (py * size + px);
    if (d2 > 1) { // atmosphere halo
      const r = Math.sqrt(d2);
      if (r < 1.07) { const a = Math.pow(1 - (r - 1) / 0.07, 2) * 110; for (const out of outs) { out[o] = 90; out[o + 1] = 150; out[o + 2] = 230; out[o + 3] = a; } }
      continue;
    }
    const sz = Math.sqrt(1 - d2);
    // view -> world: transpose
    const x = r0[0] * sx + r1[0] * sy + r2[0] * sz, y = r0[1] * sx + r1[1] * sy + r2[1] * sz, z = r0[2] * sx + r1[2] * sy + r2[2] * sz;
    const c = cubeLookup(cube, x, y, z);
    const limb = 0.82 + 0.18 * sz;
    for (let k = 0; k < layers.length; k++) {
      const Ly = layers[k], out = outs[k];
      const nx = Ly.nrm[3 * c], ny = Ly.nrm[3 * c + 1], nz = Ly.nrm[3 * c + 2];
      const flat = x * Lw[0] + y * Lw[1] + z * Lw[2];
      const lam = nx * Lw[0] + ny * Lw[1] + nz * Lw[2];
      const relief = 1 + 2.2 * (lam - flat);
      const dl = Ly.day[c];
      const lit = (0.42 + 0.58 * dl) * limb * Math.max(0.55, Math.min(1.5, relief));
      let R = Ly.col[3 * c] * lit, G = Ly.col[3 * c + 1] * lit, B = Ly.col[3 * c + 2] * lit;
      // night tint
      const nt = (1 - dl) * 0.3; R = R * (1 - nt) + 18 * nt; G = G * (1 - nt) + 28 * nt; B = B * (1 - nt) + 70 * nt;
      out[o] = R; out[o + 1] = G; out[o + 2] = B; out[o + 3] = 255;
    }
  }
  // overlays: roads, places, sun's point
  const proj = (p) => {
    const vx = r0[0] * p[0] + r0[1] * p[1] + r0[2] * p[2], vy = r1[0] * p[0] + r1[1] * p[1] + r1[2] * p[2], vz = r2[0] * p[0] + r2[1] * p[1] + r2[2] * p[2];
    return [cx + vx * rad, cy - vy * rad, vz];
  };
  const P = (i) => [grid.pts[3 * i], grid.pts[3 * i + 1], grid.pts[3 * i + 2]];
  for (let k = 0; k < layers.length; k++) {
    const Ly = layers[k], out = outs[k];
    const img = { W: size, H: size, d: out };
    if (Ly.roads) for (const r of Ly.roads) for (let s = 1; s < r.length; s++) {
      const a = proj(P(r[s - 1])), b = proj(P(r[s]));
      if (a[2] > 0.05 && b[2] > 0.05) lineAA(img, a[0], a[1], b[0], b[1], [236, 206, 150], 1.1, 0.85);
    }
    if (Ly.places) for (const pl of Ly.places) {
      const a = proj(P(pl.cell)); if (a[2] < 0.1) continue;
      disc(img, a[0], a[1], 2.6, [20, 16, 12], 0.9); disc(img, a[0], a[1], 1.7, PLACE_COLOR, 1);
    }
    if (Ly.required) for (const rq of Ly.required) {
      if (rq.cell < 0 || !rq.ok) continue;
      const a = proj(P(rq.cell)); if (a[2] < 0.1) continue;
      diamond(img, a[0], a[1], 4.6, [12, 18, 30], 0.95); diamond(img, a[0], a[1], 3.1, REQUIRED_COLOR, 1);
    }
    if (Ly.sun) {
      const a = proj(Ly.sun);
      if (a[2] > 0) { ring(img, a[0], a[1], 7, [255, 214, 120], 1.6); disc(img, a[0], a[1], 2.2, [255, 230, 150], 1); }
    }
  }
  return outs;
}

// ------------------------------------------------------------------ buffer drawing
export function put(img, x, y, c, a = 1) {
  x |= 0; y |= 0; if (x < 0 || y < 0 || x >= img.W || y >= img.H) return;
  const o = 4 * (y * img.W + x), d = img.d;
  if (a >= 1) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; return; }
  d[o] += (c[0] - d[o]) * a; d[o + 1] += (c[1] - d[o + 1]) * a; d[o + 2] += (c[2] - d[o + 2]) * a; d[o + 3] = Math.max(d[o + 3], 255 * a);
}
export function disc(img, x, y, r, c, a = 1) {
  const R = Math.ceil(r + 1);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const px = Math.floor(x) + dx, py = Math.floor(y) + dy;
    const d = Math.hypot(px + 0.5 - x, py + 0.5 - y);
    const cov = Math.max(0, Math.min(1, r + 0.5 - d));
    if (cov > 0) put(img, px, py, c, a * cov);
  }
}
export function diamond(img, x, y, r, c, a = 1) {
  const R = Math.ceil(r + 1);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const px = Math.floor(x) + dx, py = Math.floor(y) + dy;
    const d = Math.abs(px + 0.5 - x) + Math.abs(py + 0.5 - y);
    const cov = Math.max(0, Math.min(1, r + 0.5 - d));
    if (cov > 0) put(img, px, py, c, a * cov);
  }
}
export function ring(img, x, y, r, c, wd) {
  const R = Math.ceil(r + wd + 1);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const px = Math.floor(x) + dx, py = Math.floor(y) + dy;
    const d = Math.abs(Math.hypot(px + 0.5 - x, py + 0.5 - y) - r);
    const cov = Math.max(0, Math.min(1, wd / 2 + 0.5 - d));
    if (cov > 0) put(img, px, py, c, cov);
  }
}
// anti-aliased thick line via distance to segment
export function lineAA(img, x0, y0, x1, y1, c, wd, a = 1) {
  const minx = Math.floor(Math.min(x0, x1) - wd - 1), maxx = Math.ceil(Math.max(x0, x1) + wd + 1);
  const miny = Math.floor(Math.min(y0, y1) - wd - 1), maxy = Math.ceil(Math.max(y0, y1) + wd + 1);
  const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9;
  for (let py = Math.max(0, miny); py <= Math.min(img.H - 1, maxy); py++) for (let px = Math.max(0, minx); px <= Math.min(img.W - 1, maxx); px++) {
    const qx = px + 0.5 - x0, qy = py + 0.5 - y0;
    const t = Math.max(0, Math.min(1, (qx * dx + qy * dy) / L2));
    const d = Math.hypot(qx - t * dx, qy - t * dy);
    const cov = Math.max(0, Math.min(1, wd / 2 + 0.5 - d));
    if (cov > 0) {
      // max-blend so joints of a polyline do not darken twice
      const o = 4 * (py * img.W + px);
      const prev = img.mask ? img.mask[py * img.W + px] : 0;
      if (img.mask) { if (cov * a <= prev) continue; img.mask[py * img.W + px] = cov * a; }
      put(img, px, py, c, img.mask ? (cov * a - prev) / (1 - prev + 1e-6) : cov * a);
    }
  }
}
function polyline(img, ptsXY, c, wd, a = 1) {
  img.mask = new Float32Array(img.W * img.H);
  for (let k = 1; k < ptsXY.length; k++) lineAA(img, ptsXY[k - 1][0], ptsXY[k - 1][1], ptsXY[k][0], ptsXY[k][1], c, typeof wd === 'function' ? wd(k) : wd, a);
  img.mask = null;
}
function chaikin(p, iters = 2) {
  for (let it = 0; it < iters; it++) {
    if (p.length < 3) return p;
    const q = [p[0]];
    for (let k = 0; k < p.length - 1; k++) {
      const a = p[k], b = p[k + 1];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, a[2] * 0.75 + b[2] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, a[2] * 0.25 + b[2] * 0.75]);
    }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}

// ------------------------------------------------------------------ the local map
// opts: { px (size), km (across), layer: 'woods' | 'soil' }
export function renderLocalMap(grid, w, cell, opts = {}) {
  const W = opts.px || 560, H = W, km = opts.km || 6;
  const mpp = km * 1000 / W;
  const F = localFrame(grid, cell);
  const S = makeSampler(grid);
  const surf = surfaceAt(w);
  const nDet = makeNoise(subSeed(w.seeds.det, 'mapdetail'));
  const Hgt = new Float32Array(W * H), cellAt = new Int32Array(W * H), water = new Uint8Array(W * H);
  const lakeF = Float32Array.from(w.lake), landF = Float32Array.from(w.land);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = toSphere(F, (x + 0.5 - W / 2) * mpp, (H / 2 - y - 0.5) * mpp);
    const c = S.at(p);
    const i = y * W + x;
    let hv = S.valFn(surf);
    const lk = S.val(lakeF), ld = S.val(landF);
    const sl = S.val(w.slope);
    // drawing detail only: a little roughness, more on steep ground
    if (ld > 0.5 && lk < 0.5) hv += (1.5 + 22 * sl) * nDet.fbm(p[0], p[1], p[2], 150, 3);
    Hgt[i] = hv; cellAt[i] = c;
    water[i] = ld < 0.5 ? 1 : lk > 0.5 ? 2 : 0;
  }
  const img = { W, H, d: new Uint8ClampedArray(4 * W * H) };
  const layer = opts.layer || 'woods';
  const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const hx = (Hgt[y * W + Math.min(W - 1, x + 1)] - Hgt[y * W + Math.max(0, x - 1)]) / (2 * mpp);
    const hy = (Hgt[Math.max(0, y - 1) * W + x] - Hgt[Math.min(H - 1, y + 1) * W + x]) / (2 * mpp);
    // light from the north-west, 40 degrees up
    const nx = -hx * 1.6, ny = -hy * 1.6, nz = 1, nl = Math.hypot(nx, ny, nz);
    const lam = (nx * -0.54 + ny * 0.54 + nz * 0.643) / nl;
    const shade = Math.max(0.45, Math.min(1.3, 0.35 + lam * 1.0));
    let c;
    const ci = cellAt[i];
    if (water[i] === 1) { c = w.ice[ci] ? SEA_ICE : seaRamp(Hgt[i] * 0.6 - 15); }
    else if (water[i] === 2) { c = w.ice[ci] ? SEA_ICE : LAKE; }
    else {
      const p = toSphere(F, (x + 0.5 - W / 2) * mpp, (H / 2 - y - 0.5) * mpp); S.at(p);
      const pc = S.pick(hash(x, y));
      const so = w.soil[pc];
      if (so === SOIL.ICE || w.ice[pc] === 2) c = SNOW;
      else if (layer === 'soil') c = SOIL_COLORS[so] || SOIL_COLORS[SOIL.STONY];
      else c = groundColor(w, pc, Hgt[i]);
      c = [c[0] * shade, c[1] * shade, c[2] * shade];
    }
    const o = 4 * i; img.d[o] = c[0]; img.d[o + 1] = c[1]; img.d[o + 2] = c[2]; img.d[o + 3] = 255;
  }
  // coastline: a thin dark edge
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; if (water[i] !== 0) continue;
    if (water[i - 1] || water[i + 1] || water[i - W] || water[i + W]) put(img, x, y, [40, 46, 40], 0.5);
  }
  // rivers: chains downstream, smoothed
  const proj = (j) => { const q = toLocal(F, [grid.pts[3 * j], grid.pts[3 * j + 1], grid.pts[3 * j + 2]]); return q ? [W / 2 + q[0] / mpp, H / 2 - q[1] / mpp] : null; };
  const inView = (q) => q && q[0] > -60 && q[1] > -60 && q[0] < W + 60 && q[1] < H + 60;
  const qDraw = w.riverQ * 0.35;
  const rivers = riverChains(grid, w, qDraw, (j) => inView(proj(j)));
  const riverSegs = [];
  for (const ch of rivers) {
    const ptsXY = chaikin(ch.map((j) => {
      if (typeof j === 'object') { const a = proj(j.mid[0]), b = proj(j.mid[1]) || a; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w.Q[j.mid[0]]]; }
      const q = proj(j); return [q[0], q[1], w.Q[j]];
    }), 3);
    riverSegs.push(ptsXY);
    polyline(img, ptsXY, RIVER, (k) => 1.2 + 3.2 * Math.sqrt(Math.min(1, ptsXY[k][2] / (w.riverQ * 12))), 0.95);
  }
  // roads under trees' shadows but over ground
  for (const r of w.roads) {
    const ptsXY = []; for (const j of r) { const q = proj(j); if (q) ptsXY.push([q[0], q[1], 0]); }
    if (ptsXY.length < 2) continue;
    const sm = chaikin(ptsXY, 3);
    polyline(img, sm, [70, 52, 34], 3.6, 0.9);
    polyline(img, sm, [214, 186, 132], 2.0, 1);
  }
  // trees
  const trees = treesAround(grid, w, cell, km / 2 * 1000, F, riverSegs.length ? { segs: riverSegs, toPx: (u, v) => [W / 2 + u / mpp, H / 2 - v / mpp] } : null);
  const sc = Math.max(0.7, Math.min(1.6, 10 / mpp));
  for (let k = 0; k < trees.n; k++) {
    const x = W / 2 + trees.u[k] / mpp, y = H / 2 - trees.v[k] / mpp;
    if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
    const kind = trees.kind[k], big = trees.big[k], scrub = trees.scrub[k];
    if (layer === 'soil') { disc(img, x, y, 1.1 * sc, [30, 36, 24], 0.55); continue; }
    const col = scrub ? [126, 132, 74] : TREE_COLORS[kind];
    const r = (scrub ? 1.3 : big ? 3.2 : 2.1) * sc;
    disc(img, x + r * 0.45, y + r * 0.45, r, [16, 20, 12], 0.35);       // shadow to the south-east
    if (kind === TREE.PINE || kind === TREE.FIR) { cone(img, x, y, r * 1.05, col); }
    else { disc(img, x, y, r, mix(col, [0, 0, 0], 0.25), 1); disc(img, x - r * 0.25, y - r * 0.25, r * 0.62, mix(col, [255, 255, 230], 0.18), 1); }
  }
  // the place itself: a cluster of roofs
  const labels = [];
  for (const pl of w.places) {
    const q = proj(pl.cell); if (!q || q[0] < 0 || q[1] < 0 || q[0] >= W || q[1] >= H) continue;
    const here = pl.cell === cell;
    const nb = here ? 9 : 5;
    for (let b = 0; b < nb; b++) {
      const a = b * 2.39996, rr = (here ? 3 : 2) * Math.sqrt(b) * sc;
      const bx = q[0] + Math.cos(a) * rr * 2.2, by = q[1] + Math.sin(a) * rr * 2.2;
      rect(img, bx + 1, by + 1, 3.4 * sc, 2.6 * sc, [20, 16, 12], 0.5);
      rect(img, bx, by, 3.4 * sc, 2.6 * sc, b === 0 && here ? [230, 120, 80] : [176, 92, 64], 1);
      rect(img, bx, by, 3.4 * sc, 1.0 * sc, [214, 140, 100], 1);
    }
    labels.push({ x: q[0], y: q[1], text: pl.label, here });
  }
  // required places: a diamond, labelled in their own colour
  for (const rq of w.required || []) {
    if (!rq.ok || rq.cell < 0) continue;
    const q = proj(rq.cell); if (!q || q[0] < 0 || q[1] < 0 || q[0] >= W || q[1] >= H) continue;
    const here = rq.cell === cell;
    diamond(img, q[0], q[1], here ? 8 : 6.5, [12, 18, 30], 0.9); diamond(img, q[0], q[1], here ? 6 : 4.8, REQUIRED_COLOR, 1);
    labels.push({ x: q[0], y: q[1], text: rq.label, here, required: true });
  }
  // labels that would overprint (a required place and a role place on one site) step down a line
  const placedL = [];
  for (const l of labels) {
    l.ty = l.y;
    for (let guard = 0; guard < 8 && placedL.some((o) => Math.abs(o.ty - l.ty) < 15 && Math.abs(o.x - l.x) < 120); guard++) l.ty += 15;
    placedL.push(l);
  }
  // scale bar: 1 km, bottom left
  const bar = 1000 / mpp;
  rect(img, 16, H - 22, bar, 4, [20, 20, 20], 0.8); rect(img, 16, H - 22, bar / 2, 4, [240, 240, 240], 1);
  return { rgba: img.d, W, H, labels, mpp, trees: trees.n, scaleBarPx: bar };
}
function rect(img, x, y, w, h, c, a) { for (let yy = Math.round(y - h / 2); yy < Math.round(y + h / 2); yy++) for (let xx = Math.round(x - w / 2); xx < Math.round(x + w / 2); xx++) put(img, xx, yy, c, a); }
function cone(img, x, y, r, col) {
  // a small conifer seen from above-ish: dark star with a lit side
  disc(img, x, y, r * 0.95, mix(col, [0, 0, 0], 0.2), 1);
  disc(img, x - r * 0.3, y - r * 0.3, r * 0.45, mix(col, [220, 255, 220], 0.15), 1);
  disc(img, x, y, r * 0.18, mix(col, [0, 0, 0], 0.4), 1);
}
function groundColor(w, c, h) {
  // the ground between trees: meadow on good soil, heath on poor, sand-grey on stone
  const so = w.soil[c];
  const base = so === SOIL.PEAT ? [104, 96, 62] : so === SOIL.STONY ? [150, 146, 118] : so === SOIL.BARE ? [138, 134, 128]
    : so === SOIL.CHALK ? [176, 186, 120] : so === SOIL.SILT ? [140, 168, 92] : so === SOIL.ASH ? [120, 136, 84] : [134, 160, 88];
  const hc = landRamp(h);
  return mix(base, hc, 0.25);
}

// river chains: from each source (no river cell flows into it) downstream until the sea, a lake or a
// cell already drawn (where it joins).
export function riverChains(grid, w, qMin, keep) {
  const { N } = grid;
  const isR = new Uint8Array(N), inR = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (w.land[i] && !w.lake[i] && w.Q[i] > qMin && keep(i)) isR[i] = 1;
  for (let i = 0; i < N; i++) if (isR[i]) { const r = w.recv[i]; if (r >= 0 && isR[r]) inR[r] = 1; }
  const done = new Uint8Array(N), chains = [];
  for (let i = 0; i < N; i++) {
    if (!isR[i] || inR[i]) continue;
    const ch = [i]; let c = i; done[c] = 1;
    for (;;) {
      const r = w.recv[c]; if (r < 0) break;
      if (!w.land[r] || w.lake[r]) { ch.push({ mid: [c, r] }); break; } // stop at the shore
      ch.push(r);
      if (!isR[r] || done[r]) break;
      done[r] = 1; c = r;
    }
    if (ch.length > 1) chains.push(ch);
  }
  return chains;
}

// ------------------------------------------------------------------ the skyline from a place
// Four strips (north, east, south, west), each 90 degrees wide, true proportions, with curvature.
export const SKY = { degPx: 4, below: 6, above: 20 };
const CANOPY_M = 14; // places stand in their own clearing; woods add their canopy from 200 m out, fully by 400 m
const canopyK = (d) => Math.max(0, Math.min(1, (d - 200) / 200));
export function skylineProfile(grid, w, cell, opts = {}) {
  const step = opts.stepDeg || 1;
  const n = Math.round(360 / step);
  const prof = new Float32Array(n);
  const F = localFrame(grid, cell);
  const S = makeSampler(grid);
  const surf = surfaceAt(w);
  const coverAt = (j) => w.land[j] && !w.lake[j] ? w.cover[j] : 0;
  S.at(F.p0);
  const eye = Math.max(0, S.valFn(surf)) + 2;
  const R = RADIUS_KM * 1000;
  for (let a = 0; a < n; a++) {
    const az = (a + 0.5) * step * Math.PI / 180;
    const du = Math.sin(az), dv = Math.cos(az);
    let best = -1; S.reset(); S.at(F.p0);
    for (let d = 20; d < 12000; d += 10 + d * 0.015) {
      const p = arcPoint(F, du, dv, d);
      S.at(p);
      const hgt = Math.max(0, S.valFn(surf)) + CANOPY_M * canopyK(d) * S.valFn(coverAt);
      const drop = R * (1 - Math.cos(d / R));
      const t = (hgt - drop - eye) / d;
      if (t > best) best = t;
    }
    prof[a] = Math.atan(best) * 180 / Math.PI;
  }
  return prof;
}
function arcPoint(F, du, dv, d) {
  const th = d / (RADIUS_KM * 1000), c = Math.cos(th), s = Math.sin(th);
  return [F.p0[0] * c + (du * F.E[0] + dv * F.N[0]) * s, F.p0[1] * c + (du * F.E[1] + dv * F.N[1]) * s, F.p0[2] * c + (du * F.E[2] + dv * F.N[2]) * s];
}

// a painted panorama: near-to-far ray casting with aerial perspective
export function renderSkyline(grid, w, cell, opts = {}) {
  const degPx = opts.degPx || SKY.degPx;
  const Wd = 90 * degPx, Hh = (SKY.below + SKY.above) * degPx;
  const F = localFrame(grid, cell);
  const S = makeSampler(grid);
  const surf = surfaceAt(w);
  S.at(F.p0);
  const eye = Math.max(0, S.valFn(surf)) + 2;
  const R = RADIUS_KM * 1000;
  const czHere = w.cz[cell];
  const sunLoc = toLocal(F, w.sun) ; // direction of the sun's point along the ground
  const sunAz = sunLoc ? Math.atan2(sunLoc[0], sunLoc[1]) : null;
  const dayK = smooth(-0.3, 0.1, czHere);
  const skyTop = mix([8, 12, 30], [70, 118, 190], dayK), skyLow = mix([30, 36, 70], [178, 202, 226], dayK);
  const strips = [];
  const horizon0 = SKY.above * degPx; // row of 0 degrees
  for (let sdir = 0; sdir < 4; sdir++) {
    const img = { W: Wd, H: Hh, d: new Uint8ClampedArray(4 * Wd * Hh) };
    for (let x = 0; x < Wd; x++) {
      const azDeg = sdir * 90 - 45 + (x + 0.5) / degPx;
      const az = azDeg * Math.PI / 180;
      const du = Math.sin(az), dv = Math.cos(az);
      // sky
      let glow = 0;
      if (sunAz !== null) { let da = Math.abs(((az - sunAz + Math.PI * 3) % (2 * Math.PI)) - Math.PI); glow = Math.max(0, 1 - da / 1.4) * (1 - Math.abs(czHere) * 2.2); glow = Math.max(0, glow); }
      for (let y = 0; y < Hh; y++) {
        const t = Math.min(1, Math.max(0, (horizon0 - y) / (horizon0)));
        let c = mix(skyLow, skyTop, Math.pow(t, 0.7));
        c = mix(c, [250, 170, 90], glow * 0.55 * Math.max(0, 1 - t * 1.6));
        const o = 4 * (y * Wd + x); img.d[o] = c[0]; img.d[o + 1] = c[1]; img.d[o + 2] = c[2]; img.d[o + 3] = 255;
      }
      if (dayK < 0.5) { // a few stars, fixed per direction
        for (let y = 0; y < horizon0; y++) { const hsh = Math.sin(x * 12.9898 + y * 78.233 + sdir * 37.719) * 43758.5453; if (hsh - Math.floor(hsh) > 0.996) put(img, x, y, [230, 230, 255], (1 - dayK * 2) * 0.8); }
      }
      // land, near to far, painting only what rises above what is already drawn
      let ymin = Hh; // rows >= ymin are painted
      S.reset(); S.at(F.p0);
      let lastD = 0;
      for (let d = 15, step = 0; d < 12000; d += 8 + d * 0.012, step++) {
        const p = arcPoint(F, du, dv, d);
        const c0 = S.at(p);
        const hs = S.valFn(surf);
        const cov = w.land[c0] && !w.lake[c0] ? S.valFn((j) => w.land[j] && !w.lake[j] ? w.cover[j] : 0) : 0;
        const crowns = 0.75 + 0.5 * (((Math.imul(x + 1, 73856093) ^ Math.imul(step + 1, 19349663)) >>> 0) % 1000) / 1000;
        const hgt = Math.max(0, hs) + CANOPY_M * canopyK(d) * cov * crowns;
        const drop = R * (1 - Math.cos(d / R));
        const ang = Math.atan((hgt - drop - eye) / d) * 180 / Math.PI;
        const y = Math.round(horizon0 - ang * degPx);
        if (y < ymin) {
          let col;
          if (hs <= 0.2 && !w.land[c0]) col = w.ice[c0] ? [190, 205, 220] : [44, 80, 108];
          else if (w.lake[c0]) col = w.ice[c0] ? [190, 205, 220] : [58, 104, 136];
          else if (w.ice[c0] === 2) col = [222, 228, 236];
          else if (cov * canopyK(d) > 0.25 && w.wood[c0]) col = mix(TREE_COLORS[w.wood[c0]], [0, 0, 0], 0.15);
          else col = mix(groundColor(w, c0, hs), [0, 0, 0], 0.05);
          // faces that rise steeply toward the viewer catch more light
          const k = Math.max(0.8, Math.min(1.15, 0.82 + 0.05 * (Math.min(ymin, Hh) - y)));
          col = [col[0] * k, col[1] * k, col[2] * k];
          const fog = 1 - Math.exp(-d / 3500);
          col = mix(col, skyLow, fog * 0.85);
          const dark = 0.35 + 0.65 * dayK;
          col = [col[0] * dark, col[1] * dark, col[2] * dark];
          for (let yy = Math.max(0, y); yy < Math.min(ymin, Hh); yy++) { const o = 4 * (yy * Wd + x); img.d[o] = col[0]; img.d[o + 1] = col[1]; img.d[o + 2] = col[2]; }
          // a darker edge where a farther ridge appears behind a nearer one
          if (lastD && d > lastD * 1.35 && y >= 0 && y < Hh) { const o = 4 * (y * Wd + x); img.d[o] *= 0.7; img.d[o + 1] *= 0.7; img.d[o + 2] *= 0.7; }
          ymin = Math.max(0, y); lastD = d;
        }
      }
    }
    // degree ticks every 15 degrees at the bottom
    for (let k = 0; k <= 6; k++) { const x = Math.min(Wd - 1, Math.round(k * 15 * degPx)); for (let y = Hh - 5; y < Hh; y++) put(img, x, y, [255, 255, 255], 0.5); }
    strips.push(img.d);
  }
  return { strips, W: Wd, H: Hh, names: ['north', 'east', 'south', 'west'] };
}

// ------------------------------------------------------------------ the making, for the Grow view
// t in [0, 1] over the film. Returns a globe layer { col, nrm, day, places, roads, stage }.
export const GROW_STAGES = [
  [0.00, 'Plates drift'],
  [0.27, 'Ranges rise'],
  [0.44, 'Rivers carve'],
  [0.67, 'Ice and woods spread'],
  [0.84, 'Places and roads'],
];
export function growLayer(grid, w, t, finalShade) {
  const { N } = grid;
  const g = w.grow;
  const st = GROW_STAGES.reduce((acc, s, k) => (t >= s[0] ? k : acc), 0);
  const col = new Uint8ClampedArray(3 * N);
  const hNow = new Float32Array(N);
  const tPlates = Math.min(1, t / 0.27);
  const fi = Math.min(3, Math.floor(tPlates * 4)), ff = tPlates * 4 - fi;
  const fr = ff < 0.5 ? g.frames[fi] : g.frames[Math.min(4, fi + 1)];
  // heights: ranges rise from the plate stage to the tectonic shape, then erosion snapshots
  const lerpH = (a, b, k) => { for (let i = 0; i < N; i++) hNow[i] = a[i] + (b[i] - a[i]) * k; };
  const flat = new Float32Array(N); for (let i = 0; i < N; i++) flat[i] = w.land[i] ? 5 : g.h0[i];
  if (t < 0.27) hNow.set(flat);
  else if (t < 0.44) lerpH(flat, g.h0, (t - 0.27) / 0.17);
  else if (t < 0.52) lerpH(g.h0, g.hE0, (t - 0.44) / 0.08);
  else if (t < 0.60) lerpH(g.hE0, g.hE2, (t - 0.52) / 0.08);
  else if (t < 0.67) lerpH(g.hE2, w.h, (t - 0.60) / 0.07);
  else hNow.set(w.h);
  const plateFade = t < 0.27 ? 1 : Math.max(0, 1 - (t - 0.27) / 0.1);
  if (g.contThr === undefined) { // the crust value that gives today's land share, for the drifting continents
    const sorted = Float32Array.from(w.cont).sort(); g.contThr = sorted[Math.floor((1 - w.stats.landShare) * N)];
  }
  const thr = g.contThr;
  const riverK = t < 0.5 ? 0 : Math.min(1, (t - 0.5) / 0.17);
  const qThr = w.riverQ * 2 * (1 + 30 * (1 - riverK));
  const iceK = t < 0.67 ? 0 : Math.min(1, (t - 0.67) / 0.1);
  const woodK = t < 0.72 ? 0 : Math.min(1, (t - 0.72) / 0.12);
  for (let i = 0; i < N; i++) {
    let c;
    const landNow = t < 0.27 ? fr.cont[i] > thr : w.land[i];
    if (!landNow) c = seaRamp(t < 0.27 ? -350 : hNow[i]);
    else if (w.lake[i] && t > 0.6) c = LAKE;
    else c = landRamp(Math.max(0, t < 0.27 ? 40 : hNow[i]));
    if (plateFade > 0) c = mix(c, plateColor(fr.plate[i], landNow ? 1 : -1), (landNow ? 0.3 : 0.5) * plateFade);
    if (landNow && riverK > 0 && w.Q[i] > qThr && !w.lake[i]) c = mix(c, RIVER, riverK);
    // ice spreads from the night side
    if (iceK > 0 && w.ice[i] && w.cz[i] < -0.26 + 0.6 * (iceK - 1) + 0.6) c = mix(c, w.land[i] && !w.lake[i] ? SNOW : SEA_ICE, Math.min(1, iceK * 1.5));
    if (woodK > 0 && w.wood[i] && w.cover[i] > 0) { const reach = (w.cz[i] + 1) / 2; if (reach > 1 - woodK) c = mix(c, mix(landRamp(w.h[i]), TREE_COLORS[w.wood[i]], 0.8), Math.min(1, w.cover[i] + 0.2)); }
    col[3 * i] = c[0]; col[3 * i + 1] = c[1]; col[3 * i + 2] = c[2];
  }
  // relief from the current heights
  const fake = { land: w.land, lake: t > 0.6 ? w.lake : new Uint8Array(N), water: w.water, h: hNow, cz: w.cz };
  const sh = globeShading(grid, fake);
  const placeK = t < 0.84 ? 0 : (t - 0.84) / 0.12;
  const nPl = Math.min(w.places.length, Math.floor(placeK * (w.places.length + 1)));
  const places = w.places.slice(0, nPl);
  const roadK = t < 0.9 ? 0 : Math.min(1, (t - 0.9) / 0.08);
  const roads = w.roads.map((r) => r.slice(0, Math.floor(r.length * roadK)));
  return { col, nrm: sh.nrm, day: sh.day, places, roads, required: nPl >= w.places.length ? w.required : null, sun: w.sun, stage: GROW_STAGES[st][1] };
}

// a view centred on the home landmass (the mean of the places), for the Grow film
export function homeView(grid, w) {
  let x = 0, y = 0, z = 0;
  for (const p of w.places) { x += grid.pts[3 * p.cell]; y += grid.pts[3 * p.cell + 1]; z += grid.pts[3 * p.cell + 2]; }
  const l = Math.hypot(x, y, z) || 1;
  return { yaw: Math.atan2(y, x), pitch: Math.asin(Math.max(-1, Math.min(1, z / l))) };
}
