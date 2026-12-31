// climate5's copy of the design consult's atmosphere (port4/weather.mjs, 2026-12-23), unchanged in its
// dynamics and column physics. One seam addition for an outside surface: the host may fill LandAlbedo and
// SeaAlbedo (per tile, per cell) in read(); where it does, the radiation uses them instead of the built-in
// albedo law (climate5 supplies v3's albedos under the amber star). Unfilled (NaN), behaviour is unchanged.
// Seam addition 2: setStar({vapour, dry, cloudReflect, cloudAbsorb, rayleigh}) scales the shortwave for a cooler star;
// seam addition 3 (round 3): setStar also takes band, vapourBand, cloudBand (band-limited absorption) and flux;
// the default (all 1) is unchanged behaviour.
// A hydrostatic multi-level atmosphere. Numerical routines below are translated from
// the C++ reference headers. Everything needed at runtime is in this file.
// All floating state uses binary64. Flat arrays index longitude fastest.
// The star direction is for the middle of the hour, in the game's [x,y,z] frame.

const MAGIC = 0x344d4347;  // "GCM4", little endian
const FORMAT = 1;
const HEADER = 32;

function dimensions(T, L) {
  if (!(T === 15 || T === 21 || T === 31))
    throw new RangeError('Supported truncations are T15, T21 and T31');
  if (!(L === 7 || L === 5 || L === 8 || L === 10))
    throw new RangeError('Expected 5, 7, 8 or 10 levels');
}

// The spherical transforms use the immutable dimensions and the working arrays
// of the selected world. Passing these explicitly also keeps clones on one code path.
function inverseRow(ops, q, a, start) {
  const {T, N, M, coss, sins, ar, ai, line} = ops;

  for (let i = 0; i < N; i++) line[i] = ar[q * M];
  for (let m = 1; m <= T; m++) {
    let re = 2 * ar[q * M + m], im = 2 * ai[q * M + m];
    let k = m * N;
    for (let i = 0; i < N; i++) line[i] += coss[k + i] * re - sins[k + i] * im;
  }
  for (let i = 0; i < N; i++) a[start + i] = line[i];
}
function forwardRow(ops, q, a, start, j) {
  const {T, N, M, gw, coss, sins, ar, ai} = ops;

  for (let m = 0; m <= T; m++) {
    let re = 0, im = 0;
    let k = m * N;
    for (let i = 0; i < N; i++) {
      re += coss[k + i] * a[start + i];
      im -= sins[k + i] * a[start + i];
    }
    ar[q * M + m] = re * (gw[j] / N);
    ai[q * M + m] = im * (gw[j] / N);
  }
}
function airGrid(ops) {
  const {T, L, J, N, K, S, M, W, U, V, Temp, X, vort, divg, Tx, Ty, basis, east, north, invLap, ar, ai} =
      ops;

  for (let k = 0; k < L; k++) {
    for (let j = 0; j < J; j++) {
      for (let m = 0; m <= T; m++) {
        let ur = 0, ui = 0, vr = 0, vi = 0, zr = 0, zi = 0, dr = 0, di = 0, tr = 0, ti = 0, xr = 0,
            xi = 0, yr = 0, yi = 0;
        for (let l = m; l <= T; l++) {
          let p = mode(T, l, m), z = j * S + p, h = k * W + 2 * p;
          let a = X[h], b = X[h + 1], c = X[h + L * W], d = X[h + L * W + 1], e = X[h + 2 * L * W],
              f = X[h + 2 * L * W + 1];
          let P = basis[z], H = north[z], B = east[z], iv = invLap[p];
          ur += iv * (H * a + B * d);
          ui += iv * (H * b - B * c);
          vr += iv * (B * b - H * c);
          vi += iv * (-B * a - H * d);
          zr += P * a;
          zi += P * b;
          dr += P * c;
          di += P * d;
          tr += P * e;
          ti += P * f;
          xr -= B * f;
          xi += B * e;
          yr += H * e;
          yi += H * f;
        }
        ar[m] = ur;
        ai[m] = ui;
        ar[M + m] = vr;
        ai[M + m] = vi;
        ar[2 * M + m] = zr;
        ai[2 * M + m] = zi;
        ar[3 * M + m] = dr;
        ai[3 * M + m] = di;
        ar[4 * M + m] = tr;
        ai[4 * M + m] = ti;
        ar[5 * M + m] = xr;
        ai[5 * M + m] = xi;
        ar[6 * M + m] = yr;
        ai[6 * M + m] = yi;
      }
      let o = k * K + j * N;
      inverseRow(ops, 0, U, o);
      inverseRow(ops, 1, V, o);
      inverseRow(ops, 2, vort, o);
      inverseRow(ops, 3, divg, o);
      inverseRow(ops, 4, Temp, o);
      inverseRow(ops, 5, Tx, o);
      inverseRow(ops, 6, Ty, o);
    }
  }
}
function analyze(ops, physics) {
  const {
    T,
    L,
    J,
    N,
    K,
    S,
    M,
    W,
    NS,
    R,
    Tend,
    Source,
    Pt,
    AU,
    AV,
    AT,
    Bern,
    basis,
    east,
    north,
    lap,
    ar,
    ai
  } = ops;

  for (let h = 0; h < NS; h++) {
    if (physics == 1)
      Source[h] = 0;
    else
      Tend[h] = 0;
  }
  for (let k = 0; k < L; k++) {
    for (let j = 0; j < J; j++) {
      let o = k * K + j * N;
      forwardRow(ops, 0, AU, o, j);
      forwardRow(ops, 1, AV, o, j);
      forwardRow(ops, 2, AT, o, j);
      if (physics == 0)
        forwardRow(ops, 3, Bern, o, j);
      for (let m = 0; m <= T; m++) {
        let ur = ar[m], ui = ai[m], vr = ar[M + m], vi = ai[M + m], tr = ar[2 * M + m],
            ti = ai[2 * M + m];
        let br = ar[3 * M + m] / R, bi = ai[3 * M + m] / R;
        for (let l = m; l <= T; l++) {
          let p = mode(T, l, m), z = j * S + p, h = k * W + 2 * p;
          let B = east[z], H = north[z], P = basis[z];
          if (physics == 0) {
            Tend[h] += H * ur - B * vi;
            Tend[h + 1] += H * ui + B * vr;
            Tend[h + L * W] += P * lap[p] * br - B * ui - H * vr;
            Tend[h + L * W + 1] += P * lap[p] * bi + B * ur - H * vi;
            Tend[h + 2 * L * W] += P * tr;
            Tend[h + 2 * L * W + 1] += P * ti;
          } else {
            Source[h] += H * ur - B * vi;
            Source[h + 1] += H * ui + B * vr;
            Source[h + L * W] += -B * ui - H * vr;
            Source[h + L * W + 1] += B * ur - H * vi;
            Source[h + 2 * L * W] += P * tr;
            Source[h + 2 * L * W + 1] += P * ti;
          }
        }
      }
    }
  }
  if (physics == 0)
    scalarAnalysis(ops, Pt, 0, Tend, 3 * L * W);
}
function scalarAnalysis(ops, a, offset, b, pos) {
  const {T, J, N, S, W, basis, ar, ai} = ops;

  for (let z = 0; z < W; z++) b[pos + z] = 0;
  for (let j = 0; j < J; j++) {
    forwardRow(ops, 0, a, offset + j * N, j);
    for (let m = 0; m <= T; m++) {
      for (let l = m; l <= T; l++) {
        let p = mode(T, l, m);
        let f = basis[j * S + p];
        b[pos + 2 * p] += ar[m] * f;
        b[pos + 2 * p + 1] += ai[m] * f;
      }
    }
  }
}
function mode(T, l, m) {
  return m * (2 * T + 3 - m) / 2 + l - m;
}

// Every call makes an independent world. Immutable operator tables and all scratch space
// belong to this world. No save or forecast depends on the most recent world stepped.
function makeWorld(options, restore) {
  const TRUNC = options.T, LEVELS = options.L;
  dimensions(TRUNC, LEVELS);

  // Multi-level hydrostatic spectral atmosphere. Coordinates and physical constants in SI.

  const T = TRUNC, L = LEVELS, J = T == 15 ? 24 : (T == 21 ? 32 : 48), N = 2 * J, K = J * N;
  const S = (T + 1) * (T + 2) / 2, M = T + 1, W = 2 * S, NS = (3 * L + 1) * W, LK = L * K;
  const PI = 3.141592653589793, R = 6371000., CP = 1004., RD = 287., G = 9.81;
  const DAY = 86400., Solar = 1361., LV = 2500000., LF = 334000., Ref = 270.;
  const Steps = T == 31 ? 3 : 2;
  const DT = 3600. / Steps;
  const edge = new Float64Array(L + 1), ds = new Float64Array(L), sigma = new Float64Array(L),
      alphaH = new Float64Array(L), logH = new Float64Array(L), mu = new Float64Array(J),
      gw = new Float64Array(J), co = new Float64Array(J);
  const Land = new Float64Array(K), Height = new Float64Array(K), Ps = new Float64Array(K),
      U = new Float64Array(LK), V = new Float64Array(LK), Temp = new Float64Array(LK),
      Q = new Float64Array(LK), Cloud = new Float64Array(LK);
  const X = new Float64Array(NS), Prev = new Float64Array(NS), Tend = new Float64Array(NS),
      Source = new Float64Array(NS);
  const vort = new Float64Array(LK), divg = new Float64Array(LK), Tx = new Float64Array(LK),
      Ty = new Float64Array(LK), logP = new Float64Array(K), px = new Float64Array(K),
      py = new Float64Array(K), Pt = new Float64Array(K);
  const AU = new Float64Array(LK), AV = new Float64Array(LK), AT = new Float64Array(LK),
      Bern = new Float64Array(LK), Omega = new Float64Array(LK);
  let MassTarget = 100000., currentOmega = 0., filterStrength = .04;
  let dryMode = 0, stepCount = 0;

  // spectral.h
  // Normalized Legendre functions and derivatives at the Gaussian points.
  // Complex modes are adjacent doubles, m>=0 only. The inverse adds conjugates.
  const basis = new Float64Array(J * S), east = new Float64Array(J * S), north = new Float64Array(J * S),
      lap = new Float64Array(S), invLap = new Float64Array(S), damp = new Float64Array(S),
      coss = new Float64Array(N * M), sins = new Float64Array(N * M);
  const degree = new Int32Array(S);
  const ar = new Float64Array(7 * M), ai = new Float64Array(7 * M), line = new Float64Array(N);

  function setupSpectral() {
    for (let m = 0; m <= T; m++) {
      for (let i = 0; i < N; i++) {
        let a = 2 * PI / N * i * m;
        coss[m * N + i] = Math.cos(a);
        sins[m * N + i] = Math.sin(a);
      }
      for (let l = m; l <= T; l++) {
        let p = mode(T, l, m);
        degree[p] = l;
        lap[p] = l * (l + 1);
        invLap[p] = l == 0 ? 0 : 1. / lap[p];
        let x = lap[p] / (T * (T + 1));
        damp[p] = x * x * x * x / (.12 * DAY);
      }
    }
    for (let j = 0; j < J; j++) {
      let x = -Math.cos(PI * (j + .75) / (J + .5)), dp = 0;
      for (let it = 0; it < 10; it++) {
        let last = 0, p = 1;
        for (let l = 1; l <= J; l++) {
          let tmp = p;
          p = ((2 * l - 1) * x * p - (l - 1) * last) / l;
          last = tmp;
        }
        dp = J * (last - x * p) / (1 - x * x);
        x -= p / dp;
      }
      mu[j] = x;
      gw[j] = 2 / ((1 - x * x) * dp * dp);
      co[j] = Math.sqrt(1 - x * x);
      let pmm = Math.sqrt(.5);
      for (let m = 0; m <= T; m++) {
        if (m > 0)
          pmm *= co[j] * Math.sqrt((2. * m + 1) / (2 * m));
        let a = 0, b = 0;
        for (let l = m; l <= T; l++) {
          let p = pmm;
          if (l > m)
            p = Math.sqrt((4. * l * l - 1) / (l * l - m * m)) *
                (x * b - a * Math.sqrt(1. * ((l - 1) * (l - 1) - m * m) / (4. * (l - 1) * (l - 1) - 1)));
          let z = j * S + mode(T, l, m);
          basis[z] = p;
          east[z] = m * p / co[j];
          north[z] = (Math.sqrt((l * l - m * m) * (2. * l + 1) / (2 * l - 1)) * b - l * x * p) / co[j];
          a = b;
          b = p;
        }
      }
    }
  }
  // Use contiguous reductions. No platform FFT plan or thread-dependent sums.

  function pressureGrid() {
    for (let j = 0; j < J; j++) {
      for (let m = 0; m <= T; m++) {
        let pr = 0, pi = 0, xr = 0, xi = 0, yr = 0, yi = 0;
        for (let l = m; l <= T; l++) {
          let p = mode(T, l, m), z = j * S + p, h = 3 * L * W + 2 * p;
          let u = X[h], v = X[h + 1];
          pr += basis[z] * u;
          pi += basis[z] * v;
          xr -= east[z] * v;
          xi += east[z] * u;
          yr += north[z] * u;
          yi += north[z] * v;
        }
        ar[m] = pr;
        ai[m] = pi;
        ar[M + m] = xr;
        ai[M + m] = xi;
        ar[2 * M + m] = yr;
        ai[2 * M + m] = yi;
      }
      inverseRow(ops, 0, logP, j * N);
      inverseRow(ops, 1, px, j * N);
      inverseRow(ops, 2, py, j * N);
    }
    let sum = 0;
    for (let i = 0; i < K; i++) {
      Ps[i] = 100000. * Math.exp(logP[i]);
      sum += Ps[i] * gw[Math.trunc(i / N)];
    }
    let f = MassTarget * 2 * N / sum;
    X[3 * L * W] += Math.sqrt(2.) * Math.log(f);
    for (let i = 0; i < K; i++) Ps[i] *= f;
  }

  // Analysis of acceleration, temperature tendency, and the Bernoulli gradient.

  // dynamics.h
  // Simmons-Burridge sigma differences. All vorticities and divergences scaled by R.
  // The semi-implicit reference state is motionless, isothermal, with a flat bottom.
  const MA = new Float64Array(L * (L + 1)), MC = new Float64Array((L + 1) * L),
      solver = new Float64Array(2 * M * L * L);
  const sigDot = new Float64Array((L + 1) * K);
  function setupDynamics() {
    edge[0] = 0;
    if (L == 10) {
      edge[1] = .05;
      edge[2] = .11;
      edge[3] = .20;
      edge[4] = .30;
      edge[5] = .42;
      edge[6] = .56;
      edge[7] = .70;
      edge[8] = .82;
      edge[9] = .92;
    } else if (L == 8) {
      edge[1] = .08;
      edge[2] = .19;
      edge[3] = .32;
      edge[4] = .46;
      edge[5] = .61;
      edge[6] = .76;
      edge[7] = .90;
    } else if (L == 7) {
      edge[1] = .15;
      edge[2] = .30;
      edge[3] = .48;
      edge[4] = .65;
      edge[5] = .81;
      edge[6] = .93;
    } else {
      edge[1] = .20;
      edge[2] = .40;
      edge[3] = .62;
      edge[4] = .85;
    }
    edge[L] = 1;
    for (let k = 0; k < L; k++) {
      ds[k] = edge[k + 1] - edge[k];
      sigma[k] = .5 * (edge[k] + edge[k + 1]);
      logH[k] = k == 0 ? 0 : Math.log(edge[k + 1] / edge[k]);
      alphaH[k] = 1 - edge[k] / ds[k] * logH[k];
    }
    for (let k = 0; k < L; k++) {
      for (let j = 0; j < L; j++) {
        MA[k * (L + 1) + j] = RD / R * (j == k ? alphaH[k] : (j > k ? logH[j] : 0.));
        MC[k * L + j] =
            -RD * Ref / (R * CP) * (j == k ? alphaH[k] : (j < k ? logH[k] * ds[j] / ds[k] : 0.));
      }
      MA[k * (L + 1) + L] = RD * Ref / R;
      MC[L * L + k] = -ds[k] / R;
    }
    let mat = work_setupDynamics_mat;
    for (let s = 0; s < 2; s++) {
      let dt = s == 0 ? .5 * DT : DT;
      for (let l = 0; l <= T; l++) {
        let off = (s * M + l) * L * L;
        for (let a = 0; a < L; a++) {
          for (let b = 0; b < L; b++) {
            let v = 0;
            for (let k = 0; k <= L; k++) v += MA[a * (L + 1) + k] * MC[k * L + b];
            solver[off + a * L + b] = a == b ? 1 : 0;
            mat[a * L + b] = (a == b ? 1. : 0.) - dt * dt * l * (l + 1) * v;
          }
        }
        for (let k = 0; k < L; k++) {
          let f = 1 / mat[k * L + k];
          for (let b = 0; b < L; b++) {
            mat[k * L + b] *= f;
            solver[off + k * L + b] *= f;
          }
          for (let a = 0; a < L; a++) {
            if (a != k) {
              f = mat[a * L + k];
              for (let b = 0; b < L; b++) {
                mat[a * L + b] -= f * mat[k * L + b];
                solver[off + a * L + b] -= f * solver[off + k * L + b];
              }
            }
          }
        }
      }
    }
  }
  function vertical(a, h, k) {
    let top = k > 0 ? sigDot[h] * (a[h] - a[h - K]) : 0.;
    let bot = k < L - 1 ? sigDot[h + K] * (a[h + K] - a[h]) : 0.;
    return (top + bot) * .5 / ds[k];
  }
  function dynamicalForcing() {
    for (let i = 0; i < K; i++) {
      let sum = 0;
      for (let k = 0; k < L; k++) {
        let h = k * K + i;
        let adv = (U[h] * px[i] + V[h] * py[i]) / R;
        let mass = divg[h] / R + adv;
        // Layer-mean omega/p in the Simmons-Burridge energy-conserving difference.
        Omega[h] = adv - (sum * logH[k] / ds[k] + mass * alphaH[k]);
        sum += ds[k] * mass;
        sigDot[h + K] = -sum;
      }
      Pt[i] = -sum;
      for (let k = 1; k < L; k++) sigDot[k * K + i] += edge[k] * sum;
      sigDot[L * K + i] = 0;
      let phi = G * Height[i];
      let j = Math.trunc(i / N);
      for (let k = L - 1; k >= 0; k--) {
        let h = k * K + i;
        let temp = Temp[h], u = U[h], v = V[h];
        let tv = temp;
        if (dryMode == 0)
          tv = temp * (1 + .608 * Q[h] - Cloud[h]);
        let f = 2 * currentOmega * mu[j] + vort[h] / R;
        let fu = f * v - RD * tv * px[i] / R - vertical(U, h, k);
        let fv = -f * u - RD * tv * py[i] / R - vertical(V, h, k);
        let ft = RD / CP * tv * Omega[h] - (u * Tx[h] + v * Ty[h]) / R - vertical(Temp, h, k);
        Bern[h] = phi + RD * alphaH[k] * tv + .5 * (u * u + v * v);
        phi += RD * logH[k] * tv;
        if (dryMode == 1) {
          let r = sigma[k] * Ps[i] / 100000.;
          let x = Math.log(r);
          let eq = Math.max(
              200., (315. - 60 * mu[j] * mu[j] - 10 * co[j] * co[j] * x) * Math.exp((RD / CP) * x));
          let bl = Math.max(0., (sigma[k] - .7) / .3);
          let cc = co[j] * co[j];
          let relax = (.025 + .225 * bl * cc * cc) / DAY;
          ft += relax * (eq - temp);
          fu -= bl * u / DAY;
          fv -= bl * v / DAY;
        }
        AU[h] = fu;
        AV[h] = fv;
        AT[h] = ft;
      }
    }
    analyze(ops, 0);
  }
  // One-level semi-implicit startup, then centred leapfrog with a Robert-Asselin filter.
  // delta = X(n+1)+X(n-1)-2 X(n), implicit linear contribution is dt * L delta.
  function timeAdvance() {
    let b = work_timeAdvance_b, d = work_timeAdvance_d, a = work_timeAdvance_a;
    let started = stepCount == 0 ? 0 : 1;
    let dt = started == 0 ? .5 * DT : DT;
    for (let u = 0; u < W; u++) {
      let p = Math.trunc(u / 2);
      let ll = lap[p];
      let off = (started * M + degree[p]) * L * L;
      for (let k = 0; k <= L; k++) {
        let h = (2 * L + k) * W + u;
        b[k] = 2 * ((Prev[h] - X[h]) + dt * Tend[h]);
      }
      for (let k = 0; k < L; k++) {
        let v = 0;
        for (let j = 0; j <= L; j++) v += MA[k * (L + 1) + j] * b[j];
        let h = (L + k) * W + u;
        a[k] = 2 * ((Prev[h] - X[h]) + dt * Tend[h]) + dt * ll * v;
      }
      for (let k = 0; k < L; k++) {
        let v = 0;
        for (let j = 0; j < L; j++) v += solver[off + k * L + j] * a[j];
        d[k] = v;
      }
      for (let k = 0; k <= L; k++) {
        let v = 0;
        for (let j = 0; j < L; j++) v += MC[k * L + j] * d[j];
        b[k] += dt * v;
      }
      for (let k = 0; k <= 3 * L; k++) {
        let h = k * W + u;
        let delta = k < L ? 2 * ((Prev[h] - X[h]) + dt * Tend[h]) : (k < 2 * L ? d[k - L] : b[k - 2 * L]);
        let old = X[h];
        let diff = damp[p];
        if (k == 3 * L)
          diff *= .2;
        if (k >= L && k < 2 * L)
          diff *= 1.5;
        let val = (2 * old - Prev[h] + delta) / (1 + 2 * dt * diff);
        let s = dryMode == 1 ? 0. : Source[h];
        Prev[h] = old + (started == 0 ? 0. : filterStrength * (val + Prev[h] - 2 * old)) + s;
        X[h] = val + s;
      }
    }
    stepCount++;
  }

  // physics.h
  // Per-call physical tendencies, all in SI. The host supplies L,K,ds,sigma,Land,Ps,
  // U,V,Temp,Q,Cloud and the constants LV,LF,CP,RD,G,DAY,Solar. Top level first.
  // A mm of water is a kg/m². All moisture fields in the air are kg/kg of dry air.
  //
  // Six prognostics used by the example surface. Land and sea tiles use their own area.
  const LandH = new Float64Array(K), SeaH = new Float64Array(K), Bucket = new Float64Array(K),
      SnowMass = new Float64Array(K), SeaMass = new Float64Array(K), RunoffStore = new Float64Array(K);
  // Boundary data supplied TO the air, in addition to the static mosaic fraction.
  const LandT = new Float64Array(K), SeaT = new Float64Array(K), LandWet = new Float64Array(K),
      LandAvailable = new Float64Array(K), SeaAvailable = new Float64Array(K);
  const IceFraction = new Float64Array(K), SnowFraction = new Float64Array(K);
  // climate5 seam addition: an external surface may supply its own tile albedos (NaN: use the built-in law)
  const LandAlbedo = new Float64Array(K).fill(NaN), SeaAlbedo = new Float64Array(K).fill(NaN);
  // Returned fluxes over this call. Heating J/m², water kg/m² and stress impulse Pa s.
  const LandFlux = new Float64Array(K), SeaFlux = new Float64Array(K), LandEv = new Float64Array(K),
      SeaEv = new Float64Array(K);
  const Rain = new Float64Array(K), Snowfall = new Float64Array(K), Evap = new Float64Array(K),
      TOA = new Float64Array(K), SurfaceNet = new Float64Array(K), Sens = new Float64Array(K);
  const SWAbs = new Float64Array(K), OLR = new Float64Array(K), ConvRain = new Float64Array(K),
      StressX = new Float64Array(K), StressY = new Float64Array(K), Runoff = new Float64Array(K);
  // Effective fractional cover and mean shortwave optical depth of the carried cloud.
  const CloudCover = new Float64Array(K), Optical = new Float64Array(K);

  const freezing4 = 273.15;
  const soilCap4 = 8.0e5;
  const waterCap4 = 1.67e7;
  const iceCap4 = 2.0e6;
  const iceLimit4 = 600.;
  const dryOptical4 = 1.3;
  const vapourOptical4 = .090;
  const window4 = .05;
  const solarAbs4 = 0.14;
  const solarVapour4 = 0.0055;
  const cloudScale4 = 0.035;
  const opticalScale4 = 145.0;
  // climate5 seam addition 2: the star's spectrum. The shortwave above was built for a star like the Sun. A host may
  // set factors for a cooler star (setStar): water-vapour absorption of the beam, the dry-air absorption, cloud
  // reflectance and cloud absorption, and the clear-sky loss to space (the 4% below, treated as Rayleigh backscatter).
  // Defaults are 1 (unchanged). Not saved: the host sets them after create or load.
  let starVapour = 1., starDry = 1., starCloudReflect = 1., starCloudAbsorb = 1., starRayleigh = 1.;
  // Seam addition 3 (round 3): band-limited absorption and the star's flux. With starBand = f > 0 the beam is split
  // into the share f that falls in water-vapour bands and the window share 1 - f. Only the band share is absorbed by
  // vapour (coefficient starVapourBand x solarVapour4) and by cloud (starCloudBand x .018), so neither can take more
  // than f of the beam; the window share passes both and meets only the dry-air absorption and the cloud's scattering.
  // starBand = 0 (default) keeps the single-stream form above. starFlux multiplies the star's flux (default 1).
  // StarIncoming holds each cell's incoming flux at the top of the air (W/m2), for the host's planetary albedo.
  let starBand = 0., starVapourBand = 1., starCloudBand = 1., starFlux = 1.;
  const StarIncoming = new Float64Array(K);
  // Seam addition 4 (round 5): layer cloud and clear-sky diagnostics, both off by default (bit-identical when off).
  // Layer cloud (setLayerCloud({on, rhc, ksA, ksB, rho0, h0})) adds the cloud the carried scheme lacks, as a
  // radiatively active diagnostic: at each level but the lowest, a relative-humidity cloud of the Slingo (1987) form,
  // C = ((RH - rhc) / (1 - rhc))^2 above rhc; at the boundary-layer top (the level nearest sigma 0.85), over the sea
  // share, marine stratus from the lower-tropospheric stability by Klein & Hartmann (1993), C = ksA * LTS + ksB with
  // LTS = theta(700 hPa) - theta(surface air). Its in-cloud water is the CCM3 profile (Kiehl et al. 1998), liquid
  // density rho0 exp(-z / hl) with hl = h0 ln(1 + precipitable water in mm), over the layer's depth; its optical depth
  // follows from that water as the carried cloud's does (opticalScale4, which is Stephens' 3 LWP / (2 rho_w r_e) at
  // r_e = 10 um; ice by CCM3's phase split, see below). Within a level it overlaps the carried cloud maximally (it adds only where the carried cloud is not);
  // its water is not taken from the vapour (diagnostic, as in Slingo-type schemes). The column's total cover is
  // reported by maximum-random overlap in LayerCover, its optical depth in LayerOptical; CloudCover and Optical stay
  // the carried cloud's. Clear-sky (setClearSky(true)): ClearSW, ClearOLR hold each cell's top-of-air absorbed
  // shortwave and outgoing longwave with no cloud at all (W/m2), for cloud radiative effects. Neither is saved.
  let layerCloud = 0, lcRhc = .80, lcKsA = .057, lcKsB = -.5573, lcRho0 = .21e-3, lcH0 = 700., clearSky = 0;
  const LayerCover = new Float64Array(K), LayerOptical = new Float64Array(K), ClearSW = new Float64Array(K), ClearOLR = new Float64Array(K);
  const humidityTarget4 = .70;
  const adjustmentTime4 = 7200.;
  const directFraction4 = 0.7;
  const autoTime4 = 7200.0;
  const reevapTime4 = 10800.0;

  function unit4(x) {
    return Math.min(1., Math.max(0., x));
  }
  function thermal4(t) {
    let s = t * t;
    return 5.670374419e-8 * s * s;
  }
  // Liquid saturation. Bound the partial pressure for the dilute-air model.
  function qsat4(t, p) {
    let e = Math.min(.22 * p, 611.2 * Math.exp(5423. * (1. / 273.15 - 1. / Math.max(100., t))));
    return .622 * e / (p - .378 * e);
  }
  function dqdt4(t, sat) {
    return 5423. * sat * (1. + (.378 / .622) * sat) / (t * t);
  }
  function surfaceEnergy(i) {
    return Land[i] * LandH[i] + (1. - Land[i]) * SeaH[i];
  }
  function surfaceWater(i) {
    return Land[i] * (Bucket[i] + SnowMass[i] + RunoffStore[i]) + (1. - Land[i]) * SeaMass[i];
  }
  function landTemp4(i) {
    return freezing4 + (LandH[i] + LF * SnowMass[i]) / soilCap4;
  }
  function seaTemp4(i) {
    let latent = LF * Math.min(SeaMass[i], iceLimit4);
    return freezing4 + Math.max(0., SeaH[i]) / waterCap4 + Math.min(0., SeaH[i] + latent) / iceCap4;
  }
  function groundTemp(i) {
    return Land[i] * landTemp4(i) + (1. - Land[i]) * seaTemp4(i);
  }
  function readSurface(i) {
    LandT[i] = landTemp4(i);
    SeaT[i] = seaTemp4(i);
    IceFraction[i] = unit4(-SeaH[i] / (LF * iceLimit4));
    SnowFraction[i] = unit4(SnowMass[i] / 20.);
    LandWet[i] = Math.max(SnowFraction[i], unit4(Bucket[i] / 75.));
    LandAvailable[i] = Bucket[i] + SnowMass[i];
    SeaAvailable[i] = SeaMass[i];
  }
  function initSurface(i, groundK) {
    SeaMass[i] = 50000.;
    RunoffStore[i] = 0.;
    Bucket[i] = 100.;
    SnowMass[i] = 0.;
    LandH[i] = soilCap4 * (groundK - freezing4);
    SeaH[i] = groundK >= freezing4 ? waterCap4 * (groundK - freezing4) :
                                     iceCap4 * (groundK - freezing4) - LF * iceLimit4;
    readSurface(i);
  }
  function updateSurface(i) {
    Runoff[i] = 0.;
    if (Land[i] > 0.) {
      LandH[i] += LandFlux[i];
      let sublimation = Math.min(SnowMass[i], LandEv[i]);
      SnowMass[i] += Snowfall[i] - sublimation;
      Bucket[i] += Rain[i] - (LandEv[i] - sublimation);
      // Snow has enthalpy -LF relative to liquid. Melting at zero sensible
      // heat transfers mass and leaves total surface enthalpy unchanged.
      let melt = Math.min(SnowMass[i], Math.max(0., SnowMass[i] + LandH[i] / LF));
      SnowMass[i] -= melt;
      Bucket[i] += melt;
      let spill = Math.max(0., Bucket[i] - 150.);
      Bucket[i] -= spill;
      RunoffStore[i] += spill;
      Runoff[i] = Land[i] * spill;
    }
    if (Land[i] < 1.) {
      SeaH[i] += SeaFlux[i];
      SeaMass[i] += Rain[i] + Snowfall[i] - SeaEv[i];
    }
  }
  // Equal and opposite energy flux at the bottom boundary. Tile-specific bulk exchange.
  // All velocities are relative to the ground. Frictional dissipation heats the air.
  function surfaceExchange(i, dt) {
    let b = (L - 1) * K + i;
    let p = Ps[i];
    let m = p * ds[L - 1] / G;
    let theta = Temp[b] * thetaFactor;
    let rho = p / (RD * theta);
    let speed2 = U[b] * U[b] + V[b] * V[b];
    let speed = Math.sqrt(speed2 + 9.);
    let dz = RD * Temp[b] * (1. - sigma[L - 1]) / G;
    let ri = G * dz / (theta * (speed2 + 9.));
    let land = Land[i];
    let heat = 0.;
    let drag = 0.;
    LandEv[i] = 0.;
    SeaEv[i] = 0.;
    for (let tile = 0; tile < 2; tile++) {
      let weight = tile == 0 ? land : 1. - land;
      if (weight <= 0.)
        continue;
      let ts = tile == 0 ? LandT[i] : SeaT[i];
      let wet = tile == 0 ? LandWet[i] : 1.;
      let available = tile == 0 ? LandAvailable[i] : SeaAvailable[i];
      let ch = tile == 0 ? .0020 : .00145;
      let cd = tile == 0 ? .0032 : .0014;
      let stability = ri * (theta - ts);
      let reduction = stability >= 0. ? .25 + .75 / (1. + 5. * stability) : 1. + .35 * unit4(-stability);
      let exchanged = dt * rho * speed * reduction;
      let airMass = exchanged * ch;
      let sensible = CP * airMass * (ts - theta) / (1. + airMass / m);
      let sat = qsat4(ts, p);
      let water =
          Math.min(available, wet * airMass * Math.max(0., sat - Q[b]) / (1. + wet * airMass / m));
      drag += weight * cd * exchanged;
      heat += weight * sensible;
      if (tile == 0) {
        LandEv[i] = water;
        LandFlux[i] -= sensible + LV * water;
      } else {
        SeaEv[i] = water;
        SeaFlux[i] -= sensible + LV * water;
      }
    }
    Sens[i] = heat;
    Evap[i] = land * LandEv[i] + (1. - land) * SeaEv[i];
    let ratio = 1. / (1. + drag / m);
    StressX[i] = m * (1. - ratio) * U[b];
    StressY[i] = m * (1. - ratio) * V[b];
    U[b] *= ratio;
    V[b] *= ratio;
    Temp[b] += (heat / m + .5 * speed2 * (1. - ratio * ratio)) / CP;
    Q[b] += Evap[i] / m;
  }
  // Single, implicit mass exchange at each vertical interface. Adjacent slabs
  // approach a common potential temperature. Return kinetic energy lost in mixing.
  function mixing4(i, dt) {
    for (let k = L - 1; k > 0; k--) {
      let b = k * K + i;
      let a = b - K;
      let factor = mixFactor[k];
      let excess = Temp[b] - Temp[a] * factor;
      let buoyancy = excess + .61 * (Temp[b] * Q[b] - Temp[a] * factor * Q[a]);
      let rate = Math.max(0., buoyancy) / 3600.;
      if (k == L - 1) {
        rate += 1. / (36. * 3600.) + unit4((buoyancy + 4.) / 4.) / (5. * 3600.);
      }
      if (rate <= 0.)
        continue;
      let mix = dt * rate / (1. + dt * rate);
      let lower = ds[k];
      let upper = ds[k - 1];
      let amin = mix * lower / (lower + upper);
      let bmin = mix * upper / (lower + upper);
      let dU = U[b] - U[a];
      let dV = V[b] - V[a];
      let dQ = Q[b] - Q[a];
      let dC = Cloud[b] - Cloud[a];
      let diss = .5 * mix * (2. - mix) * lower * upper * (dU * dU + dV * dV) /
          (CP * (lower + upper) * (lower + upper));
      U[b] -= bmin * dU;
      V[b] -= bmin * dV;
      U[a] += amin * dU;
      V[a] += amin * dV;
      Q[b] -= bmin * dQ;
      Q[a] += amin * dQ;
      Cloud[b] -= bmin * dC;
      Cloud[a] += amin * dC;
      Temp[b] += diss - mix * upper * excess / (upper + lower * factor);
      Temp[a] += diss + mix * lower * excess / (upper + lower * factor);
    }
  }
  // Hydrostatic grey two-stream radiation. Reflecting shortwave layers are
  // added from the surface upward and then illuminated from the top down.
  function radiation4(i, dt, sun) {
    let reflect = work_radiation4_reflect, transit = work_radiation4_transit,
        emiss = work_radiation4_emiss, source = work_radiation4_source, flux = work_radiation4_flux;
    let land = Land[i];
    let incoming = Solar * starFlux * Math.max(0., sun);
    StarIncoming[i] = incoming;
    let mu = .55 + .45 * Math.max(0., sun);
    let reflectW = work_radiation4_reflectW, transitW = work_radiation4_transitW, belowW = 0.;
    let alLand = LandAlbedo[i] === LandAlbedo[i] ? LandAlbedo[i] : .18 + .32 * SnowFraction[i];
    let alSea = SeaAlbedo[i] === SeaAlbedo[i] ? SeaAlbedo[i] : .07 + .05 * (1. - sun) * (1. - sun) + .31 * IceFraction[i];
    let albedo = land * alLand + (1. - land) * alSea;
    let below = albedo;
    let blackLand = thermal4(LandT[i]);
    let blackSea = thermal4(SeaT[i]);
    let surfaceBlack = land * blackLand + (1. - land) * blackSea;
    let up = (1. - window4) * surfaceBlack;
    let pw = 0., lts = 0., kInv = 0, mrClear = 1., mrPrev = 0., optSum = 0., upClear = up, prodB = 1., prodW = 1.;
    if (layerCloud) {
      // precipitable water (kg/m2), the stability LTS and the boundary-layer-top level for the stratus
      let k7 = 0, d7 = 9., d85 = 9.;
      for (let k = 0; k < L; k++) {
        pw += Q[k * K + i] * Ps[i] * ds[k] / G;
        if (Math.abs(sigma[k] - .7) < d7) { d7 = Math.abs(sigma[k] - .7); k7 = k; }
        if (Math.abs(sigma[k] - .85) < d85) { d85 = Math.abs(sigma[k] - .85); kInv = k; }
      }
      // theta referenced to the surface pressure; KH93 take 700 hPa as sigma 0.7
      lts = Temp[k7 * K + i] * Math.pow(1. / sigma[k7], RD / CP) - Temp[(L - 1) * K + i] * thetaFactor;
    }
    for (let k = L - 1; k >= 0; k--) {
      let j = k * K + i;
      let mass = Ps[i] * ds[k] / G;
      let cloud = Cloud[j] * mass;
      let cover = 1. - Math.exp(-cloud / cloudScale4);
      let inCloud = cloud / Math.max(1.e-14, cover);
      let vapour = Q[j] * mass;
      let tau = dryOptical4 * ds[k] * (Ps[i] / 100000.) * (.2 + 1.6 * sigma[k]) +
          vapourOptical4 * vapour * (.25 + .75 * sigma[k]);
      if (layerCloud) {
        let cd = 0.;
        if (k < L - 1) {
          let rh = Q[j] / qsat4(Temp[j], sigma[k] * Ps[i]);
          if (rh > lcRhc) cd = Math.min(1., ((rh - lcRhc) / (1. - lcRhc)) * ((rh - lcRhc) / (1. - lcRhc)));
        }
        if (k === kInv && land < 1.) cd = Math.max(cd, (1. - land) * Math.min(1., Math.max(0., lcKsA * lts + lcKsB)));
        if (cd > cover) {
          let z = RD * Temp[j] / G * Math.log(1. / sigma[k]), dz = RD * Temp[j] / G * ds[k] / sigma[k];
          let lwp = lcRho0 * Math.exp(-z / (lcH0 * Math.log(1. + pw))) * dz;
          // CCM3's ice phase: ice share 0 above -10 C, 1 below -30 C; ice (r_e 30 um, 917 kg/m3) has 0.364 of the
          // optical depth per kg of liquid at 10 um, and about the same ratio of longwave absorption per kg
          let fi = Math.min(1., Math.max(0., (263.15 - Temp[j]) / 20.));
          lwp *= 1. - fi + fi * .364;
          let water = cloud + (cd - cover) * lwp;
          cover = cd;
          inCloud = water / cover;
        }
        // maximum-random overlap for the column's reported cover
        mrClear *= (1. - Math.max(cover, mrPrev)) / (1. - Math.min(mrPrev, .999999));
        mrPrev = cover;
        optSum += opticalScale4 * inCloud * cover;
      }
      if (clearSky) {
        let lwc = 1. - Math.exp(-tau);
        upClear = upClear * (1. - lwc) + (1. - window4) * lwc * thermal4(Temp[j]);
        if (incoming > 0.) {
          let vb = starBand > 0. ? starVapourBand : starVapour;
          let tc = Math.exp(-(starDry * solarAbs4 * ds[k] * Ps[i] / 100000. + vb * solarVapour4 * vapour) * .8 / mu);
          prodB *= tc * tc;
          let tw = Math.exp(-(starDry * solarAbs4 * ds[k] * Ps[i] / 100000.) * .8 / mu);
          prodW *= tw * tw;
        }
      }
      let lw = 1. - Math.exp(-tau) * (1. - cover + cover * Math.exp(-70. * inCloud));
      emiss[k] = lw;
      source[k] = (1. - window4) * lw * thermal4(Temp[j]);
      let upNext = up * (1. - lw) + source[k];
      flux[k] = up - upNext;
      up = upNext;
      reflect[k] = 0.;
      transit[k] = 0.;
      if (incoming > 0.) {
        let swSurvive = starBand > 0. ? Math.exp(
            -(starDry * solarAbs4 * ds[k] * Ps[i] / 100000. + starVapourBand * solarVapour4 * vapour + starCloudBand * .018 * cover) * .8 / mu) :
            Math.exp(
            -(starDry * solarAbs4 * ds[k] * Ps[i] / 100000. + starVapour * solarVapour4 * vapour + starCloudAbsorb * .018 * cover) * .8 / mu);
        let scatter = starCloudReflect * cover * opticalScale4 * inCloud / (7.7 * mu + opticalScale4 * inCloud);
        let r = swSurvive * scatter;
        let t = swSurvive * (1. - scatter);
        let mult = t / (1. - r * below);
        below = r + t * below * mult;
        reflect[k] = below;
        transit[k] = mult;
        if (starBand > 0.) {
          // the window share: dry-air absorption and cloud scattering only
          if (k === L - 1) belowW = albedo;
          let wSurvive = Math.exp(-(starDry * solarAbs4 * ds[k] * Ps[i] / 100000.) * .8 / mu);
          let rw = wSurvive * scatter, tw = wSurvive * (1. - scatter);
          let multW = tw / (1. - rw * belowW);
          belowW = rw + tw * belowW * multW;
          reflectW[k] = belowW;
          transitW[k] = multW;
        }
      }
    }
    let down = 0.;
    let sw = starRayleigh === 1. ? .96 * incoming : (1. - .04 * starRayleigh) * incoming;
    let swAbs = sw * (1. - reflect[0]);
    if (starBand > 0. && incoming > 0.) {
      // two streams, weighted f (band) and 1 - f (window); sw ends as their weighted surface beam
      let f = starBand, sb = f * sw, sw2 = (1. - f) * sw;
      swAbs = sb * (1. - reflect[0]) + sw2 * (1. - reflectW[0]);
      for (let k = 0; k < L; k++) {
        let emitted = source[k];
        let downNext = down * (1. - emiss[k]) + emitted;
        let sbNext = sb * transit[k], swNext2 = sw2 * transitW[k];
        let nextReflect = k + 1 < L ? reflect[k + 1] : albedo, nextReflectW = k + 1 < L ? reflectW[k + 1] : albedo;
        let swHeat = sb * (1. - reflect[k]) - sbNext * (1. - nextReflect) + sw2 * (1. - reflectW[k]) - swNext2 * (1. - nextReflectW);
        flux[k] += down - downNext + swHeat;
        down = downNext;
        sb = sbNext;
        sw2 = swNext2;
        Temp[k * K + i] += dt * G * flux[k] / (CP * Ps[i] * ds[k]);
      }
      sw = sb + sw2;
    } else
    for (let k = 0; k < L; k++) {
      let emitted = source[k];
      let downNext = down * (1. - emiss[k]) + emitted;
      let swNext = sw * transit[k];
      let nextReflect = k + 1 < L ? reflect[k + 1] : albedo;
      let swHeat = sw * (1. - reflect[k]) - swNext * (1. - nextReflect);
      flux[k] += down - downNext + swHeat;
      down = downNext;
      sw = swNext;
      Temp[k * K + i] += dt * G * flux[k] / (CP * Ps[i] * ds[k]);
    }
    SWAbs[i] = dt * swAbs;
    if (layerCloud) {
      LayerCover[i] = 1. - mrClear;
      LayerOptical[i] = optSum;
    }
    if (clearSky) {
      let s0 = starRayleigh === 1. ? .96 * incoming : (1. - .04 * starRayleigh) * incoming;
      ClearSW[i] = incoming > 0. ? (starBand > 0. ? s0 * (starBand * (1. - albedo * prodB) + (1. - starBand) * (1. - albedo * prodW)) : s0 * (1. - albedo * prodB)) : 0.;
      ClearOLR[i] = upClear + window4 * surfaceBlack;
    }
    OLR[i] = dt * (up + window4 * surfaceBlack);
    TOA[i] = SWAbs[i] - OLR[i];
    LandFlux[i] = dt * (down - blackLand + (1. - alLand) * sw);
    SeaFlux[i] = dt * (down - blackSea + (1. - alSea) * sw);
  }
  // Solve T+(Lv/cp)qs(T,p)=h at fixed moist enthalpy. Bounded Newton,
  // with the dry limit supplied by the calling layer. No energy is inferred
  // from the residual, since all phase-change heating uses the water transfer.
  function saturatedTemp4(h, p, initial) {
    let t = initial;
    for (let n = 0; n < 6; n++) {
      let sat = qsat4(t, p);
      let derivative = sat >= .149 ? 0. : dqdt4(t, sat);
      let correction = (t + LV / CP * sat - h) / (1. + LV / CP * derivative);
      t -= Math.max(-18., Math.min(18., correction));
      if (Math.abs(correction) < 1.e-5)
        break;
    }
    return t;
  }
  // A simplified Betts-Miller adjustment, following Frierson (2007) in using
  // a lifted reference profile, prescribed RH, separate shallow/deep water
  // closure and a vertically constant temperature correction for enthalpy.
  // We approximate the moist profile by conserving saturated moist static
  // energy along a hydrostatic column; no prognostic mass flux is implied.
  function convection4(i, dt) {
    let b = (L - 1) * K + i;
    let h = Temp[b] + LV / CP * Q[b];
    let dry = Temp[b];
    let refT = work_convection4_refT, refQ = work_convection4_refQ;
    let top = L;
    ConvRain[i] = 0.;
    refT[L - 1] = Temp[b];
    refQ[L - 1] = humidityTarget4 * qsat4(Temp[b], Ps[i] * sigma[L - 1]);
    for (let k = L - 2; k >= 0; k--) {
      let a = k * K + i;
      let p = sigma[k] * Ps[i];
      let geop = RD / CP * .5 * (Temp[a] + Temp[a + K]) * liftFactor[k];
      h -= geop;
      dry -= geop;
      let sat = qsat4(dry, p);
      let parcel = dry;
      let moist = sat < Q[b];
      if (moist) {
        // With conserved moist static energy the environmental enthalpy
        // at saturation gives the sign of buoyancy before the root solve.
        if (h > Temp[a] + LV / CP * qsat4(Temp[a], p) + .05) {
          top = k;
        } else if (top < L) {
          break;
        }
        parcel = saturatedTemp4(h, p, refT[k + 1]);
        sat = qsat4(parcel, p);
      }
      refT[k] = parcel;
      refQ[k] = humidityTarget4 * sat;
      if (k == 0)
        break;
    }
    if (top == L)
      return L;
    let depth = 0.;
    let airHeat = 0.;
    let initialWater = 0.;
    let refWater = 0.;
    for (let k = top; k < L; k++) {
      let j = k * K + i;
      depth += ds[k];
      initialWater += ds[k] * Q[j];
      refWater += ds[k] * refQ[k];
      airHeat += ds[k] * (refT[k] - Temp[j]);
    }
    if (airHeat <= 0.)
      return L;
    // Shallow adjustment leaves the vertically integrated water unchanged.
    // Deep adjustment converts its net loss of vapour to precipitation and cloud.
    let netWater = Math.max(0., initialWater - refWater);
    let humidScale = Math.min(1., initialWater / Math.max(1.e-30, refWater));
    let heatFix = (LV / CP * netWater - airHeat) / depth;
    let fraction = 1. - Math.exp(-dt / adjustmentTime4);
    for (let k = top; k < L; k++) {
      let j = k * K + i;
      Temp[j] += fraction * (refT[k] - Temp[j] + heatFix);
      Q[j] += fraction * (refQ[k] * humidScale - Q[j]);
    }
    let condensed = fraction * netWater * Ps[i] / G;
    ConvRain[i] = directFraction4 * condensed;
    let retained = (1. - directFraction4) * condensed;
    Cloud[top * K + i] += .6 * retained * G / (Ps[i] * ds[top]);
    Cloud[(top + 1) * K + i] += .4 * retained * G / (Ps[i] * ds[top + 1]);
    return top;
  }
  // Large-scale saturation adjustment, finite cloud conversion, evaporation
  // of stored cloud, and partial evaporation of incoming falling water.
  function fallout4(i, dt, top) {
    let fall = 1. - Math.exp(-dt / autoTime4);
    let dry = 1. - Math.exp(-dt / reevapTime4);
    let stream = 0.;
    let totalCloud = 0.;
    for (let k = 0; k < L; k++) {
      let j = k * K + i;
      let p = Ps[i] * sigma[k];
      let mass = Ps[i] * ds[k] / G;
      let t = Temp[j];
      let q = Q[j];
      let c = Cloud[j];
      let sat = qsat4(t, p);
      let transfer = 0.;
      if (q > sat || (q < sat && c > 1.e-12)) {
        let target = saturatedTemp4(t + LV / CP * q, p, t);
        let water = (target - t) * CP / LV;
        transfer = q > sat ? Math.max(0., Math.min(q, water)) : -Math.min(c, Math.max(0., -dry * water));
        t += LV / CP * transfer;
        q -= transfer;
        c += transfer;
      }
      if (stream > 0.) {
        sat = qsat4(t, p);
        let gap = Math.max(0., sat - q);
        let capacity = mass * gap / (1. + LV / CP * dqdt4(t, sat));
        let loss = Math.min(capacity, stream * Math.min(1., 1.1 * ds[k] * gap / Math.max(1.e-12, sat)));
        stream -= loss;
        q += loss / mass;
        t -= LV / CP * loss / mass;
      }
      let converted = fall * Math.max(0., c - 3.e-6);
      c -= converted;
      stream += mass * converted;
      if (k == top)
        stream += ConvRain[i];
      Temp[j] = t;
      Q[j] = q;
      Cloud[j] = c;
      totalCloud += mass * c;
    }
    // Cloud and falling water are represented as liquid until deposition.
    // The change to solid releases LF per kg into the lowest air layer.
    let b = (L - 1) * K + i;
    let tnear = Temp[b] * thetaFactor;
    Snowfall[i] = stream * unit4((freezing4 + 2. - tnear) / 4.);
    Rain[i] = stream - Snowfall[i];
    let fusion = LF * Snowfall[i];
    Temp[b] += fusion * G / (CP * Ps[i] * ds[L - 1]);
    LandFlux[i] -= fusion;
    SeaFlux[i] -= fusion;
    SurfaceNet[i] = Land[i] * LandFlux[i] + (1. - Land[i]) * SeaFlux[i];
    CloudCover[i] = 1. - Math.exp(-totalCloud / cloudScale4);
    Optical[i] = opticalScale4 * totalCloud;
  }
  function columnAir(i, dt, sun) {
    radiation4(i, dt, sun);
    surfaceExchange(i, dt);
    mixing4(i, dt);
    let top = convection4(i, dt);
    fallout4(i, dt, top);
  }
  function column(i, dt, sun) {
    readSurface(i);
    columnAir(i, dt, sun);
    updateSurface(i);
    readSurface(i);
  }

  // water.h
  // Surface coupling is sequential in time. The physics increment is applied to
  // both leapfrog memories. Each parcel of water and each surface advances once.
  const OldPs = new Float64Array(K), oldT = new Float64Array(LK), oldU = new Float64Array(LK),
      oldV = new Float64Array(LK), area4 = new Float64Array(J), dy4 = new Float64Array(J),
      north4 = new Float64Array(J);
  const eastMass = new Float64Array(LK), northMass = new Float64Array(LK), downMass = new Float64Array(LK),
      massD = new Float64Array(LK), deltaQ = new Float64Array(LK), deltaC = new Float64Array(LK);
  const hourRain = new Float64Array(K), hourSnow = new Float64Array(K), hourEvap = new Float64Array(K),
      hourTOA = new Float64Array(K), hourSurface = new Float64Array(K), hourSens = new Float64Array(K);
  const hourSW = new Float64Array(K), hourLW = new Float64Array(K), hourConv = new Float64Array(K),
      hourRunoff = new Float64Array(K), hourTauX = new Float64Array(K), hourTauY = new Float64Array(K);
  let maxPieces = 0;
  function resetFluxes() {
    for (let i = 0; i < K; i++) {
      hourRain[i] = 0;
      hourSnow[i] = 0;
      hourEvap[i] = 0;
      hourTOA[i] = 0;
      hourSurface[i] = 0;
      hourSens[i] = 0;
      hourSW[i] = 0;
      hourLW[i] = 0;
      hourConv[i] = 0;
      hourRunoff[i] = 0;
      hourTauX[i] = 0;
      hourTauY[i] = 0;
    }
  }
  function setupWater() {
    let south = -1;
    maxPieces = 0;
    for (let j = 0; j < J; j++) {
      let y = j == J - 1 ? 1. : south + gw[j];
      area4[j] = gw[j] * 2 * PI * R * R / N;
      dy4[j] = R * (Math.asin(y) - Math.asin(south));
      north4[j] = 2 * PI * R / N * Math.sqrt(1 - y * y);
      south = y;
    }
    for (let i = 0; i < K; i++) {
      let j = Math.trunc(i / N);
      initSurface(i, 300. - 37 * mu[j] * mu[j] - .006 * Height[i]);
      for (let k = 0; k < L; k++) {
        let h = k * K + i;
        Q[h] = .65 * qsat4(Temp[h], sigma[k] * Ps[i]);
        Cloud[h] = 0;
      }
      Optical[i] = 0;
      CloudCover[i] = 0;
    }
    resetFluxes();
  }
  function physicsStep(sx, sy, sz) {
    if (coupling)
      coupling.read(externalInputs, DT);
    for (let h = 0; h < LK; h++) {
      oldT[h] = Temp[h];
      oldU[h] = U[h];
      oldV[h] = V[h];
    }
    for (let i = 0; i < K; i++) {
      let j = Math.trunc(i / N);
      let z = N + i % N;
      OldPs[i] = Ps[i];
      let sun = mu[j] * sy + co[j] * (sx * sins[z] + sz * coss[z]);
      if (coupling) {
        Runoff[i] = 0;
        columnAir(i, DT, sun);
      } else {
        column(i, DT, sun);
      }
      hourRain[i] += Rain[i];
      hourSnow[i] += Snowfall[i];
      hourEvap[i] += Evap[i];
      hourTOA[i] += TOA[i];
      hourSurface[i] += SurfaceNet[i];
      hourSens[i] += Sens[i];
      hourSW[i] += SWAbs[i];
      hourLW[i] += OLR[i];
      hourConv[i] += ConvRain[i];
      hourRunoff[i] += Runoff[i];
      hourTauX[i] += StressX[i];
      hourTauY[i] += StressY[i];
    }
    for (let h = 0; h < LK; h++) {
      AU[h] = U[h] - oldU[h];
      AV[h] = V[h] - oldV[h];
      AT[h] = Temp[h] - oldT[h];
    }
    analyze(ops, 1);
    if (coupling)
      coupling.apply(externalOutputs, DT);
  }
  // Conservative limited reconstruction on faces. Maximum departure 1/2 of
  // minmod slope. The mass CFL bound therefore also protects both tracers.
  function face4(a, b, c) {
    let x = b - a, y = c - b;
    if (x * y <= 0)
      return b;
    return b + .5 * (x > 0 ? Math.min(x, y) : Math.max(x, y));
  }
  function carry4(h, next, prior, after, mass) {
    let a = mass >= 0 ? h : next;
    let b = mass >= 0 ? prior : after;
    let c = mass >= 0 ? next : h;
    let q = mass * face4(Q[b], Q[a], Q[c]);
    let cl = mass * face4(Cloud[b], Cloud[a], Cloud[c]);
    deltaQ[h] -= q;
    deltaQ[next] += q;
    deltaC[h] -= cl;
    deltaC[next] += cl;
  }
  function transport() {
    // Integrate signed face dry-air masses per step. Reconstruct the vertical
    // flux from each layer's divergence less its share of the column divergence.
    for (let h = 0; h < LK; h++) massD[h] = 0;
    for (let k = 0; k < L; k++) {
      let scale = .5 * DT * ds[k] / G;
      for (let j = 0; j < J; j++) {
        for (let i = 0; i < N; i++) {
          let p = j * N + i, h = k * K + p, e = i == N - 1 ? h - N + 1 : h + 1;
          let q = i == N - 1 ? p - N + 1 : p + 1;
          let m = scale * dy4[j] * (OldPs[p] * oldU[h] + OldPs[q] * oldU[e]);
          eastMass[h] = m;
          massD[h] += m;
          massD[e] -= m;
          northMass[h] = 0;
          if (j < J - 1) {
            m = scale * north4[j] * (OldPs[p] * oldV[h] + OldPs[p + N] * oldV[h + N]);
            northMass[h] = m;
            massD[h] += m;
            massD[h + N] -= m;
          }
        }
      }
    }
    let courant = 0;
    for (let i = 0; i < K; i++) {
      let sum = 0;
      for (let k = 0; k < L; k++) {
        let h = k * K + i;
        sum += massD[h];
        downMass[h] = -sum;
      }
      for (let k = 0; k < L; k++) {
        let h = k * K + i;
        downMass[h] = k == L - 1 ? 0. : downMass[h] + edge[k + 1] * sum;
        let j = Math.trunc(i / N);
        let west = i % N == 0 ? h + N - 1 : h - 1;
        let out = Math.max(0., eastMass[h]) - Math.min(0., eastMass[west]) + Math.max(0., northMass[h]) +
            Math.max(0., downMass[h]);
        if (j > 0)
          out -= Math.min(0., northMass[h - N]);
        if (k > 0)
          out -= Math.min(0., downMass[h - K]);
        courant = Math.max(courant, out * G / (ds[k] * area4[j] * Math.min(OldPs[i], Ps[i])));
      }
    }
    let pieces = 1 + Math.trunc(Math.floor(courant / .60));
    if (pieces > maxPieces)
      maxPieces = pieces;
    if (pieces > 64)
      pieces = 64;
    for (let pass = 0; pass < pieces; pass++) {
      for (let h = 0; h < LK; h++) {
        deltaQ[h] = 0;
        deltaC[h] = 0;
      }
      for (let k = 0; k < L; k++) {
        for (let j = 0; j < J; j++) {
          for (let i = 0; i < N; i++) {
            let h = k * K + j * N + i;
            let e = i == N - 1 ? h - N + 1 : h + 1;
            carry4(h, e, i == 0 ? h + N - 1 : h - 1, i == N - 2 ? e - N + 1 : e + 1, eastMass[h]);
            if (j < J - 1)
              carry4(h, h + N, j == 0 ? h : h - N, j == J - 2 ? h + N : h + 2 * N, northMass[h]);
            if (k < L - 1)
              carry4(h, h + K, k == 0 ? h : h - K, k == L - 2 ? h + K : h + 2 * K, downMass[h]);
          }
        }
      }
      for (let k = 0; k < L; k++) {
        for (let j = 0; j < J; j++) {
          let f = G / (pieces * ds[k] * area4[j]);
          for (let i = 0; i < N; i++) {
            let p = j * N + i, h = k * K + p;
            let change = (Ps[p] - OldPs[p]) / pieces;
            let old = OldPs[p] + pass * change;
            let next = pass + 1 == pieces ? Ps[p] : OldPs[p] + (pass + 1) * change;
            Q[h] = (Q[h] * old + f * deltaQ[h]) / next;
            Cloud[h] = (Cloud[h] * old + f * deltaC[h]) / next;
          }
        }
      }
    }
    // Report endpoint cloud, after its motion.
    for (let i = 0; i < K; i++) {
      let water = 0;
      for (let k = 0; k < L; k++) water += Cloud[k * K + i] * ds[k] * Ps[i] / G;
      Optical[i] = opticalScale4 * water;
      CloudCover[i] = 1. - Math.exp(-water / cloudScale4);
    }
  }

  // advance.h
  let randomState = 0;
  function perturb() {
    let r = 1664525 * randomState + 1013904223;
    randomState = r - Math.floor(r / 4294967296.) * 4294967296.;
    return randomState / 2147483648. - 1;
  }
  function initialize(dry, seed) {
    dryMode = dry;
    randomState = seed;
    stepCount = 0;
    setupSpectral();
    setupDynamics();
    MassTarget = 0;
    for (let i = 0; i < K; i++) {
      if (dry == 1) {
        Height[i] = 0;
        Land[i] = 0;
      }
      logP[i] = -G * Height[i] / (RD * 278.);
      MassTarget += 100000 * Math.exp(logP[i]) * gw[Math.trunc(i / N)] / (2 * N);
    }
    for (let h = 0; h < NS; h++) {
      X[h] = 0;
      Prev[h] = 0;
      Source[h] = 0;
    }
    scalarAnalysis(ops, logP, 0, X, 3 * L * W);
    pressureGrid();
    for (let k = 0; k < L; k++) {
      for (let i = 0; i < K; i++) {
        let j = Math.trunc(i / N);
        let ground = 300. - 37. * mu[j] * mu[j] - .006 * Height[i];
        Temp[k * K + i] = dry == 1 ? 264. : Math.max(206., ground * Math.pow(sigma[k], .178));
        Q[k * K + i] = 0;
        Cloud[k * K + i] = 0;
      }
      scalarAnalysis(ops, Temp, k * K, X, (2 * L + k) * W);
      for (let m = 1; m <= T; m++) {
        for (let l = m; l <= T; l++) {
          let h = (2 * L + k) * W + 2 * mode(T, l, m);
          X[h] += .008 * perturb();
          X[h + 1] += .008 * perturb();
        }
      }
    }
    for (let h = 0; h < NS; h++) Prev[h] = X[h];
    airGrid(ops);

    if (dry == 0)
      setupWater();
  }
  function advance(omega, sx, sy, sz) {
    currentOmega = omega;

    if (dryMode == 0)
      resetFluxes();

    for (let it = 0; it < Steps; it++) {
      airGrid(ops);
      dynamicalForcing();

      if (dryMode == 0)
        physicsStep(sx, sy, sz);

      timeAdvance();
      pressureGrid();

      if (dryMode == 0)
        transport();
    }
  }

  const work_setupDynamics_mat = new Float64Array(L * L);
  const work_timeAdvance_b = new Float64Array(L + 1);
  const work_timeAdvance_d = new Float64Array(L);
  const work_timeAdvance_a = new Float64Array(L);
  const work_radiation4_reflect = new Float64Array(L);
  const work_radiation4_transit = new Float64Array(L);
  const work_radiation4_reflectW = new Float64Array(L), work_radiation4_transitW = new Float64Array(L);
  const work_radiation4_emiss = new Float64Array(L);
  const work_radiation4_source = new Float64Array(L);
  const work_radiation4_flux = new Float64Array(L);
  const work_convection4_refT = new Float64Array(L);
  const work_convection4_refQ = new Float64Array(L);
  const mixFactor = new Float64Array(L);
  const liftFactor = new Float64Array(L);
  const ops = {
    AT,
    AU,
    AV,
    Bern,
    J,
    K,
    L,
    M,
    N,
    NS,
    Pt,
    R,
    S,
    Source,
    T,
    Temp,
    Tend,
    Tx,
    Ty,
    U,
    V,
    W,
    X,
    ai,
    ar,
    basis,
    coss,
    divg,
    east,
    gw,
    invLap,
    lap,
    line,
    north,
    sins,
    vort
  };
  // Fields required at the next step or for the readout of the hour just completed.
  const savedArrays = [
    X,       Prev,        Land,         Height,     Q,        Cloud,    Ps,          px,
    py,      LandH,       SeaH,         Bucket,     SnowMass, SeaMass,  RunoffStore, LandT,
    SeaT,    IceFraction, SnowFraction, CloudCover, Optical,  hourRain, hourSnow,    hourEvap,
    hourTOA, hourSurface, hourSens,     hourSW,     hourLW,   hourConv, hourRunoff,  hourTauX,
    hourTauY
  ];
  const savedScalars =
      () => [MassTarget, currentOmega, filterStrength, dryMode, stepCount, maxPieces, externalMode];
  function setScalars(values) {
    [MassTarget, currentOmega, filterStrength, dryMode, stepCount, maxPieces, externalMode] = values;
  }
  const allocated = edge.byteLength + ds.byteLength + sigma.byteLength + alphaH.byteLength +
      logH.byteLength + mu.byteLength + gw.byteLength + co.byteLength + Land.byteLength +
      Height.byteLength + Ps.byteLength + U.byteLength + V.byteLength + Temp.byteLength + Q.byteLength +
      Cloud.byteLength + X.byteLength + Prev.byteLength + Tend.byteLength + Source.byteLength +
      vort.byteLength + divg.byteLength + Tx.byteLength + Ty.byteLength + logP.byteLength +
      px.byteLength + py.byteLength + Pt.byteLength + AU.byteLength + AV.byteLength + AT.byteLength +
      Bern.byteLength + Omega.byteLength + basis.byteLength + east.byteLength + north.byteLength +
      lap.byteLength + invLap.byteLength + damp.byteLength + coss.byteLength + sins.byteLength +
      degree.byteLength + ar.byteLength + ai.byteLength + line.byteLength + MA.byteLength +
      MC.byteLength + solver.byteLength + sigDot.byteLength + LandH.byteLength + SeaH.byteLength +
      Bucket.byteLength + SnowMass.byteLength + SeaMass.byteLength + RunoffStore.byteLength +
      LandT.byteLength + SeaT.byteLength + LandWet.byteLength + LandAvailable.byteLength +
      SeaAvailable.byteLength + IceFraction.byteLength + SnowFraction.byteLength + LandFlux.byteLength +
      SeaFlux.byteLength + LandEv.byteLength + SeaEv.byteLength + Rain.byteLength + Snowfall.byteLength +
      Evap.byteLength + TOA.byteLength + SurfaceNet.byteLength + Sens.byteLength + SWAbs.byteLength +
      OLR.byteLength + ConvRain.byteLength + StressX.byteLength + StressY.byteLength + Runoff.byteLength +
      CloudCover.byteLength + Optical.byteLength + OldPs.byteLength + oldT.byteLength + oldU.byteLength +
      oldV.byteLength + area4.byteLength + dy4.byteLength + north4.byteLength + eastMass.byteLength +
      northMass.byteLength + downMass.byteLength + massD.byteLength + deltaQ.byteLength +
      deltaC.byteLength + hourRain.byteLength + hourSnow.byteLength + hourEvap.byteLength +
      hourTOA.byteLength + hourSurface.byteLength + hourSens.byteLength + hourSW.byteLength +
      hourLW.byteLength + hourConv.byteLength + hourRunoff.byteLength + hourTauX.byteLength +
      hourTauY.byteLength + work_setupDynamics_mat.byteLength + work_timeAdvance_b.byteLength +
      work_timeAdvance_d.byteLength + work_timeAdvance_a.byteLength + work_radiation4_reflect.byteLength +
      work_radiation4_transit.byteLength + work_radiation4_emiss.byteLength +
      work_radiation4_source.byteLength + work_radiation4_flux.byteLength +
      work_convection4_refT.byteLength + work_convection4_refQ.byteLength + mixFactor.byteLength +
      liftFactor.byteLength;
  const externalInputs = {LandT, SeaT, LandWet, LandAvailable, SeaAvailable, IceFraction, SnowFraction, LandAlbedo, SeaAlbedo};
  const externalOutputs = {
    LandFlux,
    SeaFlux,
    LandEv,
    SeaEv,
    Rain,
    Snowfall,
    Evap,
    TOA,
    SurfaceNet,
    Sens,
    SWAbs,
    OLR,
    ConvRain,
    StressX,
    StressY
  };
  let externalMode = options.externalSurface ? 1 : 0, coupling = null;
  function tick(omega, x, y, z, host) {
    if (externalMode === 1) {
      if (!host || typeof host.read !== 'function' || typeof host.apply !== 'function')
        throw new TypeError('This state requires a surface.read and surface.apply callback');
      coupling = host;
    } else if (host) {
      throw new TypeError('Set externalSurface at initialization to replace the slab and bucket');
    }
    try {
      advance(omega, x, y, z);
      if (coupling)
        coupling.read(externalInputs, 0);
    } finally {
      coupling = null;
    }
  }
  if (options.dry && externalMode)
    throw new TypeError('The dry benchmark has no surface exchange');
  if (!restore) {
    const land = options.land, height = options.height;
    if (land && land.length !== K)
      throw new RangeError('Wrong land fraction array length');
    if (height && height.length !== K)
      throw new RangeError('Wrong height array length');
    if (land)
      Land.set(land);
    if (height)
      Height.set(height);
    for (let i = 0; i < K; i++) {
      if (!(Land[i] >= 0 && Land[i] <= 1 && Number.isFinite(Height[i])))
        throw new RangeError('Invalid map values');
    }
  }
  const seed = options.seed ?? 20170817;
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 4294967295))
    throw new RangeError('Use an unsigned 32-bit seed');
  initialize(options.dry ? 1 : 0, seed);
  // Only sigma and fixed gas constants enter these three factors.
  const thetaFactor = Math.pow(1. / sigma[L - 1], RD / CP);
  for (let k = 1; k < L; k++) {
    mixFactor[k] = Math.pow(sigma[k] / sigma[k - 1], RD / CP);
    liftFactor[k - 1] = Math.log(sigma[k] / sigma[k - 1]);
  }
  const view = {U, V, Temp, Ps, Q, Cloud, vort, divg};
  const hourly = {
    hourRain,
    hourSnow,
    hourEvap,
    hourTOA,
    hourSurface,
    hourSens,
    hourSW,
    hourLW,
    hourConv,
    hourRunoff,
    hourTauX,
    hourTauY
  };
  function fieldsHere() {
    airGrid(ops);
    return view;
  }
  function gridHere() {
    const latitude = new Float64Array(J), area = new Float64Array(J);
    for (let j = 0; j < J; j++) {
      latitude[j] = Math.asin(mu[j]);
      area[j] = gw[j] * 2 * PI * R * R / N;
    }
    return {
      T,
      J,
      N,
      K,
      L,
      latitude,
      area,
      weight: gw.slice(),
      ds: ds.slice(),
      sigma: sigma.slice(),
      edge: edge.slice()
    };
  }
  return {
    T,
    L,
    K,
    J,
    N,
    S,
    W,
    Steps,
    DT,
    hour: 0,
    X,
    Prev,
    Land,
    Height,
    Q,
    Cloud,
    Ps,
    LandH,
    SeaH,
    Bucket,
    SnowMass,
    SeaMass,
    RunoffStore,
    LandT,
    SeaT,
    IceFraction,
    SnowFraction,
    CloudCover,
    Optical,
    ...hourly,
    hourly,
    get dry() {
      return dryMode === 1;
    },
    get externalSurface() {
      return externalMode === 1;
    },
    get maxPieces() {
      return maxPieces;
    },
    get stepCount() {
      return stepCount;
    },
    setStar(o) {
      starVapour = o.vapour ?? 1.; starDry = o.dry ?? 1.; starCloudReflect = o.cloudReflect ?? 1.; starCloudAbsorb = o.cloudAbsorb ?? 1.;
      starRayleigh = o.rayleigh ?? 1.;
      starBand = o.band ?? 0.; starVapourBand = o.vapourBand ?? 1.; starCloudBand = o.cloudBand ?? 1.; starFlux = o.flux ?? 1.;
    },
    get star() {
      return {vapour: starVapour, dry: starDry, cloudReflect: starCloudReflect, cloudAbsorb: starCloudAbsorb, rayleigh: starRayleigh,
        band: starBand, vapourBand: starVapourBand, cloudBand: starCloudBand, flux: starFlux};
    },
    setLayerCloud(o) {
      layerCloud = o.on ? 1 : 0; lcRhc = o.rhc ?? .80; lcKsA = o.ksA ?? .057; lcKsB = o.ksB ?? -.5573;
      lcRho0 = o.rho0 ?? .21e-3; lcH0 = o.h0 ?? 700.;
    },
    get layerCloud() {
      return {on: !!layerCloud, rhc: lcRhc, ksA: lcKsA, ksB: lcKsB, rho0: lcRho0, h0: lcH0};
    },
    setClearSky(on) {
      clearSky = on ? 1 : 0;
    },
    get layerCover() {
      return LayerCover;
    },
    get layerOptical() {
      return LayerOptical;
    },
    get clearSW() {
      return ClearSW;
    },
    get clearOLR() {
      return ClearOLR;
    },
    get starIncoming() {
      return StarIncoming;
    },
    _persistent: savedArrays,
    _scalars: savedScalars,
    _setScalars: setScalars,
    _allocated: allocated,
    _advance: tick,
    _grid: gridHere,
    _fields: fieldsHere
  };
}

export function create(options = {}) {
  return makeWorld({T: 21, L: 10, ...options}, false);
}

// One step is one game hour, including during catch-up and forecast replay.
// omega is a sidereal rate in rad/s, applied without interpolation for the entire hour.
export function step(s, forcing) {
  if (!forcing || !Number.isFinite(forcing.omega))
    throw new TypeError('Each hour requires omega in rad/s');
  const sun = forcing.sun;
  if (!sun || sun.length !== 3)
    throw new TypeError('Expected sun as a three-component unit vector');
  const x = sun[0], y = sun[1], z = sun[2];
  if (!(Math.abs(x * x + y * y + z * z - 1) < 1.e-5))
    throw new RangeError('Expected unit sun vector');
  s._advance(forcing.omega, x, y, z, forcing.surface);
  s.hour++;
  return s;
}

export function memory(s) {
  let stateBytes = 0;
  for (const a of s._persistent) stateBytes += a.byteLength;
  const scalarBytes = s._scalars().length * 8;
  return {
    persistentArrayBytes: stateBytes,
    scalarBytes,
    workspaceAndTablesBytes: s._allocated - stateBytes,
    totalTypedArrayBytes: s._allocated,
    saveBytes: HEADER + stateBytes + scalarBytes
  };
}

// scalars and arrays after the little-endian header are all IEEE-754 binary64.
export function save(s) {
  const size = memory(s).saveBytes;
  const out = new Uint8Array(size), b = new DataView(out.buffer);
  const numbers = s._scalars();
  b.setUint32(0, MAGIC, true);
  b.setUint32(4, FORMAT, true);
  b.setUint32(8, s.T, true);
  b.setUint32(12, s.L, true);
  b.setFloat64(16, s.hour, true);
  b.setUint32(24, numbers.length, true);
  b.setUint32(28, s._persistent.length, true);
  let off = HEADER;
  for (let j = 0; j < numbers.length; j++, off += 8) b.setFloat64(off, numbers[j], true);
  for (const a of s._persistent) {
    for (let j = 0; j < a.length; j++, off += 8) b.setFloat64(off, a[j], true);
  }
  if (off !== size)
    throw new Error('Unexpected state layout');
  return out;
}

export function load(bytes, options = {}) {
  if (!(bytes instanceof Uint8Array) || bytes.length < HEADER)
    throw new TypeError('Expected save bytes');
  const b = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (b.getUint32(0, true) !== MAGIC || b.getUint32(4, true) !== FORMAT)
    throw new Error('Unknown save format');
  const T = b.getUint32(8, true), L = b.getUint32(12, true);
  const h = b.getFloat64(16, true);
  if (!Number.isSafeInteger(h) || h < 0)
    throw new RangeError('Invalid hour in save');
  const s = makeWorld({T, L}, true);
  if (bytes.length !== memory(s).saveBytes || s._scalars().length !== b.getUint32(24, true) ||
      s._persistent.length !== b.getUint32(28, true))
    throw new RangeError('Invalid save length or layout');
  let off = HEADER;
  const values = s._scalars();
  for (let j = 0; j < values.length; j++, off += 8) values[j] = b.getFloat64(off, true);
  if (options.externalSurface === true) {
    if (values[3] === 1)
      throw new TypeError('Dry runs have no surface');
    values[6] = 1;  // externalMode, enabling a one-way hand-off to the host
  }
  s._setScalars(values);
  for (const a of s._persistent) {
    for (let j = 0; j < a.length; j++, off += 8) a[j] = b.getFloat64(off, true);
  }
  if (s.stepCount !== h * s.Steps)
    throw new RangeError('Inconsistent simulation clock');
  s.hour = h;

  return s;
}

// Call on demand. The return value contains borrowed arrays. Copy them to retain a frame.
export function fields(s) {
  return s._fields();
}
export function grid(s) {
  return s._grid();
}

// Area means at the end of the saved hour. Hourly energy inputs are in J/m².
// Hydrostatic energy includes surface geopotential, not a second height term aloft.
// For an external surface, the host must add its own water and enthalpy stores.
export function budget(s) {
  const {K, N, J, L, Land, Height, Ps, Q, Cloud} = s;
  const {weight, ds} = grid(s);
  const {U, V, Temp} = fields(s);
  let dryMass = 0, vapour = 0, cloud = 0, airEnergy = 0, storedWater = 0, surfaceEnergy = 0;
  let rain = 0, snow = 0, evaporation = 0, toa = 0, toSurface = 0, runoff = 0;
  for (let j = 0; j < J; j++) {
    const w = weight[j] / (2 * N);
    for (let x = 0; x < N; x++) {
      const i = j * N + x, f = Land[i];
      dryMass += w * Ps[i] / 9.81;
      rain += w * s.hourRain[i];
      snow += w * s.hourSnow[i];
      evaporation += w * s.hourEvap[i];
      toa += w * s.hourTOA[i];
      toSurface += w * s.hourSurface[i];
      runoff += w * s.hourRunoff[i];
      if (!s.externalSurface && !s.dry) {
        const water = f * (s.Bucket[i] + s.SnowMass[i] + s.RunoffStore[i]) + (1 - f) * s.SeaMass[i];
        storedWater += w * water;
        surfaceEnergy += w * (f * s.LandH[i] + (1 - f) * s.SeaH[i]);
      }
      for (let k = 0; k < L; k++) {
        const h = k * K + i, m = w * ds[k] * Ps[i] / 9.81;
        const kinetic = .5 * (U[h] * U[h] + V[h] * V[h]);
        vapour += m * Q[h];
        cloud += m * Cloud[h];
        airEnergy += m * (1004 * Temp[h] + 9.81 * Height[i] + 2500000 * Q[h] + kinetic);
      }
    }
  }
  const complete = !s.externalSurface && !s.dry;
  return {
    dryMass,
    vapour,
    cloud,
    airEnergy,
    airWater: vapour + cloud,
    storedWater: complete ? storedWater : null,
    surfaceEnergy: complete ? surfaceEnergy : null,
    water: complete ? storedWater + vapour + cloud : null,
    energy: complete ? airEnergy + surfaceEnergy : null,
    rain,
    snow,
    evaporation,
    toa,
    toSurface,
    runoff: complete ? runoff : null
  };
}
