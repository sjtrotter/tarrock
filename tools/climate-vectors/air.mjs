// The two-level spherical atmosphere ("the air") for tools/climate-vectors/climate4.js.
// Copied from the design consult's port (weather.mjs, kept outside the repo,
// 2026-12-22) and refactored into a factory by truncation, core(T): T21 (64 x 32 Gaussian grid) is the
// default and is the consult's module unchanged in its arithmetic (air.test.mjs checks it against the
// consult's C++ golden file, air-ideal-rk3.txt); T31 uses 96 x 48. A coupling API (sampler, evalScalar,
// evalWind, projectCells, addThickness, buildTargetFit, projectTarget, advance, spectrum) is appended;
// the integrator itself is not changed. Original header follows.
//
// T21 spherical, two-level atmosphere in SI units. All arrays are row-major.
// This module has no I/O or imports. Entry points below advance integer hours.
// m >= 0, m <= l <= T. The negative Fourier coefficients are implicit.
// "modes" is laid out as [mode][zR,zI,wR,wI,dR,dI,qR,qI].
// z = a curl(V), w = a curl(B), d = a div(B), q = half thickness / c.
// V = (upper + lower) / 2, B = (upper - lower) / 2.

const CACHE = new Map();
// The grid for a truncation: N >= 3T+1 longitudes (alias-free products), J = N/2 Gaussian latitudes.
export function core(T = 21) {
  if (CACHE.has(T)) return CACHE.get(T);
  const N = T === 21 ? 64 : 16*Math.ceil((3*T+1)/16);   // T31: 96 x 48
  const c = build(T, N/2, N);
  CACHE.set(T, c);
  return c;
}

function build(T, J, N) {
  const S = (T+1)*(T+2)/2, CELLS = J * N;
  const A = 6371000, DAY = 86400, PI = Math.PI, M = T + 1;
  const THERM = 0.5 * 287 * 0.6931471805599453;
  const OMEGA = 2 * PI / DAY;

  function mode(l, m) {
    return m * (2 * T + 3 - m) / 2 + l - m;
  }
  function doubles(n) { return new Float64Array(n); }

  // The grid and operators depend only on the build. A C# port can store
  // them as read-only binary64 tables to remove platform differences in libm.
  const mu = doubles(J), weights = doubles(J), lat = doubles(J);
  const cs = doubles(N*M), sn = doubles(N*M);
  const basis = doubles(J*S), zonal = doubles(J*S), merid = doubles(J*S);
  const lap = doubles(S), inv = doubles(S);
  const area = doubles(J), moistArea = doubles(J), height = doubles(J), north = doubles(J);
  function setupGrid() {
    for (let i = 0; i < N; i++) {
      for (let m = 0; m <= T; m++) {
        const angle = (2 * PI / N) * i * m;
        cs[i*M+m] = Math.cos(angle);
        sn[i*M+m] = Math.sin(angle);
      }
    }
    let south = -1;
    for (let j = 0; j < J; j++) {
      let x = -Math.cos(PI * (j + 0.75) / (J + 0.5)), dp = 0;
      for (let it = 0; it < 10; it++) {
        let b = 0, p = 1;
        for (let l = 1; l <= J; l++) {
          const old = p;
          p = ((2*l-1)*x*p - (l-1)*b) / l;
          b = old;
        }
        dp = J * (b - x*p) / (1 - x*x);
        x -= p / dp;
      }
      mu[j] = x;
      weights[j] = 2 / ((1-x*x)*dp*dp);
      lat[j] = Math.asin(x);
      const edge = j === J-1 ? 1 : south + weights[j];
      area[j] = (2*PI*A*A/N)*weights[j];
      moistArea[j] = weights[j]*2*PI*A*A/N;
      height[j] = A * (Math.asin(edge) - Math.asin(south));
      north[j] = (2*PI*A/N)*Math.sqrt(1-edge*edge);
      south = edge;
      const co = Math.sqrt(1 - x*x);
      let pmm = Math.sqrt(0.5);
      for (let m = 0; m <= T; m++) {
        if (m > 0) pmm *= co * Math.sqrt((2*m+1)/(2*m));
        let a = 0, b = 0;
        for (let l = m; l <= T; l++) {
          let p = pmm;
          if (l > m) {
            const f = Math.sqrt((4*l*l-1)/(l*l-m*m));
            p = f*(x*b - a*Math.sqrt(((l-1)*(l-1)-m*m)/(4*(l-1)*(l-1)-1)));
          }
          const k = mode(l,m), r = j*S+k;
          basis[r] = p;
          zonal[r] = m*p/co;
          merid[r] = (Math.sqrt((l*l-m*m)*(2*l+1)/(2*l-1))*b - l*x*p)/co;
          lap[k] = l*(l+1);
          inv[k] = l === 0 ? 0 : 1/lap[k];
          a = b;
          b = p;
        }
      }
    }
  }
  setupGrid();
  function grid() {
    return {latitude: lat.slice(), weight: weights.slice(), area: area.slice()};
  }

  function newScratch() {
    return {
      prior:doubles(8*S), rhs:doubles(8*S), wind:doubles(8*CELLS),
      midpoint:doubles(2*S), skin:doubles(CELLS),
      re:doubles(8*M), im:doubles(8*M),
      outV:doubles(CELLS), outC:doubles(CELLS), dv:doubles(CELLS), dc:doubles(CELLS),
      faceV:doubles(2*CELLS), faceC:doubles(2*CELLS), faceU:doubles(2*CELLS),
      tAir:doubles(CELLS), heat:doubles(CELLS), center:doubles(CELLS),
      vertex:doubles(CELLS+N), shear:doubles(CELLS), outU:doubles(CELLS),
      du:doubles(CELLS), db:doubles(CELLS)
    };
  }
  const edgeFrom = new Int32Array(2*CELLS), edgeTo = new Int32Array(2*CELLS);
  let nFaces = 0;
  for (let j = 0; j < J; j++) {
    for (let i = 0; i < N; i++) {
      const k = j*N+i;
      edgeFrom[nFaces] = k;
      edgeTo[nFaces++] = j*N + (i+1)%N;
      if (j < J-1) {
        edgeFrom[nFaces] = k;
        edgeTo[nFaces++] = k+N;
      }
    }
  }

  // Inverse spherical transform. The eight grid fields for a cell are
  // V_east,V_north,B_east,B_north,z,w,d,q. Latitude increases from south to north.
  function synth(modes, work, j) {
    const re = work.re, im = work.im, wind = work.wind;
    for (let m = 0; m <= T; m++) {
      let ur=0, ui=0, vr=0, vi=0, ar=0, ai=0, br=0, bi=0;
      let zr=0, zi=0, wr=0, wi=0, dr=0, di=0, qr=0, qi=0;
      let k = mode(m,m);
      for (let l = m; l <= T; l++, k++) {
        const e = j*S+k, s = k*8, y = merid[e], h = zonal[e], p = basis[e], r = inv[k];
        const z0 = modes[s], z1 = modes[s+1], w0 = modes[s+2], w1 = modes[s+3];
        const d0 = modes[s+4], d1 = modes[s+5];
        ur += y*r*z0;               ui += y*r*z1;
        vr += h*r*z1;               vi -= h*r*z0;
        ar += r*(y*w0+h*d1);        ai += r*(y*w1-h*d0);
        br -= r*(-h*w1+y*d0);       bi -= r*(h*w0+y*d1);
        zr += p*z0;                 zi += p*z1;
        wr += p*w0;                 wi += p*w1;
        dr += p*d0;                 di += p*d1;
        qr += p*modes[s+6];         qi += p*modes[s+7];
      }
      const q = m*8, h = m === 0 ? 1 : 2, b = m === 0 ? 0 : -2;
      re[q]   = h*ur; im[q]   = b*ui;
      re[q+1] = h*vr; im[q+1] = b*vi;
      re[q+2] = h*ar; im[q+2] = b*ai;
      re[q+3] = h*br; im[q+3] = b*bi;
      re[q+4] = h*zr; im[q+4] = b*zi;
      re[q+5] = h*wr; im[q+5] = b*wi;
      re[q+6] = h*dr; im[q+6] = b*di;
      re[q+7] = h*qr; im[q+7] = b*qi;
    }
    for (let i = 0; i < N; i++) {
      let u=re[0], v=re[1], a=re[2], b=re[3], z=re[4], w=re[5], d=re[6], q=re[7];
      for (let m = 1; m <= T; m++) {
        const c = cs[i*M+m], s = sn[i*M+m], e = m*8;
        u += c*re[e]   + s*im[e];
        v += c*re[e+1] + s*im[e+1];
        a += c*re[e+2] + s*im[e+2];
        b += c*re[e+3] + s*im[e+3];
        z += c*re[e+4] + s*im[e+4];
        w += c*re[e+5] + s*im[e+5];
        d += c*re[e+6] + s*im[e+6];
        q += c*re[e+7] + s*im[e+7];
      }
      const k = 8*(j*N+i);
      wind[k]=u; wind[k+1]=v; wind[k+2]=a; wind[k+3]=b;
      wind[k+4]=z; wind[k+5]=w; wind[k+6]=d; wind[k+7]=q;
    }
  }

  // Products are evaluated on the Gaussian grid. Project their curl and divergence
  // back to T21, keeping the mean wind nondivergent.
  function evaluate(modes, work, j, omega) {
    synth(modes,work,j);
    const re = work.re, im = work.im, x = work.wind, g = work.rhs;
    re.fill(0);
    im.fill(0);
    for (let i = 0; i < N; i++) {
      const k = 8*(j*N+i);
      const u = x[k], v = x[k+1], a = x[k+2], b = x[k+3], q = x[k+7];
      const f = x[k+4]/A + 2*omega*mu[j], h = x[k+5]/A, d = x[k+6]/A;
      const y0 = f*v+h*b-d*a, y1 = -f*u-h*a-d*b, y2 = f*b+h*v, y3 = -f*a-h*u;
      const y4 = u*a+v*b, y5 = u*q, y6 = v*q;
      for (let m = 0; m <= T; m++) {
        const c = cs[i*M+m], s = sn[i*M+m], e = 8*m;
        re[e]   += c*y0; im[e]   -= s*y0;
        re[e+1] += c*y1; im[e+1] -= s*y1;
        re[e+2] += c*y2; im[e+2] -= s*y2;
        re[e+3] += c*y3; im[e+3] -= s*y3;
        re[e+4] += c*y4; im[e+4] -= s*y4;
        re[e+5] += c*y5; im[e+5] -= s*y5;
        re[e+6] += c*y6; im[e+6] -= s*y6;
      }
    }
    for (let m = 0; m <= T; m++) {
      const e = 8*m, scale = weights[j]/N;
      for (let t = e; t < e+7; t++) {
        re[t] *= scale;
        im[t] *= scale;
      }
      const start = Math.max(1,m);
      let k = mode(start,m);
      for (let l = start; l <= T; l++, k++) {
        const r = j*S+k, h = zonal[r], y = merid[r], p = (lap[k]/A)*basis[r], b = k*8;
        g[b]   += -h*im[e+1]+y*re[e];
        g[b+1] +=  h*re[e+1]+y*im[e];
        g[b+2] += -h*im[e+3]+y*re[e+2];
        g[b+3] +=  h*re[e+3]+y*im[e+2];
        g[b+4] += -h*im[e+2]-y*re[e+3]+p*re[e+4];
        g[b+5] +=  h*re[e+2]-y*im[e+3]+p*im[e+4];
        g[b+6] -= (-h*im[e+5]-y*re[e+6])/A;
        g[b+7] -= ( h*re[e+5]-y*im[e+6])/A;
      }
    }
  }

  function capacity(t) { return 29*Math.exp(0.055*t); }

  // Upwind transport. Build each oriented face once, bound simultaneous
  // withdrawals, then transfer exactly the same amount to the other side.
  function transport(s, dt) {
    const w = s.work, x = w.wind, fv = w.faceV, fc = w.faceC;
    const ov = w.outV, oc = w.outC, dv = w.dv, dc = w.dc;
    ov.fill(0); oc.fill(0); dv.fill(0); dc.fill(0);
    for (let f = 0; f < nFaces; f++) {
      const a = edgeFrom[f], b = edgeTo[f], j = (a/N)|0;
      const d = b === a+N ? 1 : 0;
      const factor = 0.5*dt*(d ? north[j] : height[j]);
      const p = a*8+d, q = b*8+d;
      const mean = factor*(x[p]+x[q]);
      const low = mean-factor*(x[p+2]+x[q+2]);
      fv[f] = low;
      fc[f] = mean;
      ov[low >= 0 ? a : b] += Math.abs(low);
      oc[mean >= 0 ? a : b] += Math.abs(mean);
    }
    for (let k = 0; k < CELLS; k++) {
      const ar = area[(k/N)|0];
      s.maxOut = Math.max(s.maxOut, Math.max(ov[k],oc[k])/ar);
      if (ov[k] > ar || oc[k] > ar) s.limited++;
      ov[k] = s.vap[k]*(ar/Math.max(ar,ov[k]));
      oc[k] = s.cloud[k]*(ar/Math.max(ar,oc[k]));
    }
    for (let f = 0; f < nFaces; f++) {
      const a = edgeFrom[f], b = edgeTo[f], v = fv[f], c = fc[f];
      const volume = v*ov[v >= 0 ? a : b], cloud = c*oc[c >= 0 ? a : b];
      dv[a] -= volume; dv[b] += volume;
      dc[a] -= cloud;  dc[b] += cloud;
    }
    for (let k = 0; k < CELLS; k++) {
      const ar = area[(k/N)|0];
      s.vap[k] += dv[k]/ar;
      s.cloud[k] += dc[k]/ar;
    }
  }
  function passiveWater(s, dt) {
    transport(s,dt);
    const replenish = 1-Math.exp(-dt/(3*DAY)), fast = 1-Math.exp(-dt/10800);
    const x = s.work.wind;
    for (let k = 0; k < CELLS; k++) {
      const sat = capacity(x[8*k+7]*s.c/THERM);
      const ev = Math.min(s.sea[k],Math.max(0,0.8*sat-s.vap[k])*replenish);
      s.sea[k] -= ev;
      s.vap[k] += ev;
      s.evap[k] += ev;
      const cond = s.vap[k] > sat ? s.vap[k]-sat : -Math.min(s.cloud[k],(sat-s.vap[k])*fast);
      s.vap[k] -= cond;
      s.cloud[k] += cond;
      const rain = Math.max(0,s.cloud[k]-0.2)*fast;
      s.cloud[k] -= rain;
      s.sea[k] += rain;
      s.rain[k] += rain;
    }
  }

  // Coupled variant. Each of the two air layers has dry mass 40000/g kg/m².
  // KAP is its temperature gain (K) per kg/m² of condensed water.
  const KAP = 2.5e6/1004*9.81/40000;
  const PHYSICS = ['dry','toy','passive','moist','unprojected','noReevap'];
  function sat(t,base,slope) {
    return base*Math.exp(slope*Math.max(-70,Math.min(45,t)));
  }
  function condensate(vap,t,base,slope) {
    if (vap <= sat(t,base,slope)) return 0;
    let x = 0;
    for (let n=0; n<4; n++) {
      const q = sat(t+KAP*x,base,slope);
      x = Math.max(0,Math.min(vap,x+(vap-x-q)/(1+KAP*q*slope)));
    }
    return x;
  }
  function projectHeat(s) {
    // The omitted l=0 contribution is exchanged with the imposed thermal bath.
    const w = s.work, re = w.re, im = w.im;
    for (let j=0; j<J; j++) {
      re.fill(0); im.fill(0);
      for (let i=0; i<N; i++) {
        const t = w.heat[j*N+i];
        for (let m=0; m<=T; m++) {
          re[m] += cs[i*M+m]*t;
          im[m] -= sn[i*M+m]*t;
        }
      }
      for (let m=0; m<=T; m++) {
        for (let l=Math.max(m,1); l<=T; l++) {
          const k = mode(l,m);
          const alpha = (THERM/s.c)*s.feedback*weights[j]/N*basis[j*S+k];
          s.modes[k*8+6] += alpha*re[m];
          s.modes[k*8+7] += alpha*im[m];
        }
      }
    }
  }
  function fluxes(s, sub, pieces) {
    const w = s.work, re = w.re, im = w.im, center = w.center, vertex = w.vertex;
    const x = w.wind, ol = w.outV, ou = w.outU, oc = w.outC;
    // Evaluate psi at cell centers and average to corners. One value per pole.
    for (let j=0; j<J; j++) {
      synth(s.modes,w,j);
      for (let m=0; m<=T; m++) {
        let r=0, q=0;
        for (let l=Math.max(m,1); l<=T; l++) {
          const k = mode(l,m), a = basis[j*S+k]*inv[k];
          r -= a*s.modes[k*8];
          q -= a*s.modes[k*8+1];
        }
        re[m] = (m>0 ? 2 : 1)*r;
        im[m] = (m>0 ? -2 : 0)*q;
      }
      for (let i=0; i<N; i++) {
        const k = j*N+i;
        w.tAir[k] = x[8*k+7]*s.c/THERM;
        w.heat[k] = 0;
        let p = re[0];
        for (let m=1; m<=T; m++) p += cs[i*M+m]*re[m]+sn[i*M+m]*im[m];
        center[k] = p;
      }
    }
    vertex[0] = 0; vertex[CELLS] = 0;
    for (let i=0; i<N; i++) {
      vertex[0] += center[i]/N;
      vertex[CELLS] += center[CELLS-N+i]/N;
    }
    for (let i=1; i<N; i++) {
      vertex[i] = vertex[0];
      vertex[CELLS+i] = vertex[CELLS];
    }
    for (let j=1; j<J; j++) {
      for (let i=0; i<N; i++) {
        const k = j*N+i, west = j*N+(i+N-1)%N;
        vertex[k] = 0.25*(center[k]+center[west]+center[k-N]+center[west-N]);
      }
    }
    ol.fill(0); ou.fill(0); oc.fill(0); w.shear.fill(0);
    // Streamfunction differences close the mean flux. Opposite shear fluxes
    // leave a discrete vertical exchange that closes both layer budgets.
    for (let f=0; f<nFaces; f++) {
      const k = edgeFrom[f], b = edgeTo[f], j=(k/N)|0, e=j*N+(k+1)%N;
      const up = b===k+N, d = up ? 3 : 2;
      const length = up ? north[j] : height[j];
      const mean = A*sub*(up ? vertex[e+N]-vertex[k+N] : vertex[e]-vertex[e+N]);
      const vs = 0.5*sub*length*(x[k*8+d]+x[b*8+d]);
      const lo = mean-vs, hi = mean+vs;
      w.shear[k] += vs; w.shear[b] -= vs;
      ol[lo>=0 ? k : b] += Math.abs(lo);
      ou[hi>=0 ? k : b] += Math.abs(hi);
      oc[mean>=0 ? k : b] += Math.abs(mean);
      w.faceV[f] = lo; w.faceU[f] = hi; w.faceC[f] = mean;
    }
    for (let k=0; k<CELLS; k++) {
      const ar = moistArea[(k/N)|0];
      ol[k] += Math.max(0,w.shear[k]);
      ou[k] += Math.max(0,-w.shear[k]);
      const max = Math.max(ol[k],ou[k],oc[k]);
      s.maxOut = Math.max(s.maxOut,max/ar);
      if (max>ar) s.limited += pieces;
      ol[k] = ar/Math.max(ar,ol[k]);
      ou[k] = ar/Math.max(ar,ou[k]);
      oc[k] = ar/Math.max(ar,oc[k]);
    }
  }
  function moisture(s, dt, pieces) {
    const w = s.work, x = w.wind, sub = dt/pieces, method = s.water-2;
    const lo = s.vap, hi = s.upper, b = s.boundary, cl = s.cloud;
    const ol = w.outV, ou = w.outU, oc = w.outC;
    const dl = w.dv, du = w.du, dc = w.dc, db = w.db;
    fluxes(s,sub,pieces);
    const recover = 1-Math.exp(-sub/(s.memory*3600));
    const mix = 1-Math.exp(-sub/(s.exchange*3600)), fall = 1-Math.exp(-sub/10800);
    for (let cycle=0; cycle<pieces; cycle++) {
      dl.fill(0); du.fill(0); dc.fill(0); db.fill(0);
      for (let f=0; f<nFaces; f++) {
        const i = edgeFrom[f], j = edgeTo[f];
        const l = w.faceV[f], u = w.faceU[f], m = w.faceC[f];
        const r = l>=0 ? i : j, src = u>=0 ? i : j, t = m>=0 ? i : j;
        const low = l*lo[r]*ol[r], high = u*hi[src]*ou[src], cloud = m*cl[t]*oc[t];
        dl[i] -= low; dl[j] += low;
        du[i] -= high; du[j] += high;
        dc[i] -= cloud; dc[j] += cloud;
        const dest = l>=0 ? j : i;
        db[dest] += Math.abs(l)*(b[r]-b[dest]);
      }
      for (let k=0; k<CELLS; k++) {
        const ar = moistArea[(k/N)|0], shear = w.shear[k];
        const up = shear*(shear>=0 ? lo[k]*ol[k] : hi[k]*ou[k]);
        lo[k] += (dl[k]-up)/ar;
        hi[k] += (du[k]+up)/ar;
        cl[k] += dc[k]/ar;
        b[k] += db[k]/ar;
        const t = w.tAir[k]+w.heat[k];
        b[k] += recover*(0.25*(w.skin[k]-15-t)-b[k]);
        const u = x[8*k]-x[8*k+2], v = x[8*k+1]-x[8*k+3];
        const speed = Math.sqrt(u*u+v*v+4);
        const supply = 1.2*0.0012*speed*Math.max(0,sat(w.skin[k]-15,42,0.06)-lo[k])*9.81/40000;
        const ev = Math.min(s.sea[k],sub*(1-0.50*s.land[k])*Math.min(12/DAY,supply));
        s.sea[k] -= ev; lo[k] += ev; s.evap[k] += ev;
        // Exchange the same dry mass in each direction when both gates open.
        const satLo = sat(t+b[k],24,0.06), satHi = sat(t-b[k],4,0.075);
        const excess = 2*b[k]-s.stability+KAP*(lo[k]-satHi);
        const frac = method===0 ? 0 : mix*Math.max(0,Math.min(1,excess/5))*
                                        Math.max(0,Math.min(1,(lo[k]/satLo-0.65)/0.2));
        const exchange = frac*(lo[k]-hi[k]);
        lo[k] -= exchange; hi[k] += exchange;
        b[k] += frac*(s.stability-2*b[k]);
        s.conv[k] += frac;
        // Heating is charged at condensation. Re-evaporating rain cools below.
        const a = condensate(lo[k],t+b[k],24,0.06);
        let z = condensate(hi[k],t-b[k],4,0.075);
        lo[k] -= a; hi[k] -= z; cl[k] += a+z;
        const deficit = Math.max(0,sat(t-b[k]+KAP*z,4,0.075)-hi[k]);
        const dry = Math.min(cl[k],deficit*fall);
        cl[k] -= dry; hi[k] += dry; z -= dry;
        const fallout = Math.max(0,cl[k]-0.2)*fall;
        const cap = sat(t+b[k]+KAP*a,24,0.06), gap = Math.max(0,cap-lo[k]);
        const re = method===3 ? 0 : Math.min(fallout*Math.min(0.85,2*gap/cap),0.35*gap);
        cl[k] -= fallout; lo[k] += re; s.rain[k] += fallout-re; s.sea[k] += fallout-re;
        const dtemp = 0.5*KAP*(a+z-re);
        if (method!==0) {
          b[k] += 0.5*KAP*(a-z-re);
          w.heat[k] += dtemp;
        }
        s.netheat[k] += dtemp;
        if (!(lo[k]>=-1e-9 && hi[k]>=-1e-9 && cl[k]>=-1e-9 && s.sea[k]>=0 && Math.abs(b[k])<120))
          throw new Error('Invalid moisture state at cell '+k);
      }
    }
    if (method===1 || method===3) projectHeat(s);
  }

  function rkStep(s, omega, target, dt) {
    const w = s.work, cur = s.modes, old = w.prior, g = w.rhs;
    const rm = (1/s.drag+1/s.upperDrag)*0.5/DAY, rd = (1/s.upperDrag-1/s.drag)*0.5/DAY;
    old.set(cur);
    for (let stage = 0; stage < 3; stage++) {
      g.fill(0);
      for (let j=0; j<J; j++) evaluate(cur,w,j,omega);
      if (stage === 2 && s.water===1) {
        for (let sub=0; sub<3; sub++) passiveWater(s,dt/3);
      }
      const a = stage === 0 ? 0 : stage === 1 ? 0.75 : 1/3;
      for (let k=1; k<S; k++) {
        const L = lap[k], ratio = L/(T*(T+1)), visc = ratio*ratio*ratio*ratio/(s.cut*DAY);
        // Each component has a real then an imaginary part.
        for (let t=0; t<2; t++) {
          const i = 8*k+t;
          g[i]   -= (rm+visc)*cur[i]+rd*cur[i+2];
          g[i+2] -= (rm+visc)*cur[i+2]+rd*cur[i];
          g[i+4] += (L*s.c/A)*cur[i+6]-(rm+visc)*cur[i+4];
          g[i+6] += (target[2*k+t]-cur[i+6])/(s.relax*DAY)-(s.c/A)*cur[i+4]-visc*cur[i+6];
        }
      }
      for (let i=8; i<cur.length; i++) cur[i] = a*old[i]+(1-a)*(cur[i]+dt*g[i]);
    }
  }

  function create(options = {}) {
    const locked = options.locked ?? false;
    const initial = options.forcing ?? IDEAL;
    const physics = options.physics ?? (options.forcing ? 'moist' : 'toy');
    const method = PHYSICS.indexOf(physics);
    if (method < 0) throw new Error('Unknown physics option');
    checkForcing(initial);
    const contrast = options.contrast ?? 70;
    const s = {
      hour:0, c:options.c ?? 38, relax:options.relax ?? 10, drag:options.drag ?? 1.5,
      upperDrag:options.upperDrag ?? 40, cut:options.cut ?? 0.2,
      omega:initial.omega ?? (locked ? 0 : OMEGA), water:method,
      maxOut:0, limited:0, gain:options.gain ?? 1, land:doubles(CELLS),
      modes:doubles(8*S), target:doubles(2*S),
      feedback:options.feedback ?? 1, stability:options.stability ?? 22,
      memory:options.memory ?? 12, exchange:options.exchange ?? 2,
      conv:doubles(CELLS), netheat:doubles(CELLS), upper:doubles(CELLS), boundary:doubles(CELLS),
      vap:doubles(CELLS), cloud:doubles(CELLS), sea:doubles(CELLS),
      rain:doubles(CELLS), evap:doubles(CELLS), work:newScratch()
    };
    for (let j=0; j<J; j++) {
      const x = mu[j], co = Math.sqrt(1-x*x);
      for (let i=0; i<N; i++) {
        const temp = locked ? contrast*0.5*co*cs[i*M+1] : contrast*(1/3-x*x);
        s.vap[j*N+i] = method>=2 ? 18 : 0.75*capacity(temp);
        s.upper[j*N+i] = method>=2 ? 2.5 : 0;
        s.sea[j*N+i] = 5000;
      }
      const m = locked ? 1 : 0;
      const coeff = locked ? contrast*0.25*co : contrast*(1/3-x*x);
      for (let l=m; l<=T; l++) {
        const k = mode(l,m);
        s.target[2*k] += weights[j]*basis[j*S+k]*(coeff*THERM/s.c);
      }
    }
    if (initial.target0) {
      for (let i=0; i<2*S; i++) s.target[i] = initial.target0[i]*(s.gain*THERM/s.c);
    }
    if (options.land) {
      if (options.land.length !== CELLS) throw new Error('Expected '+CELLS+' land fractions');
      s.land.set(options.land);
    }
    for (let k=0; k<S; k++) {
      s.modes[k*8+6] = s.target[k*2];
      s.modes[k*8+7] = s.target[k*2+1];
    }
    let seed = (options.seed ?? 20170817) >>> 0;
    const amplitude = (options.noise ?? 1)*THERM/s.c*0.002;
    for (let m=1; m<=T; m++) {
      for (let l=m; l<=16; l++) {
        const k = mode(l,m);
        seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
        s.modes[k*8+7] += amplitude*(seed*(1/2147483648)-1);
        seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
        s.modes[k*8+6] += amplitude*(seed*(1/2147483648)-1);
      }
    }
    return s;
  }

  const IDEAL = {};
  function checkForcing(f) {
    if (f.hourInFrame !== undefined && (!Number.isInteger(f.hourInFrame) || f.hourInFrame<0 || f.hourInFrame>2))
      throw new Error('hourInFrame must be 0, 1 or 2 for a three-hour forcing interval');
    if (f.omega !== undefined && !Number.isFinite(f.omega))
      throw new Error('Expected omega in rad/s');
    if ((f.target0 && f.target0.length !== 2*S) ||
        (f.target1 && (!f.target0 || f.target1.length !== 2*S)))
      throw new Error('Expected 2 x 253 spectral target coefficients');
    if ((f.skin0 && f.skin0.length !== CELLS) ||
        (f.skin1 && (!f.skin0 || f.skin1.length !== CELLS)))
      throw new Error('Expected '+CELLS+' skin temperatures');
  }

  function step(s, forcing = IDEAL) {
    checkForcing(forcing);
    if (s.water>=2 && !forcing.skin0) throw new Error('Two-layer moisture needs skin0');
    s.netheat.fill(0);
    s.conv.fill(0);
    s.rain.fill(0);
    s.evap.fill(0);
    const omega = forcing.omega ?? s.omega;
    const t0 = forcing.target0, t1 = forcing.target1 ?? t0;
    const sk0 = forcing.skin0, sk1 = forcing.skin1 ?? sk0;
    for (let h=0; h<2; h++) {
      const a = forcing.hourInFrame === undefined ? (h+0.5)/2 : (2*forcing.hourInFrame+h+0.5)/6;
      if (t0) {
        for (let k=0; k<2*S; k++) {
          s.work.midpoint[k] = (t0[k]+(t1[k]-t0[k])*a)*(s.gain*THERM/s.c);
        }
      }
      if (sk0) {
        for (let k=0; k<CELLS; k++) s.work.skin[k] = sk0[k]+a*(sk1[k]-sk0[k]);
      }
      rkStep(s,omega,t0 ? s.work.midpoint : s.target,1800);
      if (s.water>=2) moisture(s,1800,6);
    }
    s.hour++;
    return s;
  }

  // Query a copy of instantaneous spatial fields. Never call in the time integrator.
  function fields(s) {
    for (let j=0; j<J; j++) synth(s.modes,s.work,j);
    return s.work.wind.slice();
  }
  function diagnostics(s) {
    const x = fields(s);
    let sum=0, weight=0, heat=0, mx=0, rms=0, water=0, rain=0;
    for (let j=0; j<J; j++) {
      const avg = doubles(8);
      for (let i=0; i<N; i++) {
        const e = (j*N+i)*8;
        for (let t=0; t<8; t++) avg[t] += x[e+t]/N;
      }
      const phi = lat[j]*180/PI;
      for (let i=0; i<N; i++) {
        const k = j*N+i, e = k*8;
        const u=x[e], v=x[e+1], b=x[e+2], d=x[e+3], ew=weights[j]/(2*N);
        const u2 = (u+b)*(u+b)+(v+d)*(v+d), l2 = (u-b)*(u-b)+(v-d)*(v-d);
        mx = Math.max(mx,Math.sqrt(Math.max(u2,l2)));
        rms += ew*x[e+6]*x[e+6];
        water += ew*(s.vap[k]+s.upper[k]+s.cloud[k]+s.sea[k]);
        rain += ew*s.rain[k];
        if (Math.abs(phi)>=30 && Math.abs(phi)<=60) {
          const u0=u-avg[0], v0=v-avg[1], u1=b-avg[2], v1=d-avg[3];
          sum += ew*(u0*u0+v0*v0+u1*u1+v1*v1);
          heat += ew*(phi>0?1:-1)*v0*(x[e+7]-avg[7])*s.c/THERM;
          weight += ew;
        }
      }
    }
    let ke=0, high=0;
    for (let m=0; m<=T; m++) {
      for (let l=Math.max(1,m); l<=T; l++) {
        const k = mode(l,m), i = 8*k, u = s.modes;
        const a = (m>0 ? 2 : 1)*((u[i]*u[i]+u[i+1]*u[i+1])+
                  (u[i+2]*u[i+2]+u[i+3]*u[i+3])+(u[i+4]*u[i+4]+u[i+5]*u[i+5]))/lap[k];
        ke += a;
        if (l>=T*0.8) high += a;
      }
    }
    return {eddy:Math.sqrt(sum/weight), heat, heatBelt:heat/weight, peak:mx,
            tail:ke>0?high/ke:0, divergence:1e6*Math.sqrt(rms)/A, water, rain};
  }

  // Explicit on-disk layout. All scalars and arrays after the 8-byte header are
  // little-endian float64. Transient workspace is overwritten before every read.
  const VERSION = T === 21 ? 1 : 100 + T;   // a T21 save keeps the consult's format
  const SCALARS = ['hour','c','relax','drag','upperDrag','cut','omega','water','maxOut','limited','gain','feedback','stability','memory','exchange'];
  const ARRAYS = ['modes','target','land','vap','cloud','sea','rain','evap','upper','boundary','conv','netheat'];
  function save(s) {
    let n = SCALARS.length;
    for (const key of ARRAYS) n += s[key].length;
    const bytes = new Uint8Array(8 + n*8);
    const view = new DataView(bytes.buffer);
    view.setUint32(0,0x31413254,true);   // T2A1
    view.setUint32(4,VERSION,true);
    let pos = 8;
    for (const key of SCALARS) {
      view.setFloat64(pos,s[key],true);
      pos += 8;
    }
    for (const key of ARRAYS) {
      const values = s[key];
      for (let i=0; i<values.length; i++, pos+=8) view.setFloat64(pos,values[i],true);
    }
    return bytes;
  }
  function load(bytes) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected Uint8Array');
    const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    if (bytes.length < 8 || view.getUint32(0,true)!==0x31413254 || view.getUint32(4,true)!==VERSION)
      throw new Error('Unknown weather save format');
    const s = create();
    let pos = 8;
    for (const key of SCALARS) {
      s[key] = view.getFloat64(pos,true);
      pos += 8;
    }
    for (const key of ARRAYS) {
      const values = s[key];
      for (let i=0; i<values.length; i++, pos+=8) values[i] = view.getFloat64(pos,true);
    }
    if (pos !== bytes.length) throw new Error('Unexpected extra save data');
    return s;
  }

  // Optional surface preprocessing. No geometry or sky state is mutated by step().
  // The 36 real columns span degree 0..5. Solve the small weighted least-squares
  // problem once and keep a row-major matrix that maps skin to spectral modes.
  const FIT = 36, NEAR = 12;
  function thermalFit(gridData,n,slots) {
    const design = doubles(n*FIT), factor = doubles(FIT*FIT);
    for (let i=0; i<n; i++) {
      const x = Math.sin(gridData[i]), lon = gridData[n+i], area = gridData[2*n+i];
      const co = Math.sqrt(1-x*x);
      let pmm = Math.sqrt(0.5), column=0;
      for (let m=0; m<=5; m++) {
        if (m>0) pmm *= co*Math.sqrt((2*m+1)/(2*m));
        const real = (m===0 ? 1 : 2)*Math.cos(m*lon), imag = -2*Math.sin(m*lon);
        let a=0, b=0;
        for (let l=m; l<=5; l++) {
          let p=pmm;
          if (l>m) {
            const f=Math.sqrt((4*l*l-1)/(l*l-m*m));
            p=f*(x*b-a*Math.sqrt(((l-1)*(l-1)-m*m)/(4*(l-1)*(l-1)-1)));
          }
          slots[column]=2*mode(l,m);
          design[i*FIT+column++]=real*p;
          if (m>0) {
            slots[column]=2*mode(l,m)+1;
            design[i*FIT+column++]=imag*p;
          }
          a=b; b=p;
        }
      }
      // Lower triangle of A' W A, accumulated in ascending input cell order.
      for (let r=0; r<FIT; r++) {
        const av=design[i*FIT+r]*area;
        for (let c=0; c<=r; c++) factor[r*FIT+c]+=av*design[i*FIT+c];
      }
    }
    // Cholesky L L' = A' W A. The source globe must span the full basis.
    for (let r=0; r<FIT; r++) {
      for (let c=0; c<=r; c++) {
        let v=factor[r*FIT+c];
        for (let k=0; k<c; k++) v-=factor[r*FIT+k]*factor[c*FIT+k];
        if (r===c && !(v>0)) throw new Error('Singular surface projection');
        factor[r*FIT+c]=r===c ? Math.sqrt(v) : v/factor[c*FIT+c];
      }
    }
    // For each source cell, solve L y = A' W, L' result = y.
    const y=doubles(FIT), fit=doubles(n*FIT);
    for (let i=0; i<n; i++) {
      for (let r=0; r<FIT; r++) {
        let v=design[i*FIT+r]*gridData[2*n+i];
        for (let c=0; c<r; c++) v-=factor[r*FIT+c]*y[c];
        y[r]=v/factor[r*FIT+r];
      }
      for (let r=FIT-1; r>=0; r--) {
        let v=y[r];
        for (let c=r+1; c<FIT; c++) v-=factor[c*FIT+r]*fit[c*n+i];
        fit[r*n+i]=v/factor[r*FIT+r];
      }
    }
    return fit;
  }

  function mapSurface(map,values,out) {
    for (let k=0; k<CELLS; k++) {
      let sum=0;
      for (let j=0; j<NEAR; j++) {
        const e=k*NEAR+j;
        sum+=map.weight[e]*values[map.source[e]];
      }
      out[k]=sum;
    }
  }

  // Each input is three concatenated blocks of equal length, as in the raw files.
  // gridData: latitude, longitude (radians), unit-sphere area.
  // terrainData: land fraction, mean land elevation, mean cell elevation (metres).
  function buildProjection(gridData,terrainData) {
    const n=gridData.length/3;
    if (!Number.isInteger(n) || n<FIT || terrainData.length!==3*n)
      throw new Error('Expected two grids of three equally sized blocks');
    const x=doubles(n), y=doubles(n), z=doubles(n), correction=doubles(n);
    for (let i=0; i<n; i++) {
      const phi=gridData[i], lambda=gridData[n+i], ar=gridData[2*n+i];
      if (!(Math.abs(phi)<=PI/2 && Number.isFinite(lambda) && ar>0 && Number.isFinite(ar)))
        throw new Error('Invalid input geometry at cell '+i);
      const co=Math.cos(phi);
      x[i]=Math.sin(lambda)*co;
      y[i]=Math.sin(phi);
      z[i]=Math.cos(lambda)*co;
      correction[i]=0.0065*terrainData[2*n+i];
    }
    const slots=new Int32Array(FIT), fit=thermalFit(gridData,n,slots);
    const source=new Int32Array(NEAR*CELLS), weight=doubles(NEAR*CELLS);
    const ids=new Int32Array(NEAR+1), dist=doubles(NEAR+1);
    let ties=0, minGap=Infinity;
    for (let k=0; k<CELLS; k++) {
      const phi=lat[(k/N)|0], lambda=(k%N)*2*PI/N, co=Math.cos(phi);
      const xx=Math.sin(lambda)*co, yy=Math.sin(phi), zz=Math.cos(lambda)*co;
      dist.fill(Infinity);
      // Ascending IDs and strict comparison give the smaller ID an exact tie.
      // Keep a thirteenth neighbour only to check the membership boundary.
      for (let i=0; i<n; i++) {
        const dx=x[i]-xx, dy=y[i]-yy, dz=z[i]-zz;
        const d=dx*dx+dy*dy+dz*dz;
        if (d>=dist[NEAR]) continue;
        let j=NEAR;
        while (j>0 && d<dist[j-1]) {
          dist[j]=dist[j-1]; ids[j]=ids[j-1]; j--;
        }
        dist[j]=d; ids[j]=i;
      }
      const gap=Math.sqrt(dist[NEAR])-Math.sqrt(dist[NEAR-1]);
      if (gap===0) ties++;
      minGap=Math.min(minGap,gap);
      let total=0;
      for (let j=0; j<NEAR; j++) {
        const e=k*NEAR+j, q=Math.sqrt(dist[j])/0.047;
        source[e]=ids[j];
        weight[e]=Math.exp(-0.5*q*q)*gridData[2*n+ids[j]];
        total+=weight[e];
      }
      if (!(total>0)) throw new Error('No nearby input cell at output cell '+k);
      for (let j=0; j<NEAR; j++) weight[k*NEAR+j]/=total;
    }
    const map={n,fit,slots,source,weight,correction,land:doubles(CELLS),ties,minGap};
    mapSurface(map,terrainData,map.land);
    return map;
  }

  // One surface sample per call. The caller owns the previous endpoint, including
  // the filtered target. Alternate two buffers for allocation-free projections.
  function projectFrame(map,rawSkin,previous=null,hours=3,out=null) {
    if (rawSkin.length!==map.n || !(hours>0 && Number.isFinite(hours)))
      throw new Error('Invalid raw surface frame or time interval');
    if (!out) out={target:doubles(2*S),skin:doubles(CELLS)};
    if (out.target.length!==2*S || out.skin.length!==CELLS ||
        (previous && (previous.target.length!==2*S || previous.target===out.target ||
                      previous.skin===out.skin)))
      throw new Error('Expected distinct input and output endpoint buffers');
    const smooth=previous ? Math.exp(-hours/18) : 0;
    out.target.fill(0);
    // Fit the constant to prevent spatial leakage, then omit it from dynamics.
    for (let r=1; r<FIT; r++) {
      let sum=0;
      const offset=r*map.n;
      for (let i=0; i<map.n; i++) sum+=map.fit[offset+i]*(rawSkin[i]+map.correction[i]);
      const idx=map.slots[r];
      out.target[idx]=previous ? smooth*previous.target[idx]+(1-smooth)*sum : sum;
    }
    mapSurface(map,rawSkin,out.skin);
    return out;
  }

  // ======================================================================= coupling API
  // Added for tools/climate-vectors/climate4.js (not in the consult's port). The integrator above is
  // unchanged; these are read-only evaluations of a state at arbitrary points, a projection of a field
  // given on arbitrary cells onto the spectral thermal variable, and the target fit. No state is
  // mutated except by addThickness (an explicit increment of q, the caller's latent heating).

  // A point sampler: Legendre rows at each distinct latitude and Fourier factors at each point.
  // lats: distinct latitudes (radians); at: per point, an index into lats; lons: per point (radians).
  function sampler(lats, at, lons) {
    const L = lats.length, P = at.length;
    const b = doubles(L*S), z = doubles(L*S), y = doubles(L*S);
    for (let u = 0; u < L; u++) {
      const x = Math.sin(lats[u]), co = Math.max(1e-12, Math.cos(lats[u]));
      let pmm = Math.sqrt(0.5);
      for (let m = 0; m <= T; m++) {
        if (m > 0) pmm *= co * Math.sqrt((2*m+1)/(2*m));
        let a = 0, bb = 0;
        for (let l = m; l <= T; l++) {
          let p = pmm;
          if (l > m) {
            const f = Math.sqrt((4*l*l-1)/(l*l-m*m));
            p = f*(x*bb - a*Math.sqrt(((l-1)*(l-1)-m*m)/(4*(l-1)*(l-1)-1)));
          }
          const r = u*S + mode(l,m);
          b[r] = p;
          z[r] = m*p/co;
          y[r] = (Math.sqrt((l*l-m*m)*(2*l+1)/(2*l-1))*bb - l*x*p)/co;
          a = bb; bb = p;
        }
      }
    }
    const cm = doubles(P*M), sm = doubles(P*M);
    for (let p = 0; p < P; p++) for (let m = 0; m <= T; m++) { cm[p*M+m] = Math.cos(m*lons[p]); sm[p*M+m] = Math.sin(m*lons[p]); }
    return {L, P, at: Int32Array.from(at), b, z, y, cm, sm, fr: doubles(L*M*4), fi: doubles(L*M*4)};
  }

  // Scalar fields at the sampler's points. slot: 0 z (a curl V), 2 w (a curl B), 4 d (a div B), 6 q.
  // pot: multiply by -1/(l(l+1)) first, giving psi/a (slot 0, 2) or chi/a (slot 4) in m/s.
  // coef: optional separate coefficient array (2S, re/im) to evaluate instead of the state's slot
  // (minus: subtracted from the slot first, e.g. the thermal target).
  function evalScalar(modes, sm, slot, pot, out, minus) {
    const fr = sm.fr, fi = sm.fi;
    for (let u = 0; u < sm.L; u++) {
      for (let m = 0; m <= T; m++) {
        let r = 0, q = 0, k = mode(m,m);
        for (let l = m; l <= T; l++, k++) {
          const g = pot ? -inv[k] : 1, p = sm.b[u*S+k]*g;
          let c0 = modes[k*8+slot], c1 = modes[k*8+slot+1];
          if (minus) { c0 -= minus[2*k]; c1 -= minus[2*k+1]; }
          r += p*c0; q += p*c1;
        }
        fr[u*M+m] = (m>0 ? 2 : 1)*r;
        fi[u*M+m] = (m>0 ? -2 : 0)*q;
      }
    }
    for (let p = 0; p < sm.P; p++) {
      const u = sm.at[p], o = u*M, e = p*M;
      let v = fr[o];
      for (let m = 1; m <= T; m++) v += sm.cm[e+m]*fr[o+m] + sm.sm[e+m]*fi[o+m];
      out[p] = v;
    }
    return out;
  }
  // Winds at the sampler's points: out[4p..4p+3] = V east, V north, B east, B north (m/s), from the
  // same formulas as synth. Not for points at a pole.
  function evalWind(modes, sm, out) {
    const fr = sm.fr, fi = sm.fi;
    for (let u = 0; u < sm.L; u++) {
      for (let m = 0; m <= T; m++) {
        let ur=0, ui=0, vr=0, vi=0, ar=0, ai=0, br=0, bi=0, k = mode(m,m);
        for (let l = m; l <= T; l++, k++) {
          const e = u*S+k, s = k*8, y = sm.y[e], h = sm.z[e], r = inv[k];
          const z0 = modes[s], z1 = modes[s+1], w0 = modes[s+2], w1 = modes[s+3], d0 = modes[s+4], d1 = modes[s+5];
          ur += y*r*z0;               ui += y*r*z1;
          vr += h*r*z1;               vi -= h*r*z0;
          ar += r*(y*w0+h*d1);        ai += r*(y*w1-h*d0);
          br -= r*(-h*w1+y*d0);       bi -= r*(h*w0+y*d1);
        }
        const q = (u*M+m)*4, h = m === 0 ? 1 : 2, bb = m === 0 ? 0 : -2;
        fr[q] = h*ur; fi[q] = bb*ui; fr[q+1] = h*vr; fi[q+1] = bb*vi;
        fr[q+2] = h*ar; fi[q+2] = bb*ai; fr[q+3] = h*br; fi[q+3] = bb*bi;
      }
    }
    for (let p = 0; p < sm.P; p++) {
      const o = sm.at[p]*M*4, e = p*M;
      let a0 = fr[o], a1 = fr[o+1], a2 = fr[o+2], a3 = fr[o+3];
      for (let m = 1; m <= T; m++) {
        const c = sm.cm[e+m], s = sm.sm[e+m], q = o+4*m;
        a0 += c*fr[q] + s*fi[q]; a1 += c*fr[q+1] + s*fi[q+1];
        a2 += c*fr[q+2] + s*fi[q+2]; a3 += c*fr[q+3] + s*fi[q+3];
      }
      out[4*p] = a0; out[4*p+1] = a1; out[4*p+2] = a2; out[4*p+3] = a3;
    }
    return out;
  }
  // Project a field given on cells (unit-sphere areas, latitudes and longitudes in the sampler) onto
  // spherical harmonics of degree 1..T: c_lm = (1/2 pi) sum_c A_c f_c P_lm(mu_c) e^(-i m lon_c).
  // The degree-0 part is left to the caller (it is the field's area mean, handled exactly there).
  // out: 2S doubles (re, im per mode), overwritten.
  function projectCells(sm, area, f, out) {
    const fr = sm.fr, fi = sm.fi;
    fr.fill(0); fi.fill(0);
    for (let p = 0; p < sm.P; p++) {
      const o = sm.at[p]*M, e = p*M, v = area[p]*f[p]/(2*PI);
      for (let m = 0; m <= T; m++) { fr[o+m] += sm.cm[e+m]*v; fi[o+m] -= sm.sm[e+m]*v; }
    }
    out.fill(0);
    for (let u = 0; u < sm.L; u++) {
      for (let m = 0; m <= T; m++) {
        for (let l = Math.max(1,m); l <= T; l++) {
          const k = mode(l,m), p = sm.b[u*S+k];
          out[2*k] += p*fr[u*M+m];
          out[2*k+1] += p*fi[u*M+m];
        }
      }
    }
    return out;
  }
  // Add a column temperature increment (K, as spectral coefficients from projectCells) to q.
  function addThickness(s, spec, scale) {
    const g = (THERM/s.c)*(scale ?? 1);
    for (let k = 1; k < S; k++) { s.modes[k*8+6] += g*spec[2*k]; s.modes[k*8+7] += g*spec[2*k+1]; }
  }
  // The thermal target fit (degree 0..5, area-weighted least squares, as the consult's projection):
  // gridData = [lat..., lon..., area...] of the source cells. projectTarget writes degree 1..5 into out (2S, K).
  function buildTargetFit(gridData) {
    const n = gridData.length/3, slots = new Int32Array(FIT), fit = thermalFit(gridData, n, slots);
    return {n, fit, slots};
  }
  function projectTarget(map, values, out) {
    out.fill(0);
    for (let r = 1; r < FIT; r++) {
      let sum = 0; const offset = r*map.n;
      for (let i = 0; i < map.n; i++) sum += map.fit[offset+i]*values[i];
      out[map.slots[r]] = sum;
    }
    return out;
  }
  // One dynamics step of dt seconds (three-stage SSP Runge-Kutta), the target in K (2S doubles),
  // converted here with the state's gain.
  function advance(s, omega, targetK, dt, work) {
    const tq = work || (s.work.tq || (s.work.tq = doubles(2*S)));
    for (let i = 0; i < 2*S; i++) tq[i] = targetK[i]*(s.gain*THERM/s.c);
    rkStep(s, omega, tq, dt);
    return s;
  }
  // Spectral kinetic energy by degree (diagnostic; both levels' mean and shear, divergent part included).
  function spectrum(s) {
    const out = doubles(T+1), u = s.modes;
    for (let m = 0; m <= T; m++) for (let l = Math.max(1,m); l <= T; l++) {
      const k = mode(l,m), i = 8*k;
      out[l] += (m>0 ? 2 : 1)*((u[i]*u[i]+u[i+1]*u[i+1])+(u[i+2]*u[i+2]+u[i+3]*u[i+3])+(u[i+4]*u[i+4]+u[i+5]*u[i+5]))/lap[k];
    }
    return out;
  }

  return {T, J, N, S, CELLS, THERM, A, mode, grid, create, step, save, load, fields, diagnostics,
          buildProjection, projectFrame, sampler, evalScalar, evalWind, projectCells, addThickness,
          buildTargetFit, projectTarget, advance, spectrum, lap, inv};
}

// The consult's interface, unchanged, at T21.
const T21 = core(21);
export const T = 21, J = T21.J, N = T21.N, S = T21.S, CELLS = T21.CELLS;
export const {mode, grid, create, step, save, load, fields, diagnostics, buildProjection, projectFrame} = T21;
