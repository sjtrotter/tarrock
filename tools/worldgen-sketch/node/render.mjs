// Pictures from node, the same drawing code as the page:
//   node tools/worldgen-sketch/node/render.mjs [outdir] [--res standard] [--only gallery,compare,grow,pole]
// Writes gallery-mode{1,2,3}.png, compare-mode{m}-{a|b}.png, grow-frames.png, pole-on.png.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { makeGrid, makeCubeIndex, cubeSizeFor, RESOLUTIONS } from '../js/grid.js';
import { generateWorld } from '../js/world.js';
import { cellColors, globeShading, renderGlobes, viewMatrix, renderLocalMap, renderSkyline, growLayer, homeView } from '../js/render.js';
import { diffFigures } from '../js/compare.js';
import { writePNG, montage, caption, annotate, magick } from './img.mjs';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = args.find((a, i) => !a.startsWith('--') && !['--res', '--only'].includes(args[i - 1])) || path.join(os.tmpdir(), 'worldgen-sketch-out');
const RES = arg('--res', 'standard');
const ONLY = (arg('--only', 'gallery,compare,grow,pole,mode4')).split(',');
fs.mkdirSync(OUT, { recursive: true });
const TMP = OUT + '/.parts'; fs.mkdirSync(TMP, { recursive: true });
const grid = makeGrid(RESOLUTIONS[RES]);
const cube = makeCubeIndex(grid, cubeSizeFor(grid.N));
const MODE_NAMES = { 1: 'Mode 1, dressing only', 2: 'Mode 2, same skeleton', 3: 'Mode 3, everything from the seed' };
let partN = 0; const part = (name) => `${TMP}/${String(partN++).padStart(4, '0')}-${name}.png`;
const layerOf = (w, layer, extra = {}) => { const sh = globeShading(grid, w); return { col: cellColors(grid, w, layer), nrm: sh.nrm, day: extra.allDay ? new Float32Array(grid.N).fill(1) : sh.day, places: w.places, roads: w.roads, required: w.required.filter((r) => r.ok), sun: w.sun }; };
const findPl = (w, id) => w.places.find((p) => p.role === id) || (() => { const r = w.required.find((q) => q.id === id && q.ok); return r ? { role: r.id, label: r.label, cell: r.cell, moved: 0 } : null; })();
const FIXED_NAMES = { S: "sun's seat", M: 'far marsh', N: 'north hall', P: 'south cliff' };
const reqLine = (w) => { const a = w.anchors; const where = Object.keys(a.landAdded).filter((k) => a.landAdded[k] > 0).map((k) => FIXED_NAMES[k]); return `required ${w.required.filter((r) => r.ok).length} of 10; attempts ${w.attempts}; anchors ${(a.addedShare * 100).toFixed(1)}%${where.length ? ' (' + where.join(', ') + ')' : ''}${w.fixes.length ? '; ' + w.fixes.join(', ') : ''}; crossings ${w.crossings.length}`; };
const face = (cell) => { const x = grid.pts[3 * cell], y = grid.pts[3 * cell + 1], z = grid.pts[3 * cell + 2]; return viewMatrix(Math.atan2(y, x), Math.asin(z)); };
function skyStrip(w, cell, degPx) { // the four strips side by side as one image file
  const s = renderSkyline(grid, w, cell, { degPx });
  const rgba = new Uint8ClampedArray(4 * s.W * 4 * s.H);
  for (let k = 0; k < 4; k++) for (let y = 0; y < s.H; y++) rgba.set(s.strips[k].subarray(4 * y * s.W, 4 * (y + 1) * s.W), 4 * (y * 4 * s.W + k * s.W));
  return { rgba, W: 4 * s.W, H: s.H };
}

if (ONLY.includes('gallery')) for (const mode of [1, 2, 3]) {
  const seeds = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const ws = seeds.map((seed) => generateWorld(grid, { seed, mode }));
  for (const layer of mode === 1 ? ['terrain', 'woods'] : ['terrain']) {
    const outs = renderGlobes(grid, cube, ws.map((w) => layerOf(w, layer)), viewMatrix(0, 0.32), 300);
    const cards = ws.map((w, k) => {
      const g = writePNG(part('g'), outs[k], 300, 300);
      const harbour = w.places.find((p) => p.role === 'harbour');
      const sk = skyStrip(w, harbour.cell, 2);
      const p = writePNG(part('p'), sk.rgba, sk.W, sk.H);
      magick([p, '-resize', '300x', p]);
      const moved = mode === 2 ? `, moved up to ${Math.max(...w.places.map((q) => q.moved)).toFixed(1)} km` : '';
      const f = part('card');
      magick([g, p, '-background', '#0b0d14', '-append', f]);
      caption(f, `seed ${w.seed}: land ${(w.stats.landShare * 100).toFixed(0)}%, top ${w.stats.maxHeight.toFixed(0)} m${moved}`, 13);
      return f;
    });
    const file = `${OUT}/gallery-mode${mode}${layer === 'terrain' ? '' : '-' + layer}.png`;
    montage(cards, file, 4, 6);
    caption(file, `${MODE_NAMES[mode]}: seeds 1 to 8, ${layer} layer. Under each globe: the skyline all round from the harbour town.`, 20);
    console.log('wrote', file);
  }
}

if (ONLY.includes('compare')) for (const mode of [1, 2, 3]) {
  for (const [tag, sa, sb, role] of [['a', '1', '2', 'harbour'], ['b', '3', '4', 'hill']]) {
    const wa = generateWorld(grid, { seed: sa, mode }), wb = generateWorld(grid, { seed: sb, mode });
    const f = diffFigures(grid, wa, wb, role);
    const sides = [];
    for (const w of [wa, wb]) {
      const pl = w.places.find((p) => p.role === role);
      const [gimg] = renderGlobes(grid, cube, [layerOf(w, 'terrain')], face(pl.cell), 300);
      const g = writePNG(part('cg'), gimg, 300, 300);
      const m = renderLocalMap(grid, w, pl.cell, { px: 560, km: 6, layer: 'woods' });
      const mf = writePNG(part('cm'), m.rgba, m.W, m.H); annotate(mf, m.labels);
      const sk = skyStrip(w, pl.cell, 2);
      const sf = writePNG(part('cs'), sk.rgba, sk.W, sk.H);
      const side = part('side');
      magick([g, mf, sf, '-background', '#0b0d14', '-gravity', 'North', '-splice', '0x6', '-append', side]);
      caption(side, `seed ${w.seed}: ${pl.label}${mode === 2 ? `, ${pl.moved.toFixed(2)} km from the skeleton` : ''}  (skyline: N, E, S, W)`, 15);
      sides.push(side);
    }
    const file = `${OUT}/compare-mode${mode}-${tag}.png`;
    magick([...sides, '-background', '#0b0d14', '-splice', '12x0', '+append', file]);
    const moves = f.moves.map((m) => `${m.label} ${m.km.toFixed(2)} km`).join(', ');
    caption(file, `${MODE_NAMES[mode]}. Land/sea differ ${(f.landSeaDiffers * 100).toFixed(1)}%; mean height difference on land ${f.meanHeightDiffM.toFixed(0)} m; main tree kind differs on ${(f.treeKindDiffers * 100).toFixed(0)}% of wooded land; skyline correlation ${f.skylineCorrelation.toFixed(2)}`, 15);
    magick([file, '-background', '#0b0d14', '-fill', '#98a0b0', '-font', 'DejaVu-Sans', '-pointsize', '13', `label:A to B: ${moves}`, '-gravity', 'West', '-append', file]);
    console.log('wrote', file, JSON.stringify({ landSea: f.landSeaDiffers, dh: f.meanHeightDiffM, tree: f.treeKindDiffers, sky: f.skylineCorrelation }));
  }
}

if (ONLY.includes('grow')) {
  const w = generateWorld(grid, { seed: '1', mode: 2, grow: true });
  const hv = homeView(grid, w);
  const frames = [0.05, 0.2, 0.36, 0.55, 0.76, 0.97].map((t, k) => {
    const L = growLayer(grid, w, t);
    const [img] = renderGlobes(grid, cube, [L], viewMatrix(hv.yaw - 0.4 + 0.8 * t, hv.pitch), 300);
    const f = writePNG(part('gr'), img, 300, 300);
    caption(f, `${(t * 15).toFixed(1)} s: ${L.stage}`, 14);
    return f;
  });
  montage(frames, `${OUT}/grow-frames.png`, 3, 6);
  caption(`${OUT}/grow-frames.png`, 'Grow: six moments of the 15-second making of seed 1 (mode 2)', 18);
  console.log('wrote grow-frames.png');
}

if (ONLY.includes('pole')) {
  const imgs = [];
  for (const seed of ['1', '2']) {
    const w = generateWorld(grid, { seed, mode: 3 });
    for (const [layer, pitch, name] of [['terrain', Math.PI / 2 - 1e-6, 'north pole'], ['terrain', -Math.PI / 2 + 1e-6, 'south pole'], ['plates', Math.PI / 2 - 1e-6, 'north pole, plates']]) {
      const [img] = renderGlobes(grid, cube, [layerOf(w, layer, { allDay: true })], viewMatrix(0, pitch), 360);
      const f = writePNG(part('pole'), img, 360, 360); caption(f, `seed ${seed}, ${name}`, 14); imgs.push(f);
    }
  }
  montage(imgs, `${OUT}/pole-on.png`, 3, 6);
  caption(`${OUT}/pole-on.png`, 'Pole-on views (night shading off), looking for radial or grid patterns', 18);
  console.log('wrote pole-on.png');
}
if (ONLY.includes('mode4')) {
  // gallery of eight
  const seeds = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const ws = seeds.map((seed) => generateWorld(grid, { seed, mode: 4 }));
  const outs = renderGlobes(grid, cube, ws.map((w) => layerOf(w, 'terrain')), viewMatrix(0, 0.32), 300);
  const cards = ws.map((w, k) => {
    const g = writePNG(part('g4'), outs[k], 300, 300);
    const sk = skyStrip(w, findPl(w, 'harbour').cell, 2); const p = writePNG(part('p4'), sk.rgba, sk.W, sk.H); magick([p, '-resize', '300x', p]);
    const f = part('card4'); magick([g, p, '-background', '#0b0d14', '-append', f]);
    caption(f, reqLine(w), 11); caption(f, `seed ${w.seed}: land ${(w.stats.landShare * 100).toFixed(0)}%, top ${w.stats.maxHeight.toFixed(0)} m`, 13);
    return f;
  });
  const file = `${OUT}/gallery-mode4.png`; montage(cards, file, 4, 6);
  caption(file, 'Mode 4, everything from the seed with required places guaranteed: seeds 1 to 8 (blue diamonds: required places).', 20);
  console.log('wrote', file);
  // compare sets: the sun's seat and the confluence town
  for (const [tag, sa, sb, id] of [['seat', '1', '2', 'seat'], ['confluence', '3', '4', 'confluence']]) {
    const wa = ws[Number(sa) - 1], wb = ws[Number(sb) - 1];
    const pa = findPl(wa, id), pb = findPl(wb, id);
    const f = diffFigures(grid, wa, wb, id, null, pa.cell, pb.cell);
    const sides = [];
    for (const [w, pl] of [[wa, pa], [wb, pb]]) {
      const [gimg] = renderGlobes(grid, cube, [layerOf(w, 'terrain')], face(pl.cell), 300);
      const g = writePNG(part('cg4'), gimg, 300, 300);
      const m = renderLocalMap(grid, w, pl.cell, { px: 560, km: 6, layer: 'woods' });
      const mf = writePNG(part('cm4'), m.rgba, m.W, m.H); annotate(mf, m.labels);
      const sk = skyStrip(w, pl.cell, 2); const sf = writePNG(part('cs4'), sk.rgba, sk.W, sk.H);
      const side = part('side4');
      magick([g, mf, sf, '-background', '#0b0d14', '-gravity', 'North', '-splice', '0x6', '-append', side]);
      caption(side, reqLine(w), 12); caption(side, `seed ${w.seed}: ${pl.label}  (skyline: N, E, S, W)`, 15);
      sides.push(side);
    }
    const file2 = `${OUT}/compare-mode4-${tag}.png`;
    magick([...sides, '-background', '#0b0d14', '-splice', '12x0', '+append', file2]);
    caption(file2, `Mode 4 at the ${pa.label}. Land/sea differ ${(f.landSeaDiffers * 100).toFixed(1)}%; mean height difference on land ${f.meanHeightDiffM.toFixed(0)} m; main tree kind differs on ${(f.treeKindDiffers * 100).toFixed(0)}% of wooded land; skyline correlation ${f.skylineCorrelation.toFixed(2)}`, 15);
    console.log('wrote', file2);
  }
  // each pole, two seeds
  const imgs = [];
  for (const w of ws.slice(0, 2)) for (const [pitch, name] of [[Math.PI / 2 - 1e-6, 'north pole (north hall)'], [-Math.PI / 2 + 1e-6, 'south pole (south cliff)']]) {
    const [img] = renderGlobes(grid, cube, [layerOf(w, 'terrain', { allDay: true })], viewMatrix(0, pitch), 360);
    const f = writePNG(part('pole4'), img, 360, 360); caption(f, `seed ${w.seed}, ${name}`, 14); imgs.push(f);
  }
  montage(imgs, `${OUT}/pole-on-mode4.png`, 4, 6);
  caption(`${OUT}/pole-on-mode4.png`, 'Mode 4, pole-on (night shading off): the anchored polar places and their surroundings', 18);
  console.log('wrote pole-on-mode4.png');
}
fs.rmSync(TMP, { recursive: true, force: true });
