// Required places: four at points fixed by the sky, six sited by band. In mode 4 ("required places
// guaranteed") the generator adds the least ground needed at the fixed points (anchors), tries cheap physical
// fixes for the night mere and the confluence, and otherwise rejects the world and re-rolls. In the other
// modes the same tests report which requirements a world meets by chance.
import { RADIUS_KM } from './grid.js';
import { SOIL } from './world.js';
import { dsin, dcos } from './dmath.js';

export const REQUIRED = [
  { id: 'seat', label: "sun's seat", fixed: 'S' },
  { id: 'marsh', label: 'far marsh', fixed: 'M' },
  { id: 'hall', label: 'north hall', fixed: 'N' },
  { id: 'cliff', label: 'south cliff', fixed: 'P' },
  { id: 'mere', label: 'night mere' },
  { id: 'garden', label: 'garden country' },
  { id: 'coldwood', label: 'cold wood' },
  { id: 'stillmarsh', label: 'still marsh' },
  { id: 'confluence', label: 'confluence town' },
  { id: 'iceedge', label: 'ice-edge house' },
];
// Bands, as cosines of the angle from the sun's point (sun's height above the horizon = 90 deg - angle)
export const BAND = {
  livingLo: 0.2588,   // angle 75: sun 15 deg up
  livingHi: 0.8660,   // angle 30: sun 60 deg up
  stormy: 0.9063,     // within 25 deg of the sun's point
  outerHi: 0.5736,    // angle 55: the living band's outer part is angle 55-75
  twilight: 0,        // the twilight ring (angle 90)
  nightEdge: -0.2588, // 15 deg past the ring on the night side
};
export const CAPTURE_KM = 2.5;       // the longest gorge a river capture may cut
export const RIVER_AREA_KM2 = 1.0;   // a channel, for the confluence rule: drains at least this much
export const ICE_HEAD_CZ = 0.05;     // a river "rises in the ice country": its head is on the night side or the twilight ring
export const SUN_HEAD_CZ = 0.15;     // a river "rises sunward": its head is in daylight and sunward of the meeting

export function fixedPoints(sun) {
  return { S: [sun[0], sun[1], sun[2]], M: [-sun[0], -sun[1], -sun[2]], N: [0, 0, 1], P: [0, 0, -1] };
}
const chord = (pts, i, q) => { const dx = pts[3 * i] - q[0], dy = pts[3 * i + 1] - q[1], dz = pts[3 * i + 2] - q[2]; const c = Math.sqrt(dx * dx + dy * dy + dz * dz); return (c + c * c * c / 24) * RADIUS_KM; };

// cells within rKm of a direction q, by a breadth-first walk from its nearest cell
export function discAround(grid, q, rKm) {
  const c0 = grid.nearest(q[0], q[1], q[2]);
  const { start, nbr, pts } = grid;
  const seen = new Set([c0]), out = [], queue = [c0];
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k]; const d = chord(pts, i, q);
    if (d <= rKm) out.push([i, d]);
    for (let e = start[i]; e < start[i + 1]; e++) { const j = nbr[e]; if (!seen.has(j)) { seen.add(j); if (chord(pts, j, q) <= rKm + grid.spacingKm) queue.push(j); } }
  }
  return out.sort((a, b) => a[0] - b[0]);
}

// ---------------------------------------------------------------------------------------------------------
// Anchors, before erosion. ctx: { H0, land, seaRel, uRange, volcU, arc, noise, sun }. Writes into
// ctx.uCap / ctx.uAdd (applied to the uplift) and into H0 / land. Returns what was added.
export function applyAnchors(grid, ctx) {
  const { pts } = grid;
  const { H0, land, seaRel, uRange, volcU, noise } = ctx;
  const F = fixedPoints(ctx.sun);
  const rep = { landAdded: { S: 0, M: 0, N: 0, P: 0 }, seaCarved: 0, reshaped: { S: false, M: false, N: false, P: false } };
  const frac = (cells, f) => cells.reduce((a, [i]) => a + (f(i) ? 1 : 0), 0) / Math.max(1, cells.length);
  const uplift = (i) => uRange[i] + volcU[i];
  // a continental fragment (or raised shelf) of radius r, edge shaped by the seed, merging with any land
  const fragment = (key, q, rKm, coreKm) => {
    // a seeded elongated outline (axis and stretch from the seed) with a wandering edge, plus a round core
    // that the requirement needs; the stretch keeps the area about the same
    const qa = noise.noise(q[0] * 3 + 11.3, q[1] * 3 + 2.9, q[2] * 3 + 5.1), qe = noise.noise(q[0] * 3 + 7.7, q[1] * 3 + 9.2, q[2] * 3 + 1.4);
    const ang = qa * Math.PI * 3, e = 1.25 + 0.9 * Math.abs(qe);
    let E = Math.abs(q[2]) > 0.999 ? [1, 0, 0] : [-q[1], q[0], 0]; const el = Math.sqrt(E[0] * E[0] + E[1] * E[1] + E[2] * E[2]); E = [E[0] / el, E[1] / el, E[2] / el];
    const Nn = [q[1] * E[2] - q[2] * E[1], q[2] * E[0] - q[0] * E[2], q[0] * E[1] - q[1] * E[0]];
    const ca = dcos(ang), sa = dsin(ang);
    const T1 = [E[0] * ca + Nn[0] * sa, E[1] * ca + Nn[1] * sa, E[2] * ca + Nn[2] * sa], T2 = [-E[0] * sa + Nn[0] * ca, -E[1] * sa + Nn[1] * ca, -E[2] * sa + Nn[2] * ca];
    for (const [i, d] of discAround(grid, q, rKm * e * 1.6)) {
      const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
      const u = ((x - q[0]) * T1[0] + (y - q[1]) * T1[1] + (z - q[2]) * T1[2]) * RADIUS_KM, v = ((x - q[0]) * T2[0] + (y - q[1]) * T2[1] + (z - q[2]) * T2[2]) * RADIUS_KM;
      const de = Math.sqrt((u / e) * (u / e) + (v * e) * (v * e));
      const reff = rKm * (1 + 0.4 * noise.fbm(x, y, z, 4, 3) + 0.12 * noise.fbm(x, y, z, 16, 2));
      const f = Math.max(0, 1 - de / reff, coreKm ? 1 - d / coreKm : 0);
      if (f <= 0) continue;
      const target = seaRel + 0.12 * f - 0.015;
      if (H0[i] < target) { H0[i] = target; if (!land[i] && H0[i] > seaRel) { land[i] = 1; rep.landAdded[key]++; } }
    }
  };
  const smooth = (d, r) => { const t = Math.max(0, 1 - d / r); return t * t * (3 - 2 * t); };
  // 1. sun's seat: land at least 3 km across, not a bare peak
  {
    const disc = discAround(grid, F.S, 1.5);
    if (frac(disc, (i) => land[i]) < 0.97) fragment('S', F.S, 2.6, 1.9);
    if (Math.max(...disc.map(([i]) => uplift(i))) > 0.35) { // a range or volcano sits on it: lower its uplift to hill country
      rep.reshaped.S = true;
      for (const [i, d] of discAround(grid, F.S, 2.2)) ctx.uCap[i] = Math.min(ctx.uCap[i], 0.15 + 2 * (1 - smooth(d, 2.2)));
    }
  }
  // 2. far marsh: low, flat, wet land 2 km across: a sinking, silted basin has almost no uplift
  {
    const disc = discAround(grid, F.M, 1.0);
    if (frac(disc, (i) => land[i]) < 0.97) fragment('M', F.M, 1.8, 1.3);
    rep.reshaped.M = true; // always: the marsh is a sinking, silted basin
    for (const [i, d] of discAround(grid, F.M, 2.0)) { const t = Math.max(0, (d - 1.3) / 0.7); ctx.uCap[i] = Math.min(ctx.uCap[i], 0.004 + 2 * t * t); }
  }
  // 3. north hall: land with hills round it
  {
    const disc = discAround(grid, F.N, 0.8);
    if (frac(disc, (i) => land[i]) < 0.9) fragment('N', F.N, 2.2, 1.0);
    const ring = discAround(grid, F.N, 3.0);
    if (Math.max(...ring.map(([i]) => uplift(i))) < 0.25) {
      rep.reshaped.N = true;
      for (const [i, d] of ring) {
        if (d < 0.7) continue;
        const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
        ctx.uAdd[i] += 0.45 * noise.ridged(x, y, z, 14, 3) * smooth(Math.abs(d - 1.9), 1.3);
      }
    }
  }
  // 4. south cliff: high ground at the pole ending in a sea cliff within 1.5 km
  {
    const pole = grid.nearest(0, 0, -1);
    if (!land[pole] || frac(discAround(grid, F.P, 0.5), (i) => land[i]) < 1) fragment('P', F.P, 1.15, 0.7);
    let seaNear = discAround(grid, F.P, 1.3).some(([i]) => !land[i]);
    if (!seaNear) { // carve a bay on the side of the nearest sea, or a seeded side
      let dir = null;
      const far = discAround(grid, F.P, 8).filter(([i]) => !land[i]);
      if (far.length) { far.sort((a, b) => a[1] - b[1] || a[0] - b[0]); const j = far[0][0]; dir = [pts[3 * j], pts[3 * j + 1], 0]; }
      else { const a = noise.noise(3.1, 7.7, 1.3) * Math.PI * 4; dir = [dcos(a), dsin(a), 0]; }
      const l = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1]) || 1; dir = [dir[0] / l, dir[1] / l, 0];
      for (const [i] of discAround(grid, F.P, 5)) {
        const along = (pts[3 * i] * dir[0] + pts[3 * i + 1] * dir[1]) * RADIUS_KM;
        if (along > 1.0) { if (land[i]) rep.seaCarved++; land[i] = 0; H0[i] = Math.min(H0[i], seaRel - 0.06); }
      }
    }
    const atPole = uplift(pole);
    if (atPole < 0.6) {
      rep.reshaped.P = true;
      for (const [i, d] of discAround(grid, F.P, 1.6)) ctx.uAdd[i] += 0.8 * smooth(d, 1.6);
    }
  }
  return rep;
}

// ---------------------------------------------------------------------------------------------------------
// Drainage tests used before the climate step (so fixes can still change the ground).
// d: { land, lake, recv, order (length nOrd), Ad, cz, h }
export function headCz(grid, d) {
  const { N } = grid;
  const best = new Int32Array(N).fill(-1);
  for (let k = 0; k < d.order.length; k++) {
    const i = d.order[k], r = d.recv[i];
    if (r >= 0 && d.land[r] && (best[r] < 0 || d.Ad[i] > d.Ad[best[r]] || (d.Ad[i] === d.Ad[best[r]] && i < best[r]))) best[r] = i;
  }
  const head = new Float32Array(N);
  for (let k = d.order.length - 1; k >= 0; k--) { const i = d.order[k]; head[i] = best[i] >= 0 ? head[best[i]] : d.cz[i]; }
  return head;
}
// Channel heads (where drainage first reaches RIVER_AREA_KM2) by country, counted downstream: nSun / nIce.
// A river "rises sunward" when all its channel heads are sunward, "in the ice country" when all are there.
export function headCounts(grid, d) {
  const { N } = grid;
  const upMax = new Float32Array(N), nSun = new Int32Array(N), nIce = new Int32Array(N);
  for (let k = 0; k < d.order.length; k++) { const i = d.order[k], r = d.recv[i]; if (r >= 0 && d.land[r] && d.Ad[i] > upMax[r]) upMax[r] = d.Ad[i]; }
  for (let k = d.order.length - 1; k >= 0; k--) {
    const i = d.order[k];
    if (d.Ad[i] >= RIVER_AREA_KM2 && upMax[i] < RIVER_AREA_KM2) { if (d.cz[i] > SUN_HEAD_CZ) nSun[i]++; else if (d.cz[i] < ICE_HEAD_CZ) nIce[i]++; }
    const r = d.recv[i]; if (r >= 0 && d.land[r]) { nSun[r] += nSun[i]; nIce[r] += nIce[i]; }
  }
  return { upMax, nSun, nIce };
}
// cells where a sunward river meets an ice-country river, in the southern hemisphere
export function findConfluences(grid, d) {
  const { pts } = grid;
  const { nSun, nIce } = headCounts(grid, d);
  const out = [];
  const donors = new Map();
  for (let k = 0; k < d.order.length; k++) {
    const i = d.order[k], r = d.recv[i];
    if (r < 0 || !d.land[r] || d.Ad[i] < RIVER_AREA_KM2) continue;
    if (!donors.has(r)) donors.set(r, []); donors.get(r).push(i);
  }
  for (const [j, ds] of donors) {
    if (ds.length < 2 || d.lake[j] || !(pts[3 * j + 2] < -0.05)) continue;
    let sunA = 0, iceA = 0;
    for (const k of ds) {
      if (nSun[k] > 0 && nIce[k] === 0) sunA = Math.max(sunA, d.Ad[k]);
      if (nIce[k] > 0 && nSun[k] === 0) iceA = Math.max(iceA, d.Ad[k]);
    }
    if (sunA > 0 && iceA > 0) out.push({ cell: j, score: Math.min(sunA, iceA) });
  }
  out.sort((a, b) => b.score - a.score || a.cell - b.cell);
  return out;
}
// river capture: a short gorge from a sunward river into a nearby, lower ice-country river, along a line
// that crosses no other channel and does not touch the sea
export function planCapture(grid, d) {
  const { pts, start, nbr } = grid;
  const { upMax, nSun, nIce } = headCounts(grid, d);
  const south = (i) => pts[3 * i + 2] < -0.05;
  const A = [], B = new Uint8Array(grid.N);
  for (const i of d.order) {
    if (d.lake[i] || !south(i) || d.Ad[i] < RIVER_AREA_KM2) continue;
    if (nSun[i] > 0 && nIce[i] === 0) A.push(i);
    else if (nIce[i] > 0 && nSun[i] === 0 && upMax[i] >= RIVER_AREA_KM2) B[i] = 1;
  }
  const coastal = (i) => { for (let e = start[i]; e < start[i + 1]; e++) if (!d.land[nbr[e]]) return true; return false; };
  const walk = (a, b) => {
    const path = [a]; let c = a;
    for (let guard = 0; guard < 40 && c !== b; guard++) {
      let nx = -1, nd = Infinity;
      for (let e = start[c]; e < start[c + 1]; e++) { const j = nbr[e]; const dx = pts[3 * j] - pts[3 * b], dy = pts[3 * j + 1] - pts[3 * b + 1], dz = pts[3 * j + 2] - pts[3 * b + 2]; const dd = dx * dx + dy * dy + dz * dz; if (dd < nd) { nd = dd; nx = j; } }
      c = nx; path.push(c);
    }
    return c === b ? path : null;
  };
  const cands = [];
  for (const a of A) {
    const ra = d.recv[a]; if (ra < 0 || !d.land[ra]) continue;
    const seen = new Set([a]), q = [a];
    for (let k = 0; k < q.length; k++) {
      const i = q[k];
      for (let e = start[i]; e < start[i + 1]; e++) {
        const j = nbr[e]; if (seen.has(j)) continue; seen.add(j);
        const dx = pts[3 * j] - pts[3 * a], dy = pts[3 * j + 1] - pts[3 * a + 1], dz = pts[3 * j + 2] - pts[3 * a + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) * RADIUS_KM;
        if (dist > CAPTURE_KM || !d.land[j]) continue;
        q.push(j);
        if (B[j] && d.h[ra] > d.h[j] + 2) cands.push({ a, b: j, dist });
      }
    }
  }
  cands.sort((x, y) => x.dist - y.dist || x.a - y.a || x.b - y.b);
  for (const c of cands) {
    const path = walk(c.a, c.b); if (!path) continue;
    const inner = path.slice(1, -1);
    if (inner.some((j) => !d.land[j] || d.lake[j] || d.Ad[j] >= RIVER_AREA_KM2 || coastal(j))) continue;
    return { ...c, path };
  }
  return null;
}
// is there a lake, or a sheltered sea inlet, on the night side within 4 km of the far point?
export function findMere(grid, d, M) {
  const { start, nbr } = grid;
  const near = discAround(grid, M, 4);
  let best = -1, bd = Infinity;
  for (const [i, dist] of near) {
    if (!d.land[i] || d.lake[i] || !(d.cz[i] < 0)) continue;
    let byWater = false;
    for (let e = start[i]; e < start[i + 1]; e++) {
      const j = nbr[e];
      if (d.lake[j] && d.cz[j] < 0) byWater = true;
      else if (!d.land[j] && d.cz[j] < 0) { // sheltered: the sea within 1 km is under 60% of the area
        const around = discAround(grid, [grid.pts[3 * j], grid.pts[3 * j + 1], grid.pts[3 * j + 2]], 1.0);
        const sea = around.reduce((a, [k]) => a + (d.land[k] ? 0 : 1), 0) / around.length;
        if (sea < 0.6) byWater = true;
      }
      if (byWater) break;
    }
    if (byWater && (dist < bd || (dist === bd && i < best))) { bd = dist; best = i; }
  }
  return best;
}

// ---------------------------------------------------------------------------------------------------------
// The ten tests on a finished world. Returns [{ id, label, cell, ok, why }].
export function evaluateRequired(grid, w) {
  const { pts } = grid;
  const F = fixedPoints(w.sun);
  const z = (i) => pts[3 * i + 2];
  const lnd = (i) => w.land[i] && !w.lake[i];
  const res = [];
  const add = (id, cell, ok, why) => { const r = REQUIRED.find((q) => q.id === id); res.push({ id, label: r.label, cell: ok ? cell : (cell >= 0 ? cell : -1), ok, why, required: true }); };
  // fixed
  {
    const c = grid.nearest(...F.S); const disc = discAround(grid, F.S, 1.5);
    // land 3 km across: at least 95% of the disc is ground or lake, at least 75% dry ground
    const anyFrac = disc.filter(([i]) => w.land[i]).length / disc.length, landFrac = disc.filter(([i]) => lnd(i)).length / disc.length;
    const ok = lnd(c) && anyFrac >= 0.95 && landFrac >= 0.75 && w.soil[c] !== SOIL.BARE && w.slope[c] < 0.35;
    add('seat', c, ok, ok ? '' : `ground ${Math.round(anyFrac * 100)}% (dry ${Math.round(landFrac * 100)}%) of 3 km, slope ${w.slope[c].toFixed(2)}`);
  }
  {
    const c = grid.nearest(...F.M); const disc = discAround(grid, F.M, 1.0);
    const landFrac = disc.filter(([i]) => w.land[i]).length / disc.length;
    const maxH = Math.max(...disc.map(([i]) => w.land[i] ? w.h[i] : 0));
    const meanS = disc.reduce((a, [i]) => a + (w.land[i] ? w.slope[i] : 0), 0) / disc.length;
    // low: under 60 m, or a basin at least 40 m below the land 1.5-3 km round it
    const ring = discAround(grid, F.M, 3.0).filter(([i, d]) => d > 1.5 && w.land[i]).map(([i]) => w.h[i]).sort((a, b) => a - b);
    const ringMed = ring.length ? ring[Math.floor(ring.length / 2)] : 0;
    const low = maxH < 60 || maxH <= ringMed - 40;
    const ok = w.land[c] && landFrac >= 0.9 && low && meanS < 0.03;
    add('marsh', c, ok, ok ? '' : `land ${Math.round(landFrac * 100)}%, highest ${maxH.toFixed(0)} m (surroundings ${ringMed.toFixed(0)} m), slope ${meanS.toFixed(3)}`);
  }
  {
    const c = grid.nearest(...F.N); const disc = discAround(grid, F.N, 0.8);
    const landFrac = disc.filter(([i]) => lnd(i)).length / disc.length;
    const ring = discAround(grid, F.N, 3.0);
    const top = Math.max(...ring.map(([i]) => w.land[i] ? w.h[i] : 0));
    const ok = lnd(c) && landFrac >= 0.85 && top >= w.h[c] + 60 && top >= 120;
    add('hall', c, ok, ok ? '' : `land ${Math.round(landFrac * 100)}%, hills to ${top.toFixed(0)} m`);
  }
  {
    const c = grid.nearest(...F.P);
    const sea = discAround(grid, F.P, 1.5).some(([i]) => !w.land[i]);
    const ok = lnd(c) && sea && w.h[c] >= 100;
    add('cliff', c, ok, ok ? '' : `${lnd(c) ? 'land' : 'no land'}, sea within 1.5 km: ${sea}, height ${w.h[c].toFixed(0)} m`);
  }
  // by band
  const best = (pred, score) => { let b = -1, bs = -Infinity; for (let i = 0; i < grid.N; i++) if (lnd(i) && pred(i)) { const s = score(i); if (s > bs) { bs = s; b = i; } } return b; };
  const farm = (i) => w.soil[i] === SOIL.LOAM || w.soil[i] === SOIL.SILT || w.soil[i] === SOIL.ASH || w.soil[i] === SOIL.CHALK;
  {
    const c = w.mereCell >= 0 ? w.mereCell : -1;
    add('mere', c, c >= 0, c >= 0 ? '' : 'no lake or sheltered inlet on the night side within 4 km of the far marsh');
  }
  {
    const c = best((i) => w.cz[i] >= BAND.livingLo && w.cz[i] <= BAND.livingHi && w.slope[i] < 0.08 && w.wet[i] > 0.4 && farm(i),
      (i) => w.wet[i] - 5 * w.slope[i] + (w.soil[i] === SOIL.LOAM || w.soil[i] === SOIL.SILT ? 0.3 : 0));
    add('garden', c, c >= 0, 'no gentle, watered farmland in the living band');
  }
  {
    const c = best((i) => w.cz[i] >= BAND.twilight && w.cz[i] <= BAND.outerHi && Math.abs(z(i)) < 0.5 && w.woodPot[i] >= 0.4,
      (i) => w.woodPot[i] - Math.abs(z(i)));
    add('coldwood', c, c >= 0, 'no woodland in the outer living band or its twilight edge at low latitude');
  }
  {
    const c = best((i) => z(i) < -0.02 && w.cz[i] >= -0.05 && w.cz[i] <= BAND.outerHi && w.h[i] < 80 && w.slope[i] < 0.04 && (w.wet[i] > 0.6 || w.soil[i] === SOIL.PEAT || w.soil[i] === SOIL.SILT),
      (i) => w.wet[i] - w.h[i] / 200);
    add('stillmarsh', c, c >= 0, 'no wet lowland in the south of the outer living band');
  }
  {
    const c = w.confluenceCell >= 0 ? w.confluenceCell : -1;
    add('confluence', c, c >= 0, 'no sunward river meets an ice-country river in the south');
  }
  {
    const c = best((i) => z(i) > 0.02 && w.cz[i] < BAND.twilight && w.cz[i] >= BAND.nightEdge && w.slope[i] < 0.25,
      (i) => -Math.abs(w.cz[i] + 0.08) * 5 - w.slope[i]);
    add('iceedge', c, c >= 0, 'no land just past the twilight ring in the north');
  }
  return res;
}
