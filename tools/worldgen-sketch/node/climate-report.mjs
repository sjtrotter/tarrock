// Reads the climate runs (node/climate-run.mjs) for worlds A-F, held (HH) and turning (SY), and writes the tables,
// the pairwise differences and the pictures.
//   node node/climate-report.mjs --dir <climate dir> [--model-dir <dir>]
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { writePNG, caption, montage, magick } from './img.mjs';
import { put, lineAA, disc, ring } from '../js/render.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DIR = arg('--dir');
const MODEL = path.resolve(arg('--model-dir', path.join(here, '..', '..', 'climate-vectors')));
const require = createRequire(import.meta.url);
const C = require(path.join(MODEL, 'climate5.js'));
const OUT = path.join(DIR, 'out'); fs.mkdirSync(OUT, { recursive: true });
const TMP = path.join(OUT, '.parts'); fs.mkdirSync(TMP, { recursive: true });
const LABELS = ['A', 'B', 'C', 'D', 'E', 'F'], KEYS = ['HH', 'SY'];
const KNAME = { HH: 'held', SY: 'turning' };
const R = {};
for (const L of LABELS) for (const K of KEYS) { const f = path.join(DIR, 'results', `${L}-${K}.json`); if (fs.existsSync(f)) R[L + K] = JSON.parse(fs.readFileSync(f, 'utf8')); }
const w0 = C.createWorld({ cells: 3000, seed: 1, terrain: () => -1, params: { routeRelief: 0 } });
const G = w0.G, N = w0.N, X = G.X, area = G.area;
const lines = []; const out = (s = '') => { lines.push(s); console.log(s); };
const SUN = [0, 0, 1];
const ang = (c) => Math.acos(Math.max(-1, Math.min(1, X[3 * c + 2]))) * 180 / Math.PI;    // degrees from the place under the sun
const km = (deg) => deg * Math.PI / 180 * 12;                                                // on the 12 km world
const latDeg = (c) => G.lat[c] * 180 / Math.PI;
const lonDeg = (c) => { let l = G.lon[c] * 180 / Math.PI; if (l > 180) l -= 360; return l; };
const where = (c) => `${latDeg(c).toFixed(0)}N ${lonDeg(c).toFixed(0)}E, ${ang(c).toFixed(0)} deg (${km(ang(c)).toFixed(1)} km) from the place under the sun`;
// climate classes from mean temperature (C) and precipitation (mm a year)
const CLASS_NAMES = ['frozen', 'cold', 'dry', 'temperate', 'warm, seasonal-dry', 'warm and wet'];
const cls = (T, P) => T < -5 ? 0 : T < 5 ? 1 : P < 250 ? 2 : T < 18 ? 3 : P < 1000 ? 4 : 5;
const isLand = (r, c) => r.fL[c] >= 0.5;
const isSea = (r, c) => r.om[c] && r.fL[c] < 0.5;
const coastal = (r, c) => { if (!isSea(r, c)) return false; for (let k = G.nbOff[c]; k < G.nbOff[c + 1]; k++) if (isLand(r, G.nb[k])) return true; return false; };
const precip = (r, c) => r.mean.rain[c] + r.mean.snow[c];
const iceState = (f) => f < 0.15 ? 0 : f < 0.85 ? 1 : 2;
const speed = (r, c) => Math.hypot(r.mean.curE[c], r.mean.curN[c]);
const east = (c) => { const l = G.lon[c]; return [Math.cos(l), 0, -Math.sin(l)]; };
const north = (c) => { const l = G.lon[c], la = G.lat[c]; return [-Math.sin(la) * Math.sin(l), Math.cos(la), -Math.sin(la) * Math.cos(l)]; };
const cur3 = (r, c) => { const e = east(c), n = north(c), u = r.mean.curE[c], v = r.mean.curN[c]; return [u * e[0] + v * n[0], u * e[1] + v * n[1], u * e[2] + v * n[2]]; };

function measure(r) {
  const m = {};
  let A = 0, sea = 0, ice = 0;
  for (let c = 0; c < N; c++) { if (r.om[c]) { const a = area[c] * (1 - r.fL[c]); sea += a; ice += a * r.mean.iceFrac[c]; } }
  m.T = r.global.T; m.litT = r.global.litT; m.nightT = r.global.nightT; m.seaIce = ice / sea;
  // the country of the place under the sun: within 25 degrees
  let t = 0, p = 0, cl = 0; A = 0;
  for (let c = 0; c < N; c++) if (ang(c) < 25) { A += area[c]; t += area[c] * r.mean.tAir[c]; p += area[c] * precip(r, c); cl += area[c] * r.mean.cloud[c]; }
  m.sunT = t / A; m.sunRain = p / A; m.sunCloud = cl / A;
  let hot = -1, wet = -1;
  for (let c = 0; c < N; c++) if (isLand(r, c)) { if (hot < 0 || r.mean.tAir[c] > r.mean.tAir[hot]) hot = c; if (wet < 0 || precip(r, c) > precip(r, wet)) wet = c; }
  m.hot = hot; m.hotT = r.mean.tAir[hot]; m.hotAng = ang(hot); m.wet = wet; m.wetP = precip(r, wet); m.wetAng = ang(wet);
  // ocean: basins
  const comp = new Int32Array(N).fill(-1); const sizes = [];
  for (let c = 0; c < N; c++) { if (!r.om[c] || comp[c] >= 0) continue; const id = sizes.length; let a = 0; const st = [c]; comp[c] = id;
    while (st.length) { const x = st.pop(); a += area[x] * (1 - r.fL[x]); for (let k = G.nbOff[x]; k < G.nbOff[x + 1]; k++) { const y = G.nb[k]; if (r.om[y] && comp[y] < 0) { comp[y] = id; st.push(y); } } }
    sizes.push(a); }
  const big = Math.max(...sizes);
  m.basins = sizes.length; m.closedBasins = sizes.filter((a) => a < big).length; m.mainOceanShare = big / sea;
  let fast = -1; for (let c = 0; c < N; c++) if (isSea(r, c) && (fast < 0 || speed(r, c) > speed(r, fast))) fast = c;
  m.fast = fast; m.fastSpeed = speed(r, fast);
  // gyres: regions of |Psi| above a quarter of its largest, of one sign, at least 8 cells; sense from the mean current
  const psi = r.psi; let pmax = 0; for (let c = 0; c < N; c++) if (r.om[c]) pmax = Math.max(pmax, Math.abs(psi[c]));
  const gid = new Int32Array(N).fill(-1); m.gyres = [];
  for (let c = 0; c < N; c++) {
    if (!r.om[c] || gid[c] >= 0 || Math.abs(psi[c]) < 0.25 * pmax) continue;
    const sg = Math.sign(psi[c]), cells = [c]; gid[c] = c;
    for (let q = 0; q < cells.length; q++) { const x = cells[q]; for (let k = G.nbOff[x]; k < G.nbOff[x + 1]; k++) { const y = G.nb[k]; if (r.om[y] && gid[y] < 0 && Math.sign(psi[y]) === sg && Math.abs(psi[y]) >= 0.25 * pmax) { gid[y] = c; cells.push(y); } } }
    if (cells.length < 8) continue;
    let cx = 0, cy = 0, cz = 0; for (const x of cells) { cx += X[3 * x]; cy += X[3 * x + 1]; cz += X[3 * x + 2]; }
    const l = Math.hypot(cx, cy, cz); cx /= l; cy /= l; cz /= l;
    let L = 0; for (const x of cells) { const rr = [X[3 * x] - cx, X[3 * x + 1] - cy, X[3 * x + 2] - cz], u = cur3(r, x); L += (rr[1] * u[2] - rr[2] * u[1]) * cx + (rr[2] * u[0] - rr[0] * u[2]) * cy + (rr[0] * u[1] - rr[1] * u[0]) * cz; }
    const lat = Math.asin(cy) * 180 / Math.PI;
    m.gyres.push({ cells: cells.length, lat, sense: L > 0 ? 'anticlockwise' : 'clockwise', angFromSun: Math.acos(Math.max(-1, Math.min(1, cz))) * 180 / Math.PI });
  }
  // coasts at 30-50 degrees of latitude
  let warm = -1, cold = -1;
  for (let c = 0; c < N; c++) { const la = Math.abs(latDeg(c)); if (la < 30 || la > 50 || !coastal(r, c) || r.mean.sst[c] == null) continue; if (warm < 0 || r.mean.sst[c] > r.mean.sst[warm]) warm = c; if (cold < 0 || r.mean.sst[c] < r.mean.sst[cold]) cold = c; }
  m.warmCoast = warm; m.coldCoast = cold;
  return m;
}

const M = {};
for (const k in R) M[k] = measure(R[k]);
const avail = (K) => LABELS.filter((L) => R[L + K]);

// ---------------------------------------------------------------- settle and alignment
out('## Settling (C.spinUp; held maxYears 30, turning maxYears 40; then one 28-day year averaged hour by hour)');
out('world | seed | attempt | regime | years | rule met | spin s | measure s | load at end | sun angle after alignment | land model vs generator | sea floor (m)');
for (const L of LABELS) for (const K of KEYS) { const r = R[L + K]; if (!r) { out(`${L} | ${K} | missing`); continue; }
  out(`${L} | ${r.seed} | ${r.attempts} | ${KNAME[K]} | ${r.years} | ${r.ruleMet ? 'yes' : 'no'} | ${r.spinSeconds.toFixed(0)} | ${r.measureSeconds.toFixed(0)} | ${r.load[0].toFixed(1)} | ${K === 'HH' ? r.sunAngle.toFixed(3) + ' deg' : 'n/a (the sun turns)'} | ${(100 * r.landModel).toFixed(1)}% vs ${(100 * r.landGen).toFixed(1)}% | ${r.seaFloor[0].toFixed(0)} to ${r.seaFloor[1].toFixed(0)} |`); }

// ---------------------------------------------------------------- headline numbers and their spread
const stats = (v) => { const n = v.length, m = v.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1)); return { min: Math.min(...v), max: Math.max(...v), m, sd }; };
const HEAD = [
  ['global mean T (C)', (m) => m.T, 1], ['lit side mean T (C)', (m) => m.litT, 1], ['night side mean T (C)', (m) => m.nightT, 1],
  ['sea under ice (%)', (m) => 100 * m.seaIce, 0], ['country under the (held) sun\'s point, within 25 deg: T (C)', (m) => m.sunT, 1], ['country under the sun: precipitation (mm/yr)', (m) => m.sunRain, 0],
  ['country under the sun: cloud (%)', (m) => 100 * m.sunCloud, 0], ['hottest ground T (C)', (m) => m.hotT, 1], ['hottest ground, degrees from the sun\'s point', (m) => m.hotAng, 0],
  ['wettest ground (mm/yr)', (m) => m.wetP, 0], ['wettest ground, degrees from the sun\'s point', (m) => m.wetAng, 0],
  ['sea basins (all / closed)', (m) => m.basins, 0], ['strongest current (cm/s)', (m) => 100 * m.fastSpeed, 0], ['gyres', (m) => m.gyres.length, 0],
];
for (const K of KEYS) {
  out(); out(`## Headline numbers, ${KNAME[K]} world (28-day means)`);
  out(`number | ${avail(K).join(' | ')} | spread (min-max; sd)`);
  for (const [name, f, d] of HEAD) {
    const v = avail(K).map((L) => f(M[L + K])); const s = stats(v);
    const extra = name.startsWith('sea basins') ? avail(K).map((L) => `${M[L + K].basins}/${M[L + K].closedBasins}`) : v.map((x) => x.toFixed(d));
    out(`${name} | ${extra.join(' | ')} | ${s.min.toFixed(d)}-${s.max.toFixed(d)}; ${s.sd.toFixed(d + 1)}`);
  }
  for (const L of avail(K)) {
    const m = M[L + K];
    out(`  ${L}: hottest ground ${m.hotT.toFixed(1)} C at ${where(m.hot)}; wettest ${m.wetP.toFixed(0)} mm/yr at ${where(m.wet)}`);
    out(`     strongest current ${(100 * m.fastSpeed).toFixed(0)} cm/s at ${where(m.fast)}; gyres: ${m.gyres.map((g) => `${g.sense} at ${g.lat.toFixed(0)}N`).join(', ') || 'none above a quarter of the strongest'}`);
    out(`     coasts at 30-50 deg latitude: warmest ${m.warmCoast >= 0 ? R[L + K].mean.sst[m.warmCoast].toFixed(1) + ' C at ' + where(m.warmCoast) : 'none'}; coldest ${m.coldCoast >= 0 ? R[L + K].mean.sst[m.coldCoast].toFixed(1) + ' C at ' + where(m.coldCoast) : 'none'}`);
  }
}

// ---------------------------------------------------------------- required places
for (const K of KEYS) {
  out(); out(`## Required places, ${KNAME[K]} world: model T (C) / precipitation (mm/yr) / snow lying (mm); class model vs the generator's stand-in ('=' agrees)`);
  const ids = R['A' + K] ? R['A' + K].places.filter((p) => p.kind === 'required').map((p) => p.id) : [];
  for (const id of ids) {
    const cells = avail(K).map((L) => { const r = R[L + K], p = r.places.find((q) => q.id === id), c = p.modelCell;
      const cm = cls(r.mean.tAir[c], precip(r, c)), cg = cls(p.genT, p.genRain);
      return `${r.mean.tAir[c].toFixed(0)}/${precip(r, c).toFixed(0)}/${r.mean.snowLying[c].toFixed(0)} ${CLASS_NAMES[cm]}${cm === cg ? ' =' : ' (gen: ' + CLASS_NAMES[cg] + ', ' + p.genT.toFixed(0) + ' C, ' + p.genRain.toFixed(0) + ' mm)'}`; });
    const lab = R['A' + K].places.find((p) => p.id === id).label;
    out(`${lab} | ${cells.join(' | ')}`);
  }
}

// ---------------------------------------------------------------- how different: pairs
out(); out('## How different, pairwise over the 15 pairs of the six worlds (on the model grid, after alignment)');
out('Method: every world is aligned so the place under the sun and the pole sit on the same model cells; for each pair, land cells (land in both) are compared by climate class from 28-day mean T and precipitation;');
out('coastal sea cells (coastal in both, mean current over 1 cm/s in both) by whether the mean currents point more than 90 deg apart; sea cells (sea in both) by ice state (open under 15%, partial, closed from 85%).');
const pairStats = {};
for (const K of KEYS) {
  const Ls = avail(K); const a1 = [], a2 = [], a3 = [], a0 = [], a4 = [], n2 = [], n4 = [];
  for (let i = 0; i < Ls.length; i++) for (let j = i + 1; j < Ls.length; j++) {
    const A = R[Ls[i] + K], B = R[Ls[j] + K];
    let nl = 0, dl = 0, nc = 0, dc = 0, ns = 0, ds = 0, nls = 0, dls = 0, nsc = 0, dsc = 0;
    for (let c = 0; c < N; c++) {
      nls++; if (isLand(A, c) !== isLand(B, c)) dls++;
      if (isLand(A, c) && isLand(B, c)) { nl++; if (cls(A.mean.tAir[c], precip(A, c)) !== cls(B.mean.tAir[c], precip(B, c))) dl++; }
      if (isSea(A, c) && isSea(B, c)) { ns++; if (iceState(A.mean.iceFrac[c]) !== iceState(B.mean.iceFrac[c])) ds++; }
      if (coastal(A, c) && coastal(B, c) && speed(A, c) > 0.01 && speed(B, c) > 0.01) { nc++; const u = cur3(A, c), v = cur3(B, c); if (u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < 0) dc++; }
      if (isSea(A, c) && isSea(B, c) && speed(A, c) > 0.01 && speed(B, c) > 0.01) { nsc++; const u = cur3(A, c), v = cur3(B, c); if (u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < 0) dsc++; }
    }
    a0.push(dls / nls); a1.push(nl ? dl / nl : NaN); a2.push(nc ? dc / nc : NaN); a3.push(ns ? ds / ns : NaN); a4.push(nsc ? dsc / nsc : NaN); n2.push(nc); n4.push(nsc);
  }
  const f = (v) => { const s = stats(v.filter(Number.isFinite)); return `${(100 * s.m).toFixed(0)}% (range ${(100 * s.min).toFixed(0)}-${(100 * s.max).toFixed(0)}%)`; };
  pairStats[K] = { a0, a1, a2, a3 };
  out(`${KNAME[K]}: land/sea differ ${f(a0)}; land whose climate class differs ${f(a1)}; coast whose current runs the other way ${f(a2)} (of ${Math.min(...n2)}-${Math.max(...n2)} coastal cells shared per pair); all shared sea whose current runs the other way ${f(a4)} (of ${Math.min(...n4)}-${Math.max(...n4)} cells); sea whose ice state differs ${f(a3)}`);
}

// ---------------------------------------------------------------- the generator's stand-in climate against the model (held)
out(); out('## The generator\'s stand-in climate against the model, held world, land cells of all six worlds, by angle from the sun\'s point');
out('band | land cells | mean T stand-in minus model (C) | mean precipitation stand-in minus model (mm/yr) | class differs');
const bands = [[0, 25, 'stormy country, 0-25'], [25, 60, 'living band, 25-60'], [60, 75, 'outer living band, 60-75'], [75, 90, 'twilight edge, 75-90'], [90, 105, 'twilight band, 90-105'], [105, 181, 'night side, 105-180']];
for (const [lo, hi, name] of bands) {
  let n = 0, dT = 0, dP = 0, dc = 0;
  for (const L of avail('HH')) { const r = R[L + 'HH']; for (let c = 0; c < N; c++) { const a = ang(c); if (a < lo || a >= hi || !isLand(r, c) || r.genT[c] == null) continue; n++; dT += r.genT[c] - r.mean.tAir[c]; dP += r.genRain[c] - precip(r, c); if (cls(r.genT[c], r.genRain[c]) !== cls(r.mean.tAir[c], precip(r, c))) dc++; } }
  out(`${name} | ${n} | ${n ? (dT / n).toFixed(1) : '-'} | ${n ? (dP / n).toFixed(0) : '-'} | ${n ? (100 * dc / n).toFixed(0) + '%' : '-'}`);
}
fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ measures: M, pairStats }, null, 1));

// ---------------------------------------------------------------- pictures
const W = 480, H = 240;
const cellAt = new Int32Array(W * H);
for (let y = 0; y < H; y++) {
  const lat = (90 - (y + 0.5) * 180 / H) * Math.PI / 180;
  const b = G.bands.findIndex((B) => lat >= B.ps && lat <= B.pn); const B = G.bands[Math.max(0, b)];
  for (let x = 0; x < W; x++) { let lon = ((x + 0.5) * 360 / W - 180) * Math.PI / 180; if (lon < 0) lon += 2 * Math.PI; cellAt[y * W + x] = B.start + Math.min(B.n - 1, Math.floor(lon / (2 * Math.PI / B.n))); }
}
const ramp = (stops) => (v) => { if (!(v > stops[0][0])) return stops[0][1]; for (let k = 1; k < stops.length; k++) if (v <= stops[k][0]) { const [a, ca] = stops[k - 1], [b, cb] = stops[k], t = (v - a) / (b - a); return ca.map((q, i) => q + (cb[i] - q) * t); } return stops[stops.length - 1][1]; };
const tRamp = ramp([[-45, [40, 30, 110]], [-25, [60, 100, 200]], [-5, [160, 205, 240]], [0, [240, 240, 240]], [10, [245, 220, 130]], [20, [240, 150, 60]], [30, [210, 60, 40]], [40, [120, 20, 40]]]);
const pRamp = ramp([[0, [130, 100, 60]], [200, [200, 180, 110]], [600, [130, 175, 110]], [1200, [60, 140, 170]], [2500, [40, 70, 180]], [5000, [110, 40, 160]]]);
const sstRamp = ramp([[-2, [40, 60, 120]], [5, [50, 110, 170]], [15, [70, 170, 170]], [25, [230, 190, 90]], [32, [220, 90, 60]]]);
function panel(r, kind) {
  const img = { W, H, d: new Uint8ClampedArray(4 * W * H) };
  for (let i = 0; i < W * H; i++) {
    const c = cellAt[i]; let col;
    const land = r.fL[c] >= 0.5;
    if (kind === 'T') col = tRamp(r.mean.tAir[c]);
    else if (kind === 'rain') col = pRamp(precip(r, c));
    else if (kind === 'cloud') { const v = r.mean.cloud[c]; const b = land ? [70, 66, 58] : [28, 40, 60]; col = b.map((q) => q + (235 - q) * v); }
    else { if (land) col = [92, 88, 80]; else { const s = r.mean.sst[c]; col = s == null ? [92, 88, 80] : sstRamp(s); const f = r.mean.iceFrac[c]; col = col.map((q) => q + (238 - q) * f); } }
    img.d[4 * i] = col[0]; img.d[4 * i + 1] = col[1]; img.d[4 * i + 2] = col[2]; img.d[4 * i + 3] = 255;
  }
  // coastline
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, l = r.fL[cellAt[i]] >= 0.5; const rr = x + 1 < W ? r.fL[cellAt[i + 1]] >= 0.5 : l, dd = y + 1 < H ? r.fL[cellAt[i + W]] >= 0.5 : l; if (l !== rr || l !== dd) put(img, x, y, [15, 15, 15], 0.8); }
  if (kind === 'cur') { // arrows on a 12-pixel lattice, each the mean current of the sea cell under it
    for (let y = 6; y < H; y += 12) for (let x = 6; x < W; x += 12) {
      const c = cellAt[y * W + x]; if (!r.om[c] || r.fL[c] >= 0.5) continue;
      const u = r.mean.curE[c], v = r.mean.curN[c], s = Math.hypot(u, v); if (s < 0.003) continue;
      const Lp = Math.min(10, 2 + 40 * s), dx = u / s * Lp, dy = -v / s * Lp;
      lineAA(img, x - dx / 2, y - dy / 2, x + dx / 2, y + dy / 2, [10, 10, 20], 1.1, 0.9); disc(img, x + dx / 2, y + dy / 2, 1.3, [10, 10, 20], 0.95);
    }
  }
  ring(img, W / 2, H / 2, 6, [255, 230, 120], 1.4);   // the place under the sun
  return img.d;
}
const PANELS = [['T', 'air temperature (-45 to 40 C)'], ['rain', 'precipitation (0 to 5,000 mm/yr)'], ['cloud', 'cloud cover'], ['cur', 'currents on sea temperature, ice white']];
let pn = 0; const part = () => path.join(TMP, `p${pn++}.png`);
for (const L of LABELS) {
  const rows = [];
  for (const K of KEYS) { const r = R[L + K]; if (!r) continue;
    const files = PANELS.map(([k, name]) => { const f = writePNG(part(), panel(r, k), W, H); caption(f, `${KNAME[K]}: ${name}`, 12); return f; });
    const row = part(); magick([...files, '-background', '#0b0d14', '-splice', '6x0', '+append', row]); rows.push(row); }
  if (!rows.length) continue;
  const file = path.join(OUT, `world-${L}.png`);
  magick([...rows, '-background', '#0b0d14', '-splice', '0x8', '-append', file]);
  caption(file, `World ${L} (generator seed ${R[L + 'HH'] ? R[L + 'HH'].seed : R[L + 'SY'].seed}): 28-day means; map centred on the place under the sun (ring), north up, longitude -180 to 180`, 15);
}
for (const K of KEYS) {
  const files = avail(K).map((L) => { const f = writePNG(part(), panel(R[L + K], 'cur'), W, H); caption(f, `world ${L}`, 13); return f; });
  if (!files.length) continue;
  const file = path.join(OUT, `currents-${KNAME[K]}.png`); montage(files, file, 3, 4);
  caption(file, `Currents on sea temperature, ${KNAME[K]} world, worlds A-F (28-day means; ring: the place under the sun; ice white)`, 16);
}
fs.rmSync(TMP, { recursive: true, force: true });
console.log('wrote', OUT);
