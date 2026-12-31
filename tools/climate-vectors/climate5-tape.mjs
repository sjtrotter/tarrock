// Weather tapes from climate5 (climate5.js: the ten-level air joined to climate v3's surface, sea ice and
// two-layer ocean with currents), for tape.mjs --model climate5. Not canon. climate5's files are read only here.
//
// The world: the prototype terrain, 3000 cells, the world seed (as the climate3 tapes; v3's invented sub-grid
// route relief off, as there). Spun up with C.spinUp for HH (held) and SY (turning with the year);
// the settled states (C.spinUp, maxYears 60 by default, --max-years N) are cached in tapes/climate5-spin-<regime>.bin (+ .json: the settling history, whether the
// rule was met, the settled mean river discharge). Tapes: held 3 days; turning 7 days; release from 2 days before
// the Sun's release (the clock noon) to 15 days after.
//
// Tape version 2 (tape.mjs writeTape): the twelve fields of version 1 first, unchanged in meaning, then
// weather-query.mjs FIELDS_V2's six: sea surface temperature, sea-ice fraction, sea-ice thickness, surface current
// east and north, river discharge. climate5 is on v3's own grid, the tapes' grid, so no remap.
//
// No rain from a clear sky (the coordinator's decision 3): a cell's cover is raised to at least the area its rain
// falls on, convective rate / 10 mm/h, and to at least 0.15 wherever the precipitation passes 0.1 mm/h; the added
// share (and 0.05 wherever any rain above 0.02 mm/h falls: drizzle) carries an in-cloud optical depth of at least 20 (or the cell's own in-cloud depth if thicker), area-weighted
// into the cell's mean. The check is the query's (weather-query.mjs sample), not this file's: the share of rain by
// amount reaching the ground where the place's own sky cover is under 10%, on the turning tape, before and after.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const CONV_RATE_FULL = 10;      // mm/h of convective rain that needs the whole cell under cloud
const WET_RATE = 0.1;           // mm/h: above it, at least WET_COVER of the cell is cloud
const WET_COVER = 0.15;
const ADDED_TAU = 20;           // the least in-cloud optical depth of the added cover
const DRIZZLE_RATE = 0.02, DRIZZLE_COVER = 0.05;   // any rain above 0.02 mm/h has at least 0.05 of the cell under cloud
const HELD_HOURS = 72, TURNING_HOURS = 168, RELEASE_BEFORE = 2, RELEASE_AFTER = 15;

export async function run(ctx) {
  const { Q, require, here, terrain, terrainMd5, terrainPath, tapesDir, repo, which, log, writeTape, summary, opt, WORLD_SEED, TSEED, TRADIUS } = ctx;
  const C = require(path.join(here, 'climate5.js'));
  const t0 = Date.now();
  const MAX_YEARS = Number(opt('max-years', 60));
  const params = { routeRelief: 0 };
  const newWorld = () => C.createWorld({ cells: 3000, seed: WORLD_SEED >>> 0, terrain, params });
  const md5 = f => crypto.createHash('md5').update(fs.readFileSync(path.join(here, f))).digest('hex');
  const modelMd5 = md5('climate5.js');

  // ---------------------------------------------------------------- spin-up, cached
  function spin(key) {
    const file = path.join(tapesDir, `climate5-spin-${key}.bin`), meta = file.replace(/\.bin$/, '.json');
    const w = newWorld();
    if (fs.existsSync(file) && fs.existsSync(meta)) {
      const m = JSON.parse(fs.readFileSync(meta, 'utf8'));
      if (m.terrainMd5 === terrainMd5 && m.modelMd5 === modelMd5 && m.seed === WORLD_SEED && m.maxYears === MAX_YEARS) {
        C.loadState(w, new Uint8Array(fs.readFileSync(file)));
        log(`climate5 ${key}: the cached spin-up (${m.years} years, rule ${m.ruleMet ? 'met' : 'NOT met'}) at day ${w.s.t.toFixed(3)}`);
        return { w, m };
      }
      log(`climate5 ${key}: the cache is for another terrain, model or seed; spinning again`);
    }
    const ts = Date.now();
    const lines = [];
    const r = C.spinUp(w, key, {
      maxYears: MAX_YEARS,
      log: (y, g, tr) => {
        const line = `  spin ${key} year ${y + 1}: global mean ${g.T.toFixed(2)} C, deep ocean ${g.deep.toFixed(2)} C, sea ice ${g.seaIce.toExponential(3)}, land ice ${g.lice.toExponential(3)}` +
          (tr ? `; trends a year: T ${tr.T.toFixed(3)} C, deep ${tr.deep.toFixed(3)} C, sea ice ${(100 * tr.seaIce).toFixed(2)}%, land ice ${(100 * tr.lice).toFixed(2)}%` : '') + `; ${((Date.now() - ts) / 1000).toFixed(0)} s`;
        lines.push(line); log(line);
      },
    });
    const last = r.hist[r.hist.length - 1], tr = last.trend;
    // held worlds: the trend rule; turning worlds: spinUp's own plateau rule (it stops when either is met)
    const ruleMet = key[0] === 'S' ? !!(last.plateau && last.plateau.ok)
      : !!tr && Math.abs(tr.T) < 0.05 && Math.abs(tr.deep) < 0.05 && Math.abs(tr.seaIce) < 0.02 && Math.abs(tr.lice) < 0.01;
    const Qm = r.stats.mean && r.stats.mean.Q ? Array.from(r.stats.mean.Q) : null;
    const m = {
      about: 'climate5 spin-up cache (tools/climate-vectors/climate5-tape.mjs); generated', regime: key, terrainMd5, modelMd5, seed: WORLD_SEED,
      years: r.hist.length, maxYears: MAX_YEARS, ruleMet, day: w.s.t, seconds: (Date.now() - ts) / 1000,
      rule: key[0] === 'S' ? 'C.spinUp (maxYears ' + MAX_YEARS + ') plateau rule: over the last ten yearly means of T, deep, sea-ice and land-ice volume, the fitted trend\'s change across the ten years within the scatter about it'
        : 'C.spinUp (maxYears ' + MAX_YEARS + ', minYears 3, stopping when met): over the last 3 years, |T| < 0.05 C/yr, |deep| < 0.05 C/yr, sea ice < 2%/yr, land ice < 1%/yr',
      history: r.hist.map(h => ({ year: h.year + 1, g: h.g, trend: h.trend || null, plateau: h.plateau || null })), meanQ: Qm,
    };
    fs.writeFileSync(file, C.saveState(w));
    fs.writeFileSync(meta, JSON.stringify(m, null, 1) + '\n');
    log(`climate5 ${key}: spun ${m.years} years of 28 days in ${m.seconds.toFixed(0)} s; the settling rule ${ruleMet ? 'met' : 'NOT met'}` + (tr ? ` (last trends: T ${tr.T.toFixed(3)} C/yr, deep ${tr.deep.toFixed(3)} C/yr, sea ice ${(100 * tr.seaIce).toFixed(2)}%/yr, land ice ${(100 * tr.lice).toFixed(2)}%/yr)` : ''));
    return { w, m };
  }

  // ---------------------------------------------------------------- one frame
  const FN = Q.FIELDS_V2.length;
  const stats = { cells: 0, raised: 0, rainAll: 0, rainRaised: 0 };
  function frameData(w, meanQ, adjust) {
    const N = w.N, out = new Float32Array(FN * N), r = C.readCells(w), fL = w.fL, lapse = w.p.lapse;
    const set = (k, c, v) => { out[k * N + c] = v; };
    const F = Q.F;
    for (let c = 0; c < N; c++) {
      const P = r.rain[c] + r.snow[c], conv = r.convShare[c] * P;
      let cover = r.cloud[c], tau = r.optical[c];
      if (adjust) {
        const need = Math.min(1, Math.max(conv / CONV_RATE_FULL, P > WET_RATE ? WET_COVER : P > DRIZZLE_RATE ? DRIZZLE_COVER : 0));
        if (need > cover) {
          const inCloud = cover > 0.02 ? tau / cover : 0;
          tau += (need - cover) * Math.max(ADDED_TAU, inCloud);
          cover = need;
          stats.raised++; stats.rainRaised += w.G.area[c] * P;
        }
        stats.cells++; stats.rainAll += w.G.area[c] * P;
      }
      const land = fL[c] > 0.001, sea = fL[c] < 0.999;
      set(F.tempSeaLevel, c, r.tAir[c] + lapse * w.zc[c]);
      set(F.windEast, c, r.windE[c]); set(F.windNorth, c, r.windN[c]);
      set(F.humidity, c, r.rh[c]);
      set(F.cloudFraction, c, cover); set(F.cloudWater, c, tau / Q.TAU_PER_MM);
      set(F.rain, c, r.rain[c]); set(F.snow, c, r.snow[c]);
      set(F.snowDepth, c, land ? r.snowLying[c] : 0);
      set(F.seaIce, c, sea ? r.iceThick[c] : 0);
      set(F.soilWetness, c, land ? r.soilWet[c] : 0);
      set(F.riverRatio, c, land && meanQ && meanQ[c] > 0 ? r.river[c] / meanQ[c] : -1);
      set(F.seaSurfaceTemp, c, sea && Number.isFinite(r.sst[c]) ? r.sst[c] : NaN);
      set(F.seaIceFraction, c, sea ? r.iceFrac[c] : 0);
      set(F.seaIceThickness, c, sea ? r.iceThick[c] : 0);
      set(F.currentEast, c, r.curE[c]); set(F.currentNorth, c, r.curN[c]);
      set(F.riverDischarge, c, land ? r.river[c] : 0);
    }
    return out;
  }
  function frameMeta(w) {
    const sk = w.sun.at(w.s.sky, w.s.t, w.p), nan = v => v == null ? NaN : v;
    return [w.s.t, nan(w.s.sky.sunT), nan(w.s.sky.deathT), sk.sun[0], sk.sun[1], sk.sun[2], w.s.dyn || 0, 0];
  }
  // frames, and (for the rain-under-clear-sky check) the same frames with the cover as the model reports it
  function record(w, hours, meanQ, withRaw) {
    const frames = [], raw = [];
    const push = () => { const m = frameMeta(w); frames.push({ meta: m, data: frameData(w, meanQ, true) }); if (withRaw) raw.push({ meta: m, data: frameData(w, meanQ, false) }); };
    push();
    for (let h = 0; h < hours; h++) { C.hour(w); push(); }
    return { frames, raw };
  }

  // ---------------------------------------------------------------- the query's rain under a clear sky
  const tapeOf = (w, frames) => ({
    M: w.G.M, N: w.N, bandCount: Int32Array.from(w.G.bands.map(b => b.n)), bandStart: Int32Array.from(w.G.bands.map(b => b.start)),
    landFraction: w.fL, landHeight: w.zL, cellHeight: w.zc, lapse: w.p.lapse, t0: frames[0].meta[0], dtDays: 1 / 24, frames: frames.length, F: FN, frame: k => frames[k].data,
  });
  function clearSkyRain(w, frames, label) {
    const tape = tapeOf(w, frames), opts = { seed: WORLD_SEED, radius: ctx.WALKED_RADIUS };
    // area-uniform places (a fixed spiral), every 20 game minutes
    const P = 4000, places = [];
    for (let i = 0; i < P; i++) {
      const y = 1 - 2 * (i + 0.5) / P, rr = Math.sqrt(1 - y * y), ph = i * 2.399963229728653;
      places.push({ up: [rr * Math.sin(ph), y, rr * Math.cos(ph)], height: 0, water: false, hollow: 0, roughness: 0.1 });
    }
    let all = 0, clear = 0, n = 0;
    const t0 = tape.t0, t1 = t0 + (tape.frames - 1) / 24;
    for (let t = t0; t <= t1 + 1e-9; t += 1 / 72) {
      for (let i = (n++ % 7); i < P; i += 7) {   // a seventh of the places each step, rotating
        const a = Q.sample(tape, places[i], t, opts), rate = a.rainRate + a.snowRate;
        all += rate; if (a.cloudCover < 0.1) clear += rate;
      }
    }
    const share = all > 0 ? clear / all : 0;
    log(`  the query's rain under a clear sky (${label}): ${(100 * share).toFixed(2)}% of the rain by amount reaches the ground where the place's own cover is under 10%`);
    return share;
  }

  // ---------------------------------------------------------------- the tapes
  const base = (m) => ({
    model: 'climate5', terrain: path.relative(repo, terrainPath), terrainMd5, terrainSeed: TSEED, terrainRadius: TRADIUS, params,
    climate5: {
      modelMd5, star: 'climate5 default (the amber dwarf at 0.90 x 1,361 W/m2); the game\'s sky unchanged (the mismatch is known, TBD)',
      spin: { regime: m.regime, years: m.years, ruleMet: m.ruleMet, rule: m.rule, history: m.history.map(h => ({ year: h.year, T: h.g.T, deep: h.g.deep, seaIce: h.g.seaIce, lice: h.g.lice, trend: h.trend })) },
      fieldsFrom: {
        tempSeaLevel: 'readCells tAir (at the ground, the cell\'s own height) + lapse x the cell\'s mean height',
        humidity: 'readCells rh (the lowest air layer\'s relative humidity)',
        cloudFraction: 'readCells cloud, raised: at least convective rain / 10 mm/h, at least 0.15 where precipitation > 0.1 mm/h, at least 0.05 where it is > 0.02 mm/h',
        cloudWater: 'readCells optical (the added cover at in-cloud optical depth max(20, the cell\'s own)) / 150, so the query\'s optical depth is the model\'s',
        seaIce: 'readCells iceThick (v3 model metres; the query reads cover as min(1, thickness / 0.3), which is readCells iceFrac)',
        riverRatio: 'readCells river / the spin-up year\'s mean discharge', seaSurfaceTemp: 'readCells sst (NaN where the cell has no sea)',
        seaIceFraction: 'readCells iceFrac', seaIceThickness: 'readCells iceThick (v3 model metres: its latent heat is divided by 13)',
        currentEast: 'readCells curE', currentNorth: 'readCells curN', riverDischarge: 'readCells river (m3/s)',
      },
    },
  });
  const want = k => which === 'all' || which === k;
  const results = {};
  if (want('held') || want('release')) {
    const { w: hw, m } = spin('HH');
    const snap = C.saveState(hw);
    if (want('held')) {
      const w = newWorld(); C.loadState(w, new Uint8Array(snap));
      const { frames } = record(w, HELD_HOURS, m.meanQ, false);
      summary('climate5 held (3 days)', w, frames);
      writeTape(path.join(tapesDir, 'climate5-held.tape'), 'climate5 held', w, frames, Object.assign({ regime: 'HH' }, base(m)), 2);
    }
    if (want('release')) {
      const w = newWorld(); C.loadState(w, new Uint8Array(snap));
      const sunT = C.nextNoon(w.s.t + RELEASE_BEFORE);
      C.step(w, Math.round((sunT - RELEASE_BEFORE - w.s.t) * 24) * 3600);
      w.s.sky = Object.assign({}, w.s.sky, { sunT });
      const { frames } = record(w, Math.round((RELEASE_BEFORE + RELEASE_AFTER) * 24), m.meanQ, false);
      summary(`climate5 release (the Sun let go at day ${sunT.toFixed(3)}; the 2 days before)`, w, frames.filter(f => f.meta[0] < sunT));
      summary('  climate5 release, the 15 days after', w, frames.filter(f => f.meta[0] >= sunT));
      writeTape(path.join(tapesDir, 'climate5-release.tape'), 'climate5 release', w, frames, Object.assign({ regime: 'HH then SH', sunReleaseDay: sunT }, base(m)), 2);
    }
  }
  if (want('turning')) {
    const { w, m } = spin('SY');
    Object.assign(stats, { cells: 0, raised: 0, rainAll: 0, rainRaised: 0 });
    const { frames, raw } = record(w, TURNING_HOURS, m.meanQ, true);
    summary('climate5 turning (7 days)', w, frames);
    results.before = clearSkyRain(w, raw, 'turning, cover as the model reports it');
    results.after = clearSkyRain(w, frames, 'turning, cover raised as recorded');
    log(`  cover raised in ${(100 * stats.raised / Math.max(1, stats.cells)).toFixed(1)}% of cell-hours, carrying ${(100 * stats.rainRaised / Math.max(1e-30, stats.rainAll)).toFixed(1)}% of the rain`);
    writeTape(path.join(tapesDir, 'climate5-turning.tape'), 'climate5 turning', w, frames,
      Object.assign({ regime: 'SY', rainUnderClearSky: { before: results.before, after: results.after, note: 'weather-query.mjs sample: share of rain by amount where the place\'s cover < 10%; 4000 area-uniform places, a seventh each 20 game minutes' } }, base(m)), 2);
  }
  log(`climate5 done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
