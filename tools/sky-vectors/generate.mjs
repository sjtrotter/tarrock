// Golden test vectors for the sky query (docs/design/technical.md §The sky and the world
// underneath, "Golden test vectors"). Runs the fixed reference implementation and writes
// unity/Assets/_Project/Tests/EditMode/Fixtures/sky-vectors.json, which each engine's port
// must match within the stated tolerance.
//
// Usage (repo root, node 22, no installs, no network):
//   node tools/sky-vectors/generate.mjs
//
// Where each value comes from:
//  - The sun, the season and the orbit: climate2.js (skyAt, seasonAt), loaded unmodified.
//  - The spin angle, the bound moon's direction, the moon's phase (moonPhase) and the sun's
//    tide (tideSeries, with the page's moon amplitude set to nil): the globe test page's own
//    source, globe-v2.html lines 211-213 (dirv, sstep), 317-337 (the moon) and 366-408 (the
//    tides). Those lines are cut out of the page at generation time and run as written
//    against a minimal stand-in for the four THREE.js r128 methods they call (Vector3,
//    Quaternion.setFromAxisAngle, applyQuaternion, applyAxisAngle). Nothing in the
//    reference files is edited.
//  - The moon the physics gives (docs/design/world.md §Time, "The moon"; technical.md §Time,
//    "The sky port"): its distances, the free moon's elliptical orbit and its slow turning
//    under the sun's pull, and its inverse-cube tide. The page's free moon is a circle 2.6
//    radii out on an eight-day month, which gravity does not allow, so it is not used: the
//    moon is written below in plain JS from the ruled formulas (Kepler's laws from the
//    world's surface-orbit period, classical orbital elements about the ecliptic, first-order
//    secular rates), not from the C# port, so the fixture is an independent check of it.
//  - "Derived" columns are not computed by the reference: they are geometry on the
//    reference's own vectors (altitude, azimuth, the moon seen from the place) and the
//    physical sky's rules (docs/design/technical.md §Time, "The sky port"; world.md §Time,
//    "The sun"): the band from the sun's disc and the air's bending, the world's shadow on
//    the moon as a cone (the reference's moonShadow, a cylinder, is no longer used), the
//    eclipse at the place as the overlap of the two discs, and the moon's distance. Those
//    rules are written below in plain JS from the formulas in technical.md, not from the
//    C# port.
import {createRequire} from 'module';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const conceptsRel = 'docs/reviews/2026-11-20-canon-council/concepts';
const concepts = path.join(repo, conceptsRel);
const outFile = path.join(repo, 'unity/Assets/_Project/Tests/EditMode/Fixtures/sky-vectors.json');

const require = createRequire(import.meta.url);
const CL = require(path.join(concepts, 'climate2.js'));

// ------------------------------------------------------------------ THREE.js r128 stand-in
// Only what the extracted page source calls, written to r128's own arithmetic.
class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  setFromAxisAngle(axis, angle) {
    const halfAngle = angle / 2, s = Math.sin(halfAngle);
    this.x = axis.x * s; this.y = axis.y * s; this.z = axis.z * s; this.w = Math.cos(halfAngle);
    return this;
  }
}
const _q = new Quaternion();
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  length() { return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z); }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  divideScalar(s) { return this.multiplyScalar(1 / s); }
  normalize() { return this.divideScalar(this.length() || 1); }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
  crossVectors(a, b) {
    const ax = a.x, ay = a.y, az = a.z, bx = b.x, by = b.y, bz = b.z;
    this.x = ay * bz - az * by; this.y = az * bx - ax * bz; this.z = ax * by - ay * bx;
    return this;
  }
  applyQuaternion(q) {
    const x = this.x, y = this.y, z = this.z, qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    const ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
    this.x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
    this.y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
    this.z = iz * qw + iw * -qz + ix * -qy - iy * -qx;
    return this;
  }
  applyAxisAngle(axis, angle) { return this.applyQuaternion(_q.setFromAxisAngle(axis, angle)); }
}
const THREE = {Vector3, Quaternion};

// ------------------------------------------------------------------ the page's own source
const html = fs.readFileSync(path.join(concepts, 'globe-v2.html'), 'utf8');
function cut(start, end) {
  const i = html.indexOf(start);
  if (i < 0) throw new Error('globe-v2.html: marker not found: ' + start);
  const j = end ? html.indexOf(end, i) : html.indexOf('\n', i);
  if (j < 0) throw new Error('globe-v2.html: end marker not found: ' + end);
  return html.slice(i, j) + '\n';
}
const pageSource =
  cut('function dirv(') + cut('function sstep(') +
  cut('const MOON=', 'function moonState(') +
  cut('const TIDE=', 'function tideTurns(');
// The page's line 197 reads `const CL=window.TarrockClimate2, D2R=Math.PI/180, R2D=180/Math.PI,
// TAU=Math.PI*2;` CL is passed in; the three constants are restated with the same expressions.
const page = new Function('THREE', 'CL', 'performance', `'use strict';
const D2R=Math.PI/180, R2D=180/Math.PI, TAU=Math.PI*2;
let W=null, pendingSun=null;
${pageSource}
return {
  setSky(sky, mt){ W={s:{sky}}; moonT=mt; moonOrb=null; },
  moonAt, moonPhase, spinAngle, tideSeries, PHASES, MOON, TIDE, dirv };`)(THREE, CL, performance);

// ------------------------------------------------------------------ the cases
const D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2;
const P = CL.PARAMS;
const MOON = page.MOON, TIDE = page.TIDE;

// ------------------------------------------------------------------ the physical sky
// The sun is an amber dwarf (world.md §Time, The sun; technical.md §Time, The sky port): its
// disc is 1.449 degrees wide, it is 2,986 world radii out, and the air bends light 34
// arcminutes at the horizon.
const SUN_ANGULAR_RADIUS = 0.7246 * D2R;
const SUN_DISTANCE = 2986;
const HORIZON_REFRACTION = 34 / 60 * D2R;
// Day while any of the disc shows above the horizon, lifted by the air; night from 18 down.
const DAY_MIN_ALT = -(SUN_ANGULAR_RADIUS + HORIZON_REFRACTION), NIGHT_MAX_ALT = -18 * D2R;
// The world's full shadow: the cone tangent to the sun and the world. The sun's radius in
// world radii, the cone's half-angle (sine = (Rs - 1) / D), and its tip behind the centre.
const SUN_RADIUS = SUN_DISTANCE * Math.sin(SUN_ANGULAR_RADIUS);
const UMBRA_SIN = (SUN_RADIUS - 1) / SUN_DISTANCE;
const UMBRA_TAN = UMBRA_SIN / Math.sqrt(1 - UMBRA_SIN * UMBRA_SIN);
const UMBRA_TIP = 1 / UMBRA_SIN;

// ------------------------------------------------------------------ the physical moon
// The world's gravity enters as one number: the period of a circular orbit skimming its
// surface, 0.058574 days (84.35 minutes, the Earth's density). Kepler's third law then gives
// every orbit in world radii and days: radius r goes round in SURFACE_ORBIT_DAYS * r^1.5.
const SURFACE_ORBIT_DAYS = 0.058574;
// The moon's radius: the smallest figure, to two decimals, for which its first eclipse of the
// held sun is total at the Noonlands' heart while the bound moon stays more than half inside
// the world's shadow all year (SkyDefinition.Prototype).
const MOON_RADIUS = 0.29, MOON_MONTH = 2.5, BOUND_OFFSET = 0;
const DAY_DAYS = 1, YEAR_DAYS = CL.YEAR_DAYS, TILT = P.tilt;
const radiusForPeriod = days => Math.pow(days / SURFACE_ORBIT_DAYS, 2 / 3);
// Bound: it hangs at the synchronous distance of the world turning with both the Sun and
// Death let go, the world's turn among the stars being 1 / (1/day + 1/year).
const SIDEREAL_TURN = 1 / (1 / DAY_DAYS + 1 / YEAR_DAYS);
const BOUND_DIST = radiusForPeriod(SIDEREAL_TURN);
// Free: an ellipse of the month's period whose nearest point is the bound distance.
const SEMI_MAJOR = radiusForPeriod(MOON_MONTH);
const ECC = 1 - BOUND_DIST / SEMI_MAJOR;
const FAR_DIST = SEMI_MAJOR * (1 + ECC);
const MEAN_MOTION = TAU / MOON_MONTH;
// The sun's pull turns the orbit (first-order secular theory, about the ecliptic's pole):
// the node backwards, the perigee's longitude forwards.
const YEAR_MOTION = TAU / YEAR_DAYS;
const SECULAR = 0.75 * YEAR_MOTION * YEAR_MOTION / MEAN_MOTION;
const NODE_RATE = -SECULAR * (1 + 1.5 * ECC * ECC) / Math.sqrt(1 - ECC * ECC) * Math.cos(TILT);
const PERIGEE_RATE = SECULAR * Math.sqrt(1 - ECC * ECC);
// How far the sun lets a moon stay: the world's Hill radius, its mass over the sun's from
// Kepler's law for both orbits.
const MASS_RATIO = Math.pow(YEAR_DAYS / SURFACE_ORBIT_DAYS, 2) / Math.pow(SUN_DISTANCE, 3);
const HILL_RADIUS = SUN_DISTANCE * Math.cbrt(MASS_RATIO / 3);
if (!(BOUND_DIST > 2.9 && FAR_DIST < 0.4895 * HILL_RADIUS && MOON_RADIUS < BOUND_DIST - 1)) throw new Error('the moon breaks the physics');

// Kepler's equation E - e sin E = M: M into [-pi, pi), start at M + e sin M, six Newton steps.
function eccentricAnomaly(M, e) {
  const m = M - TAU * Math.floor(M / TAU + 0.5);
  let x = m + e * Math.sin(m);
  for (let k = 0; k < 6; k++) x -= (x - e * Math.sin(x) - m) / (1 - e * Math.cos(x));
  return x;
}
// The ecliptic's axes in the inertial (equatorial) frame: the spring equinox, where the held
// sun stands (+Z), the sun a quarter year on, and the ecliptic's pole.
const ECL_X = new Vector3(0, 0, 1), ECL_Y = new Vector3(Math.cos(TILT), Math.sin(TILT), 0), ECL_Z = new Vector3(-Math.sin(TILT), Math.cos(TILT), 0);
const Y_AXIS = new Vector3(0, 1, 0);
const toEcl = v => [v.dot(ECL_X), v.dot(ECL_Y), v.dot(ECL_Z)];
// The free moon's orbital elements at its release: the plane is the world's equator (pole +Y)
// as it stands then, the perigee where the bound moon hangs then, carried among the stars by
// the ground's turn at that instant.
function moonElements(st) {
  const sk0 = CL.skyAt(sky(st), st.moon);
  page.setSky(sky(st), null);
  const bound = page.moonAt(st.moon, sk0, new Vector3());
  const perigee = toEcl(bound.applyAxisAngle(Y_AXIS, page.spinAngle(sk0)));
  const h = toEcl(Y_AXIS);
  const inc = Math.acos(h[2]), node = Math.atan2(h[0], -h[1]);
  const nodeDir = [Math.cos(node), Math.sin(node), 0];
  const across = [-Math.sin(node) * Math.cos(inc), Math.cos(node) * Math.cos(inc), Math.sin(inc)];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return {inc, node, argPerigee: Math.atan2(dot3(perigee, across), dot3(perigee, nodeDir))};
}
// The free moon's centre in the inertial frame at day t (world radii): Kepler's ellipse placed
// by node, inclination and argument of perigee, the node and the perigee turning from the
// release on. Any t (it runs backwards too).
function moonInertial(st, el, t) {
  const d = t - st.moon;
  const E = eccentricAnomaly(MEAN_MOTION * d, ECC);
  const trueAnomaly = 2 * Math.atan2(Math.sqrt(1 + ECC) * Math.sin(E / 2), Math.sqrt(1 - ECC) * Math.cos(E / 2));
  const r = SEMI_MAJOR * (1 - ECC * Math.cos(E));
  const node = el.node + NODE_RATE * d;
  const u = el.argPerigee + (PERIGEE_RATE - NODE_RATE) * d + trueAnomaly;
  const ci = Math.cos(el.inc), si = Math.sin(el.inc);
  const x = r * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * ci);
  const y = r * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * ci);
  const z = r * Math.sin(u) * si;
  return new Vector3().addScaledVector(ECL_X, x).addScaledVector(ECL_Y, y).addScaledVector(ECL_Z, z);
}
// The moon's centre in the ground frame at day t (world radii): bound over the Mirrormarsh
// (the page's own direction) at the bound distance, or free on its orbit, turned into the
// ground by the spin at t.
function moonCentre(st, t, sk) {
  if (st.moon == null || t < st.moon) {
    page.setSky(sky(st), null);
    return page.moonAt(t, sk, new Vector3()).multiplyScalar(BOUND_DIST);
  }
  return moonInertial(st, moonElements(st), t).applyAxisAngle(Y_AXIS, -page.spinAngle(sk));
}
// The moon's tide at surface direction n: its pull goes as 1/r^3, so with k = (a/r)^3 the
// equilibrium form is k (x^2 - 1/3) (no change in the sea's volume), measured against its mean
// over one lap (perigee to perigee) in the ground as it stands at t; where the ground turns,
// that mean is taken all the way round the pole too, since the turn and the lap never fall
// into step. Nil while the moon is bound (it turns with the ground).
function moonTide(st, n, t) {
  if (st.moon == null || t < st.moon) return 0;
  const sk = CL.skyAt(sky(st), t), spin = page.spinAngle(sk), el = moonElements(st);
  const ground = tt => moonInertial(st, el, tt).applyAxisAngle(Y_AXIS, -spin);
  const m = ground(t), r = m.length(), x = m.dot(n) / r;
  const span = MOON_MONTH, N = 240, M = [0, 0, 0, 0, 0, 0];
  let kMean = 0;
  for (let i = 0; i < N; i++) {
    const b = ground(t - span / 2 + (i + 0.5) / N * span), rb = b.length(), k = Math.pow(SEMI_MAJOR / rb, 3);
    b.divideScalar(rb);
    M[0] += k * b.x * b.x; M[1] += k * b.y * b.y; M[2] += k * b.z * b.z; M[3] += k * b.x * b.y; M[4] += k * b.x * b.z; M[5] += k * b.y * b.z;
    kMean += k;
  }
  for (let j = 0; j < 6; j++) M[j] /= N;
  kMean /= N;
  let quad;
  if (sk.spinOn || sk.yearOn) { const side = (M[0] + M[2]) / 2; quad = side * (n.x * n.x + n.z * n.z) + M[1] * n.y * n.y; }
  else quad = M[0] * n.x * n.x + M[1] * n.y * n.y + M[2] * n.z * n.z + 2 * (M[3] * n.x * n.y + M[4] * n.x * n.z + M[5] * n.y * n.z);
  return Math.pow(SEMI_MAJOR / r, 3) * (x * x - 1 / 3) - (quad - kMean / 3);
}
// The sun's tide from the page itself, its moon term switched off (the moon above replaces it).
const TIDE_MOON = TIDE.moon;
TIDE.moon = 0;

// The area two circles of radii a and b share, their centres d apart: the sum of the two
// circular segments cut off by their common chord.
function sharedArea(a, b, d) {
  if (d >= a + b) return 0;
  if (d <= Math.abs(a - b)) { const s = Math.min(a, b); return Math.PI * s * s; }
  const ha = (d * d + a * a - b * b) / (2 * d); // a's centre to the chord (negative: past it)
  const hb = d - ha;
  const segment = (r, h) => r * r * Math.acos(h / r) - h * Math.sqrt(r * r - h * h);
  return segment(a, ha) + segment(b, hb);
}
// The share of the moon's disc inside the umbra: the moon (centre m, world radii) is a circle
// across the shadow's axis at its own distance behind the world's centre, the umbra a circle
// of radius (tip - x) tan(alpha) there.
function umbraShare(m, sd) {
  const x = -m.dot(sd);
  if (x <= 0 || x >= UMBRA_TIP) return 0;
  const off = Math.sqrt(Math.max(0, m.dot(m) - x * x));
  const r = MOON_RADIUS;
  return sharedArea(r, (UMBRA_TIP - x) * UMBRA_TAN, off) / (Math.PI * r * r);
}
// The share of the sun's disc the moon (centre m) hides from a place (eye at its up vector,
// one world radius out): two flat discs in the sky, the sun's and the moon's, their centres the angle
// between the two directions apart. Nothing is hidden outside the day band.
function sunHidden(n, sd, m, band) {
  if (band !== 0) return 0;
  const t = m.clone().addScaledVector(n, -1);
  const len = t.length();
  const rm = Math.asin(Math.min(1, MOON_RADIUS / len));
  const sep = Math.acos(Math.max(-1, Math.min(1, t.dot(sd) / len)));
  return sharedArea(SUN_ANGULAR_RADIUS, rm, sep) / (Math.PI * SUN_ANGULAR_RADIUS * SUN_ANGULAR_RADIUS);
}

const places = [[90, 0], [-90, 0], [0, 0], [0, 90], [0, 180], [0, -90], [30, 45], [-30, -135], [60, -30], [-60, 150]];
// Release instants: the Sun and the Moon at clock noons (the noon gate); Death at any hour.
const slots = [2.5, 6.5, 11.5];
const deathShift = -0.3;
const bodies = ['sun', 'death', 'moon'];
function permutations(a) { if (a.length <= 1) return [a]; const out = []; a.forEach((x, i) => permutations(a.filter((_, j) => j !== i)).forEach(p => out.push([x, ...p]))); return out; }
const stampSets = [];
for (let k = 0; k <= 3; k++) {
  const subsets = [];
  (function pick(start, cur) { if (cur.length === k) { subsets.push(cur.slice()); return; } for (let i = start; i < 3; i++) { cur.push(bodies[i]); pick(i + 1, cur); cur.pop(); } })(0, []);
  for (const sub of subsets) for (const order of permutations(sub)) {
    const st = {sun: null, death: null, moon: null};
    order.forEach((b, i) => { st[b] = slots[i] + (b === 'death' ? deathShift : 0); });
    stampSets.push({order, st});
  }
}

function sky(st) { return {sunT: st.sun, deathT: st.death}; }
const SEASONS = {spring: 1, summer: 2, autumn: 3, winter: 4};

function vector(st, latDeg, lonDeg, t) { return vectorAt(st, latDeg * D2R, lonDeg * D2R, t); }

function vectorAt(st, lat, lon, t) {
  const n = page.dirv(lat, lon);
  const sk = CL.skyAt(sky(st), t);
  const sd = new Vector3(sk.sun[0], sk.sun[1], sk.sun[2]);
  const m = moonCentre(st, t, sk);
  const moonDist = (st.moon == null || t < st.moon) ? BOUND_DIST : m.length();
  const md = (st.moon == null || t < st.moon) ? page.moonAt(t, sk, new Vector3()) : m.clone().divideScalar(moonDist);
  const lun = umbraShare(m, sd);
  const phaseIdx = page.PHASES.indexOf(page.moonPhase(md, sd));
  const season = CL.seasonAt(sky(st), t, lat * R2D);
  page.setSky(sky(st), st.moon);
  const tide = page.tideSeries(n, t, t, t, 1).Y[0] + 1.5 * TIDE_MOON * moonTide(st, n, t);
  // derived geometry (not the reference's; see the header comment)
  const east = new Vector3(Math.cos(lon), 0, -Math.sin(lon));
  const north = new Vector3(-Math.sin(lat) * Math.sin(lon), Math.cos(lat), -Math.sin(lat) * Math.cos(lon));
  const clamp1 = x => Math.max(-1, Math.min(1, x));
  const az = v => { let a = Math.atan2(v.dot(east), v.dot(north)); if (a < 0) a += TAU; return a; };
  const sunAlt = Math.asin(clamp1(n.dot(sd)));
  const topo = m.clone().addScaledVector(n, -1);
  const topoLen = topo.length();
  const moonAlt = Math.asin(clamp1(n.dot(topo) / topoLen));
  const band = sunAlt >= DAY_MIN_ALT ? 0 : (sunAlt >= NIGHT_MAX_ALT ? 1 : 2);
  const el = Math.acos(clamp1(sd.dot(md))), e = sd.z * md.x - sd.x * md.z;
  const phaseAngle = e > 0 ? el : TAU - el;
  const eclipse = sunHidden(n, sd, m, band);
  const spinAngle = page.spinAngle(sk);
  return [st.sun, st.death, st.moon, lat, lon, t,
    sd.x, sd.y, sd.z, season == null ? 0 : SEASONS[season],
    md.x, md.y, md.z, lun, phaseIdx, tide,
    sunAlt, az(sd), band, moonAlt, az(topo), phaseAngle, lun > 0.5 ? 1 : 0, eclipse, spinAngle, moonDist];
}

const rows = [];
for (const {st} of stampSets) {
  const stamps = [st.sun, st.death, st.moon].filter(x => x != null);
  const last = stamps.length ? Math.max(...stamps) : 0;
  const times = [0.75];
  for (const s of stamps) times.push(s - 1e-6, s + 1e-6, s + 0.5);
  times.push(last + 3.7, last + 17.45);
  for (const t of times) for (const [la, lo] of places) rows.push(vector(st, la, lo, t));
}


// ------------------------------------------------------------------ cases for the physical rules
// The grid above seldom lands on a partial eclipse, a moon half in the shadow or a sun just
// at the day's edge, so these are found on purpose. Every search is a fixed scan and a fixed
// number of halvings: the file comes out the same on every run.
function skyState(st, t) {
  const sk = CL.skyAt(sky(st), t);
  return {sd: new Vector3(sk.sun[0], sk.sun[1], sk.sun[2]), m: moonCentre(st, t, sk)};
}
function latLonOf(v) { return [Math.asin(Math.max(-1, Math.min(1, v.y))), Math.atan2(v.x, v.z)]; }
function halve(f, a, b, target, steps = 60) {
  // f(a) and f(b) on either side of target; f continuous between.
  const fa = f(a) - target;
  for (let i = 0; i < steps; i++) { const m = 0.5 * (a + b); if ((f(m) - target > 0) === (fa > 0)) a = m; else b = m; }
  return 0.5 * (a + b);
}
const extraRows = [];
const counts = {edgeAbove: 0, edgeBelow: 0, nightEdge: 0, eclipsePartial: 0, eclipseTotal: 0, shadowPartial: 0, release: 0, nearFar: 0};

// 1. The day's edge and the night's: places on the held sky whose sun stands just either side.
//    On latitude phi the held sun (over longitude 0 on the equator) is at altitude h where
//    cos(lon) cos(phi) = sin(h).
{
  const held = {sun: null, death: null, moon: null};
  const offsets = [0.001, 0.05, 0.5, 1.5].map(x => x * D2R);
  for (const edge of [DAY_MIN_ALT, NIGHT_MAX_ALT]) for (const phi of [0, 40 * D2R, -55 * D2R]) for (const o of offsets) for (const sgn of [1, -1]) {
    const h = edge + sgn * o;
    const lon = Math.acos(Math.sin(h) / Math.cos(phi));
    extraRows.push(vectorAt(held, phi, lon, 0.75));
    extraRows.push(vectorAt(held, phi, -lon, 0.75));
  }
}

// 2. Eclipses of the sun: find instants when the moon's shadow axis (the line from the moon
//    away from the sun) meets the world on its sunward face, take the place under it (the
//    disc wholly covered), then walk away from it along the ground to where the moon hides
//    90%, 50% and 10% of the sun.
function eclipseCases(st, from, to, events) {
  let found = 0, inside = false, best = null;
  const take = (t) => {
    const {sd, m} = skyState(st, t);
    const along = m.dot(sd), off = Math.sqrt(Math.max(0, m.dot(m) - along * along));
    return {sd, m, along, off};
  };
  for (let t = from; t < to && found < events; t += 0.002) {
    const g = take(t);
    const hits = g.along > 1 && g.off < 0.8;
    if (hits && (!best || g.off < best.off)) best = {t, off: g.off};
    if (inside && !hits) {
      const g0 = take(best.t);
      const lambda = g0.along - Math.sqrt(1 - g0.off * g0.off);
      const p0 = g0.m.clone().addScaledVector(g0.sd, -lambda).normalize();
      const u = new Vector3().crossVectors(p0, g0.sd).normalize();
      const at = th => p0.clone().multiplyScalar(Math.cos(th)).addScaledVector(u, Math.sin(th));
      const cover = th => { const [la, lo] = latLonOf(at(th)); return vectorAt(st, la, lo, best.t)[23]; };
      const [la0, lo0] = latLonOf(p0);
      extraRows.push(vectorAt(st, la0, lo0, best.t));
      let far = 0.001;
      while (cover(far) > 0) far += 0.001;
      for (const target of [0.9, 0.5, 0.1]) {
        const th = halve(cover, 0, far, target);
        const [la, lo] = latLonOf(at(th));
        extraRows.push(vectorAt(st, la, lo, best.t));
      }
      found++;
      best = null;
    }
    inside = hits;
  }
}
eclipseCases({sun: null, death: null, moon: 2.5}, 2.5, 60, 3);
eclipseCases({sun: 2.5, death: null, moon: 6.5}, 6.5, 40, 2);
eclipseCases({sun: 6.5, death: 2.2, moon: 11.5}, 11.5, 40, 2);

// 3. The moon half in the world's shadow: find where its share of the umbra crosses a
//    quarter, a half and three quarters, entering and leaving, at every grid place.
function shadowCases(st, from, to, crossings) {
  const share = t => { const {sd, m} = skyState(st, t); return umbraShare(m, sd); };
  let found = 0, prev = share(from);
  for (let t = from + 0.001; t < to && found < crossings; t += 0.001) {
    const cur = share(t);
    for (const target of [0.25, 0.5, 0.75]) {
      if ((prev - target) * (cur - target) < 0) {
        const tc = halve(share, t - 0.001, t, target);
        for (const [la, lo] of places) extraRows.push(vector(st, la, lo, tc));
        found++;
      }
    }
    prev = cur;
  }
}
shadowCases({sun: 2.5, death: null, moon: null}, 2.5, 4.5, 6);
shadowCases({sun: null, death: null, moon: 2.5}, 2.5, 30, 6);
shadowCases({sun: 2.5, death: 6.2, moon: 11.5}, 11.5, 60, 6);

// 4. The free moon at its release instants (where it hangs, at perigee), and at its nearest
//    and farthest points a few laps on (perigee every month, apogee half a month later).
for (const {st} of stampSets) {
  if (st.moon == null) continue;
  const times = [st.moon];
  for (let k = 1; k <= 3; k++) times.push(st.moon + k * MOON_MONTH, st.moon + (k - 0.5) * MOON_MONTH);
  for (const t of times) for (const [la, lo] of places) extraRows.push(vector(st, la, lo, t));
  counts.release += places.length;
  counts.nearFar += (times.length - 1) * places.length;
}

rows.push(...extraRows);
for (const r of rows) {
  const alt = r[16], band = r[18], cover = r[23], shade = r[13];
  if (alt >= DAY_MIN_ALT && alt < DAY_MIN_ALT + 2 * D2R) counts.edgeAbove++;
  if (alt < DAY_MIN_ALT && alt > DAY_MIN_ALT - 2 * D2R) counts.edgeBelow++;
  if (Math.abs(alt - NIGHT_MAX_ALT) < 2 * D2R) counts.nightEdge++;
  if (cover > 0 && cover < 1) counts.eclipsePartial++;
  if (cover === 1) counts.eclipseTotal++;
  if (shade > 0 && shade < 1) counts.shadowPartial++;
}

const out = {
  about: 'Golden vectors for the sky query: technical.md §The sky and the world underneath. Generated by tools/sky-vectors/generate.mjs; do not edit by hand.',
  reference: [conceptsRel + '/climate2.js (skyAt, seasonAt)', conceptsRel + '/globe-v2.html lines 211-213, 317-337, 366-408 (spin, the bound moon\'s direction, phase, the sun\'s tide), run as written',
    'the moon the physics gives (docs/design/world.md §Time, "The moon"; technical.md §Time, "The sky port"): its distances, the free moon\'s turning ellipse and its 1/r^3 tide, written in this generator',
    'derived columns: geometry on those vectors, and the physical sky of docs/design/technical.md §Time, "The sky port" (band, the umbra on the moon, the eclipse as two discs, the moon\'s distance), written in this generator'],
  tolerance: 1e-9,
  units: 'instants in game days; angles in radians; directions are unit vectors in the ground (body) frame: +Y north pole, longitude 0 (the Noonlands) on +Z, +X at longitude +90 (east)',
  constants: {
    dayLengthDays: 1, yearLengthDays: CL.YEAR_DAYS, tiltRadians: P.tilt, yearStartAngle: 0,
    surfaceOrbitDays: SURFACE_ORBIT_DAYS, moonRadius: MOON_RADIUS, moonMonthDays: MOON_MONTH, boundMoonOffsetRadians: BOUND_OFFSET,
    siderealTurnDays: SIDEREAL_TURN, boundMoonDistance: BOUND_DIST, moonSemiMajorAxis: SEMI_MAJOR, moonEccentricity: ECC,
    moonFarDistance: FAR_DIST, moonNodeRate: NODE_RATE, moonPerigeeRate: PERIGEE_RATE, hillRadius: HILL_RADIUS,
    sunAngularRadiusRadians: SUN_ANGULAR_RADIUS, sunDistance: SUN_DISTANCE, horizonRefractionRadians: HORIZON_REFRACTION,
    sunRadius: SUN_RADIUS, umbraLength: UMBRA_TIP,
    dayMinAltitudeRadians: DAY_MIN_ALT, nightMaxAltitudeRadians: NIGHT_MAX_ALT,
    tideSunAmplitude: TIDE.sun, tideMoonAmplitude: TIDE_MOON
  },
  enums: {season: ['none', 'spring', 'summer', 'autumn', 'winter'], band: ['day', 'twilight', 'night'], moonPhase: page.PHASES},
  columns: ['stampSun', 'stampDeath', 'stampMoon', 'latitude', 'longitude', 'instant',
    'sunX', 'sunY', 'sunZ', 'season',
    'moonX', 'moonY', 'moonZ', 'derived:moonShadow', 'moonPhase', 'tide',
    'derived:sunAltitude', 'derived:sunAzimuth', 'derived:band', 'derived:moonAltitude', 'derived:moonAzimuth',
    'derived:moonPhaseAngle', 'derived:moonRed', 'derived:eclipseCoverage', 'spinAngle', 'derived:moonDistance'],
  rows
};
fs.mkdirSync(path.dirname(outFile), {recursive: true});
fs.writeFileSync(outFile, JSON.stringify(out, null, 0).replace(/\],\[/g, '],\n[') + '\n');
console.log('wrote ' + rows.length + ' vectors (' + extraRows.length + ' of them for the physical rules) from ' + stampSets.length + ' release sets to ' + path.relative(repo, outFile));
console.log('sun within 2 deg above the day edge ' + counts.edgeAbove + ', below it ' + counts.edgeBelow + '; within 2 deg of the night edge ' + counts.nightEdge +
  '; eclipse partial ' + counts.eclipsePartial + ', total ' + counts.eclipseTotal + '; moon partly in the umbra ' + counts.shadowPartial +
  '; at a Moon release ' + counts.release + '; at the free moon\'s nearest and farthest points ' + counts.nearFar);
