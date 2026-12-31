// Tarrock climate v5: the design consult's ten-level atmosphere (climate5-air/weather.mjs, a sigma-coordinate
// spectral GCM of the PUMA/PlaSim family, T21 x 10 levels) joined to climate v3's surface. Reference model for
// the C# port, not canon: docs/design/world.md wins wherever this disagrees with it.
//
// The air is the consult's, unchanged in its dynamics and column physics; its stand-in slab sea, land bucket and
// snow are switched out through its external-surface interface (host.read / host.apply, twice a game hour). The
// surface is v3's (climate3.js, required, not copied): the land skin and its deep store, soil, groundwater, the
// fine-raster rivers and lakes, snow, sea ice, creeping land ice, and the reduced two-layer ocean with its gyres,
// Ekman drift and overturning, now driven by the air's own surface stress and its heat and fresh-water fluxes.
//
// The two grids are both latitude-longitude rectangles (the air's 64 x 32 Gaussian cells, v3's reduced grid of
// ~3,000 cells), so the remap is exact area overlap, conservative both ways: what one side gives, the other gets,
// summed to round-off. The air's land fraction and height are set from v3's at the hand-off so the tiles agree.
// One water ledger (the air's vapour and cloud plus every v3 store) closes every step; one energy account (the
// air's hydrostatic energy plus the surface's enthalpy) is kept with its residual reported (the air alone loses
// about 0.6-0.7 W/m2 numerically, ADVICE-4 section 5).
//
// Time: one game day = 24 game hours; step() advances whole game hours; the sky comes from v3's skyAt (w.sun).
//
// README (round 4)
//   const C = require('./climate5.js');                       // CommonJS; node only, no other dependencies
//   Make a world with the default star (the amber dwarf, 3,500 K, at 0.925 x 1,361 W/m2; all corrections and the layer cloud on):
//     const w = C.createWorld({seed: 1});                     // land from v3's seed; params override C5DEFAULTS
//   Load a settled state (the four at flux 0.925: HH held, HY held with the year, SH turning, SY turning with the year):
//     C.loadState(w, new Uint8Array(fs.readFileSync('HH.bin')));      // and C.saveState(w) -> Uint8Array
//   Step:  C.hour(w) advances one game hour; C.step(w, seconds) whole game hours.
//   The Sun's release (held -> turning) at the next clock noon, as the tests do it:
//     const tn = C.nextNoon(w.s.t); C.step(w, Math.round((tn - w.s.t) * 24) * 3600); w.s.sky.sunT = tn;
//   Death's release (the year begins): w.s.sky.deathT = w.s.t;
//   Read the weather for a recorder: const r = C.readCells(w);  // per v3 cell; fields and units at readCells below
//   Settle a new situation: C.spinUp(w, 'SY', {maxYears: 60}) (by default v3's land-ice settle and the thick
//   sea ice's settle run every spin-up year; the settling rule is in spinUp).
'use strict';
const C3=require('./climate3.js');
const AIR=require(__dirname+'/climate5-air/weather.mjs');
const {DAY,D2R,R2D,TAU,A_E}=C3;
const AIRT=21,AIRL=10,LV=2500000;   // LV: the air's latent heat of vaporization (weather.mjs)
// Round 2 corrections (all on by default; each can be switched off for comparison):
//  c5Ocean      sea water is never colder than freezing: the ocean steps with the water temperature under the ice
//               (Tf), not the ice surface's, and any layer pushed below Tf grows ice with that heat
//  c5IceEnergy  sea ice is energy-consistent: conduction through the ice warms its surface exactly as much as the
//               freezing at its base releases (no free source, no free sink), and there is no thermodynamic cap;
//               snow that sublimates pays its Lf from the skin (the air pays only Lv)
//  c5Star       the amber dwarf (3,500 K): the air's shortwave scaled for the star's spectrum and v3's ice, snow and
//               glacier albedos lowered and the ground's raised for its near-infrared light (STAR below; derivation in the round-2 report)
// Round 3: c5Flux, the star's flux at the world as a multiple of 1,361 W/m2 (default 1); c5Band (default true): the
// vapour and cloud absorption of the beam band-limited (only the share f in water-vapour bands can be absorbed).
// The star's flux is ruled at 0.925 x 1,361 W/m2 (1,259 W/m2), the default (director, 2026-12-23: the turning world
// at the Earth's warmth with the layer cloud checked against the Earth; round 4 had 0.90 before that cloud).
// Round 5: c5LayerCloud (default on), the layer cloud the carried scheme lacks (the air's seam addition 4: Slingo 1987
// relative-humidity cloud, Klein & Hartmann 1993 marine stratus, CCM3 cloud water; constants in LAYER_CLOUD), and
// c5Clear (default off), the air's clear-sky diagnostics for cloud radiative effects.
const C5DEFAULTS={c5Ocean:true,c5IceEnergy:true,c5Star:true,c5Band:true,c5Flux:0.925,c5LayerCloud:true,c5Clear:false};
// rho0: one calibration pass against the Earth check (round 5): CCM3's 0.21 g/m3 gave planetary albedo 0.318 and a
// shortwave cloud effect of -53.5 W/m2 (observed 0.29, -47); 0.105 g/m3 (within observed stratiform in-cloud water
// contents, 0.05-0.5 g/m3) gave 0.289 and -49.1. Frozen at 0.105 before any amber-star or held-world run.
const LAYER_CLOUD={on:true,rhc:0.80,ksA:0.057,ksB:-0.5573,rho0:0.105e-3,h0:700};
// The amber dwarf, 3,500 K, against the Sun, 5,778 K: Planck-weighted ratios of published spectral curves (the
// round-2 report gives the curves, sources and confidence; the script is starcalc.mjs in the report's scratch folder).
// Planck shares beyond 0.7 um 0.85 against 0.51; 1.3-2.5 um 0.31 against 0.13; lambda^-4 weighting 0.135 of the Sun's.
//   air: vapour absorption of the beam x2.15; cloud reflectance x0.84; cloud absorption x2.7; clear-sky (Rayleigh)
//        loss x0.135; dry-gas absorption x1 (kept: ozone falls, CO2 and O2 bands rise, no supportable net number)
//   surface (v3's value x ratio): sea ice 0.55 -> 0.33 (x0.59, white ice); snow 0.45 -> 0.31 (x0.69); land ice
//        0.50 -> 0.34 (x0.69, as snow-covered firn); dry ground 0.25 -> 0.29 and wet ground 0.15 -> 0.17 (x1.14, soil;
//        green leaves would give x1.26); open sea 0.07 kept (x0.92 is below v3's own precision)
// Round 3, band-limited (c5Band): f = 0.646, the Planck share of a 3,500 K star in water-vapour bands (all beyond
// 0.69 um except the windows 0.74-0.79, 0.84-0.89, 0.99-1.08 and 1.18-1.3 um; the Sun's is 0.358; range 0.40-0.86 from
// the strong bands only to everything beyond 0.69 um). The band coefficients reproduce round 2's absorbed shares at
// the reference column (25 kg/m2 of vapour on the path where the scheme's Sun absorbs 0.149): vapour 0.320, so
// x4.24 solarVapour4 within the band; a thick cloud (where the scheme's Sun cloud absorbs 0.065) 0.176, so x4.73 the
// cloud absorption within the band. Neither can then take more than f of the beam.
const STAR={air:{vapour:2.15,dry:1.0,cloudReflect:0.84,cloudAbsorb:2.7,rayleigh:0.135},band:{band:0.646,vapourBand:4.24,cloudBand:4.73},
  albIce:0.33,albSnow:0.31,albLandIce:0.34,albDry:0.29,albWet:0.17};
function applyStar(w){const p=w.p;if(p.c5Star)w.air.setStar(Object.assign({},STAR.air,p.c5Band?STAR.band:{},{flux:p.c5Flux}));
  else if(p.c5Flux!==1)w.air.setStar({flux:p.c5Flux});
  if(p.c5LayerCloud)w.air.setLayerCloud(LAYER_CLOUD);if(p.c5Clear)w.air.setClearSky(true);}
// the column cloud cover and optical depth as the air reports them: with the layer cloud, its maximum-random total
const coverOf=w=>w.p.c5LayerCloud?w.air.layerCover:w.air.CloudCover,opticalOf=w=>w.p.c5LayerCloud?w.air.layerOptical:w.air.Optical;

// ---------------------------------------------------------------- the exact overlap remap
// Air cell p = j*N + i: latitude band j between sin-latitude edges e_j, e_j+1 (cumulative Gaussian weights from
// -1), longitude (i-1/2)..(i+1/2) x 2pi/N. v3 cell c: band (sin ps, sin pn), longitude j..j+1 x 2pi/n. The overlap
// area on the unit sphere is the product of the sin-latitude and longitude overlaps.
function arcOverlap(a0,a1,b0,b1){let s=0;for(const k of [-1,0,1]){const lo=Math.max(a0,b0+k*TAU),hi=Math.min(a1,b1+k*TAU);if(hi>lo)s+=hi-lo;}return s;}
function makeRemap(G,ag){const {J,N,weight}=ag,K=J*N;const edge=new Float64Array(J+1);edge[0]=-1;for(let j=0;j<J;j++)edge[j+1]=edge[j]+weight[j];edge[J]=1;
  const pRows=Array.from({length:K},()=>[]),cRows=Array.from({length:G.N},()=>[]);const Ap=new Float64Array(K);
  for(let b=0;b<G.M;b++){const B=G.bands[b],s0=Math.sin(B.ps),s1=Math.sin(B.pn),dl=TAU/B.n;
    for(let j=0;j<J;j++){const ds=Math.min(s1,edge[j+1])-Math.max(s0,edge[j]);if(!(ds>0))continue;
      for(let x=0;x<B.n;x++){const c=B.start+x,c0=x*dl,c1=(x+1)*dl;
        for(let i=0;i<N;i++){const a0=(i-0.5)*TAU/N,a1=(i+0.5)*TAU/N;const dlon=arcOverlap(a0,a1,c0,c1);if(!(dlon>0))continue;const wv=ds*dlon,p=j*N+i;pRows[p].push(c,wv);cRows[c].push(p,wv);}}}}
  const pack=rows=>{const off=new Int32Array(rows.length+1);for(let k=0;k<rows.length;k++)off[k+1]=off[k]+rows[k].length/2;const idx=new Int32Array(off[rows.length]),wt=new Float64Array(off[rows.length]);
    rows.forEach((r,k)=>{for(let q=0;q<r.length/2;q++){idx[off[k]+q]=r[2*q];wt[off[k]+q]=r[2*q+1];}});return {off,idx,wt};};
  const P=pack(pRows),Cc=pack(cRows);for(let p=0;p<K;p++){let a=0;for(let q=P.off[p];q<P.off[p+1];q++)a+=P.wt[q];Ap[p]=a;}
  return {K,N,J,P,C:Cc,Ap};}

// ---------------------------------------------------------------- the world
// opts: {cells, seed, params, airState (Uint8Array, a consult case or a climate5 air save), currents}
function createWorld(opts){opts=opts||{};const params=Object.assign({},C5DEFAULTS,opts.params||{});const w=C3.createWorld({cells:opts.cells||3000,seed:opts.seed||1,params,currents:opts.currents!==undefined?opts.currents:true,terrain:opts.terrain});
  const G=w.G,N=w.N,p=w.p;
  // optional: settle v3's own surface first (its cheap balance model and diagnosed wind) for a regime, then hand its
  // column vapour and cloud to the sea (the air carries its own) so the ledger stays whole
  if(opts.v3Settle){C3.spinUp(w,opts.v3Settle,{maxYears:opts.v3Years||3,minYears:2});let v=0;for(let c=0;c<N;c++){v+=G.area[c]*(w.s.W[c]+w.s.Cw[c]);}w.s.sea+=v;w.clim=null;}
  let air;if(opts.airState){air=AIR.load(opts.airState);if(!air.externalSurface)air=AIR.load(opts.airState,{externalSurface:true});}
  else air=AIR.create({T:AIRT,L:AIRL,seed:(C3.hashU(w.seed,131,0,0)>>>0),externalSurface:true});
  const ag=AIR.grid(air);w.remap=makeRemap(G,ag);const R=w.remap;
  // v3 keeps land stores only where the land fraction exceeds 0.001: the air sees exactly that land (fLe), so no rain
  // falls on, and no evaporation leaves, a sliver of land the surface does not carry
  w.fLe=Float64Array.from(w.fL,f=>f>0.001?f:0);
  // the hand-off: the air's land fraction and mean height from v3's (area overlaps), so the tiles agree exactly
  const land=new Float64Array(R.K),height=new Float64Array(R.K);
  for(let q=0;q<R.K;q++){let l=0,h=0;for(let k=R.P.off[q];k<R.P.off[q+1];k++){const c=R.P.idx[k],wv=R.P.wt[k];l+=wv*w.fLe[c];h+=wv*w.zc[c];}land[q]=Math.min(1,Math.max(0,l/R.Ap[q]));height[q]=h/R.Ap[q];}
  air.Land.set(land);air.Height.set(height);w.air=air;
  if(p.c5Star){for(const k of ['albIce','albSnow','albLandIce','albDry','albWet'])p[k]=STAR[k];}applyStar(w);
  w.s.U.fill(0);w.s.W.fill(0);w.s.Cw.fill(0);   // v3's diagnosed wind, column vapour and cloud are not used: the air carries them
  w.s.ocW=w.sun.at(w.s.sky,w.s.t,p).omega;
  w.c5=makeScratch(w);w.host=makeHost(w);w.eacc=makeEnergy();
  w.s.total=ledger(w).total;w.s.energy0=energyNow(w);
  if(w.oc)w.ocean.meInit=false;
  return w;}
function makeScratch(w){const N=w.N,K=w.remap.K,F=n=>new Float64Array(n);
  return {TLq:F(K),TSq:F(K),EL:F(N),ES:F(N),rain:F(N),snow:F(N),eL:F(N),tauE:F(N),tauN:F(N),hourP:F(N),hourE:F(N),hourRain:F(N),avail:F(N),lakeAv:F(N),pAvail:F(K),cloud:F(N),dTo:F(N),
    basal:F(N),basalAcc:F(N),swA:0,inA:0,wOff:F(N),Cprev:F(N),kl:F(N),ks:F(N),TLk:F(K),TSk:F(K),seaW:0,sec:0,iceCond:0,anom:0,iceGrow:0,iceCap:0};}

// v3's tile albedos (decision 4: both sides agree on absorbed light under the amber star)
function landAlbedo(p,s,c){const iceF=1-Math.exp(-s.lice[c]/p.iceAlbW),snowF=1-Math.exp(-s.snow[c]/10);let a=p.albWet+(p.albDry-p.albWet)*(1-s.soil[c]/p.soilCap);a+=(p.albLandIce-a)*iceF;a+=(p.albSnow-a)*snowF;return a;}
function lakeFrac(w,c){const HY=w.hydro,k=HY.lakeOf[c];if(k<0)return 0;const cap=HY.lkCap[k];return cap>0?Math.pow(Math.min(1,Math.max(0,w.s.lake[k])/cap),2/3):0;}

// ---------------------------------------------------------------- the surface host (the air calls read, then apply, per interval)
function makeHost(w){const {G,N,p,s,zL}=w,fL=w.fLe,R=w.remap,S=w.c5,HY=w.hydro,B=w.bud,area=G.area;
  function read(a,dt){
    // per v3 cell: available water for evaporation (mm of land), lake water share
    for(let c=0;c<N;c++){let lk=0;const k=HY.lakeOf[c];if(k>=0&&HY.lkA[k]>0)lk=Math.max(0,s.lake[k])/HY.lkA[k];S.lakeAv[c]=lk;S.avail[c]=fL[c]>0?s.snow[c]+s.soil[c]+lk:0;}
    for(let q=0;q<R.K;q++){let wl=0,ws=0,TL=0,TS=0,ice=0,snowF=0,wet=0,av=0,aL=0,aO=0,TPm=0,wt=0;
      for(let k=R.P.off[q];k<R.P.off[q+1];k++){const c=R.P.idx[k],wv=R.P.wt[k],l=wv*fL[c],o=wv-l;wt+=wv;TPm+=wv*s.Tp[c];
        if(l>0){const T=s.Tp[c]-p.lapse*zL[c],sf=1-Math.exp(-s.snow[c]/10),beta=Math.min(1,s.soil[c]/(0.75*p.soilCap))*(1-0.8*sf);
          wl+=l;TL+=l*T;snowF+=l*sf;wet+=l*Math.max(beta,lakeFrac(w,c),sf);av+=l*S.avail[c];aL+=l*landAlbedo(p,s,c);}
        if(o>0){const ai=Math.min(1,s.ice[c]/p.h0);ws+=o;TS+=o*s.Tp[c];ice+=o*ai;aO+=o*(p.albOcean+(p.albIce-p.albOcean)*ai);}}
      const Tm=TPm/wt;
      a.LandT[q]=273.15+(wl>0?TL/wl:Tm);a.SeaT[q]=273.15+(ws>0?TS/ws:Tm);S.TLq[q]=a.LandT[q]-273.15;S.TSq[q]=a.SeaT[q]-273.15;
      a.IceFraction[q]=ws>0?ice/ws:0;a.SnowFraction[q]=wl>0?snowF/wl:0;a.LandWet[q]=wl>0?wet/wl:0;
      a.LandAvailable[q]=wl>0?av/wl:0;S.pAvail[q]=a.LandAvailable[q];a.SeaAvailable[q]=1e9;
      a.LandAlbedo[q]=wl>0?aL/wl:p.albDry;a.SeaAlbedo[q]=ws>0?aO/ws:p.albOcean;}}
  function apply(f,dt){
    const EL=S.EL,ES=S.ES,rain=S.rain,snow=S.snow,eL=S.eL;EL.fill(0);ES.fill(0);rain.fill(0);snow.fill(0);eL.fill(0);
    // air -> v3 cells. The air computes one flux per tile per air cell, at the tile's mean temperature over the v3
    // cells inside it (read). Each v3 cell takes (i) the radiative and sensible part as an area average, (ii) the latent
    // heat of its own evaporation (below: the latent heat follows the water), and (iii) a restoring flux against that
    // tile mean, -kr (T_c - T_mean), kr = 4 sigma T^3 + rho cp CH |U| (the air's own bulk sensitivity), which sums to
    // zero over each air cell. Without (ii) and (iii) the v3 cells inside one air cell drift apart in a checkerboard.
    // The restoring flux is measured against each air cell's kr-weighted mean temperature (not the plain mean the
    // air saw), so that it sums to exactly zero over each air cell: it only redistributes the air's flux (round 2).
    const KL=S.kl,KS=S.ks,TLk=S.TLk,TSk=S.TSk;
    for(let c=0;c<N;c++){const TLc=s.Tp[c]-p.lapse*zL[c],TSc=s.Tp[c],um=Math.max(3,Math.hypot(s.U[3*c],s.U[3*c+1],s.U[3*c+2]));
      KL[c]=4*5.67e-8*Math.pow(TLc+273.15,3)+1.2*1004*0.0020*um;KS[c]=4*5.67e-8*Math.pow(TSc+273.15,3)+1.2*1004*0.00145*um;}
    for(let q=0;q<R.K;q++){let nl=0,dl=0,ns=0,ds=0;for(let k=R.P.off[q];k<R.P.off[q+1];k++){const c=R.P.idx[k],g=R.P.wt[k],fl=fL[c],T=s.Tp[c];
        nl+=g*fl*KL[c]*(T-p.lapse*zL[c]);dl+=g*fl*KL[c];ns+=g*(1-fl)*KS[c]*T;ds+=g*(1-fl)*KS[c];}
      TLk[q]=dl>0?nl/dl:S.TLq[q];TSk[q]=ds>0?ns/ds:S.TSq[q];}
    for(let c=0;c<N;c++){let a=0,b=0,r=0,sn=0,tx=0,ty=0,rl=0,rs=0;const TLc=s.Tp[c]-p.lapse*zL[c],TSc=s.Tp[c];const kl=KL[c],ks=KS[c];
      for(let k=R.C.off[c];k<R.C.off[c+1];k++){const q=R.C.idx[k],wv=R.C.wt[k];a+=wv*(f.LandFlux[q]+LV*f.LandEv[q]);b+=wv*f.SeaFlux[q];r+=wv*f.Rain[q];sn+=wv*f.Snowfall[q];tx+=wv*f.StressX[q];ty+=wv*f.StressY[q];rl+=wv*(TLc-TLk[q]);rs+=wv*(TSc-TSk[q]);}
      EL[c]=(a-kl*dt*rl)/area[c];ES[c]=(b-ks*dt*rs)/area[c];rain[c]=r/area[c];snow[c]=sn/area[c];S.tauE[c]+=tx/area[c];S.tauN[c]+=ty/area[c];}
    // land evaporation: each air cell's total, shared among its v3 land in proportion to the water each can give
    for(let q=0;q<R.K;q++){const E=f.LandEv[q];if(!(E>0))continue;let den=0;for(let k=R.P.off[q];k<R.P.off[q+1];k++){const c=R.P.idx[k];den+=R.P.wt[k]*fL[c]*S.avail[c];}
      if(!(den>0))continue;const tot=E*R.Ap[q]*w.air.Land[q];for(let k=R.P.off[q];k<R.P.off[q+1];k++){const c=R.P.idx[k],sh=R.P.wt[k]*fL[c]*S.avail[c];if(sh>0)eL[c]+=tot*sh/den/(area[c]*fL[c]);}}
    for(let c=0;c<N;c++)if(fL[c]>0)EL[c]-=LV*eL[c];   // the latent heat follows the water
    // the sea is one global store (v3's counterweight): rain and snow on the sea tile less its evaporation
    let dSea=0,pSea=0,eSea=0;for(let q=0;q<R.K;q++){const o=R.Ap[q]*(1-w.air.Land[q]);pSea+=o*(f.Rain[q]+f.Snowfall[q]);eSea+=o*f.SeaEv[q];}dSea=pSea-eSea;
    s.sea+=dSea;B.pSea+=pSea;B.eSea+=eSea;
    // planetary albedo: shortwave absorbed and the star's incoming flux, area-weighted over the air cells (J/m2 x area)
    {const inc=w.air.starIncoming;let a=0,b=0;for(let q=0;q<R.K;q++){a+=R.Ap[q]*f.SWAbs[q];b+=R.Ap[q]*inc[q]*dt;}S.swA+=a;S.inA+=b;}
    surfaceStep(w,dt);}
  return {read,apply};}

// The v3 surface over one interval (dt s), forced by the air's fluxes (S.EL, S.ES per tile, J/m2 over the interval;
// S.rain, S.snow per unit area, mm; S.eL land evaporation per unit land, mm). Energy: the skin (land and sea parts
// share one temperature per cell as in v3) takes fl EL + fo ES over its heat capacity; the land skin exchanges with its
// deep store (exactly, two-box relaxation); ice conducts from the water below at Tf (as v3); the per-deal anomaly Fa.
function surfaceStep(w,dt){const {G,N,p,s,zL,Fa}=w,fL=w.fLe,S=w.c5,HY=w.hydro,B=w.bud,area=G.area;const LI=p.rhoIce*p.Lf/p.iceCompress;if(p.c5IceEnergy)recap(w);
  const C=w.tmp.C;let iceCond=0,anom=0;
  for(let c=0;c<N;c++){const fl=fL[c],fo=1-fl;let h=s.ice[c];const ai=Math.min(1,h/p.h0);const Cc=fl*p.C_skin+fo*((1-ai)*p.C_ocean+ai*p.C_ice);C[c]=Cc;
    // snow is stored, and its melt debits Lf from the skin (v3), so the air's -Lf on delivered land snow is added back
    const E=fl*(S.EL[c]+p.Lf*S.snow[c])+fo*S.ES[c]+Fa[c]*dt;anom+=area[c]*Fa[c]*dt;
    let T=s.Tp[c]+E/Cc;
    S.basal[c]=0;if(h>0&&T<p.Tf){const kc=fo*ai*p.kIce/Math.max(0.1,h),T2=(Cc*T+kc*dt*p.Tf)/(Cc+kc*dt);
      // conduction through the ice from the water below at Tf: with c5IceEnergy the heat is the latent heat of the ice
      // that freezes at the base (S.basal, m of ice); without it (v3) the heat comes from nowhere (booked)
      if(p.c5IceEnergy){S.basal[c]=Cc*(T2-T)/(fo*LI);S.basalAcc[c]+=S.basal[c];}else iceCond+=area[c]*Cc*(T2-T);T=T2;}
    if(fl>0.001){const Ce=Cc/fl,a=p.kGround*dt*(1/Ce+1/p.C_deep),d=(T-s.Td[c])*(1-Math.exp(-a)),hs=d/(1/Ce+1/p.C_deep);T-=hs/Ce;s.Td[c]+=hs/p.C_deep;}
    s.Tp[c]=T;}
  S.iceCond+=iceCond;S.anom+=anom;let iceGrow=0,iceCap=0;
  // phase changes and the land's water (v3's block, rain and snow from the air, evaporation already decided by it)
  const Tp=s.Tp;
  for(let c=0;c<N;c++){const fl=fL[c],fo=1-fl,Cc=C[c];
    if(fo>0.001){let h=s.ice[c];const ai=Math.min(1,h/p.h0);
      if(p.c5IceEnergy)h+=S.basal[c];   // the ice that froze at the base to pay for the conduction above
      if(Tp[c]<p.Tf){if(ai<1){const q=fo*(1-ai)*p.C_ocean*(p.Tf-Tp[c]);Tp[c]+=q/Cc;h+=q/(fo*LI);}
        if(!p.c5IceEnergy){const h1=h;if(h>0.05&&h<p.hMax){h+=p.kIce*(p.Tf-Tp[c])/(LI*h)*dt;}const h2=h;h=Math.min(h,p.hMax);
          iceGrow-=area[c]*fo*LI*(h2-h1);iceCap+=area[c]*fo*LI*(h2-h);}}   // (v3: thickening by conduction, and the cap, change the ice's latent heat with no heat flow)
      else if(h>0){const q=Math.min(Cc*(Tp[c]-p.Tf),h*fo*LI);Tp[c]-=q/Cc;h-=q/(fo*LI);if(h<1e-6)h=0;}
      s.ice[c]=h;}
    if(fl>0.001){const A=area[c]*fl,TL=Tp[c]-p.lapse*zL[c],pr=S.rain[c],sw=S.snow[c];let e=S.eL[c];
      // evaporation: snow first (sublimation), then the lake, then the soil (the air never takes more than all three)
      let sn=s.snow[c]+sw;const sub=Math.min(sn,e);sn-=sub;e-=sub;
      if(p.c5IceEnergy&&sub>0)Tp[c]-=sub*p.Lf*fl/Cc;   // sublimation needs Lv + Lf; the air paid Lv, the snow's Lf comes from the skin
      const k=HY.lakeOf[c];if(k>=0&&e>0){const take=Math.min(e,S.lakeAv[c]);s.lake[k]-=take*A;B.eLake+=take*A;B.lkE[k]+=take*A;e-=take;}
      let so=s.soil[c];const fromSoil=Math.min(so,e);so-=fromSoil;e-=fromSoil;if(e>0){sn=Math.max(0,sn);}   // (e > 0 is round-off at most)
      let melt=0;if(TL>0&&sn>0){melt=Math.min(sn,p.snowMelt*TL*dt);const q=melt*p.Lf*fl;Tp[c]-=q/Cc;sn-=melt;}
      let li=s.lice[c],rv=s.riv[c];
      if(sn>p.firnMax){const cv=(sn-p.firnMax)*(1-Math.exp(-dt/p.tauFirn));sn-=cv;li+=cv;B.firn+=A*cv;B.cFirn[c]+=A*cv;}
      if(TL>0&&!(sn>0)){B.meltPot[c]+=p.iceMelt*TL*dt;if(li>0){const im=Math.min(li,p.iceMelt*TL*dt);li-=im;Tp[c]-=im*p.Lf*fl/Cc;rv+=im;B.iceMelt+=A*im;B.cIceMelt[c]+=A*im;}}
      s.snow[c]=sn;s.lice[c]=li;
      so+=pr+melt;const op=C3.rivOpen(p,TL);let gw=s.gw[c];
      if(so>p.soilCap){const ex=so-p.soilCap;so=p.soilCap;const g=p.gwShare*ex;gw+=g;rv+=ex-g;B.runoff+=A*(ex-g);B.recharge+=A*g;}
      const fc=0.75*p.soilCap;if(so>fc){const pc=(so-fc)*(1-Math.exp(-dt*op/p.tauPerc));so-=pc;gw+=pc;B.recharge+=A*pc;}
      const bf=gw*(1-Math.exp(-dt*op/p.tauGW));gw-=bf;rv+=bf;B.baseflow+=A*bf;
      s.soil[c]=so;s.gw[c]=gw;s.riv[c]=rv;
      const ev=S.eL[c];B.pLand+=A*(pr+sw);B.snowLand+=A*sw;B.eLand+=A*ev;B.cP[c]+=A*(pr+sw);B.cE[c]+=A*ev;}
    S.hourP[c]+=S.rain[c]+S.snow[c];S.hourRain[c]+=S.rain[c];S.hourE[c]+=fl*S.eL[c];}
  if(p.c5IceEnergy)recap(w);
  S.iceGrow+=iceGrow;S.iceCap+=iceCap;S.sec+=dt;}

// c5IceEnergy: v3's sea part has heat capacity (1-ai) C_ocean + ai C_ice, which jumps when the ice fraction ai changes.
// Re-express the temperature under the new capacity at the same enthalpy (land part fl C_skin Tp, sea part measured
// from Tf), so a change of ice cover neither makes nor loses heat. Cprev holds each cell's sea capacity since the last call.
function recap(w){const {N,p,s}=w,fL=w.fLe,S=w.c5;for(let c=0;c<N;c++){const fl=fL[c],fo=1-fl;if(fo<=0.001)continue;const ai=Math.min(1,s.ice[c]/p.h0),Cn=(1-ai)*p.C_ocean+ai*p.C_ice,Co=S.Cprev[c];
  if(Co>0&&Cn!==Co){const T=s.Tp[c];s.Tp[c]=(fl*p.C_skin*T+fo*Co*(T-p.Tf)+fo*Cn*p.Tf)/(fl*p.C_skin+fo*Cn);}S.Cprev[c]=Cn;w.tmp.C[c]=fl*p.C_skin+fo*Cn;}}   // tmp.C: the ocean's heat capacity, kept current

// ---------------------------------------------------------------- one game hour
function step(w,dt){dt=dt||3600;const n=Math.round(dt/3600);for(let i=0;i<n;i++)hour(w);}
function hour(w){const {G,N,p,s}=w,S=w.c5,B=w.bud,O=w.ocean;
  const sk=w.sun.at(s.sky,s.t+0.5/24,p);
  C3.savePrev(w);const si0=C3.seaIceTotal(w);
  S.tauE.fill(0);S.tauN.fill(0);S.hourP.fill(0);S.hourE.fill(0);S.hourRain.fill(0);S.sec=0;
  const t0=process.hrtime.bigint();
  AIR.step(w.air,{omega:sk.omega,sun:sk.sun,surface:w.host});
  const t1=process.hrtime.bigint();
  // the hour's mean stress on each v3 cell -> the equivalent 10 m wind v3's ocean and sea ice read (rho CDw |U| U = tau)
  const U=s.U,X=G.X;for(let c=0;c<N;c++){const te=S.tauE[c]/3600,tn=S.tauN[c]/3600,m=Math.hypot(te,tn);const l=G.lon[c],la=G.lat[c];
    const sp=m>0?Math.sqrt(m/(p.rhoAir*p.CDw)):0,ue=m>0?te/m*sp:0,un=m>0?tn/m*sp:0;
    U[3*c]=ue*Math.cos(l)-un*Math.sin(la)*Math.sin(l);U[3*c+1]=un*Math.cos(la);U[3*c+2]=-ue*Math.sin(l)-un*Math.sin(la)*Math.cos(l);}
  // rain and evaporation rates for v3's statistics and weatherAt (per second)
  for(let c=0;c<N;c++){w.tmp.P[c]=S.hourP[c]/3600;w.tmp.E[c]=S.hourE[c]/3600;}
  // the ocean: v3's two-layer ocean over the hour, driven by the air's stress (as the equivalent wind)
  if(w.oc){C3.gradient(G,s.Tp,w.tmp.gTp);
    // c5Ocean: the ocean moves water, and the water under ice is at Tf: step with Tw = max(Tp, Tf) on sea cells, keep
    // the ice surface's departure below Tf (wOff), and turn any water or deep layer pushed below Tf into ice
    const off=S.wOff,before=S.dTo;for(let c=0;c<N;c++){off[c]=0;if(p.c5Ocean&&O.om[c]&&s.Tp[c]<p.Tf){off[c]=s.Tp[c]-p.Tf;s.Tp[c]=p.Tf;}before[c]=w.tmp.C[c]*s.Tp[c]+(O.om[c]?p.C_odeep*s.Tod[c]:0);}
    O.pend+=3600;if(s.steps%p.ocStride===0){C3.oceanStep(w,sk,O.pend);O.pend=0;}
    for(let c=0;c<N;c++)S.dTo[c]=w.tmp.C[c]*s.Tp[c]+(O.om[c]?p.C_odeep*s.Tod[c]:0)-before[c];   // the heat the ocean moved this hour (J/m2)
    if(p.c5Ocean){const LI=p.rhoIce*p.Lf/p.iceCompress;for(let c=0;c<N;c++){if(!O.om[c])continue;const fo=1-w.fLe[c];let q=0;
      if(s.Tp[c]<p.Tf){q+=w.tmp.C[c]*(p.Tf-s.Tp[c]);s.Tp[c]=p.Tf;}if(s.Tod[c]<p.Tf){q+=p.C_odeep*(p.Tf-s.Tod[c]);s.Tod[c]=p.Tf;}
      // the ice surface's departure returns with the ice; where drift took all the ice away, that cold freezes new ice
      if(off[c]<0&&s.ice[c]===0)q+=w.tmp.C[c]*-off[c];else s.Tp[c]+=off[c];
      if(q>0)s.ice[c]+=q/(fo*LI);}}
    if(p.c5IceEnergy)recap(w);}
  const t2=process.hrtime.bigint();
  C3.routeRivers(w,3600);C3.lakeSpill(w);
  s.iceClock+=3600;if(s.iceClock>=p.iceEvery*3600-1e-6){const calve=C3.iceStep(w,s.iceClock);s.iceClock=0;
    // c5IceEnergy: calved land ice joins the sea as water (v3), so it melts there: its Lf comes from the deep ocean,
    // spread evenly (icebergs drift and melt far from where they calve); a layer taken below Tf grows sea ice (hour's ocean step)
    if(p.c5IceEnergy&&calve>0&&w.oc){let a=0;for(let c=0;c<N;c++)if(O.om[c])a+=G.area[c];const dT=p.Lf*calve/(p.C_odeep*a),LI=p.rhoIce*p.Lf/p.iceCompress;
      for(let c=0;c<N;c++){if(!O.om[c])continue;s.Tod[c]-=dT;if(p.c5Ocean&&s.Tod[c]<p.Tf){s.ice[c]+=p.C_odeep*(p.Tf-s.Tod[c])/((1-w.fLe[c])*LI);s.Tod[c]=p.Tf;}}}}
  {const d=C3.seaIceTotal(w)-si0;s.sea-=d;B.seaIce+=d;}
  // cloud cover on v3 cells (display, statistics)
  const cc=coverOf(w),R=w.remap;for(let c=0;c<N;c++){let a=0;for(let k=R.C.off[c];k<R.C.off[c+1];k++)a+=R.C.wt[k]*cc[R.C.idx[k]];S.cloud[c]=a/G.area[c];}
  s.t+=1/24;s.steps++;
  const t3=process.hrtime.bigint();const T=w.timing||(w.timing={air:0,ocean:0,surface:0,hours:0});T.air+=Number(t1-t0)/1e6;T.ocean+=Number(t2-t1)/1e6;T.surface+=Number(t3-t2)/1e6;T.hours++;
  if(p.c5IceEnergy)recap(w);   // ice drift and the daily ice step also change the ice cover
  energyHour(w);}

// ---------------------------------------------------------------- water ledger and energy account
// ledger units as v3: mm x unit-sphere area. The air's water: vapour and cloud of every layer, area x layer mass.
function airWater(w){const a=w.air,{K,N,L,Ps,Q,Cloud}=a,g=AIR.grid(a);let t=0;
  for(let q=0;q<K;q++){const j=(q/N)|0,ar=g.weight[j]*TAU/N;let col=0;for(let k=0;k<L;k++){const h=k*K+q;col+=g.ds[k]*Ps[q]/9.81*(Q[h]+Cloud[h]);}t+=ar*col;}return t;}
function ledger(w){const L=C3.ledger(w),aw=airWater(w);L.vap=aw;L.total+=aw;return L;}
// energy (J, unit-sphere area x J/m2): the air's hydrostatic energy and the surface's enthalpy (skin, land deep store,
// deep ocean, less the latent heat of sea ice, snow and land ice; the sea part measured from its freezing point,
// where v3 switches its heat capacity between water and ice)
function surfaceEnthalpy(w){const {G,N,p,s}=w,fL=w.fLe,C=w.tmp.C,LI=p.rhoIce*p.Lf/p.iceCompress,O=w.ocean;let e=0;
  for(let c=0;c<N;c++){const fl=fL[c],fo=1-fl,ai=Math.min(1,s.ice[c]/p.h0),Cc=fl*p.C_skin+fo*((1-ai)*p.C_ocean+ai*p.C_ice);
    e+=G.area[c]*(fl*p.C_skin*s.Tp[c]+fo*((1-ai)*p.C_ocean+ai*p.C_ice)*(s.Tp[c]-p.Tf)+(fl>0.001?fl*p.C_deep*s.Td[c]:0)+(w.oc&&O.om[c]?p.C_odeep*s.Tod[c]:0)-fo*LI*s.ice[c]-fl*p.Lf*(s.snow[c]+s.lice[c]));}return e;}
function energyNow(w){return {air:AIR.budget(w.air).airEnergy*4*Math.PI,sfc:surfaceEnthalpy(w)};}
function makeEnergy(){return {hours:0,toa:0,anom:0,iceCond:0,iceGrow:0,iceCap:0,dAir:0,dSfc:0,resid:0};}
function energyHour(w){const E=w.eacc,S=w.c5,now=energyNow(w),prev=w.s.energy0;const toa=AIR.budget(w.air).toa*4*Math.PI;
  const dA=now.air-prev.air,dS=now.sfc-prev.sfc,res=dA+dS-toa-S.anom-S.iceCond;E.hours++;E.toa+=toa;E.anom+=S.anom;E.iceCond+=S.iceCond;E.iceGrow+=S.iceGrow;E.iceCap+=S.iceCap;E.dAir+=dA;E.dSfc+=dS;E.resid+=res;
  S.anom=0;S.iceCond=0;S.iceGrow=0;S.iceCap=0;w.s.energy0=now;}
function resetEnergy(w){w.eacc=makeEnergy();}
const Wm2=(E,k)=>E[k]/(4*Math.PI)/(E.hours*3600);   // area-mean W/m2

// ---------------------------------------------------------------- clone, forecast, save, load
function cloneWorld(w){const air=w.air,remap=w.remap,host=w.host;w.air=null;w.remap=null;w.host=null;
  let c;try{c=C3.cloneWorld(w);}finally{w.air=air;w.remap=remap;w.host=host;}
  c.remap=remap;c.air=AIR.load(AIR.save(air));applyStar(c);c.host=makeHost(c);if(w.timing)c.timing=Object.assign({},w.timing);return c;}
function forecast(w,hours,places,o){const f=cloneWorld(w);step(f,Math.round(hours)*3600);return places.map(q=>C3.weatherAt(f,q.lat,q.lon,null,o));}
// the save: a float64 block of every surface array and scalar the next hour reads, the ocean's carried arrays, then
// the air's own bytes (the consult's format). A load continues bit-identically (tested).
const SAVE_VERSION=5;
function surfaceArrays(w){const s=w.s,a=[s.Tp,s.Td,s.snow,s.ice,s.soil,s.lice,s.gw,s.riv,s.lake,w.tmp.P,w.tmp.E,w.tmp.Qr,w.tmp.C,s.U];
  if(w.oc){const O=w.ocean;a.push(s.Psi,s.PsiT,s.Tod,s.Uo,O.tauAcc,O.Me,O.Fg,O.gP);}return a;}
function saveState(w){const s=w.s,O=w.ocean,arrs=surfaceArrays(w);let n=16;for(const x of arrs)n+=x.length;const f=new Float64Array(n);
  f.set([SAVE_VERSION,s.t,s.sky.sunT==null?NaN:s.sky.sunT,s.sky.deathT==null?NaN:s.sky.deathT,w.seed,w.N,s.steps,s.total,s.iceClock,s.sea,
    w.oc?s.ocW:0,w.oc&&s.ocInit?1:0,w.oc&&O.meInit?1:0,w.oc?(O.day==null?NaN:O.day):0,w.oc?O.accT:0,w.oc?(O.fgOk?2:0)+(O.gPok?4:0):0],0);   // pend, dpend follow the arrays
  let o=16;for(const x of arrs){f.set(x,o);o+=x.length;}
  const extra=new Float64Array([w.oc?O.pend:0,w.oc?O.dpend:0]),ab=AIR.save(w.air);
  const out=new Uint8Array(f.byteLength+16+ab.byteLength);out.set(new Uint8Array(f.buffer),0);out.set(new Uint8Array(extra.buffer),f.byteLength);out.set(ab,f.byteLength+16);return out;}
function loadState(w,buf){const s=w.s,O=w.ocean,arrs=surfaceArrays(w);let n=16;for(const x of arrs)n+=x.length;
  const f=new Float64Array(buf.slice(0,8*n).buffer);if(f[0]!==SAVE_VERSION)throw new Error('climate5 loadState: version '+f[0]);if(f[5]!==w.N)throw new Error('climate5 loadState: a different grid');
  s.t=f[1];s.sky={sunT:isNaN(f[2])?null:f[2],deathT:isNaN(f[3])?null:f[3]};s.steps=f[6];s.total=f[7];s.iceClock=f[8];s.sea=f[9];
  if(w.oc){s.ocW=f[10];s.ocInit=f[11]===1;O.meInit=f[12]===1;O.day=isNaN(f[13])?null:f[13];O.accT=f[14];const fl=Math.round(f[15]);O.fgOk=!!(fl&2);O.gPok=!!(fl&4);}
  let o=16;for(const x of arrs){x.set(f.subarray(o,o+x.length));o+=x.length;}
  const ex=new Float64Array(buf.slice(8*n,8*n+16).buffer);if(w.oc){O.pend=ex[0];O.dpend=ex[1];}
  w.air=AIR.load(buf.slice(8*n+16));applyStar(w);w.host=makeHost(w);w.s.energy0=energyNow(w);C3.savePrev(w);return w;}

// ---------------------------------------------------------------- regimes, statistics, spin-up
// Settled (the noise-aware rule of climate4): trends over the last three years of the global mean surface temperature
// (< 0.05 C a year), the deep ocean (< 0.05 C a year), the sea-ice volume and the land ice (< 2% and 1% a year).
function slow(w,st){const G=w.G,N=w.N,s=w.s,O=w.ocean;let A=0,T=0,Ao=0,D=0;for(let c=0;c<N;c++){A+=G.area[c];T+=G.area[c]*st.cell[c].Tm;if(w.oc&&O.om[c]){Ao+=G.area[c];D+=G.area[c]*s.Tod[c];}}
  const L=C3.ledger(w);return {T:T/A,deep:Ao?D/Ao:0,seaIce:L.seaIce,lice:L.lice};}
function makeStats(w){const st=C3.makeStats(w);st.cloud=new Float64Array(w.N);st.n5=0;return st;}
function accumulate(w,st,day){C3.accumulate(w,st,day);for(let c=0;c<w.N;c++)st.cloud[c]+=w.c5.cloud[c];st.n5++;}
function finishStats(w,st){C3.finishStats(w,st);for(let c=0;c<w.N;c++){st.cloud[c]/=st.n5||1;st.mean.cf[c]=st.cloud[c];}return st;}
function setRegime(w,key){w.s.sky=C3.skyForRegime(key,w.s.t);const sk=w.sun.at(w.s.sky,w.s.t,w.p);if(w.oc){w.s.ocW=sk.omega;w.s.ocInit=false;w.ocean.meInit=false;}}
function runYear(w,cb){const st=makeStats(w);C3.resetBudget(w);for(let d=0;d<C3.YEAR_DAYS;d++)for(let h=0;h<24;h++){hour(w);accumulate(w,st,d);if(cb)cb(w);}finishStats(w,st);return st;}
function spinUp(w,key,o){o=o||{};const maxY=o.maxYears||6,minY=o.minYears||3;setRegime(w,key);
  const align=(C3.YEAR_DAYS-((w.s.t%C3.YEAR_DAYS)+C3.YEAR_DAYS)%C3.YEAR_DAYS)%C3.YEAR_DAYS;step(w,Math.round(align*24)*3600);
  const hist=[],sHist=[];let st=null;
  for(let y=0;y<maxY;y++){const snow0=Float64Array.from(w.s.snow),ice0=Float64Array.from(w.s.ice);w.c5.basalAcc.fill(0);st=runYear(w,o.cb);
    if(o.iceSettle!==false&&w.p.c5IceEnergy)st.iceSettle=settleSeaIce(w,ice0);
    if(o.settle!==false&&y<(o.settleYears??Infinity)){const per=new Uint8Array(w.N);for(let c=0;c<w.N;c++){let m=1e9;for(let d=0;d<C3.YEAR_DAYS;d++)m=Math.min(m,st.cellSnow[d*w.N+c]);per[c]=m>1?1:0;}
      // v3's asynchronous land-ice settle; its enthalpy jump (snow and ice made or melted out of the skipped years) is
      // booked as landSettle and the energy account's baseline moves with it, as for the sea ice below
      const e0=energyNow(w);st.settle=C3.settleSlow(w,C3.YEAR_DAYS*DAY,{snow0,hist:sHist,perennial:per,lakes:false});
      const e1=energyNow(w);w.eacc.landSettle=(w.eacc.landSettle||0)+(e1.air+e1.sfc-e0.air-e0.sfc);w.s.energy0=e1;}
    st.biome=C3.biomeMaps(w,st,hist.length?hist[hist.length-1].biome:null);
    const g=slow(w,st);hist.push({year:y,g,biome:st.biome});
    if(hist.length>=3&&y+1>=minY){const a=hist[hist.length-3].g,b=g,f=k=>(b[k]-a[k])/2,r=k=>f(k)/Math.max(1e-9,Math.abs(b[k]));const tr={T:f('T'),deep:f('deep'),seaIce:r('seaIce'),lice:r('lice')};hist[hist.length-1].trend=tr;
      if(key[0]!=='S'&&Math.abs(tr.T)<0.05&&Math.abs(tr.deep)<0.05&&Math.abs(tr.seaIce)<0.02&&Math.abs(tr.lice)<0.01)break;}
    // turning worlds (round 5): the plateau rule. Over the last ten yearly means of each of T, deep, sea-ice and
    // land-ice volume, the change the fitted trend makes across the ten years must not exceed the scatter (standard
    // deviation) of the ten means about that trend; floors (0.02 C for T and deep, 1e-6 of the mean for the ice volumes)
    // keep a variable that is constant to round-off from failing
    if(key[0]==='S'&&hist.length>=10&&y+1>=minY){const pl=plateau(hist.slice(-10).map(h=>h.g));hist[hist.length-1].plateau=pl;if(pl.ok)break;}
    if(o.log)o.log(y,g,hist[hist.length-1].trend,st);}
  st.key=key;w.clim=w.clim||{};w.clim[key]=st;return {key,hist,stats:st};}

// Thick sea ice to its conductive equilibrium, asynchronously at spin-up (as v3 settles land ice). Over the year just
// run, each fully iced sea cell (at least 1 m at both ends of the year) froze B metres at its base to pay for the
// conduction through it, and changed by dh in all; the rest, O = dh - B (melt by the ocean and the air, drift), is a
// loss when negative. Conduction goes as 1/h at a given surface, so the thickness at which freezing balances the loss
// is h_eq = h_mean B / -O. The loss is never taken below the sea floor's geothermal heat (0.09 W/m2, Earth's ocean
// mean, Davies & Davies 2010), which every sea has and which v3 does not carry: without it, where the ocean brings no
// heat the equilibrium does not exist and the ice would grow without bound (real sea glaciers are then limited by
// their own flow, which v3 does not have). Each cell is moved to h_eq, at most x3 or /3 in one year (the surface cools as the ice
// thickens, so this estimate is low and is repeated each year). Energy: the jump stands for the years skipped; its
// latent heat (-LI dh, to space when the ice thickens) is booked in the energy account as iceSettle and the
// account's baseline moves with it; the water comes from or goes to the sea, so the ledger holds.
function plateau(gs){const out={ok:true};const fAbs={T:0.02,deep:0.02,seaIce:0,lice:0},fRel={T:0,deep:0,seaIce:1e-6,lice:1e-6};
  for(const k of ['T','deep','seaIce','lice']){const v=gs.map(g=>g[k]),n=v.length,xm=(n-1)/2,ym=v.reduce((a,b)=>a+b,0)/n;let sxy=0,sxx=0;
    for(let i=0;i<n;i++){sxy+=(i-xm)*(v[i]-ym);sxx+=(i-xm)*(i-xm);}const b=sxy/sxx;let r=0;for(let i=0;i<n;i++){const e=v[i]-(ym+b*(i-xm));r+=e*e;}
    const sd=Math.sqrt(r/(n-2)),change=Math.abs(b*(n-1));const ok=change<=Math.max(sd,fAbs[k]+fRel[k]*Math.abs(ym));out[k]={change:+change.toPrecision(3),scatter:+sd.toPrecision(3),mean:+ym.toPrecision(4),ok};if(!ok)out.ok=false;}
  return out;}
const GEO=0.09;   // W/m2, the sea floor's geothermal heat, used only in the thick ice's equilibrium (settleSeaIce)
function settleSeaIce(w,ice0){const {G,N,p,s}=w,S=w.c5,fL=w.fLe,LI=p.rhoIce*p.Lf/p.iceCompress;const si0=C3.seaIceTotal(w);let dE=0,n=0,mx=0,sum=0,area=0;
  for(let c=0;c<N;c++){const fo=1-fL[c];if(fo<=0.001||!w.ocean.om[c])continue;const h0=ice0[c],h1=s.ice[c];if(h0<1||h1<1)continue;
    const B=S.basalAcc[c],O=Math.min((h1-h0)-B,-GEO*C3.YEAR_DAYS*DAY/LI);if(!(B>0))continue;const hm=0.5*(h0+h1);let he=hm*B/-O;he=Math.min(3*h1,Math.max(h1/3,he));
    dE+=-G.area[c]*fo*LI*(he-h1);s.ice[c]=he;n++;mx=Math.max(mx,he);sum+=G.area[c]*fo*he;area+=G.area[c]*fo;}
  const d=C3.seaIceTotal(w)-si0;s.sea-=d;w.bud.seaIce+=d;
  w.eacc.iceSettle=(w.eacc.iceSettle||0)+dE;w.s.energy0=energyNow(w);
  return {cells:n,maxH:mx,meanH:area?sum/area:0,dE};}

// ---------------------------------------------------------------- export seam (round 4): one read for a recorder
// readCells(w, out?) returns, per v3 cell (index 0..w.N-1, v3's reduced grid: w.G.lat, w.G.lon in radians), the state
// at the end of the last whole game hour. It reads only; it changes nothing in w (climate5.test.mjs 'readout'). Pass
// the object it returned to reuse its arrays. Air fields are taken from the air's cells by exact area overlap.
//   tAir      C      air temperature at the ground: the air's lowest layer brought dry-adiabatically to the surface
//                    pressure (as the air's own surface exchange does), then to the cell's own height with v3's lapse
//   windE,windN m/s  wind in the air's lowest layer (sigma about 0.95), east and north
//   rain,snow mm/h   precipitation reaching the ground over the last game hour (kg/m2 per hour), liquid and frozen
//   convShare 0-1    the share of that hour's precipitation the air made by convection (0 where none fell)
//   cloud     0-1    cloud cover as the air reports it (CloudCover)
//   optical   -      cloud optical depth as the air reports it (Optical)
//   rh        0-1    relative humidity of the lowest air layer, with the air's own saturation formula (qsat4); the
//                    fog threshold is the recorder's to choose (TBD)
//   snowLying mm     snow lying, water equivalent, on the cell's land
//   soilWet   0-1    soil water over its capacity
//   river     m3/s   river discharge out of the cell this hour (v3's routing); 0 where none
//   sst       C      sea surface water temperature: the open water's, and Tf (-1.8) under ice; NaN where no sea
//   iceFrac   0-1    sea-ice cover of the cell's sea
//   iceThick  m      sea-ice thickness in v3's model metres (v3 divides ice's latent heat by iceCompress = 13, so it
//                    grows and melts 13x faster than real ice of that thickness; conduction uses the thickness as is)
//   curE,curN m/s    surface ocean current, east and north (0 on land)
function readCells(w,out){const cv5=coverOf(w),op5=opticalOf(w),{G,N,p,s}=w,R=w.remap,air=w.air,K=R.K,f=AIR.fields(air),g=AIR.grid(air),L=g.L,b0=(L-1)*K;
  const F=()=>new Float64Array(N),keys=['tAir','windE','windN','rain','snow','convShare','cloud','optical','rh','snowLying','soilWet','river','sst','iceFrac','iceThick','curE','curN'];
  if(!out){out={};for(const k of keys)out[k]=F();}
  const tf=Math.pow(1/g.sigma[L-1],287/1004),qs=(t,pp)=>{const e=Math.min(.22*pp,611.2*Math.exp(5423*(1/273.15-1/Math.max(100,t))));return .622*e/(pp-.378*e);};
  const fo=w.fLe;
  for(let c=0;c<N;c++){let a=0,t=0,ue=0,un=0,pr=0,cv=0,cl=0,op=0,rh=0,zq=0;
    for(let k=R.C.off[c];k<R.C.off[c+1];k++){const q=R.C.idx[k],wt=R.C.wt[k],T=f.Temp[b0+q];a+=wt;t+=wt*T*tf;ue+=wt*f.U[b0+q];un+=wt*f.V[b0+q];
      pr+=wt*(air.hourRain[q]+air.hourSnow[q]);cv+=wt*air.hourConv[q];cl+=wt*cv5[q];op+=wt*op5[q];rh+=wt*f.Q[b0+q]/qs(T,g.sigma[L-1]*f.Ps[q]);zq+=wt*air.Height[q];}
    t/=a;zq/=a;out.tAir[c]=t-273.15-p.lapse*(w.zc[c]-zq);out.windE[c]=ue/a;out.windN[c]=un/a;out.convShare[c]=pr>0?Math.min(1,cv/pr):0;
    out.cloud[c]=cl/a;out.optical[c]=op/a;out.rh[c]=rh/a;
    const S=w.c5;out.rain[c]=S.hourRain[c];out.snow[c]=Math.max(0,S.hourP[c]-S.hourRain[c]);
    out.snowLying[c]=s.snow[c];out.soilWet[c]=s.soil[c]/p.soilCap;out.river[c]=w.tmp.Qr[c];
    const sea=1-fo[c]>0.001&&w.ocean.om[c],ai=sea?Math.min(1,s.ice[c]/p.h0):0;
    out.sst[c]=sea?(ai>=1?p.Tf:Math.max(p.Tf,s.Tp[c])):NaN;out.iceFrac[c]=ai;out.iceThick[c]=sea?s.ice[c]:0;
    const u=sea?C3.currentAt(w,c):[0,0];out.curE[c]=u[0];out.curN[c]=u[1];}
  return out;}

const api=Object.assign({},C3,{plateau,LAYER_CLOUD,settleSeaIce,readCells,AIR,AIRT,AIRL,makeRemap,createWorld,makeHost,surfaceStep,step,hour,airWater,ledger,surfaceEnthalpy,energyNow,resetEnergy,Wm2,
  cloneWorld,forecast,saveState,loadState,SAVE_VERSION,makeStats,accumulate,finishStats,setRegime,runYear,spinUp,slow,landAlbedo});
module.exports=api;
