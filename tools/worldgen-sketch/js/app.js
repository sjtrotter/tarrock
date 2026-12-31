// The page: controls, the three views and the worker. Browser only; kept small. Everything it draws comes
// from render.js, which the node checks also run.
import { gridFromArrays } from './grid.js';
import { cellColors, globeShading, renderGlobes, viewMatrix, renderLocalMap, renderSkyline, growLayer, homeView, SOIL_COLORS, TREE_COLORS } from './render.js';
import { diffFigures } from './compare.js';
import { ROLES } from './settle.js';
import { REQUIRED } from './required.js';
import { SOIL_NAMES, TREE_NAMES } from './world.js';

const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MODE_HELP = {
  1: 'Dressing only: land, rivers, soil and places are the same in every seed; the seed moves only the trees, clumps and clearings.',
  2: 'Same skeleton: continents, main ranges and the places’ rough positions are fixed; the seed redraws coasts, valleys, rivers, soil and woods, and each place re-sites itself within about 600 m.',
  3: 'Everything: the seed draws the plates and continents too, and places go wherever their rules put them.',
  4: 'Everything, required places guaranteed: as Everything, but the four places fixed by the sky always get fitting ground (added only where the seed left sea or the wrong kind), small physical fixes make the night mere and the confluence where needed, and a world that still misses a required place is re-rolled from the seed.',
};

const state = {
  mode: 2, seed: '1', res: 'standard', relief: 'medium', layer: 'terrain', view: 'gallery',
  yaw: 0.0, pitch: 0.32, place: 'harbour', mapLayer: 'woods',
};

// ------------------------------------------------------------------ generation: a small worker pool
const gen = (() => {
  let workers = [], fallback = null, nextId = 1;
  const pending = new Map();
  const load = new Map();
  try {
    const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
    for (let k = 0; k < n; k++) {
      const wk = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      wk.onmessage = (ev) => { const p = pending.get(ev.data.id); if (!p) return; pending.delete(ev.data.id); load.set(wk, load.get(wk) - 1); ev.data.error ? p.reject(new Error(ev.data.error)) : p.resolve(ev.data); };
      wk.onerror = () => toFallback();
      workers.push(wk); load.set(wk, 0);
    }
  } catch (e) { workers = []; }
  function toFallback() { // the worker could not start here: generate on the page instead
    if (fallback) return;
    workers.forEach((w) => w.terminate()); workers = [];
    fallback = Promise.all([import('./grid.js'), import('./world.js')]);
    const again = [...pending.values()]; pending.clear();
    again.forEach((p) => run(p.msg).then(p.resolve, p.reject));
  }
  async function local(msg) {
    const [G, W] = await fallback;
    await new Promise((r) => setTimeout(r, 0));
    local.grids = local.grids || new Map();
    if (!local.grids.has(msg.res)) local.grids.set(msg.res, G.makeGrid(G.RESOLUTIONS[msg.res]));
    const g = local.grids.get(msg.res);
    if (msg.type === 'grid') { const c = G.makeCubeIndex(g, G.cubeSizeFor(g.N)); return { grid: { N: g.N, pts: g.pts, start: g.start, nbr: g.nbr, len: g.len, spacing: g.spacing, cubeS: c.S, cubeIdx: c.idx } }; }
    return { world: W.generateWorld(g, msg.opts) };
  }
  function run(msg) {
    if (!workers.length) { if (!fallback) toFallback(); return local(msg); }
    const id = nextId++;
    let wk = workers[0];
    if (msg.type !== 'grid') for (const w of workers) if (load.get(w) < load.get(wk)) wk = w;
    load.set(wk, load.get(wk) + 1);
    return new Promise((resolve, reject) => { pending.set(id, { resolve, reject, msg }); wk.postMessage({ ...msg, id }); });
  }
  return { run };
})();

const gridCache = new Map(), worldCache = new Map(), layerCache = new WeakMap();
function getGrid(res) {
  if (!gridCache.has(res)) gridCache.set(res, gen.run({ type: 'grid', res }).then(({ grid: a }) => {
    const g = gridFromArrays(a); g.cube = { S: a.cubeS, idx: a.cubeIdx }; return g;
  }));
  return gridCache.get(res);
}
function getWorld(seed, opts = {}) {
  const mode = opts.mode || state.mode, res = state.res, relief = state.relief, grow = !!opts.grow;
  const key = [res, relief, mode, seed, grow].join('|');
  if (!worldCache.has(key)) worldCache.set(key, gen.run({ type: 'world', res, opts: { seed, mode, relief, grow } }).then((r) => r.world));
  return worldCache.get(key);
}
function globeLayer(grid, w, layer) {
  let c = layerCache.get(w); if (!c) { c = { sh: globeShading(grid, w), cols: {} }; layerCache.set(w, c); }
  if (!c.cols[layer]) c.cols[layer] = cellColors(grid, w, layer);
  return { col: c.cols[layer], nrm: c.sh.nrm, day: c.sh.day, places: w.places, roads: w.roads, required: state.mode === 4 ? w.required : w.required.filter((r) => r.ok), sun: w.sun };
}
function putRGBA(canvas, rgba, W, H) {
  if (canvas.width !== W) canvas.width = W; if (canvas.height !== H) canvas.height = H;
  canvas.getContext('2d').putImageData(new ImageData(rgba, W, H), 0, 0);
}
function seedsFrom(base, n) {
  const s = String(base).trim() || '1';
  if (/^-?\d+$/.test(s)) return Array.from({ length: n }, (_, k) => String(Number(s) + k));
  return Array.from({ length: n }, (_, k) => k ? s + '-' + k : s);
}
const FIXED_NAMES = { S: "sun's seat", M: 'far marsh', N: 'north hall', P: 'south cliff' };
function requiredLine(w) {
  const met = w.required.filter((r) => r.ok).length;
  if (state.mode !== 4) return `required places met by chance: ${met} of 10`;
  const a = w.anchors, where = Object.keys(a.landAdded).filter((k) => a.landAdded[k] > 0).map((k) => FIXED_NAMES[k]);
  const fixes = w.fixes.length ? '; fixes: ' + w.fixes.join(', ') : '';
  return `required places: ${met} of 10; attempts: ${w.attempts}; anchors added: ${(a.addedShare * 100).toFixed(1)}% of the surface${where.length ? ' (' + where.join(', ') + ')' : ''}${fixes}; sea crossings: ${w.crossings.length}`;
}
const pct = (v) => (v * 100).toFixed(v < 0.1 ? 1 : 0) + '%';
const km = (v) => v.toFixed(2) + ' km';

// ------------------------------------------------------------------ drag to turn (all globes together)
let redraw = null, rafPending = false;
function scheduleRedraw() { if (rafPending || !redraw) return; rafPending = true; requestAnimationFrame(() => { rafPending = false; redraw && redraw(); }); }
function attachDrag(canvas) {
  let last = null;
  canvas.addEventListener('pointerdown', (e) => { last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!last) return;
    const k = 3 / canvas.getBoundingClientRect().width;
    state.yaw -= (e.clientX - last[0]) * k;
    state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch + (e.clientY - last[1]) * k));
    last = [e.clientX, e.clientY]; scheduleRedraw();
  });
  const end = () => { last = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}
function faceCell(grid, cell) {
  const x = grid.pts[3 * cell], y = grid.pts[3 * cell + 1], z = grid.pts[3 * cell + 2];
  state.yaw = Math.atan2(y, x); state.pitch = Math.asin(Math.max(-1, Math.min(1, z)));
}

// ------------------------------------------------------------------ gallery
let galleryToken = 0;
async function showGallery() {
  const token = ++galleryToken;
  const seeds = seedsFrom(state.seed, 8);
  const box = $('gallery'); box.textContent = '';
  const cards = seeds.map((seed) => {
    const card = document.createElement('article'); card.className = 'card';
    const globe = document.createElement('canvas'); globe.className = 'globe'; globe.width = globe.height = 300;
    globe.setAttribute('aria-label', 'Globe for seed ' + seed); attachDrag(globe);
    const pano = document.createElement('canvas'); pano.className = 'pano'; pano.width = 720; pano.height = 52;
    pano.setAttribute('aria-label', 'Skyline all round from the harbour town, seed ' + seed);
    const cap = document.createElement('div'); cap.className = 'cap';
    const s = document.createElement('span'); s.className = 'seed'; s.textContent = 'Seed ' + seed;
    const facts = document.createElement('span'); facts.className = 'facts'; facts.textContent = 'growing…';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'quiet'; btn.textContent = 'Compare';
    btn.addEventListener('click', () => { $('seed-a').value = seed; $('seed-b').value = seedsFrom(seed, 2)[1]; setView('compare'); });
    cap.append(s, facts, btn);
    const req = document.createElement('p'); req.className = 'pano-cap';
    card.append(globe, pano, cap, req); box.append(card);
    return { seed, globe, pano, facts, req, world: null };
  });
  const grid = await getGrid(state.res);
  if (token !== galleryToken) return;
  redraw = () => {
    const ready = cards.filter((c) => c.world);
    if (!ready.length) return;
    const outs = renderGlobes(grid, grid.cube, ready.map((c) => globeLayer(grid, c.world, state.layer)), viewMatrix(state.yaw, state.pitch), 300);
    ready.forEach((c, k) => putRGBA(c.globe, outs[k], 300, 300));
  };
  let done = 0;
  $('gallery-status').textContent = 'Growing worlds… 0 of 8';
  await Promise.all(cards.map(async (c) => {
    const w = await getWorld(c.seed);
    if (token !== galleryToken) return;
    c.world = w; done++;
    $('gallery-status').textContent = done < 8 ? `Growing worlds… ${done} of 8` : `${modeName()} · ${state.res} detail · ${state.relief} relief`;
    const moved = state.mode === 2 ? ' · moved ≤ ' + Math.max(...w.places.map((p) => p.moved)).toFixed(1) + ' km' : '';
    c.facts.textContent = `land ${pct(w.stats.landShare)} · top ${Math.round(w.stats.maxHeight)} m · ${w.stats.plates} plates${moved}`;
    c.req.textContent = requiredLine(w);
    const harbour = w.places.find((p) => p.role === 'harbour') || w.places[0];
    const sky = renderSkyline(grid, w, harbour.cell, { degPx: 2 });
    const ctx = c.pano.getContext('2d');
    sky.strips.forEach((rgba, k) => ctx.putImageData(new ImageData(rgba, sky.W, sky.H), k * sky.W, 0));
    scheduleRedraw();
  }));
}
const modeName = () => ({ 1: 'Dressing only', 2: 'Same skeleton', 3: 'Everything from the seed', 4: 'Everything, required places guaranteed' })[state.mode];

// ------------------------------------------------------------------ compare
let compareToken = 0;
function buildSide(el, tag) {
  el.textContent = '';
  const h = document.createElement('h2'); h.textContent = 'Seed ' + tag;
  const globe = document.createElement('canvas'); globe.className = 'globe'; globe.width = globe.height = 340; attachDrag(globe);
  const h3m = document.createElement('h3'); h3m.textContent = 'Around the place, 6 km across, north up';
  const map = document.createElement('canvas'); map.className = 'map'; map.width = map.height = 560;
  const legend = document.createElement('div'); legend.className = 'legend';
  const h3s = document.createElement('h3'); h3s.textContent = 'Skyline from the place'; h3s.style.marginTop = '14px';
  const sky = document.createElement('div'); sky.className = 'sky';
  el.append(h, globe, h3m, map, legend, h3s, sky);
  globe.setAttribute('aria-label', 'Globe, seed ' + tag); map.setAttribute('aria-label', 'Local map, seed ' + tag);
  return { h, globe, map, legend, sky };
}
function legendFor(el, layer) {
  el.textContent = '';
  const items = layer === 'soil' ? SOIL_NAMES.map((n, k) => [n, SOIL_COLORS[k]]).slice(1) : TREE_NAMES.map((n, k) => [n, TREE_COLORS[k]]).slice(1);
  for (const [n, c] of items) { const s = document.createElement('span'); s.textContent = n; s.style.setProperty('--c', `rgb(${c.map(Math.round).join(',')})`); el.append(s); }
}
async function showCompare() {
  const token = ++compareToken;
  const sa = $('seed-a').value.trim() || '1', sb = $('seed-b').value.trim() || '2';
  const A = buildSide($('side-a'), sa), B = buildSide($('side-b'), sb);
  $('compare-status').textContent = 'Growing both worlds…';
  $('figs-list').textContent = '';
  const grid = await getGrid(state.res);
  const [wa, wb] = await Promise.all([getWorld(sa), getWorld(sb)]);
  if (token !== compareToken) return;
  const role = state.place;
  const findPl = (w) => w.places.find((p) => p.role === role) || (() => { const r = w.required.find((q) => q.id === role && q.ok); return r ? { role: r.id, label: r.label, cell: r.cell, moved: 0 } : null; })();
  let pa = findPl(wa), pb = findPl(wb), note = '';
  if (!pa || !pb) { note = ' · the chosen place is not met in ' + (!pa && !pb ? 'either world' : !pa ? 'seed A' : 'seed B') + '; showing the harbour town instead'; }
  if (!pa) pa = wa.places[0]; if (!pb) pb = wb.places[0];
  faceCell(grid, pa.cell);
  redraw = () => {
    const outs = renderGlobes(grid, grid.cube, [globeLayer(grid, wa, state.layer), globeLayer(grid, wb, state.layer)], viewMatrix(state.yaw, state.pitch), 340);
    putRGBA(A.globe, outs[0], 340, 340); putRGBA(B.globe, outs[1], 340, 340);
  };
  redraw();
  const profiles = [];
  for (const [side, w, pl] of [[A, wa, pa], [B, wb, pb]]) {
    side.h.textContent = `Seed ${w.seed} · ${pl.label}` + (state.mode === 2 ? ` · ${pl.moved.toFixed(2)} km from the skeleton` : '');
    const m = renderLocalMap(grid, w, pl.cell, { px: 560, km: 6, layer: state.mapLayer });
    putRGBA(side.map, m.rgba, m.W, m.H);
    const ctx = side.map.getContext('2d');
    ctx.font = '600 13px "IBM Plex Sans", system-ui, sans-serif'; ctx.textBaseline = 'middle';
    for (const l of m.labels) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(l.text, l.x + 8, l.ty); ctx.fillStyle = l.required ? '#a8dcff' : l.here ? '#fff3d6' : '#e6e0d0'; ctx.fillText(l.text, l.x + 8, l.ty); }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.font = '12px "IBM Plex Sans", system-ui, sans-serif';
    ctx.strokeText('1 km', 16, m.H - 32); ctx.fillText('1 km', 16, m.H - 32); ctx.strokeText('N', m.W - 22, 18); ctx.fillText('N', m.W - 22, 18);
    legendFor(side.legend, state.mapLayer);
    const sky = renderSkyline(grid, w, pl.cell, { degPx: 4 });
    sky.strips.forEach((rgba, k) => {
      const fig = document.createElement('figure'); const c = document.createElement('canvas'); putRGBA(c, rgba, sky.W, sky.H);
      c.setAttribute('aria-label', 'Skyline looking ' + sky.names[k]);
      const cap = document.createElement('figcaption'); cap.textContent = 'Looking ' + sky.names[k] + ' (90° wide, true proportions)';
      fig.append(c, cap); side.sky.append(fig);
    });
  }
  const f = diffFigures(grid, wa, wb, pa.role === role && pb.role === role ? role : 'harbour', [null, null], pa.cell, pb.cell);
  profiles.push(f.profA, f.profB);
  const rows = [
    ['Surface where land and sea differ', pct(f.landSeaDiffers)],
    ['Mean height difference on land', Math.round(f.meanHeightDiffM) + ' m'],
    ['Wooded land whose main tree kind differs', pct(f.treeKindDiffers)],
    ['Skyline likeness from the ' + pa.label + ' (correlation, 1 = same)', f.skylineCorrelation.toFixed(2)],
    ...f.moves.map((m) => [`${m.label}: distance between A and B`, km(m.km) + (state.mode === 2 ? ` (from skeleton: A ${m.movedA.toFixed(2)}, B ${m.movedB.toFixed(2)})` : '')]),
    ...f.reqMoves.map((m) => [`${m.label} (required): distance between A and B`, isNaN(m.km) ? 'not met in both' : km(m.km)]),
    ['Required places', `A: ${requiredLine(wa)} · B: ${requiredLine(wb)}`],
  ];
  const dl = $('figs-list'); dl.textContent = '';
  for (const [k, v] of rows) { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; dl.append(dt, dd); }
  $('compare-status').textContent = `${modeName()} · ${state.res} detail · ${state.relief} relief${note}`;
}

// ------------------------------------------------------------------ grow
let growToken = 0, growT = 0, playing = false, lastTs = 0, growWorld = null, growGrid = null;
async function showGrow() {
  const token = ++growToken;
  $('grow-seed').textContent = `Seed ${seedsFrom(state.seed, 1)[0]} · ${modeName()}`;
  $('grow-stage').textContent = 'Growing…';
  const grid = await getGrid(state.res);
  const w = await getWorld(seedsFrom(state.seed, 1)[0], { grow: true });
  if (token !== growToken) return;
  growWorld = w; growGrid = grid;
  const hv = homeView(grid, w); state.yaw = hv.yaw - (reduceMotion ? 0 : 0.4); state.pitch = hv.pitch;
  growT = reduceMotion ? 1 : 0; $('grow-scrub').value = String(Math.round(growT * 1000));
  redraw = drawGrow; drawGrow();
  if (!reduceMotion) setPlaying(true);
}
function drawGrow() {
  if (!growWorld || state.view !== 'grow') return;
  const L = growLayer(growGrid, growWorld, growT);
  const [out] = renderGlobes(growGrid, growGrid.cube, [L], viewMatrix(state.yaw, state.pitch), 460);
  putRGBA($('grow-canvas'), out, 460, 460);
  $('grow-stage').textContent = L.stage;
}
function setPlaying(p) {
  playing = p; $('grow-play').textContent = p ? 'Pause' : 'Play';
  if (p) { if (growT >= 1) growT = 0; lastTs = 0; requestAnimationFrame(tick); }
}
function tick(ts) {
  if (!playing || state.view !== 'grow') return;
  if (lastTs) { growT = Math.min(1, growT + (ts - lastTs) / 15000); state.yaw += (ts - lastTs) * 0.8 / 15000; }
  lastTs = ts; $('grow-scrub').value = String(Math.round(growT * 1000)); drawGrow();
  if (growT >= 1) setPlaying(false); else requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ wiring
function setView(v) {
  state.view = v; playing = false;
  for (const k of ['gallery', 'compare', 'grow']) { $('view-' + k).hidden = k !== v; $('tab-' + k).setAttribute('aria-selected', String(k === v)); }
  refresh();
}
function refresh() {
  $('mode-help').textContent = MODE_HELP[state.mode];
  if (state.view === 'gallery') { state.pitch = 0.32; state.yaw = 0; showGallery(); }
  else if (state.view === 'compare') showCompare();
  else showGrow();
}
$('controls').addEventListener('submit', (e) => e.preventDefault());
for (const k of [1, 2, 3, 4]) $('mode-' + k).addEventListener('change', (e) => { if (e.target.checked) { state.mode = k; refresh(); } });
$('seed').addEventListener('change', () => { state.seed = $('seed').value.trim() || '1'; refresh(); });
$('next-seeds').addEventListener('click', () => {
  const next = seedsFrom(state.seed, 9)[8]; state.seed = next; $('seed').value = next;
  const ab = seedsFrom(next, 2); $('seed-a').value = ab[0]; $('seed-b').value = ab[1];
  refresh();
});
$('resolution').addEventListener('change', () => { state.res = $('resolution').value; refresh(); });
$('relief').addEventListener('change', () => { state.relief = $('relief').value; refresh(); });
$('layer').addEventListener('change', () => { state.layer = $('layer').value; scheduleRedraw(); });
$('seed-a').addEventListener('change', () => state.view === 'compare' && showCompare());
$('seed-b').addEventListener('change', () => state.view === 'compare' && showCompare());
$('map-layer').addEventListener('change', () => { state.mapLayer = $('map-layer').value; showCompare(); });
const placeSel = $('place');
{
  const g1 = document.createElement('optgroup'); g1.label = 'Role places';
  for (const r of ROLES) { const o = document.createElement('option'); o.value = r.id; o.textContent = r.label; g1.append(o); }
  const g2 = document.createElement('optgroup'); g2.label = 'Required places';
  for (const r of REQUIRED) { const o = document.createElement('option'); o.value = r.id; o.textContent = r.label; g2.append(o); }
  placeSel.append(g1, g2);
}
placeSel.addEventListener('change', () => { state.place = placeSel.value; showCompare(); });
for (const k of ['gallery', 'compare', 'grow']) $('tab-' + k).addEventListener('click', () => setView(k));
$('grow-play').addEventListener('click', () => setPlaying(!playing));
$('grow-restart').addEventListener('click', () => { growT = 0; drawGrow(); setPlaying(true); });
$('grow-scrub').addEventListener('input', () => { growT = Number($('grow-scrub').value) / 1000; setPlaying(false); drawGrow(); });
attachDrag($('grow-canvas'));
document.querySelectorAll('input[name=mode]').forEach((r) => { r.checked = Number(r.value) === state.mode; });
refresh();
