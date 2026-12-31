// Generation off the page's main thread. Messages in: { id, type: 'grid', res } or
// { id, type: 'world', res, opts }. Out: { id, grid } / { id, world } / { id, error }.
import { makeGrid, makeCubeIndex, cubeSizeFor, RESOLUTIONS } from './grid.js';
import { generateWorld } from './world.js';

const grids = new Map();
function gridFor(res) {
  if (!grids.has(res)) grids.set(res, makeGrid(RESOLUTIONS[res] || RESOLUTIONS.standard));
  return grids.get(res);
}

function buffersOf(obj, out = new Set()) {
  if (!obj || typeof obj !== 'object') return out;
  if (ArrayBuffer.isView(obj)) { out.add(obj.buffer); return out; }
  for (const k of Object.keys(obj)) buffersOf(obj[k], out);
  return out;
}

self.onmessage = (ev) => {
  const m = ev.data;
  try {
    if (m.type === 'grid') {
      const g = gridFor(m.res);
      const cube = makeCubeIndex(g, cubeSizeFor(g.N));
      const out = { N: g.N, pts: g.pts.slice(), start: g.start.slice(), nbr: g.nbr.slice(), len: g.len.slice(), spacing: g.spacing, cubeS: cube.S, cubeIdx: cube.idx };
      self.postMessage({ id: m.id, grid: out }, [...buffersOf(out)]);
    } else if (m.type === 'world') {
      const w = generateWorld(gridFor(m.res), m.opts);
      self.postMessage({ id: m.id, world: w }, [...buffersOf(w)]);
    }
  } catch (e) {
    self.postMessage({ id: m.id, error: String(e && e.stack || e) });
  }
};
