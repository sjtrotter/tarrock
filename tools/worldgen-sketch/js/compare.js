// Difference figures between two worlds on the same grid, in plain terms.
import { chordKm } from './world.js';
import { skylineProfile } from './render.js';

export function correlation(a, b) {
  const n = a.length; let ma = 0, mb = 0;
  for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
  ma /= n; mb /= n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  if (saa === 0 || sbb === 0) return saa === sbb ? 1 : 0;
  return sab / Math.sqrt(saa * sbb);
}

// roleId: the place whose skyline is compared. profiles may be passed in if already computed.
export function diffFigures(grid, a, b, roleId, profiles, cellA, cellB) {
  const N = grid.N;
  let landSea = 0, dh = 0, nBoth = 0, treeDiff = 0, nTree = 0;
  for (let i = 0; i < N; i++) {
    if (a.land[i] !== b.land[i]) landSea++;
    if (a.land[i] && b.land[i] && !a.lake[i] && !b.lake[i]) {
      dh += Math.abs(a.h[i] - b.h[i]); nBoth++;
      const ka = a.cover[i] > 0 ? a.wood[i] : 0, kb = b.cover[i] > 0 ? b.wood[i] : 0;
      if (ka || kb) { nTree++; if (ka !== kb) treeDiff++; }
    }
  }
  const moves = a.places.map((pa) => {
    const pb = b.places.find((p) => p.role === pa.role);
    return { role: pa.role, label: pa.label, km: pb ? chordKm(grid.pts, pa.cell, pb.cell) : NaN, movedA: pa.moved, movedB: pb ? pb.moved : NaN };
  });
  const ca = cellA !== undefined ? cellA : (a.places.find((p) => p.role === roleId) || a.places[0]).cell;
  const cb = cellB !== undefined ? cellB : (b.places.find((p) => p.role === roleId) || b.places[0]).cell;
  const profA = profiles && profiles[0] ? profiles[0] : skylineProfile(grid, a, ca);
  const profB = profiles && profiles[1] ? profiles[1] : skylineProfile(grid, b, cb);
  const reqMoves = (a.required || []).map((ra) => { const rb = (b.required || []).find((q) => q.id === ra.id); return { id: ra.id, label: ra.label, km: ra.ok && rb && rb.ok ? chordKm(grid.pts, ra.cell, rb.cell) : NaN }; });
  return {
    landSeaDiffers: landSea / N,
    meanHeightDiffM: nBoth ? dh / nBoth : 0,
    treeKindDiffers: nTree ? treeDiff / nTree : 0,
    moves, reqMoves,
    skylineCorrelation: correlation(profA, profB),
    profA, profB,
  };
}
