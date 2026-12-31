// Runs the climate reference model (tools/climate-vectors/climate5.js: ten-level air, v3 surface, two-layer ocean)
// on a generated world, for the question "how different do currents and weather come out from world to world?".
// Node only. The climate files are only read (required); pass --model-dir to run a snapshot copy instead.
//
//   node node/climate-run.mjs --job <seed> <HH|SY> --label A --out <dir> [--years 30] [--model-dir <dir>]
//
// The world: mode 4 (everything from the seed, required places guaranteed, turned under the sky), standard detail.
// Alignment: the model's held sub-solar point is (0, 0, 1) in its ground frame (latitude 0, longitude 0) and its
// pole is +y; the generator's are (1, 0, 0) and +z. A model direction (x, y, z) is the generator direction (z, x, y),
// so the place under the sun and the pole coincide (the rotation is a cyclic swap of axes, a proper rotation).
// Heights go over as metres, land and sea floor (the model keeps only the sign at sea). The model seed is 1 for every
// world, so the worlds differ only by their land.
// Spin-up: C.spinUp(w, key, {maxYears}); then one more 28-day year is run and averaged hour by hour (readCells).
// Writes <out>/states/<label>-<key>.bin (C.saveState) and <out>/results/<label>-<key>.json.
import fs from 'fs';
import path from 'path';
import os from 'os';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { makeGrid, RESOLUTIONS } from '../js/grid.js';
import { generateWorld } from '../js/world.js';
import { makeSampler, surfaceAt } from '../js/frame.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ji = args.indexOf('--job');
const seed = args[ji + 1], key = args[ji + 2];
const label = arg('--label', seed);
const OUT = arg('--out', path.join(os.tmpdir(), 'worldgen-climate'));
const YEARS = Number(arg('--years', key === 'SY' ? 40 : 30));
const MODEL = path.resolve(arg('--model-dir', path.join(here, '..', '..', 'climate-vectors')));
const require = createRequire(import.meta.url);
const C = require(path.join(MODEL, 'climate5.js'));
fs.mkdirSync(path.join(OUT, 'states'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'results'), { recursive: true });
const log = (s) => console.log(`[${label}-${key}] ${s}`);

// ---------------------------------------------------------------- the generated world and the terrain hand-over
const grid = makeGrid(RESOLUTIONS.standard);
const gw = generateWorld(grid, { seed, mode: 4 });
const S = makeSampler(grid), surf = surfaceAt(gw);
const toGen = (x, y, z) => [z, x, y];          // model direction -> generator direction
const toModel = (x, y, z) => [y, z, x];        // generator direction -> model direction
let seaMin = 0, seaMax = -Infinity; for (let i = 0; i < grid.N; i++) if (!gw.land[i]) { seaMin = Math.min(seaMin, gw.h[i]); seaMax = Math.max(seaMax, gw.h[i]); }
function terrain(x, y, z) {
  const g = toGen(x, y, z); S.at(g);
  const v = S.valFn(surf);
  return v >= 0 ? Math.max(0, v) : Math.min(-0.01, v);
}
const t0 = Date.now();
const w = C.createWorld({ cells: 3000, seed: 1, terrain, params: { routeRelief: 0 } });
const G = w.G, N = w.N;
let A = 0, AL = 0; for (let c = 0; c < N; c++) { A += G.area[c]; AL += G.area[c] * w.fL[c]; }
const genLand = gw.stats.landShare;
C.setRegime(w, key);
const sk0 = w.sun.at(w.s.sky, w.s.t, w.p).sun;
const genSunInModel = toModel(1, 0, 0);
const sunAngle = Math.acos(Math.max(-1, Math.min(1, sk0[0] * genSunInModel[0] + sk0[1] * genSunInModel[1] + sk0[2] * genSunInModel[2]))) * 180 / Math.PI;
const poleInModel = toModel(0, 0, 1);
log(`world seed ${seed} (accepted on attempt ${gw.attempts}); model land ${(100 * AL / A).toFixed(1)}% against the generator's ${(100 * genLand).toFixed(1)}%; ` +
  `sea floor ${seaMin.toFixed(0)} to ${seaMax.toFixed(0)} m; sun at start ${sk0.map((v) => v.toFixed(3)).join(',')}, angle to the generator's place under the sun ${sunAngle.toFixed(3)} deg; generator pole -> model ${poleInModel.join(',')}`);

// ---------------------------------------------------------------- spin up
const lines = [];
const r = C.spinUp(w, key, {
  maxYears: YEARS,
  log: (y, g, tr) => { const l = `year ${y + 1}: T ${g.T.toFixed(2)} C, deep ${g.deep.toFixed(2)} C, sea ice ${g.seaIce.toExponential(2)}` + (tr ? `; trends T ${tr.T.toFixed(3)}, deep ${tr.deep.toFixed(3)}, ice ${(100 * tr.seaIce).toFixed(2)}%, land ice ${(100 * tr.lice).toFixed(2)}%` : '') + `; ${((Date.now() - t0) / 1000).toFixed(0)} s`; lines.push(l); log(l); },
});
const last = r.hist[r.hist.length - 1], tr = last.trend;
const ruleMet = !!tr && Math.abs(tr.T) < 0.05 && Math.abs(tr.deep) < 0.05 && Math.abs(tr.seaIce) < 0.02 && Math.abs(tr.lice) < 0.01;
const spinSeconds = (Date.now() - t0) / 1000;
fs.writeFileSync(path.join(OUT, 'states', `${label}-${key}.bin`), C.saveState(w));
log(`spun ${r.hist.length} years in ${spinSeconds.toFixed(0)} s; rule ${ruleMet ? 'met' : 'NOT met'}`);

// ---------------------------------------------------------------- one more 28-day year, averaged hour by hour
const keys = ['tAir', 'rain', 'snow', 'cloud', 'snowLying', 'sst', 'iceFrac', 'curE', 'curN'];
const sum = Object.fromEntries(keys.map((k) => [k, new Float64Array(N)]));
const cnt = { sst: new Float64Array(N) };
let litT = 0, litA = 0, nightT = 0, nightA = 0, globT = 0, globA = 0;
let out = null;
const HOURS = 28 * 24;
for (let h = 0; h < HOURS; h++) {
  C.hour(w);
  out = C.readCells(w, out);
  const sun = w.sun.at(w.s.sky, w.s.t, w.p).sun;
  for (let c = 0; c < N; c++) {
    for (const k of keys) { const v = out[k][c]; if (k === 'sst') { if (Number.isFinite(v)) { sum.sst[c] += v; cnt.sst[c]++; } } else sum[k][c] += v; }
    const a = G.area[c], t = out.tAir[c];
    globT += a * t; globA += a;
    const d = G.X[3 * c] * sun[0] + G.X[3 * c + 1] * sun[1] + G.X[3 * c + 2] * sun[2];
    if (d > 0) { litT += a * t; litA += a; } else { nightT += a * t; nightA += a; }
  }
}
const mean = {};
for (const k of keys) mean[k] = Array.from(sum[k], (v, c) => k === 'sst' ? (cnt.sst[c] ? v / cnt.sst[c] : null) : v / HOURS);
mean.rain = mean.rain.map((v) => v * 24 * 365.25);   // mm/h -> mm a year (Earth-year equivalent rate)
mean.snow = mean.snow.map((v) => v * 24 * 365.25);
const om = Array.from(w.ocean.om || new Uint8Array(N));

// ---------------------------------------------------------------- the generator's side, sampled on the model's cells
const genT = new Array(N).fill(null), genRain = new Array(N).fill(null);
for (let c = 0; c < N; c++) {
  const g = toGen(G.X[3 * c], G.X[3 * c + 1], G.X[3 * c + 2]);
  const gc = grid.nearest(g[0], g[1], g[2]);
  if (gw.land[gc]) { genT[c] = gw.T[gc]; genRain[c] = gw.rain[gc]; }
}
const nearestModel = (v) => { let b = 0, bd = -2; for (let c = 0; c < N; c++) { const d = G.X[3 * c] * v[0] + G.X[3 * c + 1] * v[1] + G.X[3 * c + 2] * v[2]; if (d > bd) { bd = d; b = c; } } return b; };
const places = [...gw.required.map((q) => ({ ...q, kind: 'required' })), ...gw.places.map((p) => ({ id: p.role, label: p.label, cell: p.cell, ok: true, kind: 'role' }))].map((p) => {
  const gp = [grid.pts[3 * p.cell], grid.pts[3 * p.cell + 1], grid.pts[3 * p.cell + 2]];
  return { id: p.id, label: p.label, kind: p.kind, modelCell: nearestModel(toModel(...gp)), genT: gw.T[p.cell], genRain: gw.rain[p.cell], genSnow: gw.ice[p.cell] === 2, genLand: !!gw.land[p.cell] };
});
const res = {
  label, seed, key, attempts: gw.attempts, modelDir: MODEL, years: r.hist.length, maxYears: YEARS, ruleMet, spinSeconds, measureSeconds: (Date.now() - t0) / 1000 - spinSeconds,
  load: os.loadavg(), sunAngle, landModel: AL / A, landGen: genLand, seaFloor: [seaMin, seaMax], day: w.s.t,
  history: r.hist.map((x) => ({ year: x.year + 1, g: x.g, trend: x.trend || null })),
  global: { T: globT / globA, litT: litT / litA, nightT: nightT / nightA },
  fL: Array.from(w.fL), om, psi: Array.from(w.s.Psi || []), mean, genT, genRain, places,
};
fs.writeFileSync(path.join(OUT, 'results', `${label}-${key}.json`), JSON.stringify(res));
log(`measured a 28-day year in ${res.measureSeconds.toFixed(0)} s; global ${res.global.T.toFixed(1)} C, lit ${res.global.litT.toFixed(1)} C, night ${res.global.nightT.toFixed(1)} C`);
