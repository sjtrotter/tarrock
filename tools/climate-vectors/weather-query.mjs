// The local weather from a recorded tape: the reference implementation of Tarrock.Weather's
// WeatherQuery (unity/Assets/_Project/Scripts/Weather/), written once here and ported operation
// for operation, so tape.mjs can write golden answers the C# must match (the sky's pattern).
// technical.md §The world in layers, layer 3: (place, instant) -> what is felt and seen there,
// a pure function of the tape, the place, the instant and the world seed. Not canon.
//
// A tape (tape.mjs) holds, per cell of the model's reduced lat-lon grid and per game hour, the
// fields in FIELDS. This module reads it and answers:
//   at(tape, place, t, opts)     everything, the ground's state included (wetness looks back 48 h)
//   sample(tape, place, t, opts) everything but the ground's water (what a cloud map needs)
//   mean(tape, place, t, opts)   the cells' own values blended, no sub-cell shape (the far sky)
// place = {up:[x,y,z] (unit, ground frame), height (m above sea level, the ground there; < 0 sea
//          bed), water (bool), hollow (m the ground lies below its surroundings), roughness (m)}
// opts  = {seed (world seed), radius (walked radius, m)}
//
// The construction, in order:
//  1. Blend: the model's own bilinear weights on the reduced grid (climate3.js interpCells): two
//     nearest bands, two nearest cells in each. Continuous across every cell edge. Land-only
//     fields (snow, soil, river) are blended over land weight only, sea ice over sea weight.
//  2. Time: linear between the two bracketing hourly frames (clamped to the tape's ends).
//  3. The place: temperature by the lapse rate from the sea-level temperature; humidity with the
//     column's vapour held (q constant) at the place's temperature; rain and snow split by the
//     place's own temperature (the model's ramp, all rain above +1 C, all snow below -1 C), so
//     the freezing level decides the phase at that height.
//  4. Sub-cell shape (canon's layer 3: seeded, the totals the model's): a Gaussian random field
//     g (mean 0, variance 1) of WAVES plane waves, keyed on the seed, carried by the place's
//     wind, made of two layers each living LAYER_PERIOD clock seconds and cross-faded with
//     sin weights whose squares sum to 1 (so g stays unit-variance at every instant). Cloud is
//     the excursion set Phi((g - theta)/EDGE) with theta chosen in closed form so its expectation
//     is the cell's cloud fraction; rain is R * max(0, g - theta_r) / E+(theta_r), whose
//     expectation is the cell's rate exactly (E+ is closed form). The cloud's optical depth is
//     150 x the cloud water (mm), shared over the cloudy part.
//  5. Derived: dew point (Magnus), cloud base (125 m per degree of spread), fog (near-saturated
//     air in light wind, likelier in hollows and over water), visibility (Koschmieder from haze,
//     rain, snow and fog extinction), gusts (turbulence 1/ln(10 m/z0), peak factor 3), the
//     ground's surface water (rain and melt in, evaporation and soaking away out, its drying time
//     set by temperature, wind and humidity, integrated over the last 48 h in 20-minute steps),
//     wetness and puddles from it, lying snow refined by the place's temperature, and the kind.
'use strict';

export const FIELDS = ['tempSeaLevel', 'windEast', 'windNorth', 'humidity', 'cloudFraction', 'cloudWater',
  'rain', 'snow', 'snowDepth', 'seaIce', 'soilWetness', 'riverRatio'];
export const UNITS = ['degC (surface air, reduced to sea level: at height h it is this - lapse*h)', 'm/s', 'm/s',
  '1 (column relative humidity, the model\'s; may exceed 1)', '1', 'mm (column cloud water)',
  'mm/h (over the hour ending at the frame)', 'mm/h water equivalent (same hour)', 'mm water equivalent (land)',
  'm (sea ice thickness, sea)', '1 (soil water / capacity, land)', '1 (river discharge / settled mean; -1 none)'];
// Tape version 2 appends the sea's fields after the twelve above (unchanged in meaning): climate5-tape.mjs.
export const FIELDS_V2 = FIELDS.concat(['seaSurfaceTemp', 'seaIceFraction', 'seaIceThickness', 'currentEast', 'currentNorth', 'riverDischarge']);
export const UNITS_V2 = UNITS.concat(['degC (sea surface water; NaN where the cell has no sea)', '1 (sea-ice cover of the cell\'s sea)',
  'm (sea-ice thickness, the model\'s metres)', 'm/s (surface ocean current, east; 0 on land)', 'm/s (surface ocean current, north; 0 on land)', 'm3/s (river discharge out of the cell)']);
export const F = Object.fromEntries(FIELDS_V2.map((n, i) => [n, i]));

export const CLOCK_SECONDS_PER_DAY = 1440;   // GameClock: a game hour is 60 clock (real) seconds
export const LAYER_PERIOD = 60;              // clock seconds a shaping layer lives
export const WAVES = 16;
export const LAMBDA_MIN = 300, LAMBDA_MAX = 2400;   // walked metres
export const EDGE = 0.3;                     // the cloud's edge softness, in g's standard deviations
export const TAU_PER_MM = 150;               // optical depth per mm of cloud water (r_e 10 um)
export const TAU_MAX = 150;
export const WET_STEP_DAYS = 1 / 72;         // 20 game minutes
export const WET_STEPS = 144;                // 48 game hours
export const SALT = 7001;
export const PUDDLE_MAX = 0.35;               // the share of trodden ground in its hollows' puddles at 5 mm of standing water
export const LWC = 0.3;                      // g/m3: a cumulus's liquid water content (the cloud's depth)

const TAU = 2 * Math.PI;

// ---------------------------------------------------------------- hashing (climate3.js, exact integer maths)
function fmix(h) { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; }
function hashU(seed, a, b, c) { let h = fmix((seed >>> 0) ^ 0x9e3779b9); h = fmix((h + 0x7f4a7c15) ^ (a | 0)); h = fmix((h + 0x165667b1) ^ (b | 0)); h = fmix((h + 0x27d4eb2f) ^ (c | 0)); return h; }
export function uni(seed, a, b, c) { return (hashU(seed, a, b, c) + 0.5) / 4294967296; }

// ---------------------------------------------------------------- small maths
export function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
export function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
// erfc: Numerical Recipes' erfcc (fractional error under 1.2e-7 everywhere)
export function erfc(x) {
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807
    + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
export function phi(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(TAU); }
export function Phi(x) { return 0.5 * erfc(-x / Math.SQRT2); }
// Acklam's inverse normal (relative error under 1.2e-9)
export function PhiInv(p) {
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  const lo = 0.02425, hi = 1 - lo;
  if (p < lo) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > hi) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
// E[max(0, g - theta)] for g ~ N(0,1)
export function excess(theta) { return phi(theta) - theta * 0.5 * erfc(theta / Math.SQRT2); }
export function satPressure(T) { return 611.2 * Math.exp(17.67 * T / (T + 243.5)); }

// ---------------------------------------------------------------- the grid's blend (climate3.js interpCells)
export function blendWeights(tape, lat, lon, out) {
  const M = tape.M, dphi = Math.PI / M;
  let L = lon % TAU; if (L < 0) L += TAU;
  const fi = (lat + Math.PI / 2) / dphi - 0.5;
  let i0 = Math.floor(fi), wy = fi - i0, i1 = i0 + 1;
  if (i0 < 0) { i0 = 0; i1 = 0; wy = 0; } else if (i1 > M - 1) { i0 = M - 1; i1 = M - 1; wy = 0; }
  const bi = [i0, i1], bw = [1 - wy, wy];
  for (let h = 0; h < 2; h++) {
    const n = tape.bandCount[bi[h]], start = tape.bandStart[bi[h]];
    const fj = L / (TAU / n) - 0.5;
    let j0 = Math.floor(fj); const wx = fj - j0; j0 = ((j0 % n) + n) % n; const j1 = (j0 + 1) % n;
    out.c[2 * h] = start + j0; out.w[2 * h] = bw[h] * (1 - wx);
    out.c[2 * h + 1] = start + j1; out.w[2 * h + 1] = bw[h] * wx;
  }
  return out;
}

// The bracketing frames and the weight of the later one.
export function frameAt(tape, t) {
  const n = tape.frames;
  if (n === 1) return { i0: 0, i1: 0, a: 0 };
  let f = (t - tape.t0) / tape.dtDays;
  if (!(f > 0)) f = 0;
  if (f > n - 1) f = n - 1;
  let i0 = Math.floor(f); if (i0 > n - 2) i0 = n - 2;
  return { i0, i1: i0 + 1, a: f - i0 };
}

// The cells' values at a place and instant (steps 1 and 2).
export function blend(tape, place, t) {
  const up = place.up, lat = Math.asin(clamp(up[1], -1, 1)), lon = Math.atan2(up[0], up[2]);
  const bw = blendWeights(tape, lat, lon, { c: [0, 0, 0, 0], w: [0, 0, 0, 0] });
  const fr = frameAt(tape, t);
  const N = tape.N, A = tape.frame(fr.i0), B = tape.frame(fr.i1), a = fr.a;
  const v = new Float64Array(FIELDS.length);
  let zc = 0, zl = 0, landW = 0, seaW = 0, snow = 0, snowA = 0, snowB = 0, soil = 0, ice = 0, rivW = 0, riv = 0;
  for (let q = 0; q < 4; q++) {
    const c = bw.c[q], g = bw.w[q];
    if (g === 0) continue;
    for (const k of [F.tempSeaLevel, F.windEast, F.windNorth, F.humidity, F.cloudFraction, F.cloudWater, F.rain, F.snow]) {
      const x0 = A[k * N + c], x1 = B[k * N + c];
      v[k] += g * (x0 + (x1 - x0) * a);
    }
    zc += g * tape.cellHeight[c];
    const gl = g * tape.landFraction[c], gs = g - gl;
    landW += gl; seaW += gs; zl += gl * tape.landHeight[c];
    const s0 = A[F.snowDepth * N + c], s1 = B[F.snowDepth * N + c];
    snow += gl * (s0 + (s1 - s0) * a); snowA += gl * s0; snowB += gl * s1;
    soil += gl * (A[F.soilWetness * N + c] + (B[F.soilWetness * N + c] - A[F.soilWetness * N + c]) * a);
    ice += gs * (A[F.seaIce * N + c] + (B[F.seaIce * N + c] - A[F.seaIce * N + c]) * a);
    const r0 = A[F.riverRatio * N + c], r1 = B[F.riverRatio * N + c];
    if (gl > 0 && r0 >= 0 && r1 >= 0) { rivW += gl; riv += gl * (r0 + (r1 - r0) * a); }
  }
  if (landW > 0) { snow /= landW; snowA /= landW; snowB /= landW; soil /= landW; zl /= landW; }
  if (seaW > 0) ice /= seaW;
  v[F.snowDepth] = snow; v[F.soilWetness] = soil; v[F.seaIce] = ice; v[F.riverRatio] = rivW > 0 ? riv / rivW : -1;
  return { v, zc, zl, lat, lon, melt: Math.max(0, snowA - snowB) / (tape.dtDays * 24) };
}

// ---------------------------------------------------------------- the seeded field g (step 4)
const waveCache = new Map();
function wavesFor(seed, layer) {
  const key = seed + ':' + layer;
  let w = waveCache.get(key);
  if (w) return w;
  w = new Float64Array(WAVES * 4);
  const ratio = LAMBDA_MAX / LAMBDA_MIN;
  for (let i = 0; i < WAVES; i++) {
    const z = 2 * uni(seed, SALT, layer, 8 * i) - 1, az = TAU * uni(seed, SALT, layer, 8 * i + 1);
    const lambda = LAMBDA_MIN * Math.pow(ratio, uni(seed, SALT, layer, 8 * i + 2));
    const s = Math.sqrt(Math.max(0, 1 - z * z)), k = TAU / lambda;
    w[4 * i] = k * s * Math.cos(az); w[4 * i + 1] = k * s * Math.sin(az); w[4 * i + 2] = k * z;
    w[4 * i + 3] = TAU * uni(seed, SALT, layer, 8 * i + 3);
  }
  if (waveCache.size > 64) waveCache.clear();
  waveCache.set(key, w);
  return w;
}
// g at walked position p (m) carried by wind u3 (m/s, tangent) at clock second ts
export function field(seed, p, u3, ts) {
  let g = 0;
  const amp = Math.sqrt(2 / WAVES);
  for (let k = 0; k < 2; k++) {
    const x = ts / LAYER_PERIOD + 0.5 * k, j = Math.floor(x), s = x - j;
    const wk = Math.sin(Math.PI * s), age = s * LAYER_PERIOD;
    const px = p[0] - u3[0] * age, py = p[1] - u3[1] * age, pz = p[2] - u3[2] * age;
    const w = wavesFor(seed, 2 * j + k);
    let sum = 0;
    for (let i = 0; i < WAVES; i++) sum += Math.cos(w[4 * i] * px + w[4 * i + 1] * py + w[4 * i + 2] * pz + w[4 * i + 3]);
    g += wk * amp * sum;
  }
  return g;
}

export function cloudThreshold(mean) { return -Math.sqrt(1 + EDGE * EDGE) * PhiInv(mean); }
export function rainArea(cloud, rate) { return clamp(cloud * (0.25 + 0.75 * (1 - Math.exp(-rate / 3))), 0.02, 0.995); }

// ---------------------------------------------------------------- the answer
function airAt(tape, place, t, opts, shaped) {
  const lapse = tape.lapse, R = opts.radius;
  const b = blend(tape, place, t), v = b.v;
  const h = Math.max(0, place.height);
  const T = v[F.tempSeaLevel] - lapse * h;
  const Tref = v[F.tempSeaLevel] - lapse * b.zc;
  const RHc = clamp(v[F.humidity], 0, 1);
  const RH = Math.min(1, RHc * satPressure(Tref) / satPressure(T));
  const ue = v[F.windEast], un = v[F.windNorth], U = Math.sqrt(ue * ue + un * un);
  const sl = Math.sin(b.lat), cl = Math.cos(b.lat), so = Math.sin(b.lon), co = Math.cos(b.lon);
  const u3 = [ue * co - un * sl * so, un * cl, -ue * so - un * sl * co];
  const cbar = clamp(v[F.cloudFraction], 0, 1), cw = Math.max(0, v[F.cloudWater]);
  const Rbar = Math.max(0, v[F.rain]) + Math.max(0, v[F.snow]);
  let g = 0, cover = cbar, tau = Math.min(TAU_MAX, TAU_PER_MM * cw), rate = Rbar;
  if (shaped) {
    const ts = t * CLOCK_SECONDS_PER_DAY;
    const p = [place.up[0] * R, place.up[1] * R, place.up[2] * R];
    g = field(opts.seed, p, u3, ts);
    cover = cbar <= 1e-6 ? 0 : (cbar >= 1 - 1e-6 ? 1 : Phi((g - cloudThreshold(cbar)) / EDGE));
    tau = Math.min(TAU_MAX, TAU_PER_MM * cw / Math.max(cbar, 0.02)) * cover;
    if (Rbar > 0) { const th = PhiInv(1 - rainArea(cbar, Rbar)); rate = Rbar * Math.max(0, g - th) / excess(th); } else rate = 0;
  }
  const sf = clamp((1 - T) / 2, 0, 1);
  const rain = rate * (1 - sf), snow = rate * sf;
  // dew point, cloud base
  const gam = Math.log(Math.max(RH, 1e-4)) + 17.67 * T / (243.5 + T);
  const Td = 243.5 * gam / (17.67 - gam);
  const base = Math.max(0, 125 * (T - Td));
  // fog
  const boost = 0.6 * clamp(place.hollow / 40, 0, 1) + (place.water ? 0.4 : 0);
  const rhf = 0.98 - 0.03 * boost;
  const fog0 = smoothstep(rhf - 0.04, rhf + 0.01, RH) * smoothstep(6, 2, U);
  const fog = shaped ? clamp(fog0 * (0.5 + Phi(-g)), 0, 1) : fog0;
  // visibility
  const beta = 3.912 / 30000 * Math.sqrt(0.5 / Math.max(1 - RH, 0.02)) + 2.5e-4 * Math.pow(rain, 0.63)
    + 1.3e-3 * Math.pow(snow, 0.7) + 3.912 / 150 * fog;
  // gusts
  const turb = 1 / Math.log(10 / Math.max(place.roughness, 2e-4));
  // lying snow: the cells' depth at their mean land height, thinned where the place is warmer than that and above freezing
  const TL = v[F.tempSeaLevel] - lapse * b.zl;
  const snowDepth = v[F.snowDepth] * Math.exp(-Math.max(0, T - Math.max(TL, 0)) / 1.5);
  // the cloud's depth: its in-cloud water path over a cumulus liquid water content of 0.3 g/m3, 150 m
  // to 3 km, and half as deep again where the cells rain hard (5 mm/h and more)
  const depth = clamp(1000 * cw / Math.max(cbar, 0.02) / LWC, 150, 3000) * (1 + 0.5 * Math.min(1, Rbar / 5));
  const cloudBase = (fog > 0.5 ? 0 : base) + h;
  return {
    temperature: T, freezingLevel: v[F.tempSeaLevel] / lapse, humidity: RH, dewPoint: Td,
    windEast: ue, windNorth: un, windSpeed: U, gust: U * (1 + 3 * turb), turbulence: turb,
    skyCover: cbar, cloudCover: cover, opticalDepth: tau, cloudWater: cw, cloudBase, cloudTop: cloudBase + depth,
    rainRate: rain, snowRate: snow, snowFraction: sf, fog, visibility: 3.912 / beta,
    snowDepth, snowCover: 1 - Math.exp(-snowDepth / 10), seaIce: Math.min(1, v[F.seaIce] / 0.3), soilWetness: v[F.soilWetness],
    riverRatio: v[F.riverRatio], field: g, melt: b.melt,
  };
}
export function kindOf(a) {
  const total = a.rainRate + a.snowRate;
  if (total >= 0.1 && a.snowFraction >= 0.5) return a.snowRate >= 1.0 && a.windSpeed >= 9 ? 'blizzard' : 'snow';
  if (total >= 0.1) return total >= 4 ? 'heavy rain' : 'rain';
  if (a.visibility < 1000) return 'fog';
  return a.skyCover >= 0.5 ? 'cloud' : 'clear';
}

// The ground's surface water (mm) at the place at t: the last 48 h of rain and melt, in 20-minute steps.
export function groundWater(tape, place, t, opts) {
  const kEnd = Math.floor(t / WET_STEP_DAYS), k0 = kEnd - WET_STEPS;
  let S = 0;
  for (let k = k0; k <= kEnd; k++) {
    const ta = k * WET_STEP_DAYS, tb = k === kEnd ? t : (k + 1) * WET_STEP_DAYS;
    const hours = (tb - ta) * 24;
    if (!(hours > 0)) continue;
    const a = airAt(tape, place, 0.5 * (ta + tb), opts, true);
    S = stepWater(S, a, hours);
  }
  return S;
}
export function stepWater(S, a, hours) {
  const frozen = a.temperature < 0;
  const evap = 0.25 * (1 - a.humidity) * (1 + 0.5 * a.windSpeed) * satPressure(a.temperature) / satPressure(15) * (frozen ? 0.1 : 1);
  const rate = 1 / 12 + evap;                   // per hour: soaking away over 12 h, evaporating a 1 mm film at evap mm/h
  const input = a.rainRate + (a.temperature > 0 ? a.melt : 0);
  const Sinf = input / rate;
  S = Sinf + (S - Sinf) * Math.exp(-hours * rate);
  return Math.min(S, 5);
}

export function sample(tape, place, t, opts) { const a = airAt(tape, place, t, opts, true); a.kind = kindOf(a); return a; }
export function mean(tape, place, t, opts) { const a = airAt(tape, place, t, opts, false); a.kind = kindOf(a); return a; }
export function at(tape, place, t, opts) {
  const a = sample(tape, place, t, opts);
  const S = groundWater(tape, place, t, opts);
  a.groundWater = S; a.wetness = 1 - Math.exp(-S / 0.4); a.puddles = PUDDLE_MAX * smoothstep(1, 5, S);
  return a;
}

// ---------------------------------------------------------------- the sea at a place (version-2 tapes)
// ocean(tape, place, t): the surface current (east, north, m/s), the sea surface temperature (C) and the sea-ice
// cover (0..1) at the place and instant: the grid's bilinear weights (as blend), each cell weighted by its sea
// share (1 - land fraction), the two bracketing frames linear in time; the temperature over the cells that have
// sea only. A version-1 tape has no currents or sea temperature: current 0, temperature NaN, the ice cover from
// its thickness (min(1, h / 0.3), as the weather's seaIce). known: whether the tape carries the sea's fields;
// sea: the summed sea weight (0: no sea under any of the four cells).
export function ocean(tape, place, t) {
  const up = place.up, lat = Math.asin(clamp(up[1], -1, 1)), lon = Math.atan2(up[0], up[2]);
  const bw = blendWeights(tape, lat, lon, { c: [0, 0, 0, 0], w: [0, 0, 0, 0] });
  const fr = frameAt(tape, t);
  const N = tape.N, A = tape.frame(fr.i0), B = tape.frame(fr.i1), a = fr.a;
  const known = tape.F >= FIELDS_V2.length;
  const lerp = (k, c) => A[k * N + c] + (B[k * N + c] - A[k * N + c]) * a;
  let sw = 0, ue = 0, un = 0, ice = 0, tw = 0, T = 0;
  for (let q = 0; q < 4; q++) {
    const c = bw.c[q], g = bw.w[q] * (1 - tape.landFraction[c]);
    if (!(g > 0)) continue;
    sw += g;
    if (known) {
      ue += g * lerp(F.currentEast, c); un += g * lerp(F.currentNorth, c); ice += g * lerp(F.seaIceFraction, c);
      const s0 = A[F.seaSurfaceTemp * N + c], s1 = B[F.seaSurfaceTemp * N + c];
      if (Number.isFinite(s0) && Number.isFinite(s1)) { T += g * (s0 + (s1 - s0) * a); tw += g; }
    } else {
      ice += g * Math.min(1, lerp(F.seaIce, c) / 0.3);
    }
  }
  if (sw > 0) { ue /= sw; un /= sw; ice /= sw; }
  return { known, sea: sw, currentEast: ue, currentNorth: un, seaTemperature: tw > 0 ? T / tw : NaN, iceFraction: ice };
}

// ---------------------------------------------------------------- reading a tape (tape.mjs writes it)
export function readTape(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const magic = String.fromCharCode(...buf.subarray(0, 8));
  if (magic !== 'TRKTAPE1') throw new Error('not a tape: ' + magic);
  const M = dv.getInt32(12, true), N = dv.getInt32(16, true), Fn = dv.getInt32(20, true), frames = dv.getInt32(24, true);
  const dtDays = dv.getFloat64(32, true), lapse = dv.getFloat64(40, true), t0 = dv.getFloat64(48, true);
  let o = 256;
  const i32 = n => { const a = new Int32Array(n); for (let i = 0; i < n; i++) { a[i] = dv.getInt32(o, true); o += 4; } return a; };
  const f64 = n => { const a = new Float64Array(n); for (let i = 0; i < n; i++) { a[i] = dv.getFloat64(o, true); o += 8; } return a; };
  const bandCount = i32(M), bandStart = i32(M);
  const lat = f64(N), lon = f64(N), area = f64(N), landFraction = f64(N), landHeight = f64(N), cellHeight = f64(N);
  const nbOff = i32(N + 1), nb = i32(nbOff[N]);
  o = (o + 7) & ~7;
  const frameBytes = 64 + 4 * Fn * N, first = o;
  const meta = [];
  for (let k = 0; k < frames; k++) { const b = first + k * frameBytes; meta.push({ t: dv.getFloat64(b, true), sunT: dv.getFloat64(b + 8, true), deathT: dv.getFloat64(b + 16, true), sun: [dv.getFloat64(b + 24, true), dv.getFloat64(b + 32, true), dv.getFloat64(b + 40, true)] }); }
  const cache = new Map();
  const frame = k => { let f = cache.get(k); if (f) return f; const b = first + k * frameBytes + 64; f = new Float32Array(Fn * N); for (let i = 0; i < Fn * N; i++) f[i] = dv.getFloat32(b + 4 * i, true); if (cache.size > 8) cache.clear(); cache.set(k, f); return f; };
  return { M, N, F: Fn, frames, dtDays, lapse, t0, bandCount, bandStart, lat, lon, area, landFraction, landHeight, cellHeight, nbOff, nb, meta, frame };
}
