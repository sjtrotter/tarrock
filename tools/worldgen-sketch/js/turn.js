// Mode 4's turn: the sky's frame is fixed (sun's point, far point, the two poles), but nothing fixes how the
// generated land lies under it. Before erosion, this searches rotations of the whole world (all three degrees of
// freedom: seeded uniform random rotations, then two rounds of refinement round the best) and keeps the one whose
// fixed points already fall on fitting ground. Scoring reads the pre-erosion land, crust height and uplift only.
// Deterministic (seeded, dmath only); isotropic (candidates are uniform over all rotations).
import { makeCubeIndex, cubeLookup, cubeSizeFor, RADIUS_KM } from './grid.js';
import { makeRng } from './rng.js';
import { dsin, dcos } from './dmath.js';
import { fixedPoints, BAND } from './required.js';

export const TURN = { candidates: 3000, refineRounds: [[200, 0.12], [200, 0.04]], bandSamples: 400 };

function smoothPasses(grid, f, passes) {
  const { N, start, nbr } = grid;
  let a = f, b = new Float32Array(N);
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < N; i++) { let s = a[i], c = 1; for (let e = start[i]; e < start[i + 1]; e++) { s += a[nbr[e]]; c++; } b[i] = s / c; }
    const t = a; a = b; b = t === f ? new Float32Array(N) : t;
  }
  return a;
}
function dilate(grid, f, passes) {
  const { N, start, nbr } = grid;
  let a = Float32Array.from(f), b = new Float32Array(N);
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < N; i++) { let m = a[i]; for (let e = start[i]; e < start[i + 1]; e++) if (a[nbr[e]] > m) m = a[nbr[e]]; b[i] = m; }
    const t = a; a = b; b = t;
  }
  return a;
}
function quatMatrix(w, x, y, z) { // row-major 3x3
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}
function randomRotation(rng) { // Shoemake: uniform over all rotations
  const u1 = rng.next(), u2 = rng.next(), u3 = rng.next();
  const a = Math.sqrt(1 - u1), b = Math.sqrt(u1), t2 = 2 * Math.PI * u2, t3 = 2 * Math.PI * u3;
  return quatMatrix(b * dcos(t3), a * dsin(t2), a * dcos(t2), b * dsin(t3));
}
function smallRotation(rng, scale) {
  const z = rng.next() * 2 - 1, ph = rng.next() * 2 * Math.PI, s = Math.sqrt(1 - z * z);
  const ang = scale * (rng.next() * 2 - 1), h = ang / 2, sh = dsin(h);
  return quatMatrix(dcos(h), s * dcos(ph) * sh, s * dsin(ph) * sh, z * sh);
}
const mul = (A, B) => { const C = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) C[3 * r + c] = A[3 * r] * B[c] + A[3 * r + 1] * B[3 + c] + A[3 * r + 2] * B[6 + c]; return C; };
const mulT = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; // m^T v

// T: the tectonic fields computed in the unturned frame. Returns { m (world -> grid, row-major), score, scoreIdentity }.
export function chooseTurn(grid, T, sun, landShare, seedU32) {
  const { N, pts } = grid;
  if (!grid._turnCube) grid._turnCube = makeCubeIndex(grid, cubeSizeFor(N));
  const cube = grid._turnCube;
  const s = grid.spacingKm;
  const L = Float32Array.from(T.land);
  const U = new Float32Array(N); for (let i = 0; i < N; i++) U[i] = T.uRange[i] + T.volcU[i];
  const k = (rKm) => Math.max(1, Math.round(0.57 * (rKm / s) * (rKm / s)));
  const land15 = smoothPasses(grid, L, k(1.5)), land10 = smoothPasses(grid, L, k(1.0)), land08 = smoothPasses(grid, L, k(0.8));
  const up15 = dilate(grid, U, Math.round(1.5 / s)), up3 = dilate(grid, U, Math.round(3 / s));
  const sea13 = dilate(grid, Float32Array.from(T.land, (v) => 1 - v), Math.round(1.3 / s));
  // the share of the surface in each cell's landmass
  const comp = new Float32Array(N); const id = new Int32Array(N).fill(-1);
  for (let i = 0; i < N; i++) {
    if (!T.land[i] || id[i] >= 0) continue;
    const st = [i], mem = [i]; id[i] = i;
    while (st.length) { const c = st.pop(); for (let e = grid.start[c]; e < grid.start[c + 1]; e++) { const j = grid.nbr[e]; if (T.land[j] && id[j] < 0) { id[j] = i; st.push(j); mem.push(j); } } }
    for (const j of mem) comp[j] = mem.length / N;
  }
  const F = fixedPoints(sun);
  // fixed directions in the grid frame in the band where the still marsh and the confluence live
  const band = [];
  const stride = Math.max(1, Math.floor(N / (TURN.bandSamples * 12)));
  for (let i = 0; i < N && band.length < TURN.bandSamples; i += stride) {
    const z = pts[3 * i + 2], cz = pts[3 * i] * sun[0] + pts[3 * i + 1] * sun[1] + z * sun[2];
    if (z < -0.05 && cz > -0.05 && cz < BAND.outerHi) band.push([pts[3 * i], pts[3 * i + 1], z]);
  }
  const at = (m, f) => { const q = mulT(m, f); return cubeLookup(cube, q[0], q[1], q[2]); };
  const score = (m) => {
    const cS = at(m, F.S), cM = at(m, F.M), cN = at(m, F.N), cP = at(m, F.P);
    const shelf = T.land[cM] ? 1 : Math.max(0, 1 - (T.seaRel - T.H0[cM]) / 0.25);
    let bl = 0; for (const d of band) bl += L[at(m, d)];
    return 2.0 * land15[cS] + 1.5 * Math.min(1, comp[cS] / 0.03) + 1.5 * (up15[cS] < 0.35 ? 1 : 0)
      + 1.5 * Math.max(land10[cM], 0.5 * shelf) + 0.5 * (up15[cM] < 0.05 ? 1 : 0)
      // the north hall wants hills round it, not under it: uplift in the ring, less at the pole itself
      + 1.5 * land08[cN] + 1.0 * Math.min(1, up3[cN] / 0.25) + 0.7 * (U[cN] < 0.5 * up3[cN] ? 1 : 0)
      + 1.5 * (L[cP] && sea13[cP] ? 1 : 0.4 * L[cP]) + 0.5 * Math.min(1, up15[cP] / 0.6)
      + 1.0 * Math.min(1, bl / Math.max(1, band.length) / Math.max(0.05, landShare));
  };
  const rng = makeRng(seedU32);
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  let best = null, bs = -Infinity;
  for (let c = 0; c < TURN.candidates; c++) { const m = randomRotation(rng); const v = score(m); if (v > bs) { bs = v; best = m; } }
  for (const [n, sc] of TURN.refineRounds) for (let c = 0; c < n; c++) { const m = mul(smallRotation(rng, sc), best); const v = score(m); if (v > bs) { bs = v; best = m; } }
  void RADIUS_KM;
  return { m: best, score: bs, scoreIdentity: score(I) };
}
