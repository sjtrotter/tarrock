// Binary min-heap of (key, id) with ties broken by id, so pop order is fully deterministic.
export function makeHeap(cap) {
  let keys = new Float64Array(cap), ids = new Int32Array(cap), n = 0;
  const less = (a, b) => keys[a] < keys[b] || (keys[a] === keys[b] && ids[a] < ids[b]);
  const swap = (a, b) => { const k = keys[a]; keys[a] = keys[b]; keys[b] = k; const t = ids[a]; ids[a] = ids[b]; ids[b] = t; };
  return {
    get size() { return n; },
    clear() { n = 0; },
    push(key, id) {
      if (n === keys.length) { const k2 = new Float64Array(n * 2); k2.set(keys); keys = k2; const i2 = new Int32Array(n * 2); i2.set(ids); ids = i2; }
      keys[n] = key; ids[n] = id; let i = n++;
      while (i > 0) { const p = (i - 1) >> 1; if (less(i, p)) { swap(i, p); i = p; } else break; }
    },
    peekKey() { return keys[0]; },
    pop() { // returns id; key readable via lastKey
      const id = ids[0]; this.lastKey = keys[0];
      n--; if (n > 0) { keys[0] = keys[n]; ids[0] = ids[n]; let i = 0;
        for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < n && less(l, m)) m = l; if (r < n && less(r, m)) m = r; if (m === i) break; swap(i, m); i = m; } }
      return id;
    },
    lastKey: 0,
  };
}
