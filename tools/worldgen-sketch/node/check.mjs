// The checks, run in node:  node tools/worldgen-sketch/node/check.mjs [--res standard] [--seeds 20]
// Determinism, distinctness per mode, finite fields, drainage, places and roads, land share, isotropy, timing.
import os from 'os';
import { makeGrid, RESOLUTIONS } from '../js/grid.js';
import { generateWorld, skeletonWorld, MAX_ATTEMPTS } from '../js/world.js';
import { LIT_COS } from '../js/settle.js';
import { REQUIRED, fixedPoints } from '../js/required.js';
import { RADIUS_KM } from '../js/grid.js';
import { hashBytes, makeRng, hashString } from '../js/rng.js';
import { dsin, dcos } from '../js/dmath.js';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const RES = arg('--res', 'standard');
const NS = Number(arg('--seeds', 20));
const NR = Number(arg('--req-seeds', 200)); // seeds for the required-places figures (0 skips them)
const out = [];
const log = (...a) => { const s = a.join(' '); out.push(s); console.log(s); };
let failures = 0;
const check = (ok, msg) => { if (!ok) failures++; log((ok ? 'PASS ' : 'FAIL ') + msg); };

const grid = makeGrid(RESOLUTIONS[RES]);
const seeds = Array.from({ length: NS }, (_, k) => String(k + 1));
log(`grid ${RES}: ${grid.N} cells, ${(grid.spacingKm * 1000).toFixed(0)} m apart; node ${process.version}; load ${os.loadavg().map((v) => v.toFixed(2)).join(' ')}; ${os.cpus()[0].model}`);

// every typed array of a world, in key order
function fields(w) {
  const arr = [];
  for (const k of Object.keys(w).sort()) { const v = w[k]; if (ArrayBuffer.isView(v)) arr.push([k, v]); }
  return arr;
}
const fullHash = (w) => hashBytes([...fields(w).map(([, v]) => v), ...w.roads, Int32Array.from(w.places.map((p) => p.cell))]);

// ---------------------------------------------------------------- determinism and distinctness
const worlds = { 1: [], 2: [], 3: [] };
for (const mode of [1, 2, 3]) {
  const a = generateWorld(grid, { seed: '42', mode }), b = generateWorld(grid, { seed: '42', mode });
  check(fullHash(a) === fullHash(b), `mode ${mode}: seed 42 twice gives the same hash of every field (${fullHash(a)})`);
  for (const s of seeds) worlds[mode].push(generateWorld(grid, { seed: s, mode }));
  const all = new Set(worlds[mode].map(fullHash));
  check(all.size === NS, `mode ${mode}: ${NS} seeds give ${all.size} different full hashes`);
}
{
  const t = new Set(worlds[1].map((w) => w.hash.terrain)), tr = new Set(worlds[1].map((w) => w.hash.trees));
  check(t.size === 1, `mode 1: terrain hash (height, land, lakes, rivers, rock, soil, places, roads) equal across ${NS} seeds: ${t.size} distinct`);
  check(tr.size === NS, `mode 1: tree hash (kind and cover per cell) differs: ${tr.size} distinct of ${NS}`);
}
// mode 2: the coarse land-sea pattern agrees with the skeleton; the fine fields differ
function coarse(w) { // land fraction smoothed over about 1 km, thresholded
  let f = Float32Array.from(w.land);
  const passes = Math.round((1.0 / grid.spacingKm) ** 2 / 2);
  for (let p = 0; p < passes; p++) {
    const g = new Float32Array(grid.N);
    for (let i = 0; i < grid.N; i++) { let s = f[i], c = 1; for (let e = grid.start[i]; e < grid.start[i + 1]; e++) { s += f[grid.nbr[e]]; c++; } g[i] = s / c; }
    f = g;
  }
  return Uint8Array.from(f, (v) => v > 0.5 ? 1 : 0);
}
{
  const sk = skeletonWorld(grid, 'medium');
  const ck = coarse(sk);
  let minC = 1, minR = 1, sumC = 0, sumR = 0, dh = 0;
  for (const w of worlds[2]) {
    const c = coarse(w); let ac = 0, ar = 0, d = 0, n = 0;
    for (let i = 0; i < grid.N; i++) { if (c[i] === ck[i]) ac++; if (w.land[i] === sk.land[i]) ar++; if (w.land[i] && sk.land[i]) { d += Math.abs(w.h[i] - sk.h[i]); n++; } }
    minC = Math.min(minC, ac / grid.N); minR = Math.min(minR, ar / grid.N); sumC += ac / grid.N; sumR += ar / grid.N; dh += d / n;
  }
  check(minC >= 0.85, `mode 2: coarse land-sea pattern (about 1 km) agrees with the skeleton on ${(sumC / NS * 100).toFixed(1)}% of the surface on average, worst ${(minC * 100).toFixed(1)}%`);
  log(`     cell-by-cell land-sea agreement with the skeleton: mean ${(sumR / NS * 100).toFixed(1)}%, worst ${(minR * 100).toFixed(1)}%; mean height difference on shared land ${(dh / NS).toFixed(0)} m`);
  check(new Set(worlds[2].map((w) => w.hash.terrain)).size === NS, 'mode 2: terrain hash differs for every seed');
  check(new Set(worlds[2].map((w) => w.hash.trees)).size === NS, 'mode 2: tree hash differs for every seed');
  let maxMove = 0, widened = 0, fall = 0, relaxed = 0; const byRole = {};
  for (const w of worlds[2]) for (const p of w.places) {
    maxMove = Math.max(maxMove, p.moved); if (p.widened) { widened++; byRole[p.role] = (byRole[p.role] || 0) + 1; } if (p.fallback) fall++; if (p.relaxed) relaxed++;
  }
  log(`     mode 2 re-siting: largest move ${maxMove.toFixed(2)} km; ${relaxed} of ${NS * 8} sitings used the weaker form of their rule within 600 m; ${widened} had to look beyond 600 m ${JSON.stringify(byRole)}; ${fall} fell back to the nearest usable cell`);
}

// ---------------------------------------------------------------- integrity
for (const mode of [1, 2, 3]) {
  let bad = 0, nanF = '', pits = 0, unreached = 0, placeBad = [], roadless = 0, shares = [], fallbacks = {};
  for (const w of worlds[mode]) {
    for (const [k, v] of fields(w)) if (v instanceof Float32Array || v instanceof Float64Array) for (let i = 0; i < v.length; i++) if (!Number.isFinite(v[i])) { bad++; nanF = k; break; }
    const surf = (i) => w.land[i] ? (w.lake[i] ? w.water[i] : w.h[i]) : 0;
    for (let i = 0; i < grid.N; i++) {
      if (!w.land[i]) continue;
      let c = i, steps = 0;
      while (c >= 0 && w.land[c] && steps < grid.N) { c = w.recv[c]; steps++; }
      if (c < 0 || w.land[c]) unreached++;
      const r = w.recv[i];
      if (!w.lake[i] && r >= 0 && surf(r) > surf(i) + 1e-3) pits++;
    }
    const onRoad = new Set(); for (const r of w.roads) for (const c of r) onRoad.add(c);
    for (const p of w.places) {
      if (!w.land[p.cell] || w.lake[p.cell] || !(w.cz[p.cell] > LIT_COS)) placeBad.push(`${w.seed}:${p.role}`);
      if (!onRoad.has(p.cell)) roadless++;
      if (p.fallback) fallbacks[p.role] = (fallbacks[p.role] || 0) + 1;
    }
    shares.push(w.stats.landShare);
  }
  check(bad === 0, `mode ${mode}: no NaN or infinity in any field${bad ? ' (' + nanF + ')' : ''}`);
  check(unreached === 0, `mode ${mode}: every land cell's drainage path reaches the sea (${unreached} do not)`);
  check(pits === 0, `mode ${mode}: no stray pits: every land cell outside a lake drains level or downhill (${pits} uphill steps)`);
  check(placeBad.length === 0, `mode ${mode}: every place on land, not in a lake, on the lit side or twilight band${placeBad.length ? ' ' + placeBad.join(',') : ''}`);
  check(roadless === 0, `mode ${mode}: every place joined to another by a road (${roadless} not)`);
  const mn = Math.min(...shares), mx = Math.max(...shares);
  if (mode !== 1) check(mn >= 0.2 && mx <= 0.5, `mode ${mode}: land share over ${NS} seeds ${(mn * 100).toFixed(1)}% to ${(mx * 100).toFixed(1)}%`);
  else log(`     mode 1: land share ${(mn * 100).toFixed(1)}% (the one built-in terrain)`);
  if (Object.keys(fallbacks).length) log(`     mode ${mode}: roles whose rule could not be met (sited at the best usable cell instead): ${JSON.stringify(fallbacks)}`);
  const lakes = worlds[mode].map((w) => w.stats.lakes), peaks = worlds[mode].map((w) => w.stats.maxHeight);
  log(`     mode ${mode}: lake cells ${Math.min(...lakes)}-${Math.max(...lakes)}; highest point ${Math.min(...peaks).toFixed(0)}-${Math.max(...peaks).toFixed(0)} m`);
}

// ---------------------------------------------------------------- isotropy: polar caps against an equal-area equatorial belt
{
  const z0 = 0.8, b = (1 - z0) / 2; // each region is 10% of the surface
  const regions = { north: (z) => z > z0, south: (z) => z < -z0, belt: (z) => Math.abs(z) < b };
  const acc = {}; for (const k of Object.keys(regions)) acc[k] = { h: [], land: [], river: [], slope: [] };
  const rng = makeRng(hashString('isotropy-suns'));
  for (const s of seeds) {
    const zz = rng.next() * 2 - 1, a = rng.next() * 2 * Math.PI, r = Math.sqrt(1 - zz * zz);
    const w = generateWorld(grid, { seed: 'iso-' + s, mode: 3, sun: [r * dcos(a), r * dsin(a), zz] });
    for (const [k, f] of Object.entries(regions)) {
      let n = 0, sh = 0, nl = 0, nr = 0, sl = 0;
      for (let i = 0; i < grid.N; i++) { const z = grid.pts[3 * i + 2]; if (!f(z)) continue; n++; sh += w.h[i]; if (w.land[i] && !w.lake[i]) { nl++; sl += w.slope[i]; if (w.Q[i] > w.riverQ) nr++; } }
      acc[k].h.push(sh / n); acc[k].land.push(nl / n); acc[k].river.push(nl ? nr / nl : 0); acc[k].slope.push(nl ? sl / nl : 0);
    }
  }
  const ms = (v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); return [m, sd / Math.sqrt(v.length)]; };
  const fmt = (k, q, scale, unit) => { const [m, se] = ms(acc[k][q]); return `${(m * scale).toFixed(q === 'h' ? 0 : 1)}±${(se * scale).toFixed(q === 'h' ? 0 : 1)}${unit}`; };
  log(`isotropy over ${NS} mode-3 seeds, sun's point random, regions of 10% of the surface each (mean ± standard error):`);
  for (const [q, sc, u, name] of [['h', 1, ' m', 'mean height (sea floor included)'], ['land', 100, '%', 'land share'], ['river', 100, '%', 'land cells on a river'], ['slope', 100, '%', 'mean land slope']]) {
    log(`     ${name}: north cap ${fmt('north', q, sc, u)}, belt ${fmt('belt', q, sc, u)}, south cap ${fmt('south', q, sc, u)}`);
    const [mn, sn] = ms(acc.north[q]), [mb, sb] = ms(acc.belt[q]), [msx, ss] = ms(acc.south[q]);
    const z1 = Math.abs(mn - mb) / Math.hypot(sn, sb), z2 = Math.abs(msx - mb) / Math.hypot(ss, sb);
    check(z1 < 3 && z2 < 3, `isotropy ${name}: caps against belt within 3 standard errors (z = ${z1.toFixed(1)}, ${z2.toFixed(1)})`);
  }
}


// ---------------------------------------------------------------- required places (mode 3 by chance; mode 4 guaranteed)
if (NR > 0) {
  const ids = REQUIRED.map((r) => r.id);
  const integrity = (w) => { // the same terrain checks as every other world; returns a list of problems
    const bad = [];
    for (const k of Object.keys(w).sort()) { const v = w[k]; if ((v instanceof Float32Array || v instanceof Float64Array) && v.some((x) => !Number.isFinite(x))) bad.push('non-finite ' + k); }
    const surf = (i) => w.land[i] ? (w.lake[i] ? w.water[i] : w.h[i]) : 0;
    for (let i = 0; i < grid.N; i++) {
      if (!w.land[i]) continue;
      let c = i, steps = 0; while (c >= 0 && w.land[c] && steps < grid.N) { c = w.recv[c]; steps++; }
      if (c < 0 || w.land[c]) { bad.push('undrained'); break; }
      const r = w.recv[i]; if (!w.lake[i] && r >= 0 && surf(r) > surf(i) + 1e-3) { bad.push('pit'); break; }
    }
    const onRoad = new Set(); for (const r of w.roads) for (const c of r) onRoad.add(c);
    for (const p of w.places) { if (!w.land[p.cell] || w.lake[p.cell] || !(w.cz[p.cell] > LIT_COS)) bad.push('place ' + p.role); if (!onRoad.has(p.cell)) bad.push('roadless ' + p.role); }
    for (const r of w.required) if (r.ok && (!w.land[r.cell] || !onRoad.has(r.cell))) bad.push('required ' + r.id + (w.land[r.cell] ? ' roadless' : ' not on land'));
    return bad;
  };
  const diff = (a, b) => { let ls = 0, dh = 0, n = 0, td = 0, nt = 0;
    for (let i = 0; i < grid.N; i++) { if (a.land[i] !== b.land[i]) ls++; if (a.land[i] && b.land[i] && !a.lake[i] && !b.lake[i]) { dh += Math.abs(a.h[i] - b.h[i]); n++; const ka = a.cover[i] > 0 ? a.wood[i] : 0, kb = b.cover[i] > 0 ? b.wood[i] : 0; if (ka || kb) { nt++; if (ka !== kb) td++; } } }
    return [ls / grid.N, dh / n, td / nt]; };
  const meanSd = (v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return [m, Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1))]; };
  const variety = {};
  const F = fixedPoints([1, 0, 0]);
  const farFromFixed = new Uint8Array(grid.N);
  for (let i = 0; i < grid.N; i++) farFromFixed[i] = Object.values(F).every((q) => { const dx = grid.pts[3 * i] - q[0], dy = grid.pts[3 * i + 1] - q[1], dz = grid.pts[3 * i + 2] - q[2]; return Math.sqrt(dx * dx + dy * dy + dz * dz) * RADIUS_KM > 4; }) ? 1 : 0;
  const region = (z) => z > 0.8 ? 0 : Math.abs(z) < 0.1 ? 1 : z < -0.8 ? 2 : -1;
  const configs = [
    { key: '3', name: 'mode 3', opts: { mode: 3 } },
    { key: '4old', name: 'mode 4 without turning (the first mode 4)', opts: { mode: 4, turn: false } },
    { key: '4', name: 'mode 4 with turning', opts: { mode: 4 } },
  ];
  const summary = {};
  for (const cfg of configs) {
    const mode = cfg.opts.mode;
    const met = Object.fromEntries(ids.map((k) => [k, 0])); let all = 0;
    const attempts = [], rejectBy = Object.fromEntries(ids.map((k) => [k, 0])), fixesUsed = {}, fixesTried = {};
    const anch = [], netLand = [], needLand = { S: 0, M: 0, N: 0, P: 0 }, reshaped = { S: 0, M: 0, N: 0, P: 0 }; let carved = 0, gaveUp = 0;
    const cross = [], crossLen = [], crossMax = []; const problems = []; const pairs = [[], [], []]; let prev = null;
    let lone = 0, seatLand = 0; const regLand = [[], [], []]; const turnAxes = [[], []];
    const t0 = performance.now(), load0 = os.loadavg()[0];
    for (let k = 1; k <= NR; k++) {
      const w = generateWorld(grid, { seed: String(k), ...cfg.opts });
      for (const r of w.required) if (r.ok) met[r.id]++;
      if (w.required.every((r) => r.ok)) all++;
      // the sun's seat's landmass (lakes included) as a share of the surface; a lone island is under 3%
      const seat = grid.nearest(...F.S);
      if (w.land[seat]) { seatLand++; let n = 0; for (let i = 0; i < grid.N; i++) if (w.comp[i] === w.comp[seat]) n++; if (n / grid.N < 0.03) lone++; }
      const cnt = [[0, 0], [0, 0], [0, 0]];
      for (let i = 0; i < grid.N; i++) { if (!farFromFixed[i]) continue; const r = region(grid.pts[3 * i + 2]); if (r < 0) continue; cnt[r][0]++; if (w.land[i]) cnt[r][1]++; }
      for (let r = 0; r < 3; r++) regLand[r].push(cnt[r][1] / cnt[r][0]);
      if (mode === 4) {
        attempts.push(w.attempts); if (w.gaveUp) gaveUp++;
        for (const l of w.attemptLog) { for (const m of l.missing) rejectBy[m]++; for (const f of l.fixes) fixesTried[f] = (fixesTried[f] || 0) + 1; }
        for (const f of w.fixes) fixesUsed[f] = (fixesUsed[f] || 0) + 1;
        anch.push(w.anchors.addedShare); netLand.push(w.anchors.netLandShare); carved += w.anchors.seaCarved > 0 ? 1 : 0;
        for (const key of Object.keys(needLand)) { if (w.anchors.landAdded[key] > 0) needLand[key]++; if (w.anchors.reshaped[key]) reshaped[key]++; }
        cross.push(w.crossings.length); crossLen.push(w.crossings.reduce((a, b) => a + b, 0)); crossMax.push(w.crossings.length ? Math.max(...w.crossings) : 0);
        const bad = integrity(w); if (bad.length) problems.push(w.seed + ': ' + bad.join(', '));
        if (w.turn) { const m = w.turn.m; turnAxes[0].push([m[0], m[3], m[6]]); turnAxes[1].push([m[2], m[5], m[8]]); } // where the world's x and z axes went
      }
      if (k % 2 === 0 && prev) { const d = diff(prev, w); pairs[0].push(d[0]); pairs[1].push(d[1]); pairs[2].push(d[2]); }
      prev = k % 2 === 1 ? w : null;
    }
    const secs = (performance.now() - t0) / 1000;
    log(`required places, ${cfg.name}, ${NR} seeds at ${RES} detail: ${(secs / NR).toFixed(2)} s per accepted world (load average ${load0.toFixed(0)} to ${os.loadavg()[0].toFixed(0)})`);
    log(`     met: ${ids.map((k) => `${k} ${(met[k] / NR * 100).toFixed(0)}%`).join(', ')}; all ten ${(all / NR * 100).toFixed(1)}%`);
    log(`     sun's seat on land in ${seatLand} seeds; on a lone island (landmass under 3% of the surface) in ${lone} (${(lone / NR * 100).toFixed(0)}%)`);
    variety[cfg.key] = pairs.map(meanSd);
    const ms = (v) => { const [m, sd] = meanSd(v); return [m, sd / Math.sqrt(v.length)]; };
    const [mn, sn] = ms(regLand[0]), [mb, sb] = ms(regLand[1]), [msx, ss] = ms(regLand[2]);
    const z1 = Math.abs(mn - mb) / Math.hypot(sn, sb), z2 = Math.abs(msx - mb) / Math.hypot(ss, sb);
    log(`     land share outside 4 km of the fixed points: north cap ${(mn * 100).toFixed(1)}±${(sn * 100).toFixed(1)}%, belt ${(mb * 100).toFixed(1)}±${(sb * 100).toFixed(1)}%, south cap ${(msx * 100).toFixed(1)}±${(ss * 100).toFixed(1)}%; z north-belt ${z1.toFixed(1)}, south-belt ${z2.toFixed(1)}`);
    if (mode !== 4) continue;
    summary[cfg.key] = { all, attempts, gaveUp, firstShare: attempts.filter((a) => a === 1).length / NR, rejectBy, anch, needLand, cross, secs: secs / NR, lone, z: [z1, z2] };
    const firstShare = attempts.filter((a) => a === 1).length / NR;
    log(`     accepted on the first attempt ${(firstShare * 100).toFixed(0)}%; attempts mean ${meanSd(attempts)[0].toFixed(2)}, worst ${Math.max(...attempts)}; reached the cap of ${MAX_ATTEMPTS} without success in ${gaveUp} seeds`);
    log(`     rejections by requirement (all attempts): ${JSON.stringify(rejectBy)}`);
    log(`     fixes tried / in accepted worlds: ${JSON.stringify(fixesTried)} / ${JSON.stringify(fixesUsed)}`);
    log(`     anchors: land added ${(meanSd(anch)[0] * 100).toFixed(2)}% of the surface on average (max ${(Math.max(...anch) * 100).toFixed(2)}%); net change in land share ${(meanSd(netLand)[0] * 100).toFixed(2)}%; south-cliff bay carved in ${carved} seeds`);
    log(`     land added at: sun's seat ${needLand.S}, far marsh ${needLand.M}, north hall ${needLand.N}, south cliff ${needLand.P} of ${NR} seeds; ground reshaped at: ${JSON.stringify(reshaped)}`);
    log(`     sea crossings per world: mean ${meanSd(cross)[0].toFixed(2)}, worlds with none ${cross.filter((c) => c === 0).length}; total crossing length mean ${meanSd(crossLen)[0].toFixed(1)} km; longest single crossing ${Math.max(...crossMax).toFixed(1)} km`);
    check(gaveUp === 0 && all === NR, `${cfg.name}: all ten required places in every accepted world (${all} of ${NR})`);
    check(problems.length === 0, `${cfg.name}: drainage, no pits, finite fields, places on land and joined by routes (${problems.length} worlds with problems${problems.length ? ': ' + problems.slice(0, 3).join(' | ') : ''})`);
    check(z1 < 3 && z2 < 3, `${cfg.name}: isotropy away from the fixed points, caps against belt within 3 standard errors (z = ${z1.toFixed(1)}, ${z2.toFixed(1)})`);
    if (turnAxes[0].length) { // the chosen turns must be spread evenly over all rotations
      for (const [ax, name] of [[turnAxes[0], "world x axis"], [turnAxes[1], "world z axis"]]) {
        const n = ax.length; const mv = [0, 0, 0]; const oct = new Array(8).fill(0);
        for (const v of ax) { mv[0] += v[0]; mv[1] += v[1]; mv[2] += v[2]; oct[(v[0] > 0 ? 1 : 0) + (v[1] > 0 ? 2 : 0) + (v[2] > 0 ? 4 : 0)]++; }
        const Rbar = Math.hypot(...mv) / n, rayleigh = 3 * n * Rbar * Rbar, chi = oct.reduce((a, c) => a + (c - n / 8) ** 2 / (n / 8), 0);
        check(rayleigh < 11.34 && chi < 18.48, `${cfg.name}: chosen turns spread evenly (${name} after turning: mean vector ${Rbar.toFixed(3)}, Rayleigh 3nR^2 = ${rayleigh.toFixed(1)} < 11.3; octants ${oct.join('/')}, chi-square ${chi.toFixed(1)} < 18.5)`);
      }
    }
    const a = generateWorld(grid, { seed: '77', ...cfg.opts }), b = generateWorld(grid, { seed: '77', ...cfg.opts });
    check(fullHash(a) === fullHash(b) && a.attempts === b.attempts, `${cfg.name}: seed 77 twice ends at the same accepted world (attempt ${a.attempts}, ${fullHash(a)})`);
  }
  const fmt = (v, s, d) => `${(v[0] * s).toFixed(d)} ± ${(v[1] * s).toFixed(d)}`;
  log(`variety, ${NR / 2} pairs of seeds (1-2, 3-4, ...), mean ± sd:     mode 3 | mode 4 old | mode 4 turned`);
  log(`     land and sea differ:          ${fmt(variety['3'][0], 100, 1)}% | ${fmt(variety['4old'][0], 100, 1)}% | ${fmt(variety['4'][0], 100, 1)}%`);
  log(`     mean height difference, land: ${fmt(variety['3'][1], 1, 0)} m | ${fmt(variety['4old'][1], 1, 0)} m | ${fmt(variety['4'][1], 1, 0)} m`);
  log(`     main tree kind differs:       ${fmt(variety['3'][2], 100, 1)}% | ${fmt(variety['4old'][2], 100, 1)}% | ${fmt(variety['4'][2], 100, 1)}%`);
}

// ---------------------------------------------------------------- timing
for (const res of ['light', 'standard', 'fine']) {
  const g = res === RES ? grid : makeGrid(RESOLUTIONS[res]);
  const times = [];
  for (const s of ['t1', 't2', 't3']) { const t0 = performance.now(); generateWorld(g, { seed: s, mode: 3 }); times.push(performance.now() - t0); }
  const t0 = performance.now(); generateWorld(g, { seed: 't4', mode: 3, grow: true }); const tg = performance.now() - t0;
  log(`timing ${res} (${g.N} cells): ${times.map((t) => (t / 1000).toFixed(2)).join(', ')} s per world (mode 3); with Grow frames ${(tg / 1000).toFixed(2)} s; load ${os.loadavg()[0].toFixed(2)}`);
}
log(failures ? `${failures} check(s) FAILED` : 'all checks passed');
process.exitCode = failures ? 1 : 0;
