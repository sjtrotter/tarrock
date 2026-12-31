// Deterministic elementary functions built only from + - * / and sqrt, which IEEE 754 fixes exactly.
// Math.exp, Math.sin and friends may differ in the last bit between JavaScript engines, so everything that
// feeds a world (not the drawing) uses these instead. Accuracy is about 1e-15 relative, which is plenty.

const LN2 = 0.6931471805599453;
const PI = 3.141592653589793;
const TWO_PI = 6.283185307179586;
const HALF_PI = 1.5707963267948966;
const f64 = new Float64Array(1);
const u32 = new Uint32Array(f64.buffer);

function ldexp(s, k) {
  while (k >= 30) { s *= 1073741824; k -= 30; }
  while (k <= -30) { s /= 1073741824; k += 30; }
  return k >= 0 ? s * (1 << k) : s / (1 << -k);
}

export function dexp(x) {
  if (x !== x) return NaN;
  if (x > 709) return Infinity;
  if (x < -745) return 0;
  const k = Math.round(x / LN2);
  const r = x - k * LN2;
  let s = 1, t = 1;
  for (let i = 1; i <= 14; i++) { t *= r / i; s += t; }
  return ldexp(s, k);
}

export function dlog(x) {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  if (x === Infinity) return Infinity;
  let e = 0;
  if (x < 2.2250738585072014e-308) { x *= 18014398509481984; e = -54; } // subnormal: scale by 2^54
  f64[0] = x;
  const hi = u32[1];
  e += ((hi >>> 20) & 0x7ff) - 1023;
  u32[1] = (hi & 0x800fffff) | 0x3ff00000;
  let m = f64[0];
  if (m > 1.4142135623730951) { m /= 2; e += 1; }
  const y = (m - 1) / (m + 1), y2 = y * y;
  let s = 0, p = y;
  for (let n = 1; n <= 25; n += 2) { s += p / n; p *= y2; }
  return e * LN2 + 2 * s;
}

export function dpow(x, y) {
  if (x === 0) return y > 0 ? 0 : Infinity;
  if (x < 0) return NaN;
  return dexp(y * dlog(x));
}

function sinPoly(r) { // |r| <= pi/4
  const r2 = r * r;
  let t = r, s = r;
  for (let i = 1; i <= 9; i++) { t *= -r2 / ((2 * i) * (2 * i + 1)); s += t; }
  return s;
}
function cosPoly(r) {
  const r2 = r * r;
  let t = 1, s = 1;
  for (let i = 1; i <= 9; i++) { t *= -r2 / ((2 * i - 1) * (2 * i)); s += t; }
  return s;
}
function quadrant(x) {
  const k = Math.round(x / TWO_PI);
  const r = x - k * TWO_PI;
  const q = Math.round(r / HALF_PI);
  return [((q % 4) + 4) % 4, r - q * HALF_PI];
}
export function dsin(x) {
  const [q, r] = quadrant(x);
  return q === 0 ? sinPoly(r) : q === 1 ? cosPoly(r) : q === 2 ? -sinPoly(r) : -cosPoly(r);
}
export function dcos(x) {
  const [q, r] = quadrant(x);
  return q === 0 ? cosPoly(r) : q === 1 ? -sinPoly(r) : q === 2 ? -cosPoly(r) : sinPoly(r);
}

export function datan(x) {
  if (x !== x) return NaN;
  if (x < 0) return -datan(-x);
  if (x > 1) return HALF_PI - datan(1 / x);
  // two halvings: atan(x) = 2 atan(x / (1 + sqrt(1 + x^2)))
  let y = x, mult = 1;
  for (let i = 0; i < 2; i++) { y = y / (1 + Math.sqrt(1 + y * y)); mult *= 2; }
  const y2 = y * y;
  let s = 0, p = y;
  for (let n = 1; n <= 25; n += 2) { s += ((n & 2) ? -p : p) / n; p *= y2; }
  return mult * s;
}

export function datan2(y, x) {
  if (x > 0) return datan(y / x);
  if (x < 0) return y >= 0 ? datan(y / x) + PI : datan(y / x) - PI;
  return y > 0 ? HALF_PI : y < 0 ? -HALF_PI : 0;
}

export function dacos(x) {
  if (x >= 1) return 0;
  if (x <= -1) return PI;
  return datan2(Math.sqrt(1 - x * x), x);
}

export { PI, TWO_PI, HALF_PI };
