// Weather tapes from the multi-level atmosphere (gcm/weather.mjs, T21 with 10 levels on a 64 x 32
// Gaussian grid; read gcm/README.md), for tape.mjs --model gcm. Not canon.
//
// The model's shipped starts (gcm/cases/*.gcm4) were spun up on its own built-in map, which does not
// match the prototype's land (about 70% of its cells differ in land fraction by more than 0.3; see
// the log). So this builds the map from the prototype terrain, starts the model cold and spins it up
// under OUR sky (climate3.js skyAt, the sky the other tapes and the game use), then records.
//   held:    the sun held over longitude 0 (omega 0), as climate3-held; frames from day 196, 3 days.
//   turning: the world turning with the year (sunT -1000.5, deathT -28000, as climate3-turning);
//            frames from day 364 (a year boundary), 7 days.
//   release: the settled held world, the Sun let go at the clock noon of day 198.5 (as
//            climate3-release); frames from 1.5 days before to 15 days after.
// The spin-ups are cached in tapes/gcm-spin-<regime>.gcm4 (+ .json with the settling history) and
// resumed in whole 28-day years: the sky repeats every 28 days, so a cache spun for more years ends at
// the same sky. --spin-days D (default 1092, 39 years of 28 days) sets the length.
//
// The tape's grid: the model's fields are remapped first-order conservatively (exact spherical
// overlap areas of the two lat-lon rectangle sets) onto the same reduced lat-lon grid the other tapes
// use (climate3.js makeGrid, 3058 cells), so WeatherTape and the query read them unchanged.
// Whole-cell fields are area-weighted; land-tile fields (snow, soil) land-area-weighted; sea ice
// sea-area-weighted. Rain, snow and cloud water area means are checked before and after.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import * as GCM from './gcm/weather.mjs';

const RD = 287.04, G0 = 9.81;
const BUCKET_CAPACITY = 150;      // gcm/weather.mjs: the bucket spills above 150 kg/m2
const ICE_THICK_PER_COVER = 0.3;  // weather-query.mjs reads sea-ice cover as thickness / 0.3 m
const YEAR = 28;
const SKIES = {
  HH: { sunT: null, deathT: null },
  SY: { sunT: -1000.5, deathT: -28000 },
};
const END_DAY = { HH: 196, SY: 364 };   // where each spin-up ends on our clock (as the climate3 tapes)
const RELEASE_NOON = 198.5;

export async function run(ctx) {
  const { C3, Q, heights, TW, TH, TRES, terrainMd5, tapesDir, repo, which, log, writeTape, summary, newWorld, opt, WORLD_SEED } = ctx;
  const spinDays = Math.round(Number(opt('spin-days', 1092)) / YEAR) * YEAR;
  const t0 = Date.now();

  // ---------------------------------------------------------------- the map, on the model's grid
  const probe = GCM.create({ T: 21, L: 10, seed: 1 });
  const g4 = GCM.grid(probe);
  const NG = g4.N, JG = g4.J, KG = NG * JG;
  const sinE = [-1]; for (let j = 0; j < JG; j++) sinE.push(Math.min(1, sinE[j] + g4.weight[j]));
  sinE[JG] = 1;
  const latE = sinE.map(s => Math.asin(Math.max(-1, Math.min(1, s))));
  const land = new Float64Array(KG), relief = new Float64Array(KG);
  {
    const ar = new Float64Array(KG);
    for (let y = 0; y < TH; y++) {
      const la = (90 - (y + 0.5) * TRES) * Math.PI / 180, c = Math.cos(la);
      let j = 0; while (j < JG - 1 && la > latE[j + 1]) j++;
      for (let x = 0; x < TW; x++) {
        const lo = (x + 0.5) * TRES, i = Math.round(lo / (360 / NG)) % NG, p = j * NG + i, h = heights[y * TW + x];
        ar[p] += c; if (h >= 0) { land[p] += c; relief[p] += c * h; }
      }
    }
    for (let p = 0; p < KG; p++) { land[p] /= ar[p]; relief[p] /= ar[p]; }
  }
  // the model's built-in map against this one
  {
    const raw = fs.readFileSync(new URL('./gcm/cases/map-21-recorded.dat', import.meta.url));
    const d = new Float64Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
    let n = 0, a = 0, lm = 0, lp = 0;
    for (let p = 0; p < KG; p++) { const w = g4.weight[Math.floor(p / NG)]; if (Math.abs(d[p] - land[p]) > 0.3) n++; a += w; lm += w * d[p]; lp += w * land[p]; }
    log(`gcm: the model's built-in map against the prototype terrain on its 64 x 32 grid: ${n} of ${KG} cells (${(100 * n / KG).toFixed(1)}%) differ in land fraction by more than 0.3; land ${(100 * lm / a).toFixed(1)}% there, ${(100 * lp / a).toFixed(1)}% here. The map is built from the prototype terrain.`);
  }
  let maxRelief = 0; for (const h of relief) maxRelief = Math.max(maxRelief, h);
  log(`gcm: map from ${path.relative(repo, ctx.terrainPath)}: land fraction and cell-mean relief (sea as 0, unfiltered; largest ${maxRelief.toFixed(0)} m) per Gaussian cell`);
  const mapMd5 = crypto.createHash('md5').update(Buffer.from(land.buffer)).update(Buffer.from(relief.buffer)).digest('hex');

  // ---------------------------------------------------------------- our sky
  const skyInput = (sky, t) => { const s = C3.skyAt(sky, t, C3.PARAMS); return { omega: s.omega, sun: s.sun }; };
  // the model's own recorded skies against ours (A held, B release at an event, C turning with the year)
  {
    const cmp = (label, ourSky, ourStart) => {
      const raw = fs.readFileSync(new URL('./gcm/cases/' + label + '.sky', import.meta.url));
      const d = new Float64Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
      let worst = 0, dOm = 0;
      for (let h = 0; 7 * h < d.length; h++) {
        const o = skyInput(ourSky, ourStart + (h + 0.5) / 24);
        const dot = o.sun[0] * d[7 * h + 1] + o.sun[1] * d[7 * h + 2] + o.sun[2] * d[7 * h + 3];
        worst = Math.max(worst, Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI);
        dOm = Math.max(dOm, Math.abs(o.omega - d[7 * h]));
      }
      return `${label}: ${d.length / 7} hours, sun ${worst.toFixed(4)} deg at worst, omega ${dOm.toExponential(2)} rad/s at worst`;
    };
    const startC = GCM.load(fs.readFileSync(new URL('./gcm/cases/C.gcm4', import.meta.url))).hour;
    const startB = GCM.load(fs.readFileSync(new URL('./gcm/cases/B.gcm4', import.meta.url))).hour;
    log(`gcm: the model's recorded skies against ours: ${cmp('A', SKIES.HH, 0)}; ${cmp('C', SKIES.SY, END_DAY.SY)} (its hour ${startC}, day ${startC / 24}, set at our day ${END_DAY.SY}); ` +
      `${cmp('B', { sunT: RELEASE_NOON, deathT: null }, RELEASE_NOON)} (its spin starts at its hour ${startB}, a day boundary of its clock, day ${startB / 24}; ours at a clock noon: the same sun, its clock 12 h off ours). The tapes use our sky and our clock.`);
  }

  // ---------------------------------------------------------------- diagnostics on the model's grid
  const sig = g4.sigma, Lv = probe.L, low = Lv - 1;
  const lapse = 0.0065;
  function diag(s, sky, t) {
    const f = GCM.fields(s), K = s.K;
    const sun = sky ? skyInput(sky, t).sun : null;
    let aT = 0, aW = 0, litT = 0, litW = 0, iceS = 0, seaW = 0;
    for (let p = 0; p < K; p++) {
      const j = Math.floor(p / NG), w = g4.weight[j];
      const T = f.Temp[low * K + p];
      aT += w * T; aW += w;
      if (sun) {
        const la = g4.latitude[j], lo = 2 * Math.PI * (p % NG) / NG;
        const mu = Math.cos(la) * Math.sin(lo) * sun[0] + Math.sin(la) * sun[1] + Math.cos(la) * Math.cos(lo) * sun[2];
        if (mu > 0) { litT += w * T; litW += w; }
      }
      iceS += w * (1 - s.Land[p]) * s.IceFraction[p]; seaW += w * (1 - s.Land[p]);
    }
    return { T: aT / aW, lit: litW > 0 ? litT / litW : NaN, ice: iceS / seaW };
  }

  // ---------------------------------------------------------------- spin-up (cached, resumable by whole years)
  function spin(key) {
    const file = path.join(tapesDir, `gcm-spin-${key}.gcm4`), meta = file.replace(/\.gcm4$/, '.json');
    let s = null, hist = [], done = 0;
    if (fs.existsSync(file) && fs.existsSync(meta)) {
      const m = JSON.parse(fs.readFileSync(meta, 'utf8'));
      if (m.mapMd5 === mapMd5 && m.seed === WORLD_SEED) { s = GCM.load(fs.readFileSync(file)); hist = m.history; done = m.days; }
    }
    if (!s) s = GCM.create({ T: 21, L: 10, seed: WORLD_SEED >>> 0, land, height: relief });
    // the sky repeats every 28 days: each spin year is played on the year that ends at END_DAY
    const sky = SKIES[key], yearStart = END_DAY[key] - YEAR;
    const ts = Date.now();
    while (done < spinDays) {
      let sumT = 0, sumLit = 0, n = 0, rain = 0;
      for (let h = 0; h < YEAR * 24; h++) {
        const t = yearStart + h / 24;
        GCM.step(s, skyInput(sky, t + 1 / 48));
        let r = 0; for (let p = 0; p < s.K; p++) r += g4.weight[Math.floor(p / NG)] * (s.hourRain[p] + s.hourSnow[p]);
        rain += r / (2 * NG);
        if (h % 6 === 5) { const d = diag(s, key === 'HH' ? sky : null, t + 1 / 24); sumT += d.T; sumLit += d.lit; n++; }
      }
      done += YEAR;
      if (s.maxPieces > 64) throw new Error('gcm: the tracer transport hit its safety cap (maxPieces ' + s.maxPieces + '); reject this run');
      const d = diag(s, key === 'HH' ? sky : null, END_DAY[key]);
      hist.push({ day: done, meanAirT: sumT / n, litAirT: key === 'HH' ? sumLit / n : null, seaIceShare: d.ice, precipMmPerDay: rain / YEAR });
      const last = hist[hist.length - 1];
      log(`  spin ${key} day ${done}: lowest-level air ${(last.meanAirT - 273.15).toFixed(2)} C mean over the year${key === 'HH' ? `, lit side ${(last.litAirT - 273.15).toFixed(2)} C` : ''}; sea ice ${(100 * last.seaIceShare).toFixed(1)}% of the sea; precipitation ${last.precipMmPerDay.toFixed(2)} mm/day; ${((Date.now() - ts) / 1000).toFixed(0)} s`);
      fs.writeFileSync(file, GCM.save(s));
      fs.writeFileSync(meta, JSON.stringify({ about: 'gcm spin-up cache (tools/climate-vectors/gcm-tape.mjs); generated', regime: key, mapMd5, seed: WORLD_SEED, days: done, history: hist }, null, 1) + '\n');
    }
    // the settling measure: the trend of the yearly mean over the last 4 years
    const tail = hist.slice(-4); let trend = NaN;
    if (tail.length >= 2) {
      const xs = tail.map(h => h.day), ys = tail.map(h => key === 'HH' ? h.litAirT : h.meanAirT);
      const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
      let num = 0, den = 0; for (let i = 0; i < xs.length; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
      trend = num / den * 100;
    }
    log(`spun gcm ${key} on the prototype's map from cold for ${done} days (${hist.length} years of 28 days); the last 4 years' trend of the ${key === 'HH' ? 'lit side\'s' : 'global'} mean lowest-level air temperature ${trend.toFixed(3)} K per 100 days`);
    return { s, hist, days: done, trend };
  }

  // ---------------------------------------------------------------- the remap onto the tapes' grid
  const tw = newWorld();
  const G = tw.G, N = tw.N;
  const ovC = [], ovS = [], ovA = [];       // per overlap: target cell, source cell, area (unit sphere)
  {
    const dl4 = 2 * Math.PI / NG;
    for (const b of G.bands) {
      const sb = Math.sin(b.ps), st = Math.sin(b.pn);
      for (let j = 0; j < JG; j++) {
        const lo = Math.max(sb, sinE[j]), hi = Math.min(st, sinE[j + 1]);
        if (hi <= lo) continue;
        const dl = 2 * Math.PI / b.n;
        for (let k = 0; k < b.n; k++) {
          const a0 = k * dl, a1 = (k + 1) * dl;
          for (let i = 0; i < NG; i++) {
            for (const shift of [-2 * Math.PI, 0, 2 * Math.PI]) {
              const s0 = (i - 0.5) * dl4 + shift, s1 = (i + 0.5) * dl4 + shift;
              const o = Math.min(a1, s1) - Math.max(a0, s0);
              if (o > 1e-15) { ovC.push(b.start + k); ovS.push(j * NG + i); ovA.push(o * (hi - lo)); }
            }
          }
        }
      }
    }
  }
  const nOv = ovA.length;
  const wAll = new Float64Array(N), wLand = new Float64Array(N), wSea = new Float64Array(N);
  for (let e = 0; e < nOv; e++) { wAll[ovC[e]] += ovA[e]; wLand[ovC[e]] += ovA[e] * land[ovS[e]]; wSea[ovC[e]] += ovA[e] * (1 - land[ovS[e]]); }
  {
    let worst = 0; for (let c = 0; c < N; c++) worst = Math.max(worst, Math.abs(wAll[c] - G.area[c]) / G.area[c]);
    log(`gcm: remap ${KG} Gaussian cells onto the tapes' ${N} cells: ${nOv} overlaps; each target cell's overlaps sum to its area within ${worst.toExponential(1)}`);
  }
  const src = Array.from({ length: Q.FIELDS.length }, () => new Float64Array(KG));
  const conserve = { rain: 0, snow: 0, cloudWater: 0 };
  function frameFields(s) {
    const f = GCM.fields(s), K = s.K;
    for (let p = 0; p < K; p++) {
      const T = f.Temp[low * K + p], q = f.Q[low * K + p], ps = f.Ps[p];
      const dz = RD * T / G0 * Math.log(1 / sig[low]);                 // the lowest level's height above the ground
      const Tsfc = T + lapse * dz;                                      // surface air, by the lapse rate
      const Tsl = Tsfc + lapse * s.Height[p] - 273.15;                  // reduced to sea level, C
      const e = q * ps / (0.622 + q);                                   // vapour pressure at the ground, the mixing ratio held
      let cw = 0; for (let k = 0; k < Lv; k++) cw += f.Cloud[k * K + p] * ps * g4.ds[k] / G0;   // kg/m2 = mm
      src[Q.F.tempSeaLevel][p] = Tsl; src[Q.F.windEast][p] = f.U[low * K + p]; src[Q.F.windNorth][p] = f.V[low * K + p];
      src[Q.F.humidity][p] = e / Q.satPressure(Tsfc - 273.15);
      src[Q.F.cloudFraction][p] = s.CloudCover[p]; src[Q.F.cloudWater][p] = cw;
      src[Q.F.rain][p] = s.hourRain[p]; src[Q.F.snow][p] = s.hourSnow[p];
      src[Q.F.snowDepth][p] = s.SnowMass[p]; src[Q.F.seaIce][p] = ICE_THICK_PER_COVER * s.IceFraction[p];
      src[Q.F.soilWetness][p] = s.Bucket[p] / BUCKET_CAPACITY; src[Q.F.riverRatio][p] = 1;
    }
    const out = new Float32Array(Q.FIELDS.length * N);
    const acc = new Float64Array(N);
    const landOnly = new Set([Q.F.snowDepth, Q.F.soilWetness]), seaOnly = new Set([Q.F.seaIce]);
    for (let k = 0; k < Q.FIELDS.length; k++) {
      if (k === Q.F.riverRatio) { for (let c = 0; c < N; c++) out[k * N + c] = tw.fL[c] > 0.001 ? 1 : -1; continue; }
      acc.fill(0);
      const S = src[k], L = landOnly.has(k), W = seaOnly.has(k);
      for (let e = 0; e < nOv; e++) { const p = ovS[e]; acc[ovC[e]] += ovA[e] * S[p] * (L ? land[p] : W ? 1 - land[p] : 1); }
      for (let c = 0; c < N; c++) {
        const den = L ? wLand[c] : W ? wSea[c] : wAll[c];
        let v = den > 0 ? acc[c] / den : 0;
        if (L && tw.fL[c] <= 0.001) v = 0;
        if (W && tw.fL[c] >= 0.999) v = 0;
        out[k * N + c] = v;
      }
    }
    // conservation: area means before (model grid) and after (tape grid, as stored in float32)
    for (const name of ['rain', 'snow', 'cloudWater']) {
      const k = Q.F[name]; let a = 0, b = 0, at = 0;
      for (let p = 0; p < K; p++) a += src[k][p] * g4.weight[Math.floor(p / NG)] / (2 * NG);
      for (let c = 0; c < N; c++) { b += out[k * N + c] * G.area[c]; at += G.area[c]; }
      b /= at;
      if (a > 1e-9) conserve[name] = Math.max(conserve[name], Math.abs(b - a) / a);
    }
    return out;
  }

  function record(s, sky, tFirst, hours, skipHours) {
    for (let h = 0; h < skipHours; h++) GCM.step(s, skyInput(sky, tFirst - (skipHours - h) / 24 + 1 / 48));
    const frames = [];
    const push = t => { const sk = C3.skyAt(sky, t, C3.PARAMS); frames.push({ meta: [t, sky.sunT == null ? NaN : sky.sunT, sky.deathT == null ? NaN : sky.deathT, sk.sun[0], sk.sun[1], sk.sun[2], 0, 0], data: frameFields(s) }); };
    push(tFirst);
    for (let h = 0; h < hours; h++) { GCM.step(s, skyInput(sky, tFirst + h / 24 + 1 / 48)); push(tFirst + (h + 1) / 24); }
    if (s.maxPieces > 64) throw new Error('gcm: maxPieces ' + s.maxPieces);
    return frames;
  }

  const tapeWorld = { G, N, fL: tw.fL, zL: tw.zL, zc: tw.zc, seed: WORLD_SEED, p: { lapse } };
  const base = {
    model: 'gcm T21 L10 (gcm/weather.mjs)', terrain: path.relative(repo, ctx.terrainPath), terrainMd5, terrainSeed: ctx.TSEED, terrainRadius: ctx.TRADIUS,
    gcm: {
      runtime: 'tools/climate-vectors/gcm/weather.mjs (copied from the weather consult port4; md5 ' + crypto.createHash('md5').update(fs.readFileSync(new URL('./gcm/weather.mjs', import.meta.url))).digest('hex') + ')',
      map: 'built from the prototype terrain on the 64 x 32 Gaussian grid (land fraction, cell-mean relief with sea as 0); the shipped starts were not used (their map differs)',
      mapMd5, seed: WORLD_SEED, spinDays,
      remap: 'first-order conservative, exact lat-lon rectangle overlaps, onto climate3.js makeGrid (the other tapes\' grid); whole-cell fields by area, snow and soil by land area, sea ice by sea area',
      fieldsFrom: {
        tempSeaLevel: 'the lowest level (sigma 0.96, about 330 m up) brought down to the ground by the lapse rate (surface air, as the other tapes mean it), then to sea level by the same rate',
        windEast: 'lowest level U', windNorth: 'lowest level V',
        humidity: 'the lowest level\'s mixing ratio at the ground\'s pressure, over saturation (Magnus) at the surface air temperature',
        cloudFraction: 'CloudCover', cloudWater: 'column condensate (mm); the model\'s own optical depth is 145 per mm, the query uses 150',
        rain: 'hourRain', snow: 'hourSnow', snowDepth: 'SnowMass (land tile)', seaIce: '0.3 m x IceFraction (the query reads cover as thickness / 0.3 m)',
        soilWetness: 'Bucket / 150 kg/m2 (its capacity)',
        riverRatio: '1 on land: the model has no rivers (runoff is stored, not routed); -1 at sea',
      },
    },
  };

  const want = k => which === 'all' || which === k;
  if (want('held') || want('release')) {
    const hh = spin('HH');
    const settle = { spinDays: hh.days, trendKPer100Days: hh.trend, history: hh.hist };
    if (want('held')) {
      const s = GCM.load(GCM.save(hh.s));
      const frames = record(s, SKIES.HH, END_DAY.HH, 72, 0);
      summary('gcm held (3 days)', tapeWorld, frames);
      writeTape(path.join(tapesDir, 'gcm-held.tape'), 'gcm held', tapeWorld, frames, Object.assign({ regime: 'HH', settling: settle }, base));
    }
    if (want('release')) {
      const s = GCM.load(GCM.save(hh.s));
      const sky = { sunT: RELEASE_NOON, deathT: null };
      const first = RELEASE_NOON - 1.5;
      const frames = record(s, sky, first, Math.round((RELEASE_NOON + 15 - first) * 24), Math.round((first - END_DAY.HH) * 24));
      summary(`gcm release (Sun let go at day ${RELEASE_NOON}; the 1.5 days before)`, tapeWorld, frames.filter(f => f.meta[0] < RELEASE_NOON));
      summary('  gcm release, the 15 days after', tapeWorld, frames.filter(f => f.meta[0] >= RELEASE_NOON));
      writeTape(path.join(tapesDir, 'gcm-release.tape'), 'gcm release', tapeWorld, frames, Object.assign({ regime: 'HH then SH', sunReleaseDay: RELEASE_NOON, settling: settle }, base));
    }
  }
  if (want('turning')) {
    const sy = spin('SY');
    const s = GCM.load(GCM.save(sy.s));
    const frames = record(s, SKIES.SY, END_DAY.SY, 168, 0);
    summary('gcm turning (7 days)', tapeWorld, frames);
    writeTape(path.join(tapesDir, 'gcm-turning.tape'), 'gcm turning', tapeWorld, frames, Object.assign({ regime: 'SY', settling: { spinDays: sy.days, trendKPer100Days: sy.trend, history: sy.hist } }, base));
  }
  log(`gcm: remap conservation, largest relative change of the area mean over all frames: rain ${conserve.rain.toExponential(2)}, snow ${conserve.snow.toExponential(2)}, cloud water ${conserve.cloudWater.toExponential(2)}`);
  log(`gcm done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
