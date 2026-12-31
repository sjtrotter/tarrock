// The cell set: a jittered spherical Fibonacci lattice (equal-area cells, no seams, no poles in the
// maths) with neighbour lists from the six nearest cells, made symmetric. Plus a bin index for
// "which cell is nearest this direction" and a cube-map of cell ids for fast globe drawing.
import { dsin, dcos } from './dmath.js';
import { makeRng, hashString } from './rng.js';

export const RADIUS_KM = 12;

export const RESOLUTIONS = {
  light: 12000,     // about 390 m between cell centres
  standard: 40000,  // about 210 m
  fine: 120000,     // about 120 m
};

export function makeGrid(N) {
  const pts = new Float64Array(3 * N);
  const ga = Math.PI * (3 - Math.sqrt(5)); // constant, computed once; Math.PI and sqrt are exact
  const spacing = Math.sqrt(4 * Math.PI / N); // radians, mean distance between neighbours
  const rng = makeRng(hashString('grid-' + N));
  for (let i = 0; i < N; i++) {
    const z = 1 - (2 * i + 1) / N;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const th = ga * i;
    let x = r * dcos(th), y = r * dsin(th), zz = z;
    // jitter up to about 0.35 of the spacing, to break the lattice's spiral directions
    const jx = rng.next() - 0.5, jy = rng.next() - 0.5, jz = rng.next() - 0.5;
    x += jx * spacing * 0.7; y += jy * spacing * 0.7; zz += jz * spacing * 0.7;
    const l = Math.sqrt(x * x + y * y + zz * zz);
    pts[3 * i] = x / l; pts[3 * i + 1] = y / l; pts[3 * i + 2] = zz / l;
  }
  const bins = makeBins(pts, N, spacing * 2);
  // six nearest
  const K = 6;
  const near = new Int32Array(N * K);
  const cand = [];
  for (let i = 0; i < N; i++) {
    cand.length = 0;
    bins.forEachNear(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2], (j, d2) => { if (j !== i) cand.push(d2, j); });
    // partial selection of K smallest
    const idx = [];
    for (let c = 0; c < cand.length; c += 2) idx.push(c);
    idx.sort((a, b) => cand[a] - cand[b] || cand[a + 1] - cand[b + 1]);
    for (let k = 0; k < K; k++) near[i * K + k] = idx[k] !== undefined ? cand[idx[k] + 1] : i;
  }
  // symmetric neighbour lists
  const deg = new Int32Array(N);
  const seen = new Set();
  const pairs = [];
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) {
    const j = near[i * K + k]; if (j === i) continue;
    const a = Math.min(i, j), b = Math.max(i, j), key = a * N + b;
    if (seen.has(key)) continue; seen.add(key); pairs.push(a, b); deg[a]++; deg[b]++;
  }
  const start = new Int32Array(N + 1);
  for (let i = 0; i < N; i++) start[i + 1] = start[i] + deg[i];
  const nbr = new Int32Array(start[N]);
  const fill = start.slice(0, N);
  for (let p = 0; p < pairs.length; p += 2) { const a = pairs[p], b = pairs[p + 1]; nbr[fill[a]++] = b; nbr[fill[b]++] = a; }
  // sort each list for determinism independent of insertion order
  for (let i = 0; i < N; i++) { const s = Array.from(nbr.subarray(start[i], start[i + 1])).sort((a, b) => a - b); nbr.set(s, start[i]); }
  // edge lengths in km (arc from chord: 2 asin(c/2) ~ c + c^3/24)
  const len = new Float32Array(nbr.length);
  for (let i = 0; i < N; i++) for (let e = start[i]; e < start[i + 1]; e++) {
    const j = nbr[e];
    const dx = pts[3 * i] - pts[3 * j], dy = pts[3 * i + 1] - pts[3 * j + 1], dz = pts[3 * i + 2] - pts[3 * j + 2];
    const c = Math.sqrt(dx * dx + dy * dy + dz * dz);
    len[e] = (c + c * c * c / 24) * RADIUS_KM;
  }
  const cellAreaKm2 = 4 * Math.PI * RADIUS_KM * RADIUS_KM / N;
  const grid = { N, pts, start, nbr, len, spacing, spacingKm: spacing * RADIUS_KM, cellAreaKm2, bins };
  grid.nearest = (x, y, z, hint = -1) => nearestCell(grid, x, y, z, hint);
  return grid;
}

// The page receives the grid's arrays from the worker and rebuilds the lookups here.
export function gridFromArrays(a) {
  const grid = { N: a.N, pts: a.pts, start: a.start, nbr: a.nbr, len: a.len, spacing: a.spacing, spacingKm: a.spacing * RADIUS_KM, cellAreaKm2: 4 * Math.PI * RADIUS_KM * RADIUS_KM / a.N };
  grid.bins = makeBins(a.pts, a.N, a.spacing * 2);
  grid.nearest = (x, y, z, hint = -1) => nearestCell(grid, x, y, z, hint);
  return grid;
}
export function cubeSizeFor(N) { return N > 60000 ? 256 : 192; }

function makeBins(pts, N, size) {
  const D = Math.ceil(2 / size) + 2;
  const key = (x, y, z) => {
    const a = Math.min(D - 1, Math.max(0, Math.floor((x + 1) / size)));
    const b = Math.min(D - 1, Math.max(0, Math.floor((y + 1) / size)));
    const c = Math.min(D - 1, Math.max(0, Math.floor((z + 1) / size)));
    return (a * D + b) * D + c;
  };
  const cellKey = new Int32Array(N);
  const counts = new Int32Array(D * D * D + 1);
  for (let i = 0; i < N; i++) { cellKey[i] = key(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]); counts[cellKey[i] + 1]++; }
  for (let k = 0; k < D * D * D; k++) counts[k + 1] += counts[k];
  const items = new Int32Array(N);
  const fill = counts.slice(0, D * D * D);
  for (let i = 0; i < N; i++) items[fill[cellKey[i]]++] = i;
  function forEachNear(x, y, z, fn) {
    const a0 = Math.floor((x + 1) / size), b0 = Math.floor((y + 1) / size), c0 = Math.floor((z + 1) / size);
    for (let a = a0 - 1; a <= a0 + 1; a++) { if (a < 0 || a >= D) continue;
      for (let b = b0 - 1; b <= b0 + 1; b++) { if (b < 0 || b >= D) continue;
        for (let c = c0 - 1; c <= c0 + 1; c++) { if (c < 0 || c >= D) continue;
          const k = (a * D + b) * D + c;
          for (let t = counts[k]; t < counts[k + 1]; t++) {
            const j = items[t];
            const dx = pts[3 * j] - x, dy = pts[3 * j + 1] - y, dz = pts[3 * j + 2] - z;
            fn(j, dx * dx + dy * dy + dz * dz);
          } } } }
  }
  return { forEachNear };
}

// nearest cell: greedy walk from a hint when given (fast for neighbouring pixels), else the bins
function nearestCell(grid, x, y, z, hint) {
  const { pts, start, nbr } = grid;
  if (hint >= 0) {
    let cur = hint;
    let dx = pts[3 * cur] - x, dy = pts[3 * cur + 1] - y, dz = pts[3 * cur + 2] - z;
    let best = dx * dx + dy * dy + dz * dz;
    for (let guard = 0; guard < 64; guard++) {
      let moved = false;
      for (let e = start[cur]; e < start[cur + 1]; e++) {
        const j = nbr[e];
        dx = pts[3 * j] - x; dy = pts[3 * j + 1] - y; dz = pts[3 * j + 2] - z;
        const d = dx * dx + dy * dy + dz * dz;
        if (d < best) { best = d; cur = j; moved = true; }
      }
      if (!moved) return cur;
    }
    return cur;
  }
  let bi = -1, bd = Infinity;
  grid.bins.forEachNear(x, y, z, (j, d2) => { if (d2 < bd || (d2 === bd && j < bi)) { bd = d2; bi = j; } });
  if (bi < 0) { // far from any binned point (cannot happen for unit vectors); brute force
    for (let j = 0; j < grid.N; j++) { const dx = pts[3 * j] - x, dy = pts[3 * j + 1] - y, dz = pts[3 * j + 2] - z; const d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; bi = j; } }
  }
  return bi;
}

// Cube-map of nearest-cell ids: face f, texel (a, b). Used by the globe drawer.
export function makeCubeIndex(grid, S) {
  const idx = new Int32Array(6 * S * S);
  for (let f = 0; f < 6; f++) {
    let hint = -1;
    for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
      const u = (a + 0.5) / S * 2 - 1, v = (b + 0.5) / S * 2 - 1;
      const d = cubeDir(f, u, v);
      const l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
      hint = nearestCell(grid, d[0] / l, d[1] / l, d[2] / l, a === 0 ? -1 : hint);
      idx[(f * S + b) * S + a] = hint;
    }
  }
  return { S, idx };
}
export function cubeDir(f, u, v) {
  switch (f) {
    case 0: return [1, v, -u];
    case 1: return [-1, v, u];
    case 2: return [u, 1, -v];
    case 3: return [u, -1, v];
    case 4: return [u, v, 1];
    default: return [-u, v, -1];
  }
}
export function cubeLookup(cube, x, y, z) {
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  let f, u, v;
  if (ax >= ay && ax >= az) { if (x > 0) { f = 0; u = -z / ax; v = y / ax; } else { f = 1; u = z / ax; v = y / ax; } }
  else if (ay >= az) { if (y > 0) { f = 2; u = x / ay; v = -z / ay; } else { f = 3; u = x / ay; v = z / ay; } }
  else { if (z > 0) { f = 4; u = x / az; v = y / az; } else { f = 5; u = -x / az; v = y / az; } }
  const S = cube.S;
  const a = Math.min(S - 1, Math.max(0, Math.floor((u + 1) / 2 * S)));
  const b = Math.min(S - 1, Math.max(0, Math.floor((v + 1) / 2 * S)));
  return cube.idx[(f * S + b) * S + a];
}
