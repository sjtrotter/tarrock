// Weather tapes for the globe prototype: a reference climate model run on the prototype's own land,
// its fields recorded per cell and per game hour, for Tarrock.Weather's WeatherTape (the hand-over
// a live model will later make through the same interface, IWeatherSource).
//
// Usage (repo root, node 22, no installs, no network):
//   node tools/climate-vectors/tape.mjs                       all three tapes with climate3
//   node tools/climate-vectors/tape.mjs --model climate4 [--preset hybrid]
//   node tools/climate-vectors/tape.mjs --model gcm [--spin-days 1092]   the multi-level atmosphere (gcm-tape.mjs)
//   node tools/climate-vectors/tape.mjs --model climate5           the air joined to v3's surface and ocean (climate5-tape.mjs; tape version 2)
//   node tools/climate-vectors/tape.mjs --tape held|turning|release
//   node tools/climate-vectors/tape.mjs --fixture             the EditMode test fixture and its golden answers
// Needs tools/climate-vectors/tapes/prototype-terrain.f32 first (Unity: GlobeCi.ExportTerrain). Writes
// tools/climate-vectors/tapes/<model>[-<preset>]-<tape>.tape and a .json beside it (git-ignored, reproducible).
//
// The tapes: 'held' the settled held world (the Sun and Death bound), 3 days; 'turning' the settled turning
// world (both released), 7 days; 'release' the Sun let go from the settled held world, 2 days before to
// 10 days after, at a clock noon (as the game's sky does it). Each is spun up on the prototype's land
// (climate3.js spinUp) from the world seed. The model's own globe is Earth-sized and angles map one to one,
// so the land's heights go in as metres unchanged.
//
// Binary layout (little-endian), read by WeatherTape.cs and weather-query.mjs readTape:
//   0   "TRKTAPE1"; 8 int32 version (1 or 2); 12 int32 M (bands); 16 int32 N (cells); 20 int32 F (fields);
//   24  int32 frames; 28 int32 model seed; 32 f64 frame step (days); 40 f64 lapse rate (K/m);
//   48  f64 first frame's time (days); 56 f64 reserved; 64 char[32] model; 96 char[32] tape name;
//   128 char[32] terrain md5 (hex); 160..255 zero.
//   256 int32 bandCount[M], int32 bandStart[M]; f64 lat[N], lon[N] (radians, cell centres), area[N]
//       (unit sphere), landFraction[N], landHeight[N] (m, mean over land), cellHeight[N] (m, mean with sea
//       as 0); int32 nbOff[N+1], int32 nb[nbOff[N]] (neighbours as the model has them); zero pad to 8.
//   then per frame: f64 t (days), sunT, deathT (release stamps the model ran with, NaN bound),
//       sun x, y, z (the sub-solar direction, ground frame), dyn (the model's spin regime), reserved;
//       then float32 field[F][N] (field-major; FIELDS and UNITS in weather-query.mjs).
// Version 2 (climate5-tape.mjs): the same layout with F = 18, weather-query.mjs FIELDS_V2: the twelve fields of
// version 1 first, unchanged in meaning, then the sea's six (sea surface temperature, sea-ice fraction and
// thickness, surface current east and north, river discharge). WeatherTape.cs and readTape read both.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import * as Q from './weather-query.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const tapesDir = path.join(here, 'tapes');
const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : def; };
const WORLD_SEED = 20261222;     // GlobeProtoBootstrap.DefaultSeed
const WALKED_RADIUS = 12000;     // GlobeProtoBootstrap.WalkedRadiusMain
const log = s => console.log(s);

if (opt('fixture', false)) { writeFixture(); process.exit(0); }

const modelName = opt('model', 'climate3');
const preset = opt('preset', null);
const which = opt('tape', 'all');
// gcm (gcm-tape.mjs) is remapped onto climate3's grid, so climate3 supplies the grid, the land on it and the sky
const C = require(path.join(here, (modelName === 'gcm' || modelName === 'climate5' ? 'climate3' : modelName) + '.js'));
const P = C.PARAMS;

// ---------------------------------------------------------------- the prototype's land
const terrainPath = path.join(tapesDir, 'prototype-terrain.f32');
if (!fs.existsSync(terrainPath)) { console.error('missing ' + terrainPath + ': run Unity GlobeCi.ExportTerrain first'); process.exit(2); }
const rawTerrain = fs.readFileSync(terrainPath);
const terrainMd5 = crypto.createHash('md5').update(rawTerrain).digest('hex');
const tdv = new DataView(rawTerrain.buffer, rawTerrain.byteOffset, rawTerrain.byteLength);
if (String.fromCharCode(...rawTerrain.subarray(0, 8)) !== 'TRKTERR1') throw new Error('bad terrain raster');
const TW = tdv.getInt32(8, true), TH = tdv.getInt32(12, true), TRES = tdv.getFloat64(16, true);
const TSEED = tdv.getInt32(24, true), TRADIUS = tdv.getFloat64(32, true);
const heights = new Float32Array(TW * TH);
for (let i = 0; i < TW * TH; i++) heights[i] = tdv.getFloat32(64 + 4 * i, true);
// bilinear on the raster, longitude wrapping, latitude clamped
function terrain(x, y, z) {
  const lat = Math.asin(Math.max(-1, Math.min(1, y))) * 180 / Math.PI;
  let lon = Math.atan2(x, z) * 180 / Math.PI; if (lon < 0) lon += 360;
  const fx = lon / TRES - 0.5, fy = (90 - lat) / TRES - 0.5;
  let x0 = Math.floor(fx); const ax = fx - x0; let y0 = Math.floor(fy); let ay = fy - y0;
  if (y0 < 0) { y0 = 0; ay = 0; } if (y0 > TH - 2) { y0 = TH - 2; ay = 1; }
  const x1 = (x0 + 1 + TW) % TW; x0 = (x0 + TW) % TW;
  const h00 = heights[y0 * TW + x0], h10 = heights[y0 * TW + x1], h01 = heights[(y0 + 1) * TW + x0], h11 = heights[(y0 + 1) * TW + x1];
  return (h00 * (1 - ax) + h10 * ax) * (1 - ay) + (h01 * (1 - ax) + h11 * ax) * ay;
}
{
  let lo = Infinity, hi = -Infinity, land = 0; const hist = [0, 0, 0, 0, 0];
  for (const h of heights) { lo = Math.min(lo, h); hi = Math.max(hi, h); if (h >= 0) { land++; hist[h < 50 ? 0 : h < 200 ? 1 : h < 400 ? 2 : h < 700 ? 3 : 4]++; } }
  log(`terrain ${path.relative(repo, terrainPath)}: ${TW}x${TH} at ${TRES} deg, seed ${TSEED}, radius ${TRADIUS} m, md5 ${terrainMd5}; heights ${lo.toFixed(1)} to ${hi.toFixed(1)} m; land ${(100 * land / heights.length).toFixed(1)}%: ` +
    `<50 m ${(100 * hist[0] / land).toFixed(1)}%, 50-200 ${(100 * hist[1] / land).toFixed(1)}%, 200-400 ${(100 * hist[2] / land).toFixed(1)}%, 400-700 ${(100 * hist[3] / land).toFixed(1)}%, >700 ${(100 * hist[4] / land).toFixed(2)}%`);
}

// ---------------------------------------------------------------- the model's world on that land
// The sculpted land carries its own relief, so the routing's invented sub-grid relief is off (climate3.js routeRelief).
const params = Object.assign({ routeRelief: 0 }, preset ? { preset } : {});
function newWorld() { return C.createWorld({ cells: 3000, seed: WORLD_SEED >>> 0, terrain, params }); }
function cellStats(w) {
  const z = Array.from(w.zL).filter((_, c) => w.fL[c] >= 0.5).sort((a, b) => a - b);
  return `cells ${w.N} (M ${w.G.M}); land cells (>= half land) ${z.length}; their mean land height median ${z[z.length >> 1].toFixed(0)} m, 90th ${z[Math.floor(z.length * 0.9)].toFixed(0)} m, max ${z[z.length - 1].toFixed(0)} m`;
}

function spin(key) {
  const w = newWorld();
  const t0 = Date.now();
  // the turning world's sea takes longer to settle than the held world's
  const r = C.spinUp(w, key, { maxYears: key === 'SY' ? 10 : 4, minYears: 2 });
  const h = r.hist.map(x => `y${x.year}: max cell change ${x.maxCell.toFixed(2)} K, max region ${x.maxRegion.toFixed(2)} K`).join('; ');
  const last = r.hist[r.hist.length - 1];
  const settled = last && last.maxCell < 0.3;
  log(`spun ${key} on the prototype's land in ${((Date.now() - t0) / 1000).toFixed(0)} s to day ${w.s.t.toFixed(3)}; ${h}; ${settled ? 'settled' : 'NOT settled to 0.3 K (the best state reached is used)'}`);
  const L = C.ledger(w);
  log(`  water ledger after spin-up: total ${L.total.toExponential(6)} vs start ${w.s.total.toExponential(6)} (relative ${((L.total - w.s.total) / w.s.total).toExponential(2)})`);
  return { w, stats: r.stats, settled, hist: r.hist };
}

function fields(w, Qmean) {
  const N = w.N, s = w.s, tmp = w.tmp, G = w.G, out = new Float32Array(Q.FIELDS.length * N);
  for (let c = 0; c < N; c++) {
    const l = G.lon[c], la = G.lat[c];
    const ue = s.U[3 * c] * Math.cos(l) - s.U[3 * c + 2] * Math.sin(l);
    const un = -s.U[3 * c] * Math.sin(la) * Math.sin(l) + s.U[3 * c + 1] * Math.cos(la) - s.U[3 * c + 2] * Math.sin(la) * Math.cos(l);
    const W = s.W[c] + (s.Wu ? s.Wu[c] : 0);
    const RH = W / (P.Wfac * C.qsat(s.Tp[c] - P.lapse * w.zc[c]));
    const Pmmh = tmp.P[c] * 3600, sf = tmp.sf[c];
    const q = Qmean ? Qmean[c] : 0;
    const set = (k, v) => { out[k * N + c] = v; };
    set(Q.F.tempSeaLevel, s.Tp[c]); set(Q.F.windEast, ue); set(Q.F.windNorth, un); set(Q.F.humidity, RH);
    set(Q.F.cloudFraction, 1 - Math.exp(-s.Cw[c] / P.cfW)); set(Q.F.cloudWater, s.Cw[c]);
    set(Q.F.rain, Pmmh * (1 - sf)); set(Q.F.snow, Pmmh * sf); set(Q.F.snowDepth, w.fL[c] > 0.001 ? s.snow[c] : 0);
    set(Q.F.seaIce, w.fL[c] < 0.999 ? s.ice[c] : 0); set(Q.F.soilWetness, w.fL[c] > 0.001 ? s.soil[c] / P.soilCap : 0);
    set(Q.F.riverRatio, w.fL[c] > 0.001 && q > 0 ? tmp.Qr[c] / q : -1);
  }
  return out;
}

function frameMeta(w) {
  const sk = w.sun.at(w.s.sky, w.s.t, w.p);
  const nan = v => v == null ? NaN : v;
  return [w.s.t, nan(w.s.sky.sunT), nan(w.s.sky.deathT), sk.sun[0], sk.sun[1], sk.sun[2], w.s.dyn, 0];
}

function record(w, hours, Qmean, onFrame) {
  const frames = [];
  const push = () => { const f = { meta: frameMeta(w), data: fields(w, Qmean) }; frames.push(f); if (onFrame) onFrame(w, f); };
  push();
  for (let k = 0; k < hours; k++) { C.step(w, 3600); push(); }
  return frames;
}

function writeTape(file, name, w, frames, extra, version = 1) {
  const names = version >= 2 ? Q.FIELDS_V2 : Q.FIELDS, units = version >= 2 ? Q.UNITS_V2 : Q.UNITS;
  const G = w.G, N = w.N, M = G.M, Fn = names.length;
  const nbLen = G.nbOff[N];
  let gridBytes = 8 * M + 6 * 8 * N + 4 * (N + 1) + 4 * nbLen; gridBytes = (gridBytes + 7) & ~7;
  const frameBytes = 64 + 4 * Fn * N;
  const buf = Buffer.alloc(256 + gridBytes + frames.length * frameBytes);
  buf.write('TRKTAPE1', 0, 'ascii');
  buf.writeInt32LE(version, 8); buf.writeInt32LE(M, 12); buf.writeInt32LE(N, 16); buf.writeInt32LE(Fn, 20); buf.writeInt32LE(frames.length, 24);
  buf.writeInt32LE(w.seed | 0, 28);
  buf.writeDoubleLE(1 / 24, 32); buf.writeDoubleLE(w.p.lapse, 40); buf.writeDoubleLE(frames[0].meta[0], 48);
  buf.write((extra.model || '').slice(0, 31), 64, 'ascii'); buf.write(name.slice(0, 31), 96, 'ascii'); buf.write((extra.terrainMd5 || '').slice(0, 32), 128, 'ascii');
  let o = 256;
  for (let i = 0; i < M; i++) { buf.writeInt32LE(G.bands[i].n, o); o += 4; }
  for (let i = 0; i < M; i++) { buf.writeInt32LE(G.bands[i].start, o); o += 4; }
  for (const a of [G.lat, G.lon, G.area, w.fL, w.zL, w.zc]) for (let c = 0; c < N; c++) { buf.writeDoubleLE(a[c], o); o += 8; }
  for (let c = 0; c <= N; c++) { buf.writeInt32LE(G.nbOff[c], o); o += 4; }
  for (let k = 0; k < nbLen; k++) { buf.writeInt32LE(G.nb[k], o); o += 4; }
  o = 256 + gridBytes;
  for (const f of frames) {
    for (let k = 0; k < 8; k++) { buf.writeDoubleLE(f.meta[k], o); o += 8; }
    Buffer.from(f.data.buffer, f.data.byteOffset, f.data.byteLength).copy(buf, o); o += 4 * Fn * N;
  }
  fs.writeFileSync(file, buf);
  const md5 = crypto.createHash('md5').update(buf).digest('hex');
  const header = Object.assign({
    about: 'A weather tape for the globe prototype (tools/climate-vectors/tape.mjs). Read by Tarrock.Weather WeatherTape. Generated; do not edit.',
    name, file: path.basename(file), bytes: buf.length, md5, frames: frames.length, frameHours: 1, firstDay: frames[0].meta[0], lastDay: frames[frames.length - 1].meta[0],
    grid: { M, N, note: 'reduced lat-lon (climate3.js makeGrid); cell centres, areas and neighbours are in the binary' },
    version, fields: names.map((n, i) => ({ name: n, unit: units[i] })), lapse: w.p.lapse,
    frameMeta: ['t (days)', 'sunT (Sun release stamp, NaN bound)', 'deathT (NaN bound)', 'sun x', 'sun y', 'sun z', 'dyn', 'reserved'],
    worldSeed: WORLD_SEED, modelSeed: w.seed, walkedRadius: WALKED_RADIUS,
  }, extra);
  fs.writeFileSync(file.replace(/\.tape$/, '.json'), JSON.stringify(header, null, 1) + '\n');
  log(`wrote ${path.relative(repo, file)}: ${frames.length} frames, ${(buf.length / 1e6).toFixed(1)} MB, md5 ${md5}`);
  return md5;
}

// ---------------------------------------------------------------- what the model does on the prototype's land
const SPAWN = { lat: 30.0, lon: -66.8 };   // about where the road starts (GlobeTerrainField.FindSpawn: 30 N where the held sun stands 20 degrees up)
function summary(label, w, frames) {
  const N = w.N, G = w.G, A = G.area;
  let aT = 0, aP = 0, aCf = 0, at = 0, landP = 0, landA = 0;
  const cellP = new Float64Array(N);
  for (const f of frames) for (let c = 0; c < N; c++) {
    const T = f.data[Q.F.tempSeaLevel * N + c], p = f.data[Q.F.rain * N + c] + f.data[Q.F.snow * N + c], cf = f.data[Q.F.cloudFraction * N + c];
    aT += A[c] * T; aP += A[c] * p; aCf += A[c] * cf; at += A[c]; cellP[c] += p / frames.length;
    landP += A[c] * w.fL[c] * p; landA += A[c] * w.fL[c];
  }
  const nf = frames.length;
  let best = 0; for (let c = 1; c < N; c++) if (cellP[c] > cellP[best]) best = c;
  const sun = frames[0].meta.slice(3, 6);
  const angleTo = c => Math.acos(Math.max(-1, Math.min(1, G.X[3 * c] * sun[0] + G.X[3 * c + 1] * sun[1] + G.X[3 * c + 2] * sun[2]))) * 180 / Math.PI;
  // in bands of angle from the sub-solar point
  const bands = [0, 15, 30, 60, 90, 120, 180]; const bP = new Float64Array(6), bA = new Float64Array(6), bT = new Float64Array(6);
  for (let c = 0; c < N; c++) { const d = angleTo(c); let k = 0; while (k < 5 && d >= bands[k + 1]) k++; bP[k] += A[c] * cellP[c]; bA[k] += A[c]; }
  for (const f of frames) for (let c = 0; c < N; c++) { const d = angleTo(c); let k = 0; while (k < 5 && d >= bands[k + 1]) k++; bT[k] += A[c] * f.data[Q.F.tempSeaLevel * N + c] / nf; }
  const bandText = bands.slice(0, 6).map((b, k) => `${b}-${bands[k + 1]} deg: ${(bP[k] / bA[k] * 24).toFixed(1)} mm/day, ${(bT[k] / bA[k]).toFixed(1)} C`).join('; ');
  // around the road
  const opts = { seed: WORLD_SEED, radius: WALKED_RADIUS };
  const tape = { M: G.M, N, bandCount: Int32Array.from(G.bands.map(b => b.n)), bandStart: Int32Array.from(G.bands.map(b => b.start)), landFraction: w.fL, landHeight: w.zL, cellHeight: w.zc, lapse: w.p.lapse, t0: frames[0].meta[0], dtDays: 1 / 24, frames: nf, frame: k => frames[k].data };
  const up = (la, lo) => [Math.cos(la * Math.PI / 180) * Math.sin(lo * Math.PI / 180), Math.sin(la * Math.PI / 180), Math.cos(la * Math.PI / 180) * Math.cos(lo * Math.PI / 180)];
  const place = { up: up(SPAWN.lat, SPAWN.lon), height: 20, water: false, hollow: 0, roughness: 0.1 };
  const kinds = {}; let Tmin = 99, Tmax = -99, Pmax = 0, wetH = 0, cfm = 0, wmax = 0;
  for (let k = 0; k < nf; k++) {
    const tt = frames[k].meta[0];
    const m = Q.mean(tape, place, tt, opts);
    for (let s = 0; s < 6; s++) { const a = Q.sample(tape, place, tt + s / 144, opts); kinds[a.kind] = (kinds[a.kind] || 0) + 1; }
    Tmin = Math.min(Tmin, m.temperature); Tmax = Math.max(Tmax, m.temperature); Pmax = Math.max(Pmax, m.rainRate + m.snowRate);
    if (m.rainRate + m.snowRate > 0.05) wetH++; cfm += m.skyCover / nf; wmax = Math.max(wmax, m.windSpeed);
  }
  const kindText = Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${(100 * n / (6 * nf)).toFixed(0)}%`).join(', ');
  log(`${label}: global mean ${(aT / at).toFixed(1)} C, precipitation ${(aP / at * 24).toFixed(2)} mm/day (land ${(landP / landA * 24).toFixed(2)}), cloud ${(100 * aCf / at).toFixed(0)}%; ` +
    `wettest cell ${best} at lat ${(G.lat[best] * 180 / Math.PI).toFixed(1)} lon ${(G.lon[best] * 180 / Math.PI).toFixed(1)} (${angleTo(best).toFixed(0)} deg from the first frame's sub-solar point), ${(cellP[best] * 24).toFixed(0)} mm/day`);
  log(`  by angle from the sub-solar point: ${bandText}`);
  log(`  at the road's start (lat ${SPAWN.lat}, lon ${SPAWN.lon}, 20 m): cell-mean temperature ${Tmin.toFixed(1)} to ${Tmax.toFixed(1)} C, mean sky cover ${(100 * cfm).toFixed(0)}%, wind to ${wmax.toFixed(1)} m/s, cell rate to ${Pmax.toFixed(2)} mm/h, ${wetH} of ${nf} hours with > 0.05 mm/h; local kinds (6 per hour): ${kindText}`);
}

if (modelName === 'climate5') {
  const M5 = await import('./climate5-tape.mjs');
  await M5.run({ Q, require, here, terrain, heights, TW, TH, TRES, TSEED, TRADIUS, terrainPath, terrainMd5, tapesDir, repo, which, log, writeTape, summary, opt, WORLD_SEED, WALKED_RADIUS });
  process.exit(0);
}
if (modelName === 'gcm') {
  const G4 = await import('./gcm-tape.mjs');
  await G4.run({ C3: C, Q, heights, TW, TH, TRES, TSEED, TRADIUS, terrainPath, terrainMd5, tapesDir, repo, which, log, writeTape, summary, newWorld, opt, WORLD_SEED });
  process.exit(0);
}
const tag = modelName + (preset ? '-' + preset : '');
fs.mkdirSync(tapesDir, { recursive: true });
const base = { model: modelName + (preset ? ' preset ' + preset : ''), params: params, terrain: path.relative(repo, terrainPath), terrainMd5, terrainSeed: TSEED, terrainRadius: TRADIUS };
const t0 = Date.now();
{ const w = newWorld(); log(`${tag}: ${cellStats(w)}`); }
if (which === 'all' || which === 'held' || which === 'release') {
  const hh = spin('HH');
  const Qm = hh.stats.mean && hh.stats.mean.Q;
  if (which === 'all' || which === 'release') {
    const w = C.cloneWorld(hh.w);
    const sunT = C.nextNoon(w.s.t + 2);
    w.s.sky = Object.assign({}, w.s.sky, { sunT });
    const hours = Math.round((sunT + 10 - w.s.t) * 24);
    const frames = record(w, hours, Qm);
    summary(`release (Sun let go at day ${sunT.toFixed(3)}; frames ${frames[0].meta[0].toFixed(3)} to ${frames[frames.length - 1].meta[0].toFixed(3)})`, w, frames.filter(f => f.meta[0] < sunT));
    summary('  release, the 10 days after', w, frames.filter(f => f.meta[0] >= sunT));
    writeTape(path.join(tapesDir, `${tag}-release.tape`), `${tag} release`, w, frames, Object.assign({ regime: 'HH then SH', sunReleaseDay: sunT, settled: hh.settled, settleHistory: hh.hist.map(x => ({ year: x.year, maxCell: x.maxCell, maxRegion: x.maxRegion })) }, base));
  }
  if (which === 'all' || which === 'held') {
    const w = hh.w;
    const frames = record(w, 72, Qm);
    summary('held (3 days)', w, frames);
    writeTape(path.join(tapesDir, `${tag}-held.tape`), `${tag} held`, w, frames, Object.assign({ regime: 'HH', settled: hh.settled, settleHistory: hh.hist.map(x => ({ year: x.year, maxCell: x.maxCell, maxRegion: x.maxRegion })) }, base));
  }
}
if (which === 'all' || which === 'turning') {
  const sy = spin('SY');
  const w = sy.w;
  const frames = record(w, 168, sy.stats.mean && sy.stats.mean.Q);
  summary('turning (7 days)', w, frames);
  writeTape(path.join(tapesDir, `${tag}-turning.tape`), `${tag} turning`, w, frames, Object.assign({ regime: 'SY', settled: sy.settled, settleHistory: sy.hist.map(x => ({ year: x.year, maxCell: x.maxCell, maxRegion: x.maxRegion })) }, base));
}
log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);

// ---------------------------------------------------------------- the EditMode fixture
// A tiny tape on the model's own grid code at M = 4 (20 cells), three hourly frames of stated smooth
// fields (not a model run: chosen so the tests reach every branch: warm rain, a cold cell that snows,
// a dry calm humid cell that fogs, wind), and golden answers of this module's at/sample/mean.
function writeFixture() {
  const C3 = require(path.join(here, 'climate3.js'));
  const G = C3.makeGrid(4), N = G.N, M = G.M, Fn = Q.FIELDS.length;
  const fL = new Float64Array(N), zL = new Float64Array(N), zc = new Float64Array(N);
  for (let c = 0; c < N; c++) { fL[c] = 0.5 + 0.5 * Math.sin(3 * G.lon[c] + G.lat[c]); zL[c] = 200 + 300 * Math.cos(2 * G.lon[c]) ** 2; zc[c] = fL[c] * zL[c]; }
  const frames = [];
  for (let k = 0; k < 3; k++) {
    const data = new Float32Array(Fn * N);
    for (let c = 0; c < N; c++) {
      const la = G.lat[c], lo = G.lon[c], ph = lo + 0.4 * k;
      const set = (f, v) => { data[f * N + c] = v; };
      set(Q.F.tempSeaLevel, 26 * Math.cos(la) - 14 + 3 * Math.sin(ph));
      set(Q.F.windEast, 6 * Math.cos(2 * la) + 2 * Math.sin(ph)); set(Q.F.windNorth, 3 * Math.sin(ph + 1));
      set(Q.F.humidity, 0.72 + 0.27 * Math.sin(2 * ph + la));
      const cw = Math.max(0, 0.25 + 0.3 * Math.sin(ph + 2 * la)); set(Q.F.cloudWater, cw); set(Q.F.cloudFraction, 1 - Math.exp(-cw / 0.2));
      const p = Math.max(0, 3 * Math.sin(ph + 2 * la) - 0.5); const T = 26 * Math.cos(la) - 14 + 3 * Math.sin(ph) - 0.0065 * zL[c];
      const sf = Math.max(0, Math.min(1, (1 - T) / 2)); set(Q.F.rain, p * (1 - sf)); set(Q.F.snow, p * sf);
      set(Q.F.snowDepth, fL[c] > 0.001 ? Math.max(0, 30 - 2 * T + 5 * k * Math.sin(lo)) * (T < 4 ? 1 : 0) : 0);
      set(Q.F.seaIce, fL[c] < 0.999 && Math.abs(la) > 1 ? 0.4 : 0); set(Q.F.soilWetness, fL[c] > 0.001 ? 0.5 + 0.4 * Math.sin(ph) : 0);
      set(Q.F.riverRatio, fL[c] > 0.001 ? 1 + 0.5 * Math.cos(ph) : -1);
    }
    frames.push({ meta: [100 + k / 24, NaN, NaN, 0, 0, 1, 0, 0], data });
  }
  const w = { G, N, fL, zL, zc, seed: 1, p: { lapse: 0.0065 } };
  const dir = path.join(repo, 'unity', 'Assets', '_Project', 'Tests', 'EditMode', 'Fixtures');
  const file = path.join(dir, 'weather-fixture.tape');
  const md5 = writeTape(file, 'fixture', w, frames, { model: 'fixture (stated fields, M 4)' });
  fs.unlinkSync(file.replace(/\.tape$/, '.json'));   // the golden answers below are the fixture's JSON
  const tape = Q.readTape(fs.readFileSync(file));
  const opts = { seed: WORLD_SEED, radius: WALKED_RADIUS };
  const cases = [];
  const keys = ['temperature', 'freezingLevel', 'humidity', 'dewPoint', 'windEast', 'windNorth', 'windSpeed', 'gust', 'turbulence', 'skyCover', 'cloudCover', 'opticalDepth',
    'cloudBase', 'cloudTop', 'rainRate', 'snowRate', 'fog', 'visibility', 'snowDepth', 'snowCover', 'seaIce', 'soilWetness', 'riverRatio', 'field'];
  for (let i = 0; i < 48; i++) {
    const la = Math.asin(2 * ((i * 0.618034 + 0.1) % 1) - 1) * 0.9, lo = (i * 2.39996) % (2 * Math.PI);
    const up = [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
    const place = { up, height: [0, 40, 350, 1200, -20][i % 5], water: i % 5 === 4, hollow: [0, 10, 60][i % 3], roughness: [0.03, 0.8, 0.0002][i % 3] };
    const t = 100 + (i % 7) * 0.013 - 0.01 + (i % 2) * 0.004;   // inside, at, and before the frames (clamped)
    for (const kind of ['at', 'sample', 'mean']) {
      const a = Q[kind](tape, place, t, opts);
      const row = { kind, place: { up, height: place.height, water: place.water, hollow: place.hollow, roughness: place.roughness }, t, answer: Object.fromEntries(keys.map(k => [k, a[k]])), label: a.kind };
      if (kind === 'at') { row.answer.groundWater = a.groundWater; row.answer.wetness = a.wetness; row.answer.puddles = a.puddles; }
      cases.push(row);
    }
  }
  const kinds = {}; for (const c of cases) kinds[c.label] = (kinds[c.label] || 0) + 1;
  const out = { about: 'Golden answers of the weather query on weather-fixture.tape (tools/climate-vectors/tape.mjs --fixture, from weather-query.mjs). Do not edit by hand.',
    tape: 'weather-fixture.tape', tapeMd5: md5, seed: WORLD_SEED, radius: WALKED_RADIUS, tolerance: 1e-7,
    constants: { LAYER_PERIOD: Q.LAYER_PERIOD, WAVES: Q.WAVES, LAMBDA_MIN: Q.LAMBDA_MIN, LAMBDA_MAX: Q.LAMBDA_MAX, EDGE: Q.EDGE, TAU_PER_MM: Q.TAU_PER_MM },
    fields: Q.FIELDS, frames: frames.map(f => ({ t: f.meta[0] })), cells: N, kinds, cases,
    readback: { cell: 7, frame: 1, values: Q.FIELDS.map((_, f) => frames[1].data[f * N + 7]) } };
  fs.writeFileSync(path.join(dir, 'weather-vectors.json'), JSON.stringify(out) + '\n');
  log(`wrote the fixture: ${N} cells, 3 frames; ${cases.length} golden answers; kinds ${JSON.stringify(kinds)}`);

  // Version 2: the same grid and frames with the sea's six fields appended (stated, not a model run: a cold-water
  // band with ice toward both poles, a west-to-east current with a meander, no sea temperature in the cells that
  // are nearly all land, so the query's skipping of those is reached), and the ocean query's golden answers on it
  // and on the version-1 fixture (the fallback: no current, ice cover from the thickness).
  const F2 = Q.FIELDS_V2.length;
  const frames2 = frames.map((f, k) => {
    const data = new Float32Array(F2 * N); data.set(f.data, 0);
    for (let c = 0; c < N; c++) {
      const la = G.lat[c], lo = G.lon[c], ph = lo + 0.4 * k, sea = fL[c] < 0.999;
      const set = (fi, _c, v) => { data[fi * N + c] = v; };
      const ice = Math.max(0, Math.min(1, (Math.abs(la) - 0.6) * 1.5 + 0.1 * Math.sin(ph)));
      set(Q.F.seaSurfaceTemp, c, sea && fL[c] < 0.97 ? 22 * Math.cos(la) - 3 + Math.sin(ph) : NaN);
      set(Q.F.seaIceFraction, c, sea ? ice : 0); set(Q.F.seaIceThickness, c, sea ? 0.3 * ice * (1 + 0.1 * k) : 0);
      set(Q.F.currentEast, c, sea ? 0.3 * Math.cos(2 * la) + 0.05 * Math.sin(ph) : 0); set(Q.F.currentNorth, c, sea ? 0.1 * Math.sin(ph + 1) : 0);
      set(Q.F.riverDischarge, c, fL[c] > 0.001 ? 100 * (1 + 0.5 * Math.cos(ph)) : 0);
    }
    return { meta: f.meta, data };
  });
  const file2 = path.join(dir, 'weather-fixture-v2.tape');
  const md52 = writeTape(file2, 'fixture v2', w, frames2, { model: 'fixture v2 (stated fields, M 4)' }, 2);
  fs.unlinkSync(file2.replace(/\.tape$/, '.json'));
  const tape2 = Q.readTape(fs.readFileSync(file2));
  const ocean = [];
  for (const c of cases) {
    if (c.kind !== 'at') continue;
    const place = { up: c.place.up, height: c.place.height, water: c.place.water, hollow: c.place.hollow, roughness: c.place.roughness };
    const keysO = ['known', 'sea', 'currentEast', 'currentNorth', 'seaTemperature', 'iceFraction'];
    const pick = a => Object.fromEntries(keysO.map(k => [k, typeof a[k] === 'number' && !Number.isFinite(a[k]) ? null : a[k]]));
    ocean.push({ place: c.place, t: c.t, v2: pick(Q.ocean(tape2, place, c.t)), v1: pick(Q.ocean(tape, place, c.t)) });
  }
  const sst = ocean.filter(o => o.v2.seaTemperature === null && o.v2.sea > 0).length;
  fs.writeFileSync(path.join(dir, 'weather-ocean-vectors.json'), JSON.stringify({
    about: 'Golden answers of the ocean query (weather-query.mjs ocean) on weather-fixture-v2.tape (v2) and weather-fixture.tape (v1), tools/climate-vectors/tape.mjs --fixture. Do not edit by hand. null: NaN.',
    tape: 'weather-fixture-v2.tape', tapeMd5: md52, tolerance: 1e-7, fields: Q.FIELDS_V2, cases: ocean,
    readback: { cell: 7, frame: 1, values: Q.FIELDS_V2.map((_, f) => { const x = frames2[1].data[f * N + 7]; return Number.isFinite(x) ? x : null; }) } }) + '\n');
  log(`wrote the version-2 fixture: ${ocean.length} ocean answers (${sst} at sea with no sea temperature known)`);
}
