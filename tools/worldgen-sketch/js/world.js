// The world chain: plates -> erosion -> climate stand-in -> soil -> woods -> settling.
// Every step reads only the grid, its seeds and the steps before it. Deterministic: integer hashes,
// the seeded noise and the functions in dmath.js only (no Math.random, no clock, no engine libm).
import { RADIUS_KM } from './grid.js';
import { makeRng, subSeed, hashBytes } from './rng.js';
import { makeNoise } from './noise.js';
import { dexp, dpow, dsin, dcos, dlog } from './dmath.js';
import { makeHeap } from './heap.js';
import { settle } from './settle.js';
import { applyAnchors, findMere, findConfluences, planCapture, evaluateRequired, fixedPoints } from './required.js';
import { chooseTurn } from './turn.js';

export const SKELETON_SEED = 'skeleton-one';
export const BASE_DETAIL_SEED = 'skeleton-one-detail';

export const MODES = {
  1: 'Dressing only',
  2: 'Same skeleton',
  3: 'Everything from the seed',
  4: 'Everything, required places guaranteed',
};
export const MAX_ATTEMPTS = 24;
export const RELIEF = { low: 0.6, medium: 1.0, high: 1.5 };

export const ROCK = { SEA: 0, OLD: 1, FOLD: 2, VOLC: 3, LIME: 4, SED: 5 };
export const ROCK_NAMES = ['sea', 'old continental', 'young mountains', 'young volcanic', 'limestone (old seabed)', 'river-laid'];
export const SOIL = { NONE: 0, STONY: 1, LOAM: 2, ASH: 3, SILT: 4, CHALK: 5, PEAT: 6, BARE: 7, ICE: 8 };
export const SOIL_NAMES = ['sea', 'thin stony', 'deep loam', 'volcanic ash', 'river silt', 'chalk', 'peat', 'bare rock', 'snow and ice'];
export const TREE = { NONE: 0, OAK: 1, BEECH: 2, ALDER: 3, PINE: 4, BIRCH: 5, FIR: 6 };
export const TREE_NAMES = ['none', 'oak', 'beech', 'alder and willow', 'pine', 'birch', 'fir'];

// The sun's point: fixed in the world. Only the isotropy check moves it.
export const SUN_DEFAULT = [1, 0, 0];

export function seedsFor(mode, seed) {
  const s = String(seed);
  if (mode === 4) mode = 3;
  if (mode === 1) return { skel: SKELETON_SEED, det: BASE_DETAIL_SEED, dress: s };
  if (mode === 2) return { skel: SKELETON_SEED, det: s, dress: s };
  return { skel: s, det: s, dress: s };
}

const skelCache = new Map();
// The built-in skeleton world (mode 1 terrain and the mode 2 reference places) for one grid and relief.
export function skeletonWorld(grid, relief) {
  const key = grid.N + ':' + relief;
  if (!skelCache.has(key)) skelCache.set(key, buildWorld(grid, { seeds: seedsFor(1, 'skeleton'), relief, mode: 1, sun: SUN_DEFAULT }));
  return skelCache.get(key);
}

// opts: { seed, mode (1|2|3|4), relief ('low'|'medium'|'high'), sun?: [x,y,z], grow?: bool, turn?: bool (mode 4 only;
// false gives the earlier mode 4 that anchors without turning the world first) }
export function generateWorld(grid, opts) {
  const mode = opts.mode || 3;
  const relief = opts.relief || 'medium';
  const sun = opts.sun || SUN_DEFAULT;
  const t0 = nowMs();
  const skel = mode === 2 ? skeletonWorld(grid, relief) : null;
  let w;
  if (mode === 4) {
    // re-roll deterministically: the seed and the attempt number give the next world
    let best = null; const log = [];
    for (let a = 0; a < MAX_ATTEMPTS; a++) {
      const s = a === 0 ? String(opts.seed) : String(opts.seed) + '/retry' + a;
      const cand = buildWorld(grid, { seeds: seedsFor(3, s), relief, mode, sun, grow: !!opts.grow, anchors: true, turnWorld: opts.turn !== false });
      cand.attempts = a + 1;
      cand.rejections = best ? best.rejections : [];
      const missing = cand.required.filter((r) => !r.ok).map((r) => r.id);
      log.push({ missing, fixes: cand.fixes, why: cand.required.filter((r) => !r.ok).map((r) => r.id + ': ' + r.why) });
      cand.attemptLog = log;
      if (!missing.length) { w = cand; break; }
      cand.rejections = [...cand.rejections, missing];
      if (!best || cand.stats.requiredMet > best.stats.requiredMet) { best = cand; } else best.rejections = cand.rejections;
      if (a === MAX_ATTEMPTS - 1) { w = best; w.attempts = MAX_ATTEMPTS; w.gaveUp = true; }
    }
  } else {
    w = buildWorld(grid, { seeds: seedsFor(mode, opts.seed), relief, mode, sun, grow: !!opts.grow, skel });
    w.attempts = 1;
  }
  w.seed = String(opts.seed);
  w.ms = nowMs() - t0;
  return w;
}

function nowMs() { return typeof performance !== 'undefined' ? performance.now() : 0; } // timing only, never in a field

// ---------------------------------------------------------------------------------------------------------
function buildWorld(grid, { seeds, relief, mode, sun, grow, skel, anchors, turnWorld }) {
  const { N, pts, start, nbr, len } = grid;
  let worldPts = grid.pts; // coordinates in the world's own frame (differ from the grid's only when mode 4 turns the world)
  const R = RADIUS_KM;
  const rf = RELIEF[relief] || 1;
  const P = (i) => [pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]];
  const growData = grow ? {} : null;

  // ---------------------------------------------------------------- 1. plates
  const sk = makeRng(subSeed(seeds.skel, 'plates'));
  const dt = makeRng(subSeed(seeds.det, 'plates'));
  const K = 9 + sk.int(5);
  const randUnit = (r) => { const z = r.next() * 2 - 1, a = r.next() * 2 * Math.PI, s = Math.sqrt(1 - z * z); return [s * dcos(a), s * dsin(a), z]; };
  const plates = [];
  for (let k = 0; k < K; k++) {
    const c = randUnit(sk), e = randUnit(sk);
    const om = (0.4 + 0.8 * sk.next()) * (sk.next() < 0.5 ? -1 : 1);
    plates.push({ c, e, om, w: 0.8 + 0.4 * sk.next(), dens: sk.next() });
  }
  const nWarpS = [0, 1, 2].map((k) => makeNoise(subSeed(seeds.skel, 'warp' + k)));
  const nWarpD = [0, 1, 2].map((k) => makeNoise(subSeed(seeds.det, 'warp' + k)));
  const nCont = makeNoise(subSeed(seeds.skel, 'continents'));
  const nCoast = makeNoise(subSeed(seeds.det, 'coast'));
  const M = 3 + sk.int(3);
  const cores = [];
  for (let j = 0; j < M; j++) cores.push({ c: randUnit(sk), r: 0.5 + 0.4 * sk.next() });
  const landShareTarget = 0.30 + 0.12 * sk.next();
  // hot spots: skeleton position, detail jitter
  const nHot = 2 + sk.int(2);
  const hotspots = [];
  for (let j = 0; j < nHot; j++) {
    const c = randUnit(sk);
    const jit = randUnit(dt);
    const q = norm3([c[0] + 0.03 * jit[0], c[1] + 0.03 * jit[1], c[2] + 0.03 * jit[2]]);
    hotspots.push(q);
  }

  function warped(x, y, z) {
    let qx = x + 0.22 * nWarpS[0].fbm(x, y, z, 1.8, 3) + 0.045 * nWarpD[0].fbm(x, y, z, 7, 3);
    let qy = y + 0.22 * nWarpS[1].fbm(x, y, z, 1.8, 3) + 0.045 * nWarpD[1].fbm(x, y, z, 7, 3);
    let qz = z + 0.22 * nWarpS[2].fbm(x, y, z, 1.8, 3) + 0.045 * nWarpD[2].fbm(x, y, z, 7, 3);
    const l = Math.sqrt(qx * qx + qy * qy + qz * qz);
    return [qx / l, qy / l, qz / l];
  }
  function plateAt(q, seedsArr) {
    let best = 0, bd = Infinity;
    for (let k = 0; k < K; k++) {
      const s = seedsArr ? seedsArr[k] : plates[k].c;
      const dx = q[0] - s[0], dy = q[1] - s[1], dz = q[2] - s[2];
      const d = (dx * dx + dy * dy + dz * dz) * plates[k].w;
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  function contAt(x, y, z) {
    let m = -1;
    for (const co of cores) {
      const dx = x - co.c[0], dy = y - co.c[1], dz = z - co.c[2];
      m = Math.max(m, 1 - Math.sqrt(dx * dx + dy * dy + dz * dz) / co.r);
    }
    return m + 0.38 * nCont.fbm(x, y, z, 1.6, 4) + 0.10 * nCoast.fbm(x, y, z, 6, 4);
  }

  // The pre-erosion world (plates, crust, uplift, land and sea), worked out in a frame turned under the grid:
  // pts are each cell's coordinates in the world's own frame, toGrid maps a world direction to the grid.
  function tectonics(pts, toGrid) {
    const plate = new Uint8Array(N);
    const cont = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
      plate[i] = plateAt(warped(x, y, z));
      cont[i] = contAt(x, y, z);
    }

    // boundaries: convergence of the two plates' velocities along the normal between them
    const vel = (k, x, y, z) => { const e = plates[k].e, o = plates[k].om; return [o * (e[1] * z - e[2] * y), o * (e[2] * x - e[0] * z), o * (e[0] * y - e[1] * x)]; };
    const bConv = new Float32Array(N);   // + converging, - diverging (only on boundary cells)
    const bOther = new Int16Array(N).fill(-1);
    const bOtherCont = new Float32Array(N);
    const bType = new Int8Array(N);      // 0 none, 1 convergent, 2 divergent, 3 sliding
    const heap = makeHeap(N);
    const bDist = new Float32Array(N).fill(Infinity);
    const bSrc = new Int32Array(N).fill(-1);
    for (let i = 0; i < N; i++) {
      const a = plate[i];
      let nx = 0, ny = 0, nz = 0, cnt = 0, other = -1, oc = 0;
      const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
      for (let e = start[i]; e < start[i + 1]; e++) {
        const j = nbr[e];
        if (plate[j] === a) continue;
        if (other < 0) other = plate[j];
        if (plate[j] !== other) continue;
        nx += pts[3 * j] - x; ny += pts[3 * j + 1] - y; nz += pts[3 * j + 2] - z; cnt++; oc += cont[j];
      }
      if (cnt === 0) continue;
      // tangent unit normal toward the other plate
      const dp = nx * x + ny * y + nz * z; nx -= dp * x; ny -= dp * y; nz -= dp * z;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      const va = vel(a, x, y, z), vb = vel(other, x, y, z);
      const rx = va[0] - vb[0], ry = va[1] - vb[1], rz = va[2] - vb[2];
      const conv = rx * nx + ry * ny + rz * nz;
      const rl = Math.sqrt(rx * rx + ry * ry + rz * rz);
      bConv[i] = conv; bOther[i] = other; bOtherCont[i] = oc / cnt;
      bType[i] = Math.abs(conv) < 0.35 * rl ? 3 : conv > 0 ? 1 : 2;
      bDist[i] = 0; bSrc[i] = i; heap.push(0, i);
    }
    // distance from the nearest boundary (km), carrying that boundary's properties
    dijkstra(grid, heap, bDist, bSrc, 9);

    // tectonic uplift, arcs, rifts
    const g = (d, c, w) => dexp(-((d - c) / w) * ((d - c) / w));
    const nRidgeD = makeNoise(subSeed(seeds.det, 'uplift'));
    const nRangeS = makeNoise(subSeed(seeds.skel, 'rangevar'));
    const uRange = new Float32Array(N);  // mountain-building uplift (fold belts)
    const arc = new Float32Array(N);     // volcanic arc band
    const rift = new Float32Array(N);
    const trench = new Float32Array(N);
    const ridge = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const s = bSrc[i]; if (s < 0) continue;
      const d = bDist[i]; if (d > 8) continue;
      const conv = Math.max(-1.2, Math.min(1.5, bConv[s] / 1.1));
      const strength = Math.min(1.4, Math.abs(conv));
      const onA = plate[i] === plate[s];
      const ownC = cont[i] > 0;
      const otherC = onA ? bOtherCont[s] > 0 : cont[s] > 0;
      const ownDens = onA ? plates[plate[s]].dens : plates[bOther[s]].dens;
      const otherDens = onA ? plates[bOther[s]].dens : plates[plate[s]].dens;
      if (bType[s] === 1) {
        if (ownC && otherC) uRange[i] = strength * 1.0 * g(d, 0.4, 2.4);
        else if (ownC && !otherC) { uRange[i] = strength * 0.85 * g(d, 1.9, 1.4); arc[i] = strength * g(d, 3.1, 0.8); }
        else if (!ownC && otherC) trench[i] = strength * g(d, 0.3, 1.0);
        else if (ownDens < otherDens) { arc[i] = strength * 0.8 * g(d, 1.6, 0.7); uRange[i] = strength * 0.25 * g(d, 1.4, 1.2); }
        else trench[i] = strength * 0.6 * g(d, 0.3, 1.0);
      } else if (bType[s] === 2) {
        if (ownC) { rift[i] = strength * g(d, 0, 0.9); uRange[i] = strength * 0.22 * g(d, 2.2, 0.9); }
        else ridge[i] = strength * g(d, 0, 2.0);
      } else {
        uRange[i] = strength * 0.12 * g(d, 0, 1.2);
      }
    }
    // range texture: chains of peaks, not smooth ridges
    for (let i = 0; i < N; i++) {
      if (uRange[i] <= 0) continue;
      const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
      const mod = (0.6 + 0.4 * nRangeS.fbm(x, y, z, 2.5, 2)) * (0.35 + 1.0 * nRidgeD.ridged(x, y, z, 6, 4));
      uRange[i] *= Math.max(0.1, mod);
    }

    // volcanoes: hot spots plus the strongest points of the arcs, spaced apart
    const volc = [];
    for (const hp0 of hotspots) { const hp = toGrid(hp0); volc.push({ cell: grid.nearest(hp[0], hp[1], hp[2]), size: 1.0, kind: 'hot spot' }); }
    const nVolc = makeNoise(subSeed(seeds.det, 'volcanoes'));
    const candV = [];
    for (let i = 0; i < N; i++) if (arc[i] > 0.35) {
      const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
      candV.push([arc[i] * (0.6 + 0.4 * nVolc.noise(x * 30, y * 30, z * 30)), i]);
    }
    candV.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (const [, i] of candV) {
      if (volc.length >= nHot + 7) break;
      if (volc.every((v) => chordKm(pts, v.cell, i) > 4)) volc.push({ cell: i, size: 0.8, kind: 'arc' });
    }
    const volcU = new Float32Array(N);
    const volcDist = new Float32Array(N).fill(99);
    for (const v of volc) {
      forDisc(grid, v.cell, 2.6, (j, dkm) => {
        volcDist[j] = Math.min(volcDist[j], dkm);
        const t = Math.max(0, 1 - dkm / 2.2);
        volcU[j] = Math.max(volcU[j], v.size * 1.25 * t * t);
      });
    }

    // pre-erosion height (relative units) and the sea level from the land share
    const H0 = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      H0[i] = 0.55 * Math.max(-1, Math.min(1, cont[i])) + 0.55 * uRange[i] + 0.8 * volcU[i] + 0.25 * arc[i]
        + 0.25 * ridge[i] - 0.35 * trench[i] - 0.25 * rift[i];
    }
    const sorted = Float32Array.from(H0).sort();
    const seaRel = sorted[Math.floor((1 - landShareTarget) * N)];
    const land = new Uint8Array(N);
    for (let i = 0; i < N; i++) land[i] = H0[i] > seaRel ? 1 : 0;
    cleanSpecks(grid, land);
    return { plate, cont, bConv, bType, uRange, arc, rift, trench, ridge, volc, volcU, volcDist, H0, seaRel, land };
  }
  let turn = null;
  let TT = tectonics(grid.pts, (v) => v);
  if (anchors && turnWorld) {
    // mode 4: turn the whole world under the sky's fixed frame to best meet the fixed needs, then rebuild there
    turn = chooseTurn(grid, TT, sun, landShareTarget, subSeed(seeds.det, 'turn'));
    const Rm = turn.m, wp = new Float64Array(3 * N);
    for (let i = 0; i < N; i++) { // world coordinates of each cell: Rm^T p
      const x = grid.pts[3 * i], y = grid.pts[3 * i + 1], z = grid.pts[3 * i + 2];
      wp[3 * i] = Rm[0] * x + Rm[3] * y + Rm[6] * z; wp[3 * i + 1] = Rm[1] * x + Rm[4] * y + Rm[7] * z; wp[3 * i + 2] = Rm[2] * x + Rm[5] * y + Rm[8] * z;
    }
    TT = tectonics(wp, (v) => [Rm[0] * v[0] + Rm[1] * v[1] + Rm[2] * v[2], Rm[3] * v[0] + Rm[4] * v[1] + Rm[5] * v[2], Rm[6] * v[0] + Rm[7] * v[1] + Rm[8] * v[2]]);
    worldPts = wp;
  }
  const { plate, cont, bConv, bType, uRange, arc, rift, trench, ridge, volc, volcU, volcDist, H0, seaRel, land } = TT;
  const uCap = new Float32Array(N).fill(1e9), uAdd = new Float32Array(N);
  let anchorReport = null;
  if (anchors) {
    const landBefore = land.reduce((a, b) => a + b, 0);
    anchorReport = applyAnchors(grid, { H0, land, seaRel, uRange, volcU, arc, noise: makeNoise(subSeed(seeds.det, 'anchors')), sun, uCap, uAdd });
    anchorReport.netLandShare = (land.reduce((a, b) => a + b, 0) - landBefore) / N;
    anchorReport.addedShare = Object.values(anchorReport.landAdded).reduce((a, b) => a + b, 0) / N;
  }
  if (growData) { growData.h0 = new Float32Array(N); for (let i = 0; i < N; i++) growData.h0[i] = (H0[i] - seaRel) * (land[i] ? 900 : 1200) * rf; }

  // ---------------------------------------------------------------- 2. erosion (stream power to steady state)
  const nErod = makeNoise(subSeed(seeds.det, 'erodibility'));
  const nUpD = makeNoise(subSeed(seeds.det, 'upliftnoise'));
  const U = new Float32Array(N), Kf = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (!land[i]) continue;
    const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
    U[i] = Math.max(0.003, Math.min(uCap[i], Math.max(0.01, 0.035 + 0.05 * Math.max(0, Math.min(1, cont[i])) + 0.9 * uRange[i] + 1.1 * volcU[i] + 0.3 * arc[i]
      + 0.025 * nUpD.fbm(x, y, z, 9, 3)) + uAdd[i]));
    Kf[i] = 2.2 * (1 + 0.4 * nErod.fbm(x, y, z, 5, 3));
  }
  const h = new Float64Array(N);
  for (let i = 0; i < N; i++) h[i] = land[i] ? Math.max(1, (H0[i] - seaRel) * 900) : 0;
  const recv = new Int32Array(N), order = new Int32Array(N), A = new Float64Array(N);
  const level = new Float64Array(N);
  const cellA = grid.cellAreaKm2;
  const m = 0.45, TALUS = 0.6;
  const ITER = 8;
  for (let it = 0; it < ITER; it++) {
    const nOrd = flood(grid, h, land, recv, order, level, 1e-4);
    for (let i = 0; i < N; i++) A[i] = land[i] ? cellA : 0;
    for (let k = nOrd - 1; k >= 0; k--) { const i = order[k], r = recv[i]; if (r >= 0 && land[r]) A[r] += A[i]; }
    for (let k = 0; k < nOrd; k++) {
      const i = order[k], r = recv[i];
      const L = edgeKm(grid, i, r) * 1000;
      let s = U[i] / (Kf[i] * dpow(A[i], m));
      if (s > TALUS) s = TALUS; if (s < 2e-4) s = 2e-4;
      h[i] = (land[r] ? h[r] : 0) + L * s;
    }
    if (growData && (it === 0 || it === 2)) growData['hE' + it] = Float32Array.from(h, (v, i) => land[i] ? v * rf : growData.h0[i]);
  }
  // rift floors sink (rift lakes), volcano craters, one smoothing pass
  for (let i = 0; i < N; i++) if (land[i] && rift[i] > 0.15) h[i] = Math.max(2, h[i] - 160 * rift[i]);
  for (const v of volc) forDisc(grid, v.cell, 0.45, (j, dkm) => { if (land[j]) h[j] = Math.max(2, h[j] - 70 * (1 - dkm / 0.45)); });
  const hs = Float64Array.from(h);
  for (let i = 0; i < N; i++) {
    if (!land[i]) continue;
    let s = 0, c = 0;
    for (let e = start[i]; e < start[i + 1]; e++) { const j = nbr[e]; s += land[j] ? h[j] : 0; c++; }
    hs[i] = 0.75 * h[i] + 0.25 * s / c;
  }
  // final heights in metres; the sea floor from the pre-erosion shape
  const hF = new Float32Array(N);
  for (let i = 0; i < N; i++) hF[i] = land[i] ? Math.max(0.5, hs[i] * rf) : Math.max(-900, Math.min(-4, (H0[i] - seaRel) * 1500));
  // final drainage with lakes: the flood without a gradient gives the water level
  const lake = new Uint8Array(N), water = new Float32Array(N), Ad = new Float32Array(N);
  let nOrd = 0;
  function finalDrainage() {
    const hD = Float64Array.from(hF);
    nOrd = flood(grid, hD, land, recv, order, level, 0);
    lake.fill(0); water.fill(0);
    for (let i = 0; i < N; i++) {
      if (!land[i]) continue;
      const depth = level[i] - hF[i];
      if (depth > 0.5) { lake[i] = 1; water[i] = level[i]; }
      else if (depth > 0) hF[i] = level[i]; // fill shallow pits: no stray pits
    }
    // drop one-cell lakes into the ground (fill them) to keep lakes readable
    for (let i = 0; i < N; i++) if (lake[i]) {
      let any = false; for (let e = start[i]; e < start[i + 1]; e++) if (lake[nbr[e]]) { any = true; break; }
      if (!any) { lake[i] = 0; hF[i] = water[i]; water[i] = 0; }
    }
    for (let i = 0; i < N; i++) Ad[i] = land[i] ? cellA : 0;
    for (let k = nOrd - 1; k >= 0; k--) { const i = order[k], r = recv[i]; if (r >= 0 && land[r]) Ad[r] += Ad[i]; }
  }
  finalDrainage();
  const cz = new Float32Array(N);
  for (let i = 0; i < N; i++) cz[i] = pts[3 * i] * sun[0] + pts[3 * i + 1] * sun[1] + pts[3 * i + 2] * sun[2];
  // the night mere and the confluence: found by chance, or (mode 4) made by a small physical fix
  const dview = () => ({ land, lake, recv, order: order.subarray(0, nOrd), Ad, cz, h: hF });
  const fixes = [];
  const FP = fixedPoints(sun);
  let mereCell = findMere(grid, dview(), FP.M);
  if (anchors && mereCell < 0) { // a shallow kettle hollow in the marsh country, 1.6-3.5 km from the far point
    let bc = -1, bh = Infinity;
    const mC = grid.nearest(FP.M[0], FP.M[1], FP.M[2]);
    forDisc(grid, mC, 3.5, (j, dkm) => { if (dkm >= 1.6 && land[j] && !lake[j] && cz[j] < 0 && (hF[j] < bh || (hF[j] === bh && j < bc))) { bh = hF[j]; bc = j; } });
    if (bc >= 0) {
      forDisc(grid, bc, 0.5, (j, dkm) => { if (land[j]) { const t = 1 - dkm / 0.5; hF[j] = Math.max(0.6, hF[j] - 8 * t * t) - 0.0; } });
      // keep the hollow closed: a low rim so it holds water
      forDisc(grid, bc, 0.65, (j, dkm) => { if (land[j] && dkm > 0.5) hF[j] = Math.max(hF[j], bh + 1.5); });
      fixes.push('mere hollow'); finalDrainage(); mereCell = findMere(grid, dview(), FP.M);
    }
  }
  let conf = findConfluences(grid, dview());
  if (anchors && !conf.length) {
    const cap = planCapture(grid, dview());
    if (cap) {
      // the gorge falls from just below a's old outlet to b, so a's water now takes it
      const hb = hF[cap.b], n = cap.path.length - 1, hs = hF[recv[cap.a]] - 0.3;
      for (let k = 1; k < n; k++) { const j = cap.path[k]; if (land[j]) hF[j] = Math.min(hF[j], hs - (hs - hb - 0.05) * k / n); }
      fixes.push('river capture'); finalDrainage(); conf = findConfluences(grid, dview());
    }
  }
  const confluenceCell = conf.length ? conf[0].cell : -1;

  // ---------------------------------------------------------------- 3. climate stand-in
  const surf = (i) => land[i] ? (lake[i] ? water[i] : hF[i]) : 0;
  const T = new Float32Array(N);
  const ice = new Uint8Array(N); // 1 sea ice, 2 snow on land, 3 lake ice
  const nTemp = makeNoise(subSeed(seeds.det, 'temperature'));
  for (let i = 0; i < N; i++) {
    const c = cz[i];
    // a few degrees of seeded variation (currents and shelter, in the stand-in) so the ice edge is not a ruled line
    const t0 = (c >= 0 ? 8 + 22 * c : 8 + 32 * c) + 4 * nTemp.fbm(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2], 4, 4);
    T[i] = t0 - 6.5 * Math.max(0, surf(i)) / 1000;
    if (!land[i] && T[i] < -1.5) ice[i] = 1;
    else if (land[i] && !lake[i] && T[i] < 0) ice[i] = 2;
    else if (lake[i] && T[i] < 0) ice[i] = 3;
  }
  // gradient of the surface (m per m) in the tangent plane
  const gx = new Float32Array(N), gy = new Float32Array(N), gz = new Float32Array(N), slope = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
    // least squares in the tangent plane: g = 2 sum(dh d) / sum(|d|^2), robust to very short edges
    let ax = 0, ay = 0, az = 0, dd = 0;
    const hi = Math.max(0, surf(i));
    for (let e = start[i]; e < start[i + 1]; e++) {
      const j = nbr[e];
      let dx = pts[3 * j] - x, dy = pts[3 * j + 1] - y, dz = pts[3 * j + 2] - z;
      const dp = dx * x + dy * y + dz * z; dx -= dp * x; dy -= dp * y; dz -= dp * z;
      dx *= R * 1000; dy *= R * 1000; dz *= R * 1000;
      const dh = Math.max(0, surf(j)) - hi;
      ax += dh * dx; ay += dh * dy; az += dh * dz; dd += dx * dx + dy * dy + dz * dz;
    }
    gx[i] = 2 * ax / dd; gy[i] = 2 * ay / dd; gz[i] = 2 * az / dd;
    slope[i] = Math.sqrt(gx[i] * gx[i] + gy[i] * gy[i] + gz[i] * gz[i]);
  }
  // moisture carried by surface air flowing toward the sun's point, swept from the far side inward
  const ordSun = new Int32Array(N); for (let i = 0; i < N; i++) ordSun[i] = i;
  const ordArr = Array.from(ordSun).sort((a, b) => cz[a] - cz[b] || a - b);
  const wx = new Float32Array(N), wy = new Float32Array(N), wz = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const c = cz[i];
    let x = sun[0] - c * pts[3 * i], y = sun[1] - c * pts[3 * i + 1], z = sun[2] - c * pts[3 * i + 2];
    const l = Math.sqrt(x * x + y * y + z * z) || 1; wx[i] = x / l; wy[i] = y / l; wz[i] = z / l;
  }
  const q = new Float64Array(N);
  const rain = new Float32Array(N);
  const stepScale = grid.spacingKm / 0.213;
  for (const i of ordArr) {
    const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
    let s = 0, ws = 0;
    for (let e = start[i]; e < start[i + 1]; e++) {
      const j = nbr[e]; if (!(cz[j] < cz[i])) continue;
      let dx = x - pts[3 * j], dy = y - pts[3 * j + 1], dz = z - pts[3 * j + 2];
      const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const a = (wx[j] * dx + wy[j] * dy + wz[j] * dz) / l;
      if (a > 0) { s += a * q[j]; ws += a; }
    }
    let qi = ws > 0 ? s / ws : 0;
    const warm = Math.max(0, Math.min(1.2, (T[i] + 8) / 38));
    const E = !land[i] ? (ice[i] ? 0.003 : 0.07 * warm) : lake[i] ? 0.05 * warm : 0.022 * warm;
    qi += E * stepScale;
    const up = wx[i] * gx[i] + wy[i] * gy[i] + wz[i] * gz[i];
    const conv = cz[i] > 0.75 ? (cz[i] - 0.75) / 0.25 : 0;
    let r = 0.03 + 0.6 * Math.max(0, up) + 0.08 * conv;
    r *= 1 - Math.min(0.85, Math.max(0, -up) * 6);
    r = Math.min(0.15, r * stepScale);
    // cold air holds little
    const cap = 0.4 + 2.2 * Math.max(0, Math.min(1, (T[i] + 15) / 40));
    let rn = qi * r;
    if (qi - rn > cap) rn = qi - cap;
    rain[i] = rn; q[i] = qi - rn;
  }
  // to millimetres a year (the stand-in's scale: wet coasts and hills near the sun's point near 2,000)
  for (let i = 0; i < N; i++) rain[i] = rain[i] * 28000 / stepScale;
  const Q = new Float32Array(N);  // discharge, cubic metres a second
  // meltwater: snow near the twilight ring (warmer than -12 C) feeds about 300 mm a year to its rivers
  for (let i = 0; i < N; i++) Q[i] = land[i] ? (rain[i] + (ice[i] === 2 && T[i] > -12 ? 300 : 0)) / 1000 * cellA * 1e6 / 31.5e6 * 0.6 : 0;
  for (let k = nOrd - 1; k >= 0; k--) { const i = order[k], r = recv[i]; if (r >= 0 && land[r]) Q[r] += Q[i]; }

  // ---------------------------------------------------------------- 4. rock and soil
  const nLime = makeNoise(subSeed(seeds.det, 'limestone'));
  const rock = new Uint8Array(N), soil = new Uint8Array(N), wet = new Float32Array(N);
  const maxRain = 2000;
  for (let i = 0; i < N; i++) {
    if (!land[i]) continue;
    const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
    let rk = ROCK.OLD;
    if (volcDist[i] < 2.6 || arc[i] > 0.4 || (cont[i] < 0 && ridge[i] > 0.3)) rk = ROCK.VOLC;
    else if (uRange[i] > 0.28) rk = ROCK.FOLD;
    else if (cont[i] < 0.12 || nLime.fbm(x, y, z, 3, 3) > 0.42) rk = ROCK.LIME;
    const rv = recv[i];
    const sDown = rv >= 0 ? Math.max(0, hF[i] - (land[rv] ? hF[rv] : 0)) / (edgeKm(grid, i, rv) * 1000) : 0;
    if (rk !== ROCK.VOLC && sDown < 0.012 && Ad[i] > 1.2 && hF[i] < 160 * rf) rk = ROCK.SED;
    rock[i] = rk;
  }
  for (let i = 0; i < N; i++) if (land[i]) {
    const topo = logRatio(Ad[i] / cellA + 1, 1 + 400 / cellA) / (1 + slope[i] * 6);
    wet[i] = Math.max(0, Math.min(1, 0.6 * Math.min(1, rain[i] / maxRain) + 0.5 * topo + (lake[i] ? 1 : 0)));
  }
  for (let i = 0; i < N; i++) {
    if (!land[i]) { soil[i] = SOIL.NONE; continue; }
    if (lake[i]) { soil[i] = SOIL.NONE; continue; }
    const s = slope[i], rk = rock[i];
    let so;
    if (ice[i] === 2 || T[i] < -1) so = SOIL.ICE;
    else if (s > 0.55) so = SOIL.BARE;
    else if (wet[i] > 0.72 && s < 0.05 && (T[i] < 12 || rk === ROCK.SED)) so = SOIL.PEAT;
    else if (rk === ROCK.SED) so = SOIL.SILT;
    else if (s > 0.3) so = SOIL.STONY;
    else if (rk === ROCK.VOLC) so = SOIL.ASH;
    else if (rk === ROCK.LIME) so = SOIL.CHALK;
    else if (rk === ROCK.FOLD && s > 0.18) so = SOIL.STONY;
    else so = SOIL.LOAM;
    soil[i] = so;
  }

  // ---------------------------------------------------------------- 5. woods
  // potential (fixed by terrain, climate and soil: used by siting) and dressing (clumps and clearings)
  const prefs = treePrefs();
  const woodPot = new Float32Array(N), kindPot = new Uint8Array(N);
  const score = new Float32Array(N * 7);
  for (let i = 0; i < N; i++) {
    if (!land[i] || lake[i]) continue;
    const so = soil[i];
    if (so === SOIL.ICE || so === SOIL.BARE) continue;
    const pot = clamp01((rain[i] - 250) / 650) * clamp01((T[i] + 4) / 9) * (1 - clamp01((slope[i] - 0.45) / 0.2));
    woodPot[i] = pot;
    let best = 0, bs = 0;
    for (let k = 1; k <= 6; k++) {
      const p = prefs[k];
      const sc = p.soil[so] * gauss(T[i], p.t, p.ts) * gauss(wet[i], p.w, p.ws) * (s => s > p.maxSlope ? 0.2 : 1)(slope[i]);
      score[i * 7 + k] = sc;
      if (sc > bs) { bs = sc; best = k; }
    }
    kindPot[i] = bs > 0.05 ? best : 0;
    if (!kindPot[i]) woodPot[i] = 0;
  }
  const nClump = [0, 1, 2, 3, 4, 5, 6].map((k) => makeNoise(subSeed(seeds.dress, 'clump' + k)));
  const nClear = makeNoise(subSeed(seeds.dress, 'clearings'));
  const wood = new Uint8Array(N), cover = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (!woodPot[i]) continue;
    const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
    let best = 0, bs = 0;
    for (let k = 1; k <= 6; k++) {
      const sc = score[i * 7 + k] * (0.55 + 0.9 * clamp01(0.5 + 0.5 * nClump[k].fbm(x, y, z, 22, 3)));
      if (sc > bs) { bs = sc; best = k; }
    }
    const cl = nClear.fbm(x, y, z, 16, 4);
    const open = clamp01((cl - 0.25) / 0.25); // 1 = clearing
    wood[i] = best;
    cover[i] = woodPot[i] * (1 - 0.95 * open) * (0.8 + 0.2 * clamp01(0.5 + nClear.noise(x * 60, y * 60, z * 60)));
    if (cover[i] < 0.08) { cover[i] = 0; }
  }

  // ---------------------------------------------------------------- assemble, then 6. settling
  const w = {
    N, mode, relief, rf, seeds, sun: Float64Array.from(sun),
    plate, cont, bType, bConv, volcanoes: Int32Array.from(volc.map((v) => v.cell)),
    h: hF, land, lake, water, recv, order: order.slice(0, nOrd), A: Ad, Q, rain, T, ice, cz,
    slope, rock, soil, wet, woodPot, kindPot, wood, cover,
    uRange, arc, landShareTarget, plates, K, mereCell, confluenceCell, fixes, anchors: anchorReport, turn: turn ? { m: Float64Array.from(turn.m), score: turn.score, scoreIdentity: turn.scoreIdentity } : null,
  };
  w.required = evaluateRequired(grid, w);
  settle(grid, w, skel, mode === 4 ? w.required.filter((r) => r.ok) : null);

  // stats and hashes
  let nl = 0, hmax = 0; for (let i = 0; i < N; i++) if (land[i]) { nl++; if (hF[i] > hmax) hmax = hF[i]; }
  w.stats = { landShare: nl / N, maxHeight: hmax, plates: K, volcanoes: volc.length, lakes: lake.reduce((a, b) => a + b, 0), requiredMet: w.required.filter((r) => r.ok).length };
  const placeArr = Int32Array.from([...w.places.map((p) => p.cell), ...w.required.map((r) => r.cell)]);
  const roadArr = Int32Array.from(w.roads.flatMap((r) => [-1, ...r]));
  w.hash = {
    terrain: hashBytes([hF, land, lake, Q, rock, soil, placeArr, roadArr]),
    trees: hashBytes([wood, cover]),
    plates: hashBytes([plate]),
  };
  w.hash.all = hashBytes([hF, land, lake, Q, rock, soil, placeArr, roadArr, wood, cover, plate, rain, T]);

  if (growData) {
    growData.frames = plateFrames(grid, plates, warped, contAt, K);
    w.grow = growData;
  }
  delete w.plates; // functions-free, transferable
  return w;

  // plates at five moments of their drift: seeds moved back along their motion, continents carried with them
  function plateFrames() {
    const out = [];
    const TAU = 0.55;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const back = plates.map((pl) => rotate(pl.c, pl.e, -pl.om * (1 - t) * TAU));
      const pf = new Uint8Array(N), cf = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const x = worldPts[3 * i], y = worldPts[3 * i + 1], z = worldPts[3 * i + 2];
        const k = plateAt(warped(x, y, z), back);
        pf[i] = k;
        const fwd = rotate([x, y, z], plates[k].e, plates[k].om * (1 - t) * TAU);
        cf[i] = contAt(fwd[0], fwd[1], fwd[2]);
      }
      out.push({ t, plate: pf, cont: cf });
    }
    return out;
  }
}

// ---------------------------------------------------------------------------------------------------------
function treePrefs() {
  // soil affinity by SOIL index: [none, stony, loam, ash, silt, chalk, peat, bare, ice]
  return [
    null,
    { name: 'oak', soil: [0, 0.15, 1.0, 0.7, 0.55, 0.4, 0.0, 0, 0], t: 17, ts: 6, w: 0.5, ws: 0.25, maxSlope: 0.22 },
    { name: 'beech', soil: [0, 0.3, 0.75, 0.8, 0.2, 1.0, 0.0, 0, 0], t: 13, ts: 5, w: 0.55, ws: 0.22, maxSlope: 0.35 },
    { name: 'alder', soil: [0, 0.0, 0.3, 0.2, 1.0, 0.1, 0.85, 0, 0], t: 12, ts: 9, w: 0.9, ws: 0.18, maxSlope: 0.12 },
    { name: 'pine', soil: [0, 1.0, 0.3, 0.65, 0.15, 0.5, 0.35, 0, 0], t: 11, ts: 9, w: 0.3, ws: 0.3, maxSlope: 0.6 },
    { name: 'birch', soil: [0, 0.55, 0.45, 0.6, 0.4, 0.4, 0.7, 0, 0], t: 5, ts: 7, w: 0.5, ws: 0.4, maxSlope: 0.45 },
    { name: 'fir', soil: [0, 0.8, 0.6, 0.5, 0.3, 0.4, 0.7, 0, 0], t: 0.5, ts: 4, w: 0.6, ws: 0.35, maxSlope: 0.55 },
  ];
}
const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const gauss = (v, mu, s) => dexp(-((v - mu) / s) * ((v - mu) / s));
function logRatio(a, b) { return dlog(a) / dlog(b); }

function norm3(v) { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
export function rotate(p, e, ang) { // Rodrigues
  const c = dcos(ang), s = dsin(ang);
  const d = p[0] * e[0] + p[1] * e[1] + p[2] * e[2];
  const cx = e[1] * p[2] - e[2] * p[1], cy = e[2] * p[0] - e[0] * p[2], cz = e[0] * p[1] - e[1] * p[0];
  return [p[0] * c + cx * s + e[0] * d * (1 - c), p[1] * c + cy * s + e[1] * d * (1 - c), p[2] * c + cz * s + e[2] * d * (1 - c)];
}
export function chordKm(pts, a, b) {
  const dx = pts[3 * a] - pts[3 * b], dy = pts[3 * a + 1] - pts[3 * b + 1], dz = pts[3 * a + 2] - pts[3 * b + 2];
  const c = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return (c + c * c * c / 24) * RADIUS_KM;
}
function edgeKm(grid, i, r) { return chordKm(grid.pts, i, r); }

// cells within rKm of cell c (breadth-first over neighbours, straight-line distance test)
export function forDisc(grid, c, rKm, fn) {
  const { pts, start, nbr } = grid;
  const seen = new Set([c]);
  const queue = [c];
  for (let qi = 0; qi < queue.length; qi++) {
    const i = queue[qi];
    const d = chordKm(pts, c, i);
    fn(i, d);
    for (let e = start[i]; e < start[i + 1]; e++) {
      const j = nbr[e];
      if (seen.has(j)) continue; seen.add(j);
      if (chordKm(pts, c, j) <= rKm) queue.push(j);
    }
  }
}

// multi-source Dijkstra over the cell graph; dist and src prefilled for the sources, heap holds them
export function dijkstra(grid, heap, dist, src, maxKm) {
  const { start, nbr, len } = grid;
  while (heap.size) {
    const i = heap.pop(); const d = heap.lastKey;
    if (d > dist[i]) continue;
    if (d > maxKm) continue;
    for (let e = start[i]; e < start[i + 1]; e++) {
      const j = nbr[e], nd = d + len[e];
      if (nd < dist[j]) { dist[j] = nd; src[j] = src[i]; heap.push(nd, j); }
    }
  }
}

// Priority flood from the sea: every land cell gets a receiver (the cell it was reached from), the pop
// order is a valid upstream-last order, level[] is the filled surface (lake level where it exceeds h).
function flood(grid, h, land, recv, order, level, eps) {
  const { N, start, nbr } = grid;
  const heap = makeHeap(N);
  const done = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    recv[i] = -1;
    if (land[i]) continue;
    done[i] = 1; level[i] = 0;
    let coast = false; for (let e = start[i]; e < start[i + 1]; e++) if (land[nbr[e]]) { coast = true; break; }
    if (coast) heap.push(0, i);
  }
  let n = 0;
  while (heap.size) {
    const c = heap.pop(); const lc = heap.lastKey;
    if (land[c]) order[n++] = c;
    for (let e = start[c]; e < start[c + 1]; e++) {
      const j = nbr[e]; if (done[j]) continue;
      done[j] = 1; recv[j] = c;
      const lj = Math.max(h[j], lc + eps);
      level[j] = lj; heap.push(lj, j);
    }
  }
  // steepest descent on the filled surface where there is a strictly lower neighbour (always popped
  // earlier, so the order stays valid); otherwise keep the flood parent (flat lake floors)
  const { len } = grid;
  for (let k = 0; k < n; k++) {
    const i = order[k]; let best = -1, bs = 0;
    for (let e = start[i]; e < start[i + 1]; e++) {
      const j = nbr[e]; const s = (level[i] - (land[j] ? level[j] : 0)) / len[e];
      if (s > bs) { bs = s; best = j; }
    }
    if (best >= 0) recv[i] = best;
  }
  return n;
}

// tiny islands go under, small enclosed seas become land (they may then hold lakes)
function cleanSpecks(grid, land) {
  const { N, start, nbr } = grid;
  const comp = new Int32Array(N).fill(-1);
  const sizes = [], kinds = [];
  for (let i = 0; i < N; i++) {
    if (comp[i] >= 0) continue;
    const id = sizes.length, k = land[i];
    const stack = [i]; comp[i] = id; let s = 0;
    while (stack.length) { const c = stack.pop(); s++; for (let e = start[c]; e < start[c + 1]; e++) { const j = nbr[e]; if (comp[j] < 0 && land[j] === k) { comp[j] = id; stack.push(j); } } }
    sizes.push(s); kinds.push(k);
  }
  let bigSea = -1, bs = 0;
  for (let c = 0; c < sizes.length; c++) if (!kinds[c] && sizes[c] > bs) { bs = sizes[c]; bigSea = c; }
  for (let i = 0; i < N; i++) {
    const c = comp[i];
    if (kinds[c] && sizes[c] < 5) land[i] = 0;
    else if (!kinds[c] && c !== bigSea && sizes[c] < N * 0.01) land[i] = 1;
  }
}
