// Settling: eight places, each a role with a siting rule, on the lit side or the twilight band of the
// home landmass; then roads along least-cost land routes. Siting reads terrain, rivers, soil and the woods'
// potential only (never the seed's tree dressing), so "dressing only" worlds keep their places.
import { makeHeap } from './heap.js';
import { SOIL, ROCK } from './world.js';
import { chordKm, forDisc } from './world.js';

export const ROLES = [
  { id: 'harbour', label: 'harbour town' },
  { id: 'river', label: 'river town' },
  { id: 'hill', label: 'hill hold' },
  { id: 'mine', label: 'mine' },
  { id: 'lodge', label: 'forest lodge' },
  { id: 'abbey', label: 'abbey' },
  { id: 'fishing', label: 'fishing hamlet' },
  { id: 'inn', label: 'crossroads inn' },
];
export const LIT_COS = -0.2588; // cos 105 degrees: day side plus a 15-degree twilight band
export const SKELETON_RADIUS_KM = 0.6;
const SPACING_KM = 3;
const SEA_COST = 30; // a sea crossing costs thirty times its length on flat land: routes take the shortest one

// extra: required places (mode 4) to be joined too; then routes may cross the sea where land cannot join them
export function settle(grid, w, skel, extra = null) {
  const { N, pts, start, nbr, len } = grid;
  const { land, lake, h, Q, cz, slope, soil, rock, woodPot, ice } = w;
  // home landmass: the land (lakes included) with the most lit cells
  const comp = new Int32Array(N).fill(-1);
  const litCount = [];
  for (let i = 0; i < N; i++) {
    if (!land[i] || comp[i] >= 0) continue;
    const id = litCount.length; let lit = 0;
    const st = [i]; comp[i] = id;
    while (st.length) { const c = st.pop(); if (cz[c] > LIT_COS && !lake[c]) lit++; for (let e = start[c]; e < start[c + 1]; e++) { const j = nbr[e]; if (land[j] && comp[j] < 0) { comp[j] = id; st.push(j); } } }
    litCount.push(lit);
  }
  let home = 0; for (let c = 1; c < litCount.length; c++) if (litCount[c] > litCount[home]) home = c;
  if (skel) { // keep to the landmass that holds most of the skeleton's places
    const votes = new Map();
    for (const p of skel.places) { const c = comp[p.cell]; if (c >= 0) votes.set(c, (votes.get(c) || 0) + 1); }
    let bv = 0; for (const [c, v] of [...votes].sort((a, b) => a[0] - b[0])) if (v > bv || (v === bv && litCount[c] > litCount[home])) { bv = v; home = c; }
  }
  const ok = new Uint8Array(N);
  for (let i = 0; i < N; i++) ok[i] = land[i] && !lake[i] && comp[i] === home && cz[i] > LIT_COS && ice[i] !== 2 ? 1 : 0;
  const coastal = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (land[i] && !lake[i]) for (let e = start[i]; e < start[i + 1]; e++) if (!land[nbr[e]]) { coastal[i] = 1; break; }
  // distance to the sea (km)
  const seaDist = new Float32Array(N).fill(Infinity), src = new Int32Array(N);
  const hp = makeHeap(N);
  for (let i = 0; i < N; i++) if (!land[i]) { seaDist[i] = 0; src[i] = i; hp.push(0, i); }
  dijk(grid, hp, seaDist, src, 8);
  let Qmax = 0, QmouthMax = 0;
  for (let i = 0; i < N; i++) if (ok[i]) { Qmax = Math.max(Qmax, Q[i]); if (w.recv[i] >= 0 && !land[w.recv[i]]) QmouthMax = Math.max(QmouthMax, Q[i]); }
  const Qr = Math.max(1e-4, Qmax * 0.04);
  const near = (i, rKm, pred) => { let f = false; forDisc(grid, i, rKm, (j) => { if (!f && pred(j)) f = true; }); return f; };
  const discStat = (i, rKm, fn) => { let n = 0, s = 0; forDisc(grid, i, rKm, (j) => { n++; s += fn(j); }); return s / n; };
  const farmSoil = (j) => (soil[j] === SOIL.LOAM || soil[j] === SOIL.SILT || soil[j] === SOIL.ASH || soil[j] === SOIL.CHALK) && slope[j] < 0.12 ? 1 : 0;

  const placed = [];
  const distToPlaced = (i) => { let d = Infinity; for (const p of placed) d = Math.min(d, chordKm(pts, i, p.cell)); return d; };
  const rules = {
    harbour: { hard: (i) => coastal[i] && slope[i] < 0.15, score: (i) => {
      const sea = discStat(i, 1.2, (j) => land[j] ? 0 : 1);
      const iceNear = near(i, 1.2, (j) => !land[j] && ice[j]);
      let mouth = 0; forDisc(grid, i, 1.0, (j) => { const r = w.recv[j]; if (land[j] && r >= 0 && !land[r]) mouth = Math.max(mouth, Q[j]); });
      return 1.2 * Math.max(-1, 1 - Math.abs(sea - 0.3) / 0.3) + 2 * Math.sqrt(mouth / (QmouthMax || 1)) - 3 * slope[i] + 0.3 * Math.min(1, w.T[i] / 20) - (iceNear ? 2 : 0);
    } },
    river: { hard: (i) => Q[i] > Qmax * 0.1 && !coastal[i] && seaDist[i] >= 0.7 && slope[i] < 0.15,
      score: (i) => 2 * Math.sqrt(Q[i] / Qmax) - h[i] / 300 - Math.abs(seaDist[i] - 1.5) * 0.15 - 4 * slope[i] },
    hill: { prefilter: (i) => { for (let e = start[i]; e < start[i + 1]; e++) if (h[nbr[e]] > h[i]) return false; return h[i] > 40; },
      hard: (i) => { let top = true; forDisc(grid, i, 0.6, (j) => { if (h[j] > h[i]) top = false; }); return top; },
      score: (i) => { let lo = h[i]; forDisc(grid, i, 1.5, (j) => { if (land[j]) lo = Math.min(lo, h[j]); else lo = Math.min(lo, 0); });
        const prom = h[i] - lo; return Math.min(prom, 300) / 150 + 2.5 * discStat(i, 2.5, farmSoil) - (h[i] > 700 ? (h[i] - 700) / 200 : 0); } },
    mine: { hard: (i) => (rock[i] === ROCK.FOLD || rock[i] === ROCK.VOLC) && slope[i] > 0.1 && slope[i] < 0.5 && h[i] > 100,
      score: (i) => (rock[i] === ROCK.FOLD ? 1.5 : 0.8) + Math.min(h[i], 700) / 500 + (near(i, 0.5, (j) => Q[j] > Qr * 0.5) ? 0.6 : 0) - 2 * Math.abs(slope[i] - 0.3) },
    lodge: { hard: (i) => woodPot[i] > 0.5 && slope[i] < 0.3,
      score: (i) => 3 * discStat(i, 0.9, (j) => woodPot[j]) + (near(i, 0.4, (j) => Q[j] > Qr * 0.3) ? 0.3 : 0) },
    abbey: { hard: (i) => (soil[i] === SOIL.LOAM || soil[i] === SOIL.CHALK || soil[i] === SOIL.SILT || soil[i] === SOIL.ASH) && slope[i] < 0.15 && h[i] > 30 && h[i] < 500,
      prefilter2: (i) => near(i, 0.6, (j) => lake[j] || Q[j] > Qr * 0.3),
      score: (i) => 1 + (soil[i] === SOIL.CHALK || soil[i] === SOIL.LOAM ? 0.5 : 0) + Math.min(distToPlaced(i), 6) / 3 + (near(i, 1.0, (j) => lake[j]) ? 0.6 : 0) },
    fishing: { hard: (i) => coastal[i] && slope[i] < 0.2, prefilter2: (i) => discStat(i, 0.35, (j) => land[j] ? 1 : 0) >= 0.45,
      score: (i) => { const harb = placed.find((p) => p.role === 'harbour'); const dh = harb ? chordKm(pts, i, harb.cell) : 99;
        const sea = discStat(i, 1.0, (j) => land[j] ? 0 : 1);
        return 1.5 * (1 - Math.abs(sea - 0.5) / 0.5) + (dh >= 4 ? 1 : -5) + Math.min(distToPlaced(i), 8) / 8 - (near(i, 1.0, (j) => !land[j] && ice[j]) ? 2 : 0); } },
  };

  // weaker forms of each rule, used only when re-siting near a skeleton position finds no cell meeting the rule
  const soft = {
    harbour: { ok: (i) => coastal[i], score: rules.harbour.score },
    river: { ok: (i) => !coastal[i] && Q[i] > Qr, score: (i) => Q[i] - h[i] / 1e4 },
    hill: { ok: () => true, score: (i) => h[i] },
    mine: { ok: (i) => slope[i] > 0.05, score: rules.mine.score },
    lodge: { ok: (i) => woodPot[i] > 0.15, score: (i) => woodPot[i] },
    abbey: { ok: () => true, score: rules.abbey.score },
    fishing: { ok: (i) => coastal[i], score: (i) => discStat(i, 0.35, (j) => land[j] ? 1 : 0) },
  };
  const okCells = []; for (let i = 0; i < N; i++) if (ok[i]) okCells.push(i);
  for (const role of ROLES) {
    if (role.id === 'inn') continue;
    const rule = rules[role.id];
    const sk = skel ? skel.places.find((p) => p.role === role.id) : null;
    let pick = -1, widened = false, fallback = false, relaxed = false;
    const tryCells = (cells, spacing) => {
      let best = -1, bs = -Infinity;
      for (const i of cells) {
        if (rule.prefilter && !rule.prefilter(i)) continue;
        if (!rule.hard(i)) continue;
        if (rule.prefilter2 && !rule.prefilter2(i)) continue;
        if (spacing && distToPlaced(i) < SPACING_KM) continue;
        const s = rule.score(i);
        if (s > bs) { bs = s; best = i; }
      }
      return best;
    };
    if (sk) {
      const inDisc = (r) => { const cells = []; forDisc(grid, sk.cell, r, (j) => { if (ok[j]) cells.push(j); }); return cells.sort((a, b) => a - b); };
      const near600 = inDisc(SKELETON_RADIUS_KM);
      pick = tryCells(near600, false);
      if (pick < 0) { // the rule in a weaker form, still within 600 m
        let bs = -Infinity; const so = soft[role.id];
        for (const i of near600) if (so.ok(i)) { const s = so.score(i); if (s > bs) { bs = s; pick = i; } }
        if (pick >= 0) relaxed = true;
      }
      for (const r of [1.2, 2.4]) { if (pick >= 0) break; widened = true; pick = tryCells(inDisc(r), false); }
      if (pick < 0) { // the nearest cell that meets the weaker rule, however far
        let bd = Infinity; const so = soft[role.id];
        for (const i of okCells) if (so.ok(i)) { const d = chordKm(pts, i, sk.cell); if (d < bd) { bd = d; pick = i; } }
      }
      if (pick < 0) { // nearest usable cell to the skeleton position
        let bd = Infinity; for (const i of okCells) { const d = chordKm(pts, i, sk.cell); if (d < bd) { bd = d; pick = i; } }
        fallback = true;
      }
    } else {
      pick = tryCells(okCells, true);
      if (pick < 0) { // rule cannot be met: best-scoring usable cell, spaced
        fallback = true;
        let bs = -Infinity;
        for (const i of okCells) { if (distToPlaced(i) < SPACING_KM) continue; const s = rule.score(i); if (s > bs) { bs = s; pick = i; } }
        if (pick < 0) pick = okCells[0];
      }
    }
    placed.push({ role: role.id, label: role.label, cell: pick, widened, relaxed, fallback, moved: sk ? chordKm(pts, pick, sk.cell) : 0 });
  }

  // roads: least-cost routes, minimum spanning tree plus short loops
  const roadCost = (i, j, L) => {
    if (extra) { if (!land[j]) return L * SEA_COST; }
    else if (!land[j] || comp[j] !== home) return Infinity;
    const s = Math.abs(h[j] - h[i]) / (L * 1000);
    let c = L * (1 + 10 * s + 40 * s * s);
    if (lake[j]) c += L * 7;
    if (Q[j] > Qr) c += 0.25;
    if (ice[j] === 2) c *= 1.5;
    c += 0.3 * L * woodPot[j];
    return c;
  };
  const nodes = extra ? [...placed, ...extra] : placed;
  const runs = nodes.map((p) => shortest(grid, p.cell, roadCost));
  const n = nodes.length;
  const edges = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) edges.push([runs[a].dist[nodes[b].cell], a, b]);
  edges.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
  const parent = nodes.map((_, k) => k);
  const find = (k) => parent[k] === k ? k : (parent[k] = find(parent[k]));
  const chosen = [];
  for (const e of edges) { if (!isFinite(e[0])) continue; const ra = find(e[1]), rb = find(e[2]); if (ra !== rb) { parent[ra] = rb; chosen.push(e); } }
  // up to two loops: pairs whose direct route is much cheaper than going round by the tree
  let loops = 0;
  for (const e of edges) {
    if (loops >= 2 || !isFinite(e[0]) || chosen.includes(e)) continue;
    const viaTree = treeCost(chosen, e[1], e[2]);
    if (e[0] < 0.6 * viaTree) { chosen.push(e); loops++; }
  }
  const roads = chosen.map(([, a, b]) => tracePath(runs[a].pred, nodes[a].cell, nodes[b].cell));
  // the crossroads inn: where the easiest routes meet
  const use = new Map(), deg = new Map();
  const addEdge = (a, b) => { const k = a < b ? a * N + b : b * N + a; if (!deg.has(k)) { deg.set(k, 1); use.set(a, (use.get(a) || 0) + 1); use.set(b, (use.get(b) || 0) + 1); } };
  const passes = new Map();
  for (const r of roads) { for (let k = 0; k < r.length; k++) { passes.set(r[k], (passes.get(r[k]) || 0) + 1); if (k) addEdge(r[k - 1], r[k]); } }
  const skInn = skel ? skel.places.find((p) => p.role === 'inn') : null;
  let inn = -1, bestS = -Infinity, widened = false, relaxedInn = false;
  const roadCells = [...passes.keys()].sort((a, b) => a - b);
  const innScore = (i) => ((use.get(i) || 0) >= 3 ? 2 : 0) + passes.get(i) - 3 * slope[i];
  if (skInn) {
    for (const i of roadCells) if (ok[i] && chordKm(pts, i, skInn.cell) <= SKELETON_RADIUS_KM) { const s = innScore(i); if (s > bestS) { bestS = s; inn = i; } }
    if (inn < 0) { // no road passes within 600 m: the inn stays near its skeleton spot and a road is brought to it
      relaxedInn = true; let bs = -Infinity;
      forDisc(grid, skInn.cell, SKELETON_RADIUS_KM, (j) => { if (ok[j]) { const s = -slope[j] - chordKm(pts, j, skInn.cell) / 10; if (s > bs || (s === bs && j < inn)) { bs = s; inn = j; } } });
    }
    if (inn < 0) { widened = true; let bd = Infinity; for (const i of roadCells) if (ok[i]) { const d = chordKm(pts, i, skInn.cell); if (d < bd) { bd = d; inn = i; } } }
  } else {
    for (const i of roadCells) if (ok[i] && distToPlaced(i) >= 2) { const s = innScore(i); if (s > bestS) { bestS = s; inn = i; } }
    if (inn < 0) for (const i of roadCells) if (ok[i]) { const s = distToPlaced(i); if (s > bestS) { bestS = s; inn = i; } }
  }
  let fallbackInn = false;
  if (inn < 0) { inn = okCells[0]; fallbackInn = true; }
  placed.push({ role: 'inn', label: 'crossroads inn', cell: inn, widened, relaxed: relaxedInn, fallback: fallbackInn, moved: skInn ? chordKm(pts, inn, skInn.cell) : 0 });
  if (!passes.has(inn)) { // join it to the nearest place
    const run = shortest(grid, inn, roadCost); let bk = 0, bd = Infinity;
    for (let k = 0; k < n; k++) if (run.dist[nodes[k].cell] < bd) { bd = run.dist[nodes[k].cell]; bk = k; }
    if (isFinite(bd)) roads.push(tracePath(run.pred, inn, nodes[bk].cell));
  }
  w.places = placed;
  w.roads = roads.map((r) => Int32Array.from(r));
  w.home = home; w.comp = comp; w.riverQ = Qr;
  // sea crossings on the routes: each run of sea cells is one crossing
  const crossings = [];
  for (const r of roads) { let run = 0; for (let k = 1; k < r.length; k++) { const sea = !land[r[k]] || !land[r[k - 1]]; if (sea) run += chordKm(pts, r[k - 1], r[k]); else if (run > 0) { crossings.push(run); run = 0; } } if (run > 0) crossings.push(run); }
  w.crossings = crossings;

  function treeCost(tree, a, b) { // cost between places a and b along the chosen edges
    const adj = nodes.map(() => []);
    for (const [c, x, y] of tree) { adj[x].push([y, c]); adj[y].push([x, c]); }
    const best = nodes.map(() => Infinity); best[a] = 0; const st = [a];
    while (st.length) { const x = st.pop(); for (const [y, c] of adj[x]) if (best[x] + c < best[y]) { best[y] = best[x] + c; st.push(y); } }
    return best[b];
  }
}

function dijk(grid, hp, dist, src, maxKm) {
  const { start, nbr, len } = grid;
  while (hp.size) {
    const i = hp.pop(); const d = hp.lastKey;
    if (d > dist[i] || d > maxKm) continue;
    for (let e = start[i]; e < start[i + 1]; e++) { const j = nbr[e], nd = d + len[e]; if (nd < dist[j]) { dist[j] = nd; src[j] = src[i]; hp.push(nd, j); } }
  }
}

function shortest(grid, from, cost) {
  const { N, start, nbr, len } = grid;
  const dist = new Float64Array(N).fill(Infinity), pred = new Int32Array(N).fill(-1);
  const hp = makeHeap(1024);
  dist[from] = 0; hp.push(0, from);
  while (hp.size) {
    const i = hp.pop(); const d = hp.lastKey;
    if (d > dist[i]) continue;
    for (let e = start[i]; e < start[i + 1]; e++) {
      const j = nbr[e]; const c = cost(i, j, len[e]); if (!isFinite(c)) continue;
      const nd = d + c; if (nd < dist[j]) { dist[j] = nd; pred[j] = i; hp.push(nd, j); }
    }
  }
  return { dist, pred };
}
function tracePath(pred, from, to) {
  const path = [to]; let c = to;
  while (c !== from && c >= 0) { c = pred[c]; if (c >= 0) path.push(c); }
  return path.reverse();
}
