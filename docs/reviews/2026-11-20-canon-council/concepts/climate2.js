// Tarrock climate v2: a live, deterministic, coarse climate simulation on a sphere.
// Prototype, not canon: docs/design/world.md wins wherever this disagrees with it.
//
// What it is (see climate-v2-report.md for the numbers):
//  - A reduced latitude-longitude finite-volume grid (near-equal-area cells, conservative
//    face fluxes). Heat transport is a diffusivity in W m-2 K-1 on the unit-sphere
//    Laplacian, so the answer converges with resolution.
//  - A time-stepped energy balance with heat capacity (land small, ocean large), sea ice
//    and snow as stored enthalpy (latent heat buffers the thaw, so there is no flicker),
//    evaporative cooling and latent heating where rain falls.
//  - The sky as world.md §Time rules it: the Sun holds the spin, Death holds the year;
//    a release starts a motion from where the sky stands, and the sim runs forward
//    through the change. The circulation regime (how well heat spreads, whether there
//    are subtropical highs) adjusts over about two days, it does not snap.
//  - Wind diagnosed from the temperature (thermal lows) plus a subtropical ridge whose
//    strength follows the spin, balanced by friction and Coriolis.
//  - Column moisture advected by that wind (upwind finite volume), eddy-diffused,
//    evaporated from open water and wet ground, rained out by saturation, convergence
//    and ascent over terrain (so rain shadows and rain belts emerge).
//  - Fine detail from fixed terrain factors on top of the coarse field (lapse rate,
//    slope-and-wind orographic factor, valley channelling, coastal breeze).
//  - Biomes from annual statistics per sky regime; seasons change surface state only.
//  - Optional ocean currents (createWorld({currents:true}); off by default, see currents-report.md):
//    wind-driven gyres, Ekman drift and upwelling, the held sun's day-to-night overturning, a
//    thin deep layer with convection, and drifting sea ice; currentAt(w,cell) gives (east, north) m/s.
//  - A seeded weather generator: counter-based hashing (pure function of seed and time),
//    storms that stand while the sun is held and travel once the world turns, a wet/dry
//    Markov chain driven by them, AR(1) warm and cold spells.
//
// Time: one game day = 24 game hours = 86400 game seconds (24 real minutes). All rates
// are per game second. Storage terms are compressed so the 28-day year has Earth-like
// lags (land ~1.5 days, ocean ~5 days); dynamics use a nominal Earth radius (the world's
// walking scale is a separate, decorative fact, TBD in canon).
(function(root){
'use strict';
const D2R=Math.PI/180,R2D=180/Math.PI,TAU=2*Math.PI;
const DAY=86400,YEAR_DAYS=28,SEASON_DAYS=7;
const A_E=6.371e6,OMEGA_E=TAU/DAY;

const PARAMS={
  S0:1361,eps:0.605,sigma:5.670374e-8,albAtm:0.17,tilt:8*D2R,
  albOcean:0.07,albIce:0.55,albSnow:0.45,albWet:0.15,albDry:0.25,
  C_land:6.0e5,C_skin:2.0e5,C_deep:4.0e5,kGround:150,C_ocean:3.3e6,C_ice:6.0e5,   // land = a thin skin over a deeper store
  D_fast:0.25,D_slow:3.6,omegaC:OMEGA_E/5,tauDyn:2*DAY,
  lapse:6.5e-3,
  Tf:-1.8,kIce:2.0,Lf:3.34e5,rhoIce:917,iceCompress:13,h0:0.3,hMax:2.0,
  snowMelt:5/DAY,soilCap:30,
  gT:60,ridge:1600,ridgeLat:30*D2R,ridgeW:13*D2R,fric:5e-5,uMax:25,
  CE:1.3e-3,rhoAir:1.2,Umin:4,Wfac:2200,RHc:0.6,tauP:1.0*DAY,kW:8,Hb:1500,RHmax:1.6,
  qFrac:1.0,qFracHeld:1.0,Lv:2.5e6,convRain:0.9,latentL:4.0e6,latentEvery:4,stormRain:0.15,gradRef:1e-5,
  anomAmp:3.0,cgTol:2e-6,
  regionRadius:6*D2R,
  // ocean currents (used only with createWorld({currents:true}); see "ocean currents" below)
  rhoW:1025,rhoCp:4.1e6,CDw:1.3e-3,
  ocFric:1.0e-5,      // barotropic bottom friction (1/s), fixed in physical units: Stommel layer r/beta ~500 km, the narrowest the 3k grid carries; smaller r gives stronger gyres but boundary currents that change with resolution
  ekFric:1.0e-5,      // surface-layer friction (1/s): regularises Ekman at the equator; sets the no-spin downwind drift
  ovK:4.0e5,          // held-sun overturning strength (m3/s per K per unit face weight): the one judged number
  ovFric:2.5e-5,      // rotation suppresses the overturning as r^2/(r^2+f^2): ~1 at f=0, ~0.1 at 30 deg on a fast spin
  gyreHeat:0.3,       // share of the gyre transport that carries the surface temperature contrast
  C_odeep:1.5e6,      // deep (thermocline) layer heat capacity, J/m2/K: compressed, sized so the ocean settles on the model's own ~1-year e-fold (~2 game years)
  D_odeep:0.05,       // deep lateral mixing (W/m2/K on the unit sphere, as D): rho*cp*H*K/a^2 for K=1000 m2/s over H=500 m
  tauOc:14*DAY,       // circulation adjustment (gyres, overturning): half a game year, settled in ~2 years
  tauEk:1/1.0e-5,     // the surface layer spins up over its frictional time 1/ekFric (~1.2 days; faster than this at mid-latitudes, where 1/f is hours)
  tauConv:0.5*DAY,    // convective mixing where the surface is colder than the deep water
  ocSpread:1.0e6,     // (m, rms) width over which the sea's heat change lands with no spin (see oceanStep); 0 = one cell
  ocStride:1,         // the ocean moves every step: the held overturning is stiff near the sun-point, and a stride of 2 biases the held climate ~2 C cold
  ocEvery:4,          // the deep layer's sideways mixing and the gyre speeds are refreshed every 4 steps
  ocHg:500,ocHe:50,ocHb:200,   // depths (m) that turn transports into surface speeds for display and floats
  iceDrift:0.02       // sea ice drifts at 2% of the wind (Nansen), times iceCompress so its latent heat moves in real units
};
const DEFAULTS={currents:false};   // createWorld's default for opts.currents

// ---------------------------------------------------------------- utilities
function clamp(x,a,b){return x<a?a:(x>b?b:x);}
function dirv(lat,lon){const c=Math.cos(lat);return [c*Math.sin(lon),Math.sin(lat),c*Math.cos(lon)];}
function wrap2pi(a){a%=TAU;return a<0?a+TAU:a;}
// counter-based hashing: every random number is a pure function of (seed, a, b, c)
function fmix(h){h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;}
function hashU(seed,a,b,c){let h=fmix((seed>>>0)^0x9e3779b9);h=fmix((h+0x7f4a7c15)^(a|0));h=fmix((h+0x165667b1)^(b|0));h=fmix((h+0x27d4eb2f)^(c|0));return h;}
function uni(seed,a,b,c){return (hashU(seed,a,b,c)+0.5)/4294967296;}
function gauss(seed,a,b,c){const u1=uni(seed,a,b,2*c),u2=uni(seed,a,b,2*c+1);return Math.sqrt(-2*Math.log(u1))*Math.cos(TAU*u2);}
// v1's value noise (same land generator as the globe page)
function h3(x,y,z){let px=x*0.3183099+0.1,py=y*0.3183099+0.1,pz=z*0.3183099+0.1;px-=Math.floor(px);py-=Math.floor(py);pz-=Math.floor(pz);
  px*=17;py*=17;pz*=17;const v=px*py*pz*(px+py+pz);return v-Math.floor(v);}
function noise(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let fx=x-ix,fy=y-iy,fz=z-iz;
  fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);const m=(a,b,t)=>a+(b-a)*t;
  return m(m(m(h3(ix,iy,iz),h3(ix+1,iy,iz),fx),m(h3(ix,iy+1,iz),h3(ix+1,iy+1,iz),fx),fy),
           m(m(h3(ix,iy,iz+1),h3(ix+1,iy,iz+1),fx),m(h3(ix,iy+1,iz+1),h3(ix+1,iy+1,iz+1),fx),fy),fz);}
function fbm(x,y,z,o){let v=0,a=0.5;const n=o||5;for(let k=0;k<n;k++){v+=a*noise(x,y,z);x=x*2.03+1.7;y=y*2.03+1.7;z=z*2.03+1.7;a*=0.5;}return v;}
function qsat(T){const es=611.2*Math.exp(17.67*T/(T+243.5));return 0.622*es/(101325-0.378*es);}

// ---------------------------------------------------------------- regions
// Starting draft = the v1 globe page's draft (not canon). Movable entries are moved by
// the placement search; PLACEMENT (below) holds the searched result.
const REGIONS=[
 {id:'cliff',num:'0',name:'The Cliff',lat:-90,lon:0,fixed:true,noLand:true},
 {id:'prestige',num:'I',name:'The Prestige',lat:-40,lon:-45},
 {id:'veil',num:'II',name:'The Veil',lat:35,lon:-150},
 {id:'bower',num:'III',name:'The Bower',lat:-15,lon:30},
 {id:'bastion',num:'IV',name:'The Bastion',lat:40,lon:-15},
 {id:'chantry',num:'V',name:'The Chantry',lat:15,lon:-55},
 {id:'divide',num:'VI',name:'The Divide',lat:-35,lon:15},
 {id:'maw',num:'VIII',name:'The Maw',lat:15,lon:45,relief:{h:2.2,w:7}},
 {id:'dim',num:'IX',name:'The Dim',lat:30,lon:95,relief:{h:2.8,w:6}},
 {id:'wheelhouse',num:'X',name:'The Wheelhouse',lat:55,lon:-90},
 {id:'assize',num:'XI',name:'The Assize',lat:45,lon:35},
 {id:'gallowwood',num:'XII',name:'The Gallowwood',lat:-5,lon:100},
 {id:'stillmarsh',num:'XIII',name:'The Stillmarsh',lat:-40,lon:95},
 {id:'confluence',num:'XIV',name:'The Confluence',lat:-45,lon:-95},
 {id:'undervault',num:'XV',name:'The Undervault',lat:-20,lon:145,underground:true},
 {id:'spire',num:'XVI',name:'The Spire',lat:55,lon:55,relief:{h:2.4,w:6}},
 {id:'mere',num:'XVII',name:'The Mere',lat:25,lon:175},
 {id:'mirrormarsh',num:'XVIII',name:'The Mirrormarsh',lat:0,lon:180,fixed:true},
 {id:'noonlands',num:'XIX',name:'The Noonlands',lat:0,lon:0,fixed:true},
 {id:'hollows',num:'XX',name:'The Hollows',lat:75,lon:0},
 {id:'axis',num:'XXI',name:'The Axis',lat:90,lon:0,fixed:true},
 {id:'court-cups',num:'Court',name:'Court of Cups',lat:-52,lon:150,court:true},
 {id:'court-swords',num:'Court',name:'Court of Swords',lat:62,lon:-45,court:true},
 {id:'court-wands',num:'Court',name:'Court of Wands',lat:12,lon:125,court:true},
 {id:'court-coins',num:'Court',name:'Court of Coins',lat:2,lon:62,court:true}
];
function cloneRegions(src){return (src||REGIONS).map(r=>Object.assign({},r,r.relief?{relief:Object.assign({},r.relief)}:{}));}
function applyPlacement(regs,pl){if(!pl)return regs;for(const r of regs){const p=pl.regions&&pl.regions[r.id];if(p){r.lat=p[0];r.lon=p[1];}}return regs;}

// ---------------------------------------------------------------- terrain (the fine layer's source)
// Land grows within a noisy radius of each region (v1's rule). Elevation in metres.
// Optional land-shaping terms (from the placement search) add rims, ridges or sea.
function makeTerrain(regs,shape){
  const pts=[],bumps=[],rims=[],seas=[],lands=[];
  for(const r of regs){if(r.noLand)continue;const v=dirv(r.lat*D2R,r.lon*D2R);pts.push(v);
    if(r.relief)bumps.push({v,h:r.relief.h*1000,w:r.relief.w*D2R});}
  if(shape){for(const s of (shape.rims||[])){const r=regs.find(x=>x.id===s.id);if(r)rims.push({v:dirv(r.lat*D2R,r.lon*D2R),rad:s.rad*D2R,w:s.w*D2R,h:s.h*1000,gap:s.gap?s.gap*D2R:0,gapLon:(s.gapLon||0)*D2R});}
    for(const s of (shape.ridges||[])){rims.push({v:dirv(s.lat*D2R,s.lon*D2R),rad:0,w:s.w*D2R,h:s.h*1000});}
    for(const s of (shape.seas||[])){const r=s.id?regs.find(x=>x.id===s.id):null;const la=r?r.lat+(s.dLat||0):s.lat,lo=r?r.lon+(s.dLon||0):s.lon;seas.push({v:dirv(la*D2R,lo*D2R),rad:s.rad*D2R});}
    for(const s of (shape.lands||[])){const r=s.id?regs.find(x=>x.id===s.id):null;lands.push({v:r?dirv(r.lat*D2R,r.lon*D2R):dirv(s.lat*D2R,s.lon*D2R),rad:s.rad*D2R});}}
  return function(x,y,z){
    const h=fbm(x*2.4+3.1,y*2.4+1.2,z*2.4+0.4);let best=-2;
    for(let k=0;k<pts.length;k++){const p=pts[k];const d=x*p[0]+y*p[1]+z*p[2];if(d>best)best=d;}
    const ang=Math.acos(clamp(best,-1,1));
    for(const s of seas){if(x*s.v[0]+y*s.v[1]+z*s.v[2]>Math.cos(s.rad))return {land:0,elev:0,inland:-1};}
    const shore=0.40+(h-0.5)*0.35;let inland=shore-ang;
    for(const l of lands){const a=Math.acos(clamp(x*l.v[0]+y*l.v[1]+z*l.v[2],-1,1));inland=Math.max(inland,(l.rad-a)*0.5+0.02*(h-0.5));}
    if(inland<=0)return {land:0,elev:0,inland};
    const e=fbm(x*5+2,y*5+2,z*5+2);
    let elev=60+inland*1500+Math.max(0,e-0.5)*4000;
    for(const b of bumps){const a=Math.acos(clamp(x*b.v[0]+y*b.v[1]+z*b.v[2],-1,1));elev+=b.h*Math.exp(-(a/b.w)*(a/b.w))*(0.7+0.6*e);}
    for(const r of rims){const a=Math.acos(clamp(x*r.v[0]+y*r.v[1]+z*r.v[2],-1,1));const q=(a-r.rad)/r.w;elev+=r.h*Math.exp(-q*q)*(0.75+0.5*e);}
    return {land:1,elev,inland};
  };
}

// ---------------------------------------------------------------- grid
// Reduced lat-lon grid: M bands, n_i = round(2M cos(lat)) cells per band, so cells are
// near-square and near-equal-area. Faces carry the two-point flux weight L/d, the face
// length and the outward 3D normal (from cell a to cell b).
function makeGrid(M){
  const dphi=Math.PI/M,bands=[];let N=0;
  for(let i=0;i<M;i++){const ps=-Math.PI/2+i*dphi,pn=ps+dphi,pc=ps+dphi/2;const n=Math.max(3,Math.round(2*M*Math.cos(pc)));bands.push({ps,pn,pc,n,start:N});N+=n;}
  const lat=new Float64Array(N),lon=new Float64Array(N),area=new Float64Array(N),X=new Float64Array(3*N),band=new Int32Array(N);
  bands.forEach((b,i)=>{const dl=TAU/b.n,ar=(Math.sin(b.pn)-Math.sin(b.ps))*dl;
    for(let j=0;j<b.n;j++){const c=b.start+j;lat[c]=b.pc;lon[c]=(j+0.5)*dl;area[c]=ar;band[c]=i;const v=dirv(b.pc,lon[c]);X[3*c]=v[0];X[3*c+1]=v[1];X[3*c+2]=v[2];}});
  const ea=[],eb=[],ew=[],eL=[],en=[];
  const push=(a,b,L,d,nv)=>{ea.push(a);eb.push(b);ew.push(L/d);eL.push(L);en.push(nv[0],nv[1],nv[2]);};
  bands.forEach(b=>{const dl=TAU/b.n;for(let j=0;j<b.n;j++){const lf=(j+1)*dl;push(b.start+j,b.start+(j+1)%b.n,dphi,Math.cos(b.pc)*dl,[Math.cos(lf),0,-Math.sin(lf)]);}});
  for(let i=0;i<M-1;i++){const lo=bands[i],up=bands[i+1],phi=lo.pn,na=lo.n,nb=up.n;let ia=0,ib=0,x=0;
    while(ia<na&&ib<nb){const ea_=(ia+1)*TAU/na,eb_=(ib+1)*TAU/nb,e=Math.min(ea_,eb_),ov=e-x;
      if(ov>1e-12){const lm=x+ov/2;push(lo.start+ia,up.start+ib,ov*Math.cos(phi),dphi,[-Math.sin(phi)*Math.sin(lm),Math.cos(phi),-Math.sin(phi)*Math.cos(lm)]);}
      x=e;if(ea_-e<1e-12)ia++;if(eb_-e<1e-12)ib++;}}
  const E=ea.length;
  const G={M,N,E,dphi,bands,lat,lon,area,X,band,ea:Int32Array.from(ea),eb:Int32Array.from(eb),ew:Float64Array.from(ew),eL:Float64Array.from(eL),en:Float64Array.from(en)};
  // neighbour lists (for display interpolation)
  const deg=new Int32Array(N);for(let e=0;e<E;e++){deg[G.ea[e]]++;deg[G.eb[e]]++;}
  const off=new Int32Array(N+1);for(let i=0;i<N;i++)off[i+1]=off[i]+deg[i];const nb=new Int32Array(off[N]);const fill=off.slice(0,N);
  for(let e=0;e<E;e++){nb[fill[G.ea[e]]++]=G.eb[e];nb[fill[G.eb[e]]++]=G.ea[e];}
  G.nbOff=off;G.nb=nb;
  return G;
}
function cellsForTarget(N){return Math.max(8,Math.round(Math.sqrt(N*Math.PI/4)));}
function findCell(G,lat,lon){const i=clamp(Math.floor((lat+Math.PI/2)/G.dphi),0,G.M-1);const b=G.bands[i];const j=clamp(Math.floor(wrap2pi(lon)/(TAU/b.n)),0,b.n-1);return b.start+j;}

// Green-Gauss gradient of a cell field, tangent, per metre (nominal radius)
function gradient(G,f,out){const {N,E,ea,eb,eL,en,area,X}=G;out.fill(0);
  for(let e=0;e<E;e++){const a=ea[e],b=eb[e],ff=0.5*(f[a]+f[b]),L=eL[e];const nx=en[3*e],ny=en[3*e+1],nz=en[3*e+2];
    const da=(ff-f[a])*L,db=(ff-f[b])*L;out[3*a]+=da*nx;out[3*a+1]+=da*ny;out[3*a+2]+=da*nz;out[3*b]-=db*nx;out[3*b+1]-=db*ny;out[3*b+2]-=db*nz;}
  for(let c=0;c<N;c++){const s=1/(area[c]*A_E);let gx=out[3*c]*s,gy=out[3*c+1]*s,gz=out[3*c+2]*s;const r=gx*X[3*c]+gy*X[3*c+1]+gz*X[3*c+2];
    out[3*c]=gx-r*X[3*c];out[3*c+1]=gy-r*X[3*c+1];out[3*c+2]=gz-r*X[3*c+2];}
  return out;}

// Preconditioned conjugate gradients for (diag_i x_i + k * sum_e w_e (x_i - x_j)) = b_i
function cgSolve(G,diag,k,b,x,tol,maxIt,work){
  const N=G.N,E=G.E,ea=G.ea,eb=G.eb,ew=G.ew;const r=work.r,z=work.z,p=work.p,q=work.q,pre=work.pre,kw=work.kw||(work.kw=new Float64Array(E));
  for(let e=0;e<E;e++)kw[e]=k*ew[e];
  for(let i=0;i<N;i++)pre[i]=diag[i];for(let e=0;e<E;e++){pre[ea[e]]+=kw[e];pre[eb[e]]+=kw[e];}
  for(let i=0;i<N;i++)q[i]=diag[i]*x[i];for(let e=0;e<E;e++){const a=ea[e],c=eb[e],d=kw[e]*(x[a]-x[c]);q[a]+=d;q[c]-=d;}
  let bn=0,rz=0;for(let i=0;i<N;i++){const ri=b[i]-q[i];r[i]=ri;const zi=ri/pre[i];z[i]=zi;p[i]=zi;rz+=ri*zi;bn+=b[i]*b[i];}
  bn=Math.sqrt(bn)||1;const tb=tol*bn;let it=0;
  for(;it<maxIt;it++){
    for(let i=0;i<N;i++)q[i]=diag[i]*p[i];for(let e=0;e<E;e++){const a=ea[e],c=eb[e],d=kw[e]*(p[a]-p[c]);q[a]+=d;q[c]-=d;}
    let pq=0;for(let i=0;i<N;i++)pq+=p[i]*q[i];if(!(pq>0))break;const al=rz/pq;let rn=0,rz2=0;
    for(let i=0;i<N;i++){x[i]+=al*p[i];const ri=r[i]-al*q[i];r[i]=ri;rn+=ri*ri;const zi=ri/pre[i];z[i]=zi;rz2+=ri*zi;}
    if(Math.sqrt(rn)<tb){it++;break;}const be=rz2/rz;rz=rz2;for(let i=0;i<N;i++)p[i]=z[i]+be*p[i];}
  return it;}

// ---------------------------------------------------------------- the sky (world.md §Time)
// sky = {sunT: game day of the Sun's release (a clock noon) or null, deathT: day of Death's
// release or null}. Longitude 0 is the Noonlands; clock noon = noon at longitude 0.
function skyAt(sky,t,p){p=p||PARAMS;
  const yearOn=sky.deathT!=null&&t>=sky.deathT,spinOn=sky.sunT!=null&&t>=sky.sunT;
  const orb=yearOn?TAU*(t-sky.deathT)/YEAR_DAYS:0;        // 0 = northern spring equinox
  const decl=Math.asin(Math.sin(p.tilt)*Math.sin(orb));
  const sunLon=spinOn?-TAU*(t-sky.sunT):0;                 // sunT is a noon: no jump
  const omega=spinOn?OMEGA_E*(1+(yearOn?1/YEAR_DAYS:0)):(yearOn?OMEGA_E/YEAR_DAYS:0);
  const c=Math.cos(decl);
  return {yearOn,spinOn,orb,decl,sunLon,omega,sun:[c*Math.sin(sunLon),Math.sin(decl),c*Math.cos(sunLon)],
    dynTarget:omega*omega/(omega*omega+p.omegaC*p.omegaC),
    dayOfYear:yearOn?((t-sky.deathT)%YEAR_DAYS+YEAR_DAYS)%YEAR_DAYS:null};}
function nextNoon(t){const f=t-Math.floor(t);return f<=0.5?Math.floor(t)+0.5:Math.floor(t)+1.5;}
function seasonAt(sky,t,latDeg){const s=skyAt(sky,t);if(!s.yearOn)return null;
  const q=Math.floor(((s.dayOfYear/SEASON_DAYS)%4+4)%4);const north=['spring','summer','autumn','winter'][q],south=['autumn','winter','spring','summer'][q];
  return latDeg>=0?north:south;}
function dailyMeanQ(phi,delta,S0){const t=-Math.tan(phi)*Math.tan(delta);const h=t>=1?0:(t<=-1?Math.PI:Math.acos(t));
  return S0/Math.PI*(h*Math.sin(phi)*Math.sin(delta)+Math.cos(phi)*Math.cos(delta)*Math.sin(h));}

// ---------------------------------------------------------------- the world
// opts: {cells, M, regions, shape, seed, params, samplesPerCell}
function createWorld(opts){
  opts=opts||{};const p=Object.assign({},PARAMS,opts.params||{});
  const M=opts.M||cellsForTarget(opts.cells||3000);const G=makeGrid(M);const N=G.N;
  const pl=opts.placement!==undefined?opts.placement:api.PLACEMENT;
  const regs=opts.regions?cloneRegions(opts.regions):applyPlacement(cloneRegions(),pl);
  const terr=makeTerrain(regs,opts.shape!==undefined?opts.shape:(pl||{}).shape);
  // terrain samples: about the same fine spacing at every resolution
  const k=opts.samplesPerCell||Math.max(2,Math.round(Math.sqrt(100000/N)));
  const S=N*k*k;const sx=new Float32Array(3*S),sz=new Float32Array(S),sl=new Uint8Array(S),sc=new Int32Array(S),sw=new Float32Array(S);
  const fL=new Float64Array(N),zL=new Float64Array(N),zc=new Float64Array(N);
  let si=0;
  G.bands.forEach(b=>{const dl=TAU/b.n,s0=Math.sin(b.ps),s1=Math.sin(b.pn);
    for(let j=0;j<b.n;j++){const c=b.start+j;let nl=0,ez=0;
      for(let u=0;u<k;u++)for(let v=0;v<k;v++){const la=Math.asin(s0+(s1-s0)*(u+0.5)/k),lo=(j+(v+0.5)/k)*dl;const d=dirv(la,lo);const t=terr(d[0],d[1],d[2]);
        sx[3*si]=d[0];sx[3*si+1]=d[1];sx[3*si+2]=d[2];sz[si]=t.elev;sl[si]=t.land;sc[si]=c;sw[si]=G.area[c]/(k*k);si++;if(t.land){nl++;ez+=t.elev;}}
      fL[c]=nl/(k*k);zL[c]=nl?ez/nl:0;zc[c]=fL[c]*zL[c];}});
  const gz=gradient(G,zc,new Float64Array(3*N));
  const w={G,N,p,regs,terr,opts,samples:{x:sx,z:sz,land:sl,cell:sc,w:sw,n:S},fL,zL,zc,gz,seed:(opts.seed>>>0)||1};
  w.Fa=dealAnomaly(w,w.seed);
  // region weights: land samples inside each region's disk (all samples if none are land)
  w.regionW=regs.map(r=>{const v=dirv(r.lat*D2R,r.lon*D2R),cr=Math.cos(p.regionRadius);const idx=[],idxAll=[];
    for(let i=0;i<S;i++){const d=sx[3*i]*v[0]+sx[3*i+1]*v[1]+sx[3*i+2]*v[2];if(d>cr){idxAll.push(i);if(sl[i])idx.push(i);}}
    return {id:r.id,idx:Int32Array.from(idx.length>=Math.max(3,idxAll.length*0.15)?idx:idxAll),landFrac:idxAll.length?idx.length/idxAll.length:0,center:findCell(G,r.lat*D2R,r.lon*D2R)};});
  // working arrays
  const F=()=>new Float64Array(N);
  w.work={r:F(),z:F(),p:F(),q:F(),pre:F()};
  w.tmp={diag:F(),rhs:F(),Q:F(),C:F(),E:F(),EL:F(),P:F(),phi:F(),g3:new Float64Array(3*N),gTp:new Float64Array(3*N),div:F(),vn:new Float64Array(G.E),alb:F(),abs:F()};
  w.s={t:0,Tp:F(),Td:F(),W:F(),snow:F(),ice:F(),soil:F(),LH:F(),U:new Float64Array(3*N),dyn:0,sky:{sunT:null,deathT:null},Pacc:F(),steps:0};
  w.diag={cgIters:0,advSub:0};
  w.oc=opts.currents!==undefined?!!opts.currents:!!DEFAULTS.currents;
  initState(w);
  if(w.oc)setupOcean(w);
  return w;
}

function dealAnomaly(w,seed){const {G,N,p}=w;const F=new Float64Array(N);const K=7;
  for(let k=0;k<K;k++){const la=Math.asin(2*uni(seed,101,k,0)-1),lo=TAU*uni(seed,101,k,1),g=gauss(seed,101,k,2),v=dirv(la,lo),s=0.6+0.5*uni(seed,101,k,3);
    for(let c=0;c<N;c++){const d=Math.acos(clamp(G.X[3*c]*v[0]+G.X[3*c+1]*v[1]+G.X[3*c+2]*v[2],-1,1))/s;F[c]+=g*Math.exp(-d*d);}}
  let m=0,a=0;for(let c=0;c<N;c++){m+=F[c]*G.area[c];a+=G.area[c];}m/=a;let v2=0;for(let c=0;c<N;c++){F[c]-=m;v2+=F[c]*F[c]*G.area[c];}
  const rms=Math.sqrt(v2/a)||1;for(let c=0;c<N;c++)F[c]*=p.anomAmp/rms;return F;}

function initState(w){const {G,N,p,s}=w;const sk=skyAt(s.sky,s.t,p);
  for(let c=0;c<N;c++){const mu=G.X[3*c]*sk.sun[0]+G.X[3*c+1]*sk.sun[1]+G.X[3*c+2]*sk.sun[2];
    s.Tp[c]=clamp(-25+75*Math.max(0,mu)+15*Math.max(0,mu+0.3),-35,50);s.Td[c]=s.Tp[c];s.W[c]=10;s.soil[c]=p.soilCap*0.5;s.snow[c]=0;s.ice[c]=0;}
  diagnoseWind(w,skyAt(s.sky,s.t,p));}

// wind from the pressure-like field: thermal lows plus a subtropical ridge that exists
// only while the world spins fast; balance of pressure force, friction and Coriolis.
function diagnoseWind(w,sk){const {G,N,p,s,tmp}=w;const phi=tmp.phi,g=tmp.g3,U=s.U;
  const amp=p.ridge*s.dyn;
  for(let c=0;c<N;c++){const la=Math.abs(G.lat[c]);const q=(la-p.ridgeLat)/p.ridgeW;phi[c]=-p.gT*s.Tp[c]+amp*Math.exp(-q*q);}
  gradient(G,phi,g);gradient(G,s.Tp,tmp.gTp);
  const r=p.fric,X=G.X;
  for(let c=0;c<N;c++){const gx=-g[3*c],gy=-g[3*c+1],gz=-g[3*c+2];const nx=X[3*c],ny=X[3*c+1],nz=X[3*c+2];
    const kx=ny*gz-nz*gy,ky=nz*gx-nx*gz,kz=nx*gy-ny*gx;const f=2*sk.omega*ny;const den=r*r+f*f;
    let ux=(r*gx-f*kx)/den,uy=(r*gy-f*ky)/den,uz=(r*gz-f*kz)/den;const m=Math.hypot(ux,uy,uz);if(m>p.uMax){const sc=p.uMax/m;ux*=sc;uy*=sc;uz*=sc;}
    U[3*c]=ux;U[3*c+1]=uy;U[3*c+2]=uz;}
  // face-normal velocities and divergence
  const {E,ea,eb,eL,en,area}=G,vn=tmp.vn,div=tmp.div;div.fill(0);
  for(let e=0;e<E;e++){const a=ea[e],b=eb[e];const v=0.5*((U[3*a]+U[3*b])*en[3*e]+(U[3*a+1]+U[3*b+1])*en[3*e+1]+(U[3*a+2]+U[3*b+2])*en[3*e+2]);vn[e]=v;const fl=v*eL[e];div[a]+=fl;div[b]-=fl;}
  for(let c=0;c<N;c++)div[c]/=area[c]*A_E;}

// one fixed step of dt game seconds (default one game hour)
function step(w,dt){dt=dt||3600;const {G,N,p,s,tmp,fL,zL,zc,gz,Fa}=w;
  const sk=skyAt(s.sky,s.t+dt/DAY/2,p);
  s.dyn+=(sk.dynTarget-s.dyn)*(1-Math.exp(-dt/p.tauDyn));
  const D=p.D_slow*Math.pow(p.D_fast/p.D_slow,s.dyn);
  const X=G.X,Tp=s.Tp,W=s.W,U=s.U,useMean=w.opts.dailyMean&&sk.spinOn;
  const {diag,rhs,Q,C,E,EL,P,div}=tmp;
  const es=p.eps*p.sigma,LI=p.rhoIce*p.Lf/p.iceCompress;
  for(let c=0;c<N;c++){
    const fl=fL[c],fo=1-fl;
    let q;if(useMean)q=dailyMeanQ(G.lat[c],sk.decl,p.S0);else{const mu=X[3*c]*sk.sun[0]+X[3*c+1]*sk.sun[1]+X[3*c+2]*sk.sun[2];q=mu>0?p.S0*mu:0;}Q[c]=q;
    const ai=Math.min(1,s.ice[c]/p.h0),snowF=1-Math.exp(-s.snow[c]/10);
    let aL=p.albWet+(p.albDry-p.albWet)*(1-s.soil[c]/p.soilCap);aL+=(p.albSnow-aL)*snowF;
    const aO=p.albOcean+(p.albIce-p.albOcean)*ai,alb=fl*aL+fo*aO;tmp.alb[c]=alb;
    const absb=q*(1-p.albAtm)*(1-alb);tmp.abs[c]=absb;
    const Cc=fl*p.C_skin+fo*((1-ai)*p.C_ocean+ai*p.C_ice);C[c]=Cc;
    // moisture fluxes
    const T=Tp[c],TL=T-p.lapse*zL[c],Tcol=T-p.lapse*zc[c];
    const Wsat=p.Wfac*qsat(Tcol),RH=W[c]/Wsat,um=Math.max(p.Umin,Math.hypot(U[3*c],U[3*c+1],U[3*c+2]));
    const dry=Math.max(0,1-Math.min(RH,1)),k0=p.rhoAir*p.CE*um*dry;
    const EO=k0*qsat(T)*(1-ai),beta=Math.min(1,s.soil[c]/(0.75*p.soilCap)),ELc=k0*qsat(TL)*beta*(1-0.8*snowF);
    EL[c]=ELc;E[c]=fo*EO+fl*ELc;
    const wv=p.Hb*(-div[c])+(U[3*c]*gz[3*c]+U[3*c+1]*gz[3*c+1]+U[3*c+2]*gz[3*c+2]);
    const RHe=Math.min(p.RHmax,RH+p.kW*wv);
    // rain: saturation (RH, raised by ascent) plus the converging column rising and raining out
    // plus storm-track rain: once the world spins, baroclinic eddies rain where the
    // temperature gradient is strong (they exist only with rotation, so it scales with dyn)
    const gT3=tmp.gTp,gm=Math.hypot(gT3[3*c],gT3[3*c+1],gT3[3*c+2]);
    let pr=Math.max(0,RHe-p.RHc)/(1-p.RHc)*W[c]/p.tauP+p.convRain*Math.max(0,-div[c])*W[c]*Math.min(1,RH/p.RHc)
      +p.stormRain*s.dyn*Math.min(1.5,gm/p.gradRef)*W[c]*Math.min(1,RH/0.5)/DAY;
    if(pr*dt>0.9*W[c])pr=0.9*W[c]/dt;P[c]=pr;
    // temperature: semi-implicit radiation, ice conduction, evaporative cooling (linearised)
    const Tk=T+273.15,B=4*es*Tk*Tk*Tk,olr=es*Tk*Tk*Tk*Tk,dE=p.Lv*E[c]*17.67*243.5/((T+243.5)*(T+243.5));
    let dg=Cc/dt+B+dE,rh=Cc/dt*T+absb-olr+B*T+Fa[c]-p.Lv*E[c]+dE*T;
    if(s.ice[c]>0&&T<p.Tf){const kc=fo*ai*p.kIce/Math.max(0.1,s.ice[c]);dg+=kc;rh+=kc*p.Tf;}
    if(fl>0.001){const kg=fl*p.kGround;dg+=kg;rh+=kg*s.Td[c];}   // the skin exchanges heat with the deep store
    diag[c]=G.area[c]*dg;rhs[c]=G.area[c]*rh;}
  // latent heat of the rain is released aloft and spread by the circulation (weak
  // temperature gradient): a conservative Helmholtz smoothing over ~latentL metres
  // (re-solved every latentEvery steps; the spread field is part of the saved state)
  const LH=s.LH,d2=tmp.d2||(tmp.d2=new Float64Array(N)),r2=tmp.r2||(tmp.r2=new Float64Array(N));
  if(s.steps%p.latentEvery===0){for(let c=0;c<N;c++){d2[c]=G.area[c];r2[c]=G.area[c]*p.Lv*P[c];}
    w.diag.cgL=cgSolve(G,d2,(p.latentL/A_E)*(p.latentL/A_E),r2,LH,1e-3,80,w.work);
    let s1=0,s2=0;for(let c=0;c<N;c++){s1+=r2[c];s2+=G.area[c]*LH[c];}const fix=s2>0?s1/s2:0;for(let c=0;c<N;c++)LH[c]*=fix;}
  for(let c=0;c<N;c++)rhs[c]+=G.area[c]*LH[c];
  w.diag.cgIters=cgSolve(G,diag,D,rhs,Tp,p.cgTol,200,w.work);
  {const a=p.C_deep/dt,k=p.kGround;for(let c=0;c<N;c++){s.Td[c]=fL[c]>0.001?(a*s.Td[c]+k*Tp[c])/(a+k):Tp[c];}}
  // currents move heat and ice every ocStride steps, over the time since they last moved (the sea's
  // flow changes over hours to weeks); the phase changes below settle any melt or freeze
  if(w.oc){const O=w.ocean;O.pend+=dt;if(s.steps%p.ocStride===0){oceanStep(w,sk,O.pend);O.pend=0;}}
  // phase changes, soil, snow (all energy-conserving against the cell's heat capacity)
  for(let c=0;c<N;c++){const fl=fL[c],fo=1-fl,Cc=C[c];
    if(fo>0.001){let h=s.ice[c];const ai=Math.min(1,h/p.h0);
      if(Tp[c]<p.Tf){if(ai<1){const q=fo*(1-ai)*p.C_ocean*(p.Tf-Tp[c]);Tp[c]+=q/Cc;h+=q/(fo*LI);}
        if(h>0.05&&h<p.hMax){h+=p.kIce*(p.Tf-Tp[c])/(LI*h)*dt;}h=Math.min(h,p.hMax);}
      else if(h>0){const q=Math.min(Cc*(Tp[c]-p.Tf),h*fo*LI);Tp[c]-=q/Cc;h-=q/(fo*LI);if(h<1e-6)h=0;}
      s.ice[c]=h;}
    if(fl>0.001){const TL=Tp[c]-p.lapse*zL[c];const pr=P[c];const sf=clamp((1-TL)/2,0,1);
      let sn=s.snow[c]+pr*sf*dt,melt=0;
      if(TL>0&&sn>0){melt=Math.min(sn,p.snowMelt*TL*dt);const q=melt*p.Lf*fl;Tp[c]-=q/Cc;sn-=melt;}
      s.snow[c]=sn;let so=s.soil[c]+(pr*(1-sf)*dt+melt-EL[c]*dt);if(so>p.soilCap)so=p.soilCap;if(so<0)so=0;s.soil[c]=so;}
    W[c]=Math.max(0,W[c]+(E[c]-P[c])*dt);s.Pacc[c]+=P[c]*dt;}
  // wind from the new temperature, then moisture transport
  diagnoseWind(w,sk);
  advect(w,W,dt);
  // eddy moisture diffusion (implicit)
  // the same eddies that carry heat carry moisture: K = D a^2 g / (cp ps), times qFrac
  // (a slow rotator moves its moisture mostly by the overturning, which the advection already
  // carries; eddies dominate only once the world spins, so the eddy share follows dyn)
  const kq=(p.qFracHeld+(p.qFrac-p.qFracHeld)*s.dyn)*D*9.81/(1004*1e5);for(let c=0;c<N;c++){diag[c]=G.area[c]/dt;rhs[c]=diag[c]*W[c];}
  w.diag.cgW=cgSolve(G,diag,kq,rhs,W,1e-6,200,w.work);
  for(let c=0;c<N;c++)if(W[c]<0)W[c]=0;
  s.t+=dt/DAY;s.steps++;
}

// first-order upwind finite-volume advection, sub-stepped to keep CFL < 0.8
function advect(w,f,dt){const {G,N,tmp}=w;const {E,ea,eb,eL,area}=G,vn=tmp.vn;const out=tmp.Q;out.fill(0);
  for(let e=0;e<E;e++){const v=vn[e]*eL[e];if(v>0)out[ea[e]]+=v;else out[eb[e]]-=v;}
  let cfl=0;for(let c=0;c<N;c++){const x=out[c]*dt/(area[c]*A_E);if(x>cfl)cfl=x;}
  const ns=Math.max(1,Math.ceil(cfl/0.8));w.diag.advSub=ns;const h=dt/ns,d=tmp.div2||(tmp.div2=new Float64Array(N));
  for(let k=0;k<ns;k++){d.fill(0);for(let e=0;e<E;e++){const a=ea[e],b=eb[e],v=vn[e]*eL[e];const fl=v>0?v*f[a]:v*f[b];d[a]-=fl;d[b]+=fl;}
    for(let c=0;c<N;c++)f[c]+=d[c]*h/(area[c]*A_E);}}

// ---------------------------------------------------------------- ocean currents (optional)
// A reduced two-layer ocean, not an ocean GCM (see currents-report.md). Ocean cells are those
// at least half water. The surface layer is the model's own sea temperature (Tp, capacity C);
// under it is one deep layer (Tod, capacity C_odeep) that only exchanges heat with the surface
// through up- and downwelling and mixes sideways within its basin. Three flows move heat, each
// as a closed loop in real units (W), so energy closes exactly and a uniform sea stays uniform:
//  1. Gyres: the barotropic transport streamfunction Psi from the model's own wind stress,
//     r lap(Psi) + beta dPsi/dx = curl(tau)/rho (Sverdrup interior, Stommel western layer;
//     upwind in x, Psi = 0 on land). Face fluxes are differences of Psi at the face's two ends,
//     so they are exactly non-divergent and nothing crosses a coast. Solved once a game day
//     from the day's mean stress; Psi itself relaxes to that target over tauOc.
//  2. Ekman: the surface layer's wind-driven transport, r_e M + f k x M = tau/rho. Spinning, it
//     runs to the right of the wind (north) and its divergence is equatorial and coastal
//     upwelling; with no spin it runs downwind. Its return flow is in the deep layer.
//  3. Overturning: a surface flow from warm to cold water (warm water stands higher), sinking
//     where it converges and returned at depth at the temperature of the water that sank (the
//     flux-weighted sinking temperature of its basin), rising again where it diverges. Rotation
//     turns such a flow along the isotherms, so its cross-isotherm part is scaled by
//     r_b^2/(r_b^2+f^2): the held sun's day-to-night overturning, weak once the world spins.
//     The f it feels relaxes over tauOc, so it winds down after the Sun turns. It is solved
//     implicitly, as the face-to-face exchange it amounts to (see oceanStep).
// Where the surface is colder than the deep water under it, the two mix (convection).
// Storage is compressed like the rest of the model, transports are not: a current carries its
// real heat (rho cp x volume flux x temperature), so in the compressed column it acts as fast as
// the column's own lag, which keeps the ratio of advection to air-sea damping Earth-like.
// Sea ice drifts with the wind (2%, scaled by iceCompress so its latent heat moves in real units).
function setupOcean(w){const {G,N,fL,s}=w;const M=G.M,bands=G.bands;
  const om=new Uint8Array(N);let no=0;for(let c=0;c<N;c++)if(fL[c]<0.5){om[c]=1;no++;}
  const oidx=new Int32Array(no),ofc=new Int32Array(N).fill(-1);{let k=0;for(let c=0;c<N;c++)if(om[c]){ofc[c]=k;oidx[k++]=c;}}
  const east=new Int32Array(N),gE=new Float64Array(N);
  bands.forEach(b=>{for(let j=0;j<b.n;j++){const c=b.start+j;east[c]=b.start+(j+1)%b.n;gE[c]=A_E*(Math.sin(b.pn)-Math.sin(b.ps))/Math.cos(b.pc);}});
  // face end-points (vertices), rebuilt in makeGrid's edge order: E-W faces first, then N-S
  const vkey=(i,l)=>{if(i===0||i===M)return i*1e7;let q=((l%TAU)+TAU)%TAU;if(q>TAU-1e-7)q=0;return i*1e7+Math.round(q*1e6);};
  const vmap=new Map(),vcell=[];const vid=k=>{let v=vmap.get(k);if(v===undefined){v=vcell.length;vmap.set(k,v);vcell.push([]);}return v;};
  const vs=new Int32Array(G.E),ve=new Int32Array(G.E);let e=0;
  bands.forEach((b,i)=>{const dl=TAU/b.n;for(let j=0;j<b.n;j++){const lf=(j+1)*dl;vs[e]=vid(vkey(i,lf));ve[e]=vid(vkey(i+1,lf));e++;}});
  for(let i=0;i<M-1;i++){const lo=bands[i],up=bands[i+1],na=lo.n,nb=up.n;let ia=0,ib=0,x=0;
    while(ia<na&&ib<nb){const ea_=(ia+1)*TAU/na,eb_=(ib+1)*TAU/nb,en_=Math.min(ea_,eb_),ov=en_-x;
      if(ov>1e-12){vs[e]=vid(vkey(i+1,en_));ve[e]=vid(vkey(i+1,x));e++;}
      x=en_;if(ea_-en_<1e-12)ia++;if(eb_-en_<1e-12)ib++;}}
  if(e!==G.E)throw new Error('ocean vertex rebuild: '+e+' faces vs '+G.E);
  for(let f=0;f<G.E;f++){for(const v of [vs[f],ve[f]]){const L=vcell[v];if(L.indexOf(G.ea[f])<0)L.push(G.ea[f]);if(L.indexOf(G.eb[f])<0)L.push(G.eb[f]);}}
  const V=vcell.length,vOff=new Int32Array(V+1),vLand=new Uint8Array(V);for(let v=0;v<V;v++){vOff[v+1]=vOff[v]+vcell[v].length;for(const c of vcell[v])if(!om[c])vLand[v]=1;}
  const vC=new Int32Array(vOff[V]);for(let v=0;v<V;v++)vC.set(vcell[v],vOff[v]);
  // ocean-ocean faces (the only ones water crosses) and the deep layer's mixing graph
  const oe=[];for(let f=0;f<G.E;f++)if(om[G.ea[f]]&&om[G.eb[f]])oe.push(f);const OE=Int32Array.from(oe);
  const Gd={N,E:OE.length,ea:Int32Array.from(oe,f=>G.ea[f]),eb:Int32Array.from(oe,f=>G.eb[f]),ew:Float64Array.from(oe,f=>G.ew[f])};
  // connected basins (an overturning closes within its own basin)
  const basin=new Int32Array(N).fill(-1);let nBasin=0;{const adj=[];for(let c=0;c<N;c++)adj.push([]);for(const f of oe){adj[G.ea[f]].push(G.eb[f]);adj[G.eb[f]].push(G.ea[f]);}
    for(let c=0;c<N;c++){if(!om[c]||basin[c]>=0)continue;const st=[c];basin[c]=nBasin;while(st.length){const x=st.pop();for(const y of adj[x])if(basin[y]<0){basin[y]=nBasin;st.push(y);}}nBasin++;}}
  // the Stommel operator's rows (ocean cells, compact index): ocean neighbours, all-face weight
  const nb=[],rOff=new Int32Array(no+1),sumW=new Float64Array(no),eastK=new Int32Array(no).fill(-1);const rows=[];for(let k=0;k<no;k++)rows.push([]);
  for(let f=0;f<G.E;f++){const a=G.ea[f],b=G.eb[f],wgt=G.ew[f];if(om[a]){sumW[ofc[a]]+=wgt;if(om[b])rows[ofc[a]].push([ofc[b],wgt]);}if(om[b]){sumW[ofc[b]]+=wgt;if(om[a])rows[ofc[b]].push([ofc[a],wgt]);}}
  for(let k=0;k<no;k++){rOff[k+1]=rOff[k]+rows[k].length;for(const q of rows[k])nb.push(q);const ce=east[oidx[k]];if(om[ce])eastK[k]=ofc[ce];}
  const nbK=Int32Array.from(nb,q=>q[0]),nbW=Float64Array.from(nb,q=>q[1]);
  const F=n=>new Float64Array(n);
  w.ocean={om,no,oidx,ofc,east,gE,vs,ve,V,vOff,vC,vLand,OE,Gd,rOff,nbK,nbW,sumW,eastK,basin,nBasin,Tr:F(nBasin),Trw:F(nBasin),
    Psiv:F(V),Fg:F(G.E),Fe:F(G.E),Fo:F(G.E),divE:F(N),divO:F(N),tau:F(3*N),tauAcc:F(3*N),accT:0,Me:F(3*N),dEs:F(N),dEd:F(N),gP:F(3*N),
    bw:{x:F(no),r:F(no),rh:F(no),p:F(no),v:F(no),s:F(no),t:F(no),ph:F(no),sh:F(no),b:F(no),d:F(no)},cgw:{r:F(N),z:F(N),p:F(N),q:F(N),pre:F(N)},
    day:null,iters:0,sub:0,pend:0,dpend:0};
  s.Psi=F(N);s.PsiT=F(N);s.Uo=F(3*N);s.Tod=Float64Array.from(s.Tp);s.ocW=0;s.ocInit=false;w.ocean.meInit=false;}

// Psi target: BiCGSTAB (Jacobi) on the ocean cells for the frictional Sverdrup-Stommel balance
function oceanSolve(w,sk,tau){const {G,N,p,s}=w,O=w.ocean,{no,oidx,rOff,nbK,nbW,sumW,eastK,gE}=O,B=O.bw;
  const curl=O.dEs;curl.fill(0);const {E,ea,eb,eL,en,X}=G;
  for(let f=0;f<E;f++){const a=ea[f],b=eb[f];if(!O.om[a]&&!O.om[b])continue;
    let kx=X[3*a]+X[3*b],ky=X[3*a+1]+X[3*b+1],kz=X[3*a+2]+X[3*b+2];const kl=Math.hypot(kx,ky,kz);kx/=kl;ky/=kl;kz/=kl;
    const nx=en[3*f],ny=en[3*f+1],nz=en[3*f+2];const tx=ky*nz-kz*ny,ty=kz*nx-kx*nz,tz=kx*ny-ky*nx;   // t = k x n
    const c=0.5*((tau[3*a]+tau[3*b])*tx+(tau[3*a+1]+tau[3*b+1])*ty+(tau[3*a+2]+tau[3*b+2])*tz)*eL[f]*A_E;curl[a]+=c;curl[b]-=c;}
  const r=p.ocFric,b=B.b,d=B.d,beta=B.beta||(B.beta=new Float64Array(no));let bn=0;
  for(let k=0;k<no;k++){const c=oidx[k];beta[k]=2*sk.omega*Math.cos(G.lat[c])/A_E*gE[c];d[k]=r*sumW[k]+beta[k];b[k]=-curl[c]/p.rhoW;bn+=b[k]*b[k];}
  bn=Math.sqrt(bn);const x=B.x;for(let k=0;k<no;k++)x[k]=s.PsiT[oidx[k]];
  const mv=(u,out)=>{for(let k=0;k<no;k++){let y=d[k]*u[k];for(let q=rOff[k];q<rOff[k+1];q++)y-=r*nbW[q]*u[nbK[q]];if(eastK[k]>=0)y-=beta[k]*u[eastK[k]];out[k]=y;}};
  let it=0;if(bn>0){const R=B.r,Rh=B.rh,P=B.p,Vv=B.v,S=B.s,T=B.t,Ph=B.ph,Sh=B.sh;mv(x,Vv);for(let k=0;k<no;k++){R[k]=b[k]-Vv[k];Rh[k]=R[k];P[k]=0;Vv[k]=0;}
    let rho=1,al=1,om=1;const tol=1e-7*bn;
    for(;it<3000;it++){let r1=0;for(let k=0;k<no;k++)r1+=Rh[k]*R[k];if(r1===0)break;const be=(r1/rho)*(al/om);
      for(let k=0;k<no;k++){P[k]=R[k]+be*(P[k]-om*Vv[k]);Ph[k]=P[k]/d[k];}mv(Ph,Vv);let rv=0;for(let k=0;k<no;k++)rv+=Rh[k]*Vv[k];al=r1/rv;
      let sn=0;for(let k=0;k<no;k++){S[k]=R[k]-al*Vv[k];sn+=S[k]*S[k];}if(Math.sqrt(sn)<tol){for(let k=0;k<no;k++)x[k]+=al*Ph[k];it++;break;}
      for(let k=0;k<no;k++)Sh[k]=S[k]/d[k];mv(Sh,T);let ts=0,tt=0;for(let k=0;k<no;k++){ts+=T[k]*S[k];tt+=T[k]*T[k];}om=tt>0?ts/tt:0;
      let rn=0;for(let k=0;k<no;k++){x[k]+=al*Ph[k]+om*Sh[k];R[k]=S[k]-om*T[k];rn+=R[k]*R[k];}rho=r1;if(Math.sqrt(rn)<tol||om===0){it++;break;}}}
  else x.fill(0);
  s.PsiT.fill(0);for(let k=0;k<no;k++)s.PsiT[oidx[k]]=x[k];O.iters=it;return it;}

function oceanStep(w,sk,dt){const {G,N,p,s,tmp}=w,O=w.ocean;const {om,OE,vs,ve,V,vOff,vC,vLand}=O;const X=G.X,U=s.U,Tp=s.Tp,Tod=s.Tod;
  const ar=G.area,AE2=A_E*A_E;const T0=O.T0||(O.T0=new Float64Array(N));T0.set(Tp);
  s.ocW+=(sk.omega-s.ocW)*(1-Math.exp(-dt/p.tauOc));
  // wind stress, accumulated over the game day for the gyre solve
  const tau=O.tau,ka=p.rhoAir*p.CDw;for(let c=0;c<N;c++){const ux=U[3*c],uy=U[3*c+1],uz=U[3*c+2],m=Math.sqrt(ux*ux+uy*uy+uz*uz)*ka;tau[3*c]=m*U[3*c];tau[3*c+1]=m*U[3*c+1];tau[3*c+2]=m*U[3*c+2];}
  const day=Math.floor(s.t+1e-9);
  if(O.day!==day||!s.ocInit){const acc=O.tauAcc,use=O.accT>0?acc.map(v=>v/O.accT):tau;oceanSolve(w,sk,use);acc.fill(0);O.accT=0;O.day=day;if(!s.ocInit){s.Psi.set(s.PsiT);s.ocInit=true;}}
  {const acc=O.tauAcc;for(let i=0;i<3*N;i++)acc[i]+=tau[i]*dt;O.accT+=dt;}
  {const a=1-Math.exp(-dt/p.tauOc),P=s.Psi,PT=s.PsiT;for(let c=0;c<N;c++)P[c]+=(PT[c]-P[c])*a;}
  // gyre face fluxes from Psi at the face ends (zero at any end that touches land); Psi moves over
  // weeks, so they are refreshed with the deep layer every ocEvery steps
  O.dpend+=dt;const slow=s.steps%p.ocEvery===0;
  const Pv=O.Psiv;if(slow||!O.fgOk)for(let v=0;v<V;v++){if(vLand[v]){Pv[v]=0;continue;}let m=0;for(let q=vOff[v];q<vOff[v+1];q++)m+=s.Psi[vC[q]];Pv[v]=m/(vOff[v+1]-vOff[v]);}
  const Fg=O.Fg,Fe=O.Fe,Fo=O.Fo,Me=O.Me,divE=O.divE,divO=O.divO;
  // Ekman transport per cell (m2/s): it turns to its balance with the wind and the spin over
  // about a pendulum day (tauEk), so it never snaps when the Sun turns; then face fluxes (m3/s)
  const re=p.ekFric,rb2=p.ovFric*p.ovFric,rw=p.rhoW,ra=O.meInit?1-Math.exp(-dt/p.tauEk):1;O.meInit=true;
  for(let c=0;c<N;c++){if(!om[c]){Me[3*c]=Me[3*c+1]=Me[3*c+2]=0;continue;}const ax=tau[3*c]/rw,ay=tau[3*c+1]/rw,az=tau[3*c+2]/rw;const nx=X[3*c],ny=X[3*c+1],nz=X[3*c+2];
    const kx=ny*az-nz*ay,ky=nz*ax-nx*az,kz=nx*ay-ny*ax;const f=2*sk.omega*ny,den=re*re+f*f;
    Me[3*c]+=((re*ax-f*kx)/den-Me[3*c])*ra;Me[3*c+1]+=((re*ay-f*ky)/den-Me[3*c+1])*ra;Me[3*c+2]+=((re*az-f*kz)/den-Me[3*c+2])*ra;}
  divE.fill(0);const {ea,eb,eL,en,ew}=G;const kO=O.kO||(O.kO=new Float64Array(G.E)),basin=O.basin,Tr=O.Tr,Trw=O.Trw;
  if(slow||!O.fgOk){for(let q=0;q<OE.length;q++){const f=OE[q];Fg[f]=p.gyreHeat*(Pv[vs[f]]-Pv[ve[f]]);}O.fgOk=true;}
  for(let q=0;q<OE.length;q++){const f=OE[q],a=ea[f],b=eb[f];
    const fe=0.5*((Me[3*a]+Me[3*b])*en[3*f]+(Me[3*a+1]+Me[3*b+1])*en[3*f+1]+(Me[3*a+2]+Me[3*b+2])*en[3*f+2])*eL[f]*A_E;Fe[f]=fe;divE[a]+=fe;divE[b]-=fe;
    const fc=s.ocW*(X[3*a+1]+X[3*b+1]);kO[f]=p.ovK*rb2/(rb2+fc*fc)*ew[f];}
  // the overturning follows the sea temperature it moves, so it is re-derived every substep, with
  // its return temperature per basin: the flux-weighted temperature of the water that sinks
  const overturn=()=>{divO.fill(0);for(let q=0;q<OE.length;q++){const f=OE[q],a=ea[f],b=eb[f];const fo=kO[f]*(Tp[a]-Tp[b]);Fo[f]=fo;divO[a]+=fo;divO[b]-=fo;}
    Tr.fill(0);Trw.fill(0);for(let c=0;c<N;c++){if(!om[c]||divO[c]>=0)continue;Tr[basin[c]]-=divO[c]*Tp[c];Trw[basin[c]]-=divO[c];}for(let i=0;i<Tr.length;i++)Tr[i]=Trw[i]>0?Tr[i]/Trw[i]:0;};
  overturn();
  // stable substeps for the explicit gyre and Ekman advection: outflow from each layer of each cell
  const C=tmp.C,vo=O.dEs,vd=O.dEd;vo.fill(0);vd.fill(0);
  for(let q=0;q<OE.length;q++){const f=OE[q],a=ea[f],b=eb[f];let F=Fg[f];if(F>0)vo[a]+=F;else vo[b]-=F;F=Fe[f];if(F>0){vo[a]+=F;vd[b]+=F;}else{vo[b]-=F;vd[a]-=F;}}
  let cfl=0;for(let c=0;c<N;c++){if(!om[c])continue;const A=ar[c]*AE2;const down=Math.max(0,-divE[c]),up=Math.max(0,divE[c]);
    cfl=Math.max(cfl,p.rhoCp*(vo[c]+down)*dt/(C[c]*A),p.rhoCp*(vd[c]+up)*dt/(p.C_odeep*A));}
  const ns=Math.max(1,Math.ceil(cfl/0.8));O.sub=ns;const h=dt/ns,dEs=O.dEs,dEd=O.dEd;
  for(let k=0;k<ns;k++){dEs.fill(0);dEd.fill(0);
    for(let q=0;q<OE.length;q++){const f=OE[q],a=ea[f],b=eb[f];
      let F=Fg[f],qs=F>0?F*Tp[a]:F*Tp[b];dEs[a]-=qs;dEs[b]+=qs;
      F=Fe[f];qs=F>0?F*Tp[a]:F*Tp[b];dEs[a]-=qs;dEs[b]+=qs;let qd=F>0?-F*Tod[b]:-F*Tod[a];dEd[a]-=qd;dEd[b]+=qd;}
    for(let c=0;c<N;c++){if(!om[c])continue;const D=divE[c],qv=D>0?D*Tod[c]:D*Tp[c];dEs[c]+=qv;dEd[c]-=qv;
      const A=ar[c]*AE2;Tp[c]+=p.rhoCp*h*dEs[c]/(C[c]*A);Tod[c]+=p.rhoCp*h*dEd[c]/(p.C_odeep*A);}}
  // the overturning, implicitly. Its flux F=kO*(Ta-Tb) out at the upwind temperature and back at the
  // return temperature Tr moves rho*cp*F*(Tup-Tr) across each face: a face-to-face exchange with
  // conductance rho*cp*kO*(Tup-Tr) >= 0. Near the sun-point it answers within the hour, so it is
  // solved backward in time (stable at any step), and the solver residual is returned so heat closes.
  if(p.ovK>0){const Go=O.Go||(O.Go={N,E:OE.length,ea:O.Gd.ea,eb:O.Gd.eb,ew:new Float64Array(OE.length)}),dg=O.dgO||(O.dgO=new Float64Array(N)),rh=O.rhO||(O.rhO=new Float64Array(N));
    for(let q=0;q<OE.length;q++){const f=OE[q],a=ea[f],b=eb[f],t=Tr[basin[a]],tu=Tp[a]>Tp[b]?Tp[a]:Tp[b];Go.ew[q]=p.rhoCp*kO[f]*Math.max(0,tu-t);}
    let e0=0,cw=0;for(let c=0;c<N;c++){const A=ar[c]*AE2;dg[c]=C[c]*A/dt;rh[c]=dg[c]*Tp[c];if(om[c]){e0+=C[c]*A*Tp[c];cw+=C[c]*A;}}
    cgSolve(Go,dg,1,rh,Tp,1e-3,100,O.cgw2||(O.cgw2={r:new Float64Array(N),z:new Float64Array(N),p:new Float64Array(N),q:new Float64Array(N),pre:new Float64Array(N)}));
    let e1=0;for(let c=0;c<N;c++)if(om[c])e1+=C[c]*ar[c]*AE2*Tp[c];const fix=(e0-e1)/cw;for(let c=0;c<N;c++)if(om[c])Tp[c]+=fix;}
  // convection: where the surface is colder (denser) than the water under it, the two mix
  // (no salinity here, so this is how deep water forms at the cold end and how its heat vents)
  {const a=1-Math.exp(-dt/p.tauConv);for(let c=0;c<N;c++){if(!om[c]||Tp[c]>=Tod[c])continue;const cs=C[c],cd=p.C_odeep,Te=(cs*Tp[c]+cd*Tod[c])/(cs+cd);Tp[c]+=a*(Te-Tp[c]);Tod[c]+=a*(Te-Tod[c]);}}
  // the sea's heat change this step lands over a physical width, not in one cell: up- and downwelling,
  // coastal divergence and sinking are spread over ~ocSpread (rms radius) by conservative diffusion
  // sweeps on the ocean cells, as many as the grid needs for that width. Without it a coastal anomaly
  // scales with the cell width, and the winds converge on it more the finer the grid.
  if(p.ocSpread>0){const e=O.eS||(O.eS=new Float64Array(N)),de=O.deS||(O.deS=new Float64Array(N)),Cc=tmp.C,{ea:ga,eb:gb,ew:gw,E:nE}=O.Gd;
    if(!O.spN){let m=Infinity;const sw=new Float64Array(N);for(let q=0;q<nE;q++){sw[ga[q]]+=gw[q];sw[gb[q]]+=gw[q];}for(let c=0;c<N;c++)if(om[c]&&sw[c]>0)m=Math.min(m,ar[c]/sw[c]);
      const kT=(p.ocSpread/A_E)*(p.ocSpread/A_E)/4;O.spN=Math.max(1,Math.ceil(kT/(0.45*m)));O.spH=kT/O.spN;}   // a Gaussian of rms radius ocSpread, in stable explicit sweeps
    for(let c=0;c<N;c++)e[c]=om[c]?Cc[c]*(Tp[c]-T0[c]):0;
    // the width is the adjustment scale c/sqrt(f^2+r^2): full with no spin, a deformation radius once the
    // world turns, so the spread area scales like the overturning, r_b^2/(r_b^2+f^2), with the sea's adjusted spin
    const hS=O.hS||(O.hS=new Float64Array(nE));for(let q=0;q<nE;q++){const fc=s.ocW*(X[3*ga[q]+1]+X[3*gb[q]+1]);hS[q]=O.spH*gw[q]*rb2/(rb2+fc*fc);}
    for(let k=0;k<O.spN;k++){de.fill(0);for(let q=0;q<nE;q++){const a=ga[q],b=gb[q],fl=hS[q]*(e[a]-e[b]);de[a]-=fl;de[b]+=fl;}for(let c=0;c<N;c++)if(om[c])e[c]+=de[c]/ar[c];}
    for(let c=0;c<N;c++)if(om[c])Tp[c]=T0[c]+e[c]/Cc[c];}
  // deep layer mixes sideways within its basin (implicit)
  // (it is slow, so it is solved every ocEvery steps over their summed time; implicit, so stable)
  if(slow){const dg=O.dEs,rh=O.dEd,dts=O.dpend;O.dpend=0;let h0=0,aw=0;for(let c=0;c<N;c++){dg[c]=ar[c]*p.C_odeep/dts;rh[c]=dg[c]*Tod[c];if(om[c]){h0+=ar[c]*Tod[c];aw+=ar[c];}}
    cgSolve(O.Gd,dg,p.D_odeep,rh,Tod,1e-7,200,O.cgw);let h1=0;for(let c=0;c<N;c++)if(om[c])h1+=ar[c]*Tod[c];const fix=(h0-h1)/aw;for(let c=0;c<N;c++)if(om[c])Tod[c]+=fix;}   // the solver's residual, returned so heat closes exactly
  // sea ice drifts with the wind; it never piles past hMax
  if(p.iceDrift>0){const sc=0.5*p.iceDrift*p.iceCompress,dI=O.dEs;dI.fill(0);const ice=s.ice,fL=w.fL;
    for(let q=0;q<OE.length;q++){const f=OE[q],a=ea[f],b=eb[f];const un=sc*((U[3*a]+U[3*b])*en[3*f]+(U[3*a+1]+U[3*b+1])*en[3*f+1]+(U[3*a+2]+U[3*b+2])*en[3*f+2]);
      const from=un>0?a:b,to=un>0?b:a;if(ice[from]<=0||ice[to]>=p.hMax)continue;dI[from]-=Math.abs(un)*eL[f]*A_E*ice[from]*dt;dI[to]+=Math.abs(un)*eL[f]*A_E*ice[from]*dt;}
    for(let c=0;c<N;c++){if(!om[c]||dI[c]===0)continue;const vol=(1-fL[c])*ar[c]*AE2;let hN=ice[c]+dI[c]/vol;ice[c]=hN<1e-9?0:hN;}}
  // surface currents (m/s) for display and floats: gyre + Ekman + overturning
  if(slow||!O.gPok){gradient(G,s.Psi,O.gP);O.gPok=true;}const gT=tmp.gTp,Uo=s.Uo,gP=O.gP;   // Psi moves over weeks: its gradient is refreshed with the deep layer
  for(let c=0;c<N;c++){if(!om[c]){Uo[3*c]=Uo[3*c+1]=Uo[3*c+2]=0;continue;}const nx=X[3*c],ny=X[3*c+1],nz=X[3*c+2];
    const gx=gP[3*c],gy=gP[3*c+1],gz=gP[3*c+2];const fc=2*s.ocW*ny,so=p.ovK*rb2/(rb2+fc*fc)/p.ocHb;   // overturning transport per unit width = -ovK*S*grad T
    Uo[3*c]=(ny*gz-nz*gy)/p.ocHg+Me[3*c]/p.ocHe-so*gT[3*c];Uo[3*c+1]=(nz*gx-nx*gz)/p.ocHg+Me[3*c+1]/p.ocHe-so*gT[3*c+1];Uo[3*c+2]=(nx*gy-ny*gx)/p.ocHg+Me[3*c+2]/p.ocHe-so*gT[3*c+2];}}
// the surface current at a cell, as (east, north) in m/s; zero over land
function currentAt(w,c){if(!w.oc)return [0,0];const U=w.s.Uo,l=w.G.lon[c],la=w.G.lat[c];const ex=[Math.cos(l),0,-Math.sin(l)],no=[-Math.sin(la)*Math.sin(l),Math.cos(la),-Math.sin(la)*Math.cos(l)];
  return [U[3*c]*ex[0]+U[3*c+2]*ex[2],U[3*c]*no[0]+U[3*c+1]*no[1]+U[3*c+2]*no[2]];}

function run(w,days,dt,cb){dt=dt||3600;const n=Math.round(days*DAY/dt);for(let i=0;i<n;i++){step(w,dt);if(cb)cb(w,i);}}

// local surface values at a region (land-weighted disk mean, fine lapse per sample)
function regionValues(w,ri){const R=w.regionW[ri],s=w.s,p=w.p,S=w.samples;let T=0,sw=0,P=0,sn=0,so=0,ic=0;
  for(let k=0;k<R.idx.length;k++){const i=R.idx[k],c=S.cell[i],wt=S.w[i];T+=wt*(s.Tp[c]-p.lapse*S.z[i]);sw+=wt;sn+=wt*s.snow[c];so+=wt*s.soil[c];ic+=wt*s.ice[c];}
  return {T:T/sw,snow:sn/sw,soil:so/sw,ice:ic/sw};}

// ---------------------------------------------------------------- regimes, spin-up, annual statistics
// The four sky regimes the climate can settle into (world.md §Time): the Sun holds the
// spin, Death holds the year. HH = both held (the pristine deal).
const REGIMES={HH:{spin:false,year:false,name:'Sun held, year held'},HY:{spin:false,year:true,name:'Sun held, year turning'},
  SH:{spin:true,year:false,name:'World turning, year held'},SY:{spin:true,year:true,name:'World turning, year turning'}};
function skyForRegime(key,t){const r=REGIMES[key];return {sunT:r.spin?Math.floor(t)-1000.5:null,deathT:r.year?Math.floor(t/YEAR_DAYS)*YEAR_DAYS-YEAR_DAYS*1000:null};}
function regimeOf(sky,t){return (sky.sunT!=null&&t>=sky.sunT?'S':'H')+(sky.deathT!=null&&t>=sky.deathT?'Y':'H');}
// analytic circulation regime after a release (dyn relaxes exponentially; used by the weather)
function dynAt(sky,t,p){p=p||PARAMS;const ev=[sky.sunT,sky.deathT].filter(x=>x!=null&&x<=t).sort((a,b)=>a-b);
  let d=skyAt({sunT:null,deathT:null},0,p).dynTarget;
  for(let i=0;i<ev.length;i++){const e=ev[i],tg=skyAt(sky,e+1e-9,p).dynTarget,end=i+1<ev.length?ev[i+1]:t;d=tg+(d-tg)*Math.exp(-(end-e)*DAY/p.tauDyn);}
  return d;}

function pet(T){return 0.3+0.17*Math.max(0,T);}               // mm/day, a Thornthwaite-like proxy
// accumulate daily means per cell and per region over one year (or one 28-day window)
function makeStats(w){const N=w.N,R=w.regs.length,D=YEAR_DAYS;return {N,R,D,cellT:new Float32Array(N*D),cellP:new Float32Array(N*D),cellSnow:new Float32Array(N*D),cellIce:new Float32Array(N*D),
  regT:new Float64Array(R*D),regP:new Float64Array(R*D),regSnow:new Float64Array(R*D),count:new Int32Array(D),steer:null,u:new Float64Array(w.G.M)};}
function accumulate(w,st,day){const {N,p,s,zL,fL,tmp}=w;const o=day*N;
  for(let c=0;c<N;c++){st.cellT[o+c]+=s.Tp[c]-p.lapse*(fL[c]>=0.5?zL[c]:0);st.cellP[o+c]+=tmp.P[c]*DAY;st.cellSnow[o+c]+=s.snow[c];st.cellIce[o+c]+=s.ice[c];}
  for(let r=0;r<st.R;r++){const R=w.regionW[r],S=w.samples;let T=0,P=0,sn=0,sw=0;
    for(let k=0;k<R.idx.length;k++){const i=R.idx[k],c=S.cell[i],wt=S.w[i];T+=wt*(s.Tp[c]-p.lapse*S.z[i]);P+=wt*tmp.P[c];sn+=wt*s.snow[c];sw+=wt;}
    st.regT[r*st.D+day]+=T/sw;st.regP[r*st.D+day]+=P/sw*DAY;st.regSnow[r*st.D+day]+=sn/sw;}
  // zonal-mean eastward wind per band (steering for travelling weather)
  const G=w.G;for(let i=0;i<G.M;i++){const b=G.bands[i];let u=0;for(let j=0;j<b.n;j++){const c=b.start+j,l=G.lon[c];u+=s.U[3*c]*Math.cos(l)-s.U[3*c+2]*Math.sin(l);}st.u[i]+=u/b.n;}
  st.count[day]++;}
function finishStats(w,st){const {N,R,D}=st;let n=0;
  for(let d=0;d<D;d++){const k=st.count[d]||1;n+=st.count[d];for(let c=0;c<N;c++){st.cellT[d*N+c]/=k;st.cellP[d*N+c]/=k;st.cellSnow[d*N+c]/=k;st.cellIce[d*N+c]/=k;}
    for(let r=0;r<R;r++){st.regT[r*D+d]/=k;st.regP[r*D+d]/=k;st.regSnow[r*D+d]/=k;}}
  st.steer=Float64Array.from(st.u,v=>v/(n||1));
  st.cell=[];for(let c=0;c<N;c++){st.cell.push(summarise(i=>st.cellT[i*N+c],i=>st.cellP[i*N+c],i=>st.cellSnow[i*N+c],D));}
  st.region=[];for(let r=0;r<R;r++){st.region.push(summarise(i=>st.regT[r*D+i],i=>st.regP[r*D+i],i=>st.regSnow[r*D+i],D));}
  return st;}
function summarise(fT,fP,fS,D){let Tm=0,Pm=0,PE=0,snowDays=0;const T=[];for(let d=0;d<D;d++){const t=fT(d);T.push(t);Tm+=t;Pm+=fP(d);PE+=pet(t);if(fS(d)>5)snowDays++;}
  Tm/=D;Pm/=D;PE/=D;let Tw=-1e9,Tc=1e9;for(let d=0;d<D;d++){let m=0;for(let k=0;k<SEASON_DAYS;k++)m+=T[(d+k)%D];m/=SEASON_DAYS;if(m>Tw)Tw=m;if(m<Tc)Tc=m;}
  return {Tm,Tw,Tc,P:Pm,AI:Pm/PE,snowDays,seasonality:Tw-Tc};}

const BIOMES={
  sea:{name:'Open sea',c:[0.10,0.28,0.40]},seaice:{name:'Sea ice',c:[0.80,0.86,0.92]},
  icecap:{name:'Ice sheet',c:[0.92,0.94,0.97]},tundra:{name:'Tundra',c:[0.55,0.58,0.50]},
  peaks:{name:'High peaks',c:[0.56,0.53,0.50]},scorched:{name:'Scorched waste',c:[0.80,0.48,0.26]},
  desert:{name:'Desert',c:[0.86,0.74,0.48]},steppe:{name:'Dry steppe',c:[0.70,0.66,0.42]},
  plains:{name:'Grassland',c:[0.58,0.66,0.32]},savanna:{name:'Savanna',c:[0.72,0.64,0.30]},
  forest:{name:'Forest',c:[0.22,0.42,0.20]},taiga:{name:'Cold forest',c:[0.26,0.38,0.30]},
  jungle:{name:'Jungle',c:[0.12,0.38,0.16]},marsh:{name:'Marsh',c:[0.30,0.42,0.36]}};
const LIVING=['plains','forest','savanna','jungle','marsh'];
// biome from annual statistics (fixed per deal and sky regime; seasons change surface state only)
// hysteresis at class edges: a cell or region keeps its previous class when nudging its
// statistics by less than the margin (0.5 C, 10% aridity, 100 m) would give that class back
const MARGIN={T:0.5,AI:0.10,z:100};
function classify(st,elev,landFrac,prev){const b=classify0(st,elev,landFrac);if(!prev||b===prev)return b;
  for(const dT of [-MARGIN.T,0,MARGIN.T])for(const fa of [1-MARGIN.AI,1,1+MARGIN.AI])for(const dz of [-MARGIN.z,0,MARGIN.z]){
    const q={Tm:st.Tm+dT,Tw:st.Tw+dT,Tc:st.Tc+dT,AI:st.AI*fa,P:st.P};if(classify0(q,elev+dz,landFrac)===prev)return prev;}
  return b;}
function classify0(st,elev,landFrac){
  if(landFrac!=null&&landFrac<0.5)return st.Tw<-1.0?'seaice':'sea';
  if(st.Tw<0)return 'icecap';
  if(elev>3200)return 'peaks';
  if(st.Tw<10)return 'tundra';
  if((st.Tm>=33&&st.AI<1.0)||st.Tw>=42)return 'scorched';
  if(st.AI<0.2)return 'desert';
  if(st.AI<0.45)return 'steppe';
  if(st.Tm<5)return 'taiga';
  if(st.AI>=1.6&&elev<500)return 'marsh';
  if(st.Tm>=22)return st.AI>=1.2?'jungle':'savanna';
  return st.AI<0.7?'plains':'forest';}
function regionElev(w,r){const R=w.regionW[r],S=w.samples;let z=0,sw=0;for(let k=0;k<R.idx.length;k++){const i=R.idx[k];z+=S.w[i]*S.z[i];sw+=S.w[i];}return z/sw;}
function biomeMaps(w,st,prev){const cells=new Array(w.N),regions=new Array(w.regs.length);
  for(let c=0;c<w.N;c++)cells[c]=classify(st.cell[c],w.fL[c]>=0.5?w.zL[c]:0,w.fL[c],prev&&prev.cells[c]);
  for(let r=0;r<w.regs.length;r++)regions[r]=classify(st.region[r],regionElev(w,r),null,prev&&prev.regions[r]);
  return {cells,regions};}

// Spin a world up into a regime: a fast stage (daily-mean sun, 3-hour steps) and then hourly
// years until the annual cycle closes. Returns the closure history and the last year's stats.
function spinUp(w,key,o){const g=spinUpGen(w,key,o);let r=g.next();while(!r.done)r=g.next();return r.value;}
// the same spin-up as a generator: yields a progress fraction every `chunk` steps (the page
// uses it to work in the background without freezing)
function* spinUpGen(w,key,o){o=o||{};const t0=w.s.t;w.s.sky=skyForRegime(key,t0);
  const sk=skyAt(w.s.sky,w.s.t,w.p);w.s.dyn=sk.dynTarget;const chunk=o.chunk||1e9;
  if(w.oc){w.s.ocW=sk.omega;w.s.ocInit=false;w.ocean.meInit=false;}   // a settled sky: the currents start at their target, as dyn does
  const fastDays=o.fastDays!=null?o.fastDays:84,tol=o.tol!=null?o.tol:0.1,maxYears=o.maxYears||6,minYears=o.minYears||2,dt=o.dt||3600,fdt=o.fastDt||10800;
  const total=fastDays*DAY/fdt+maxYears*YEAR_DAYS*DAY/dt;let done=0;
  const dm=w.opts.dailyMean;w.opts.dailyMean=true;const nf=Math.round(fastDays*DAY/fdt);
  for(let i=0;i<nf;i++){step(w,fdt);if(++done%chunk===0)yield done/total;}
  w.opts.dailyMean=!!o.dailyMean;
  const align=(YEAR_DAYS-((w.s.t%YEAR_DAYS)+YEAR_DAYS)%YEAR_DAYS)%YEAR_DAYS;if(align>1e-9)run(w,align,dt);
  const hist=[];let prev=null,prevR=null,st=null,prevMap=(w.clim&&w.clim[key]&&w.clim[key].biome)||null;const spd=Math.round(DAY/dt);
  for(let y=0;y<maxYears;y++){st=makeStats(w);
    for(let d=0;d<YEAR_DAYS;d++)for(let h=0;h<spd;h++){step(w,dt);accumulate(w,st,d);if(++done%chunk===0)yield done/total;}
    finishStats(w,st);const cm=st.cell.map(x=>x.Tm),rm=st.region.map(x=>x.Tm);st.biome=biomeMaps(w,st,prevMap);prevMap=st.biome;
    if(prev){let mc=0,rmsc=0;for(let c=0;c<w.N;c++){const d=Math.abs(cm[c]-prev[c]);if(d>mc)mc=d;rmsc+=d*d;}let mr=0;for(let r=0;r<rm.length;r++)mr=Math.max(mr,Math.abs(rm[r]-prevR[r]));
      hist.push({year:y,maxCell:mc,rmsCell:Math.sqrt(rmsc/w.N),maxRegion:mr});if(y+1>=minYears&&mr<tol&&mc<tol*3)break;}
    prev=cm;prevR=rm;}
  w.opts.dailyMean=dm;st.key=key;w.clim=w.clim||{};w.clim[key]=st;Object.defineProperty(w.clim,'__last',{value:st,writable:true,configurable:true,enumerable:false});return {key,hist,stats:st};}

// ---------------------------------------------------------------- seeded weather
// Pure function of (seed, sky stamps, time, place): storms are numbered slots that are born,
// live and fade on a fixed seeded schedule. Before the Sun turns they stand where they are
// born (world.md: weather "stands"); once it turns they travel with the regime's zonal wind.
const WX={slots:48,spells:10,rho:0.45,share:0.7};   // share: how much of a region's wet/dry draw comes from the shared storm field
function steerAt(w,lat){const st=w.clim&&(w.clim.SY||w.clim.SH);const G=w.G;if(!st||!st.steer)return 6*Math.cos(lat)*Math.sin(3*lat)*(Math.abs(lat)>0.5?1:-0.6);
  const i=clamp(Math.floor((lat+Math.PI/2)/G.dphi),0,G.M-1);return st.steer[i];}
function stormList(w,seed,t){t=Math.round(t*1440)/1440;   // the clock counts whole game minutes
  const out=[],p=w.p,trav=dynAt(w.s.sky,t,p);
  for(let k=0;k<WX.slots;k++){const L=2+3*uni(seed,7,k,0),off=L*uni(seed,7,k,1);const g=Math.floor((t+off)/L),age=(t+off)-g*L;
    const lat0=Math.asin(2*uni(seed,11,k,g)-1),lon0=TAU*uni(seed,12,k,g),amp=gauss(seed,13,k,g),rad=(12+12*uni(seed,14,k,g))*D2R;
    // travel: integrate the steering speed over the storm's age, scaled by how far the circulation has spun up
    const u=steerAt(w,lat0);const lon=lon0+trav*u*age*DAY/(A_E*Math.max(0.2,Math.cos(lat0)));
    const env=Math.sin(Math.PI*age/L)**2;out.push({lat:lat0,lon,amp:amp*env,rad,k,g});}
  for(let k=0;k<WX.spells;k++){const L=6+5*uni(seed,17,k,0),off=L*uni(seed,17,k,1);const g=Math.floor((t+off)/L),age=(t+off)-g*L;
    const lat0=Math.asin(2*uni(seed,18,k,g)-1),lon0=TAU*uni(seed,19,k,g),amp=gauss(seed,20,k,g),rad=(28+15*uni(seed,21,k,g))*D2R;
    const u=steerAt(w,lat0);const lon=lon0+trav*0.5*u*age*DAY/(A_E*Math.max(0.2,Math.cos(lat0)));
    out.push({lat:lat0,lon,amp:amp*Math.sin(Math.PI*age/L)**2,rad,spell:true,k,g});}
  return out;}
function fieldAt(storms,v){let zw=0,zt=0;for(const s of storms){const sv=s.v||(s.v=dirv(s.lat,s.lon));const d=Math.acos(clamp(v[0]*sv[0]+v[1]*sv[1]+v[2]*sv[2],-1,1))/s.rad;if(d>3)continue;const g=Math.exp(-d*d);if(s.spell)zt+=s.amp*g;else zw+=s.amp*g;}
  return {zw:zw*2.12,zt:zt*2.25};}   // scaled to unit spread (measured over random places and times)
function normCdf(x){const t=1/(1+0.2316419*Math.abs(x));const d=0.3989423*Math.exp(-x*x/2);const q=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-q:q;}
// daily wet/dry state per region: a two-state Markov chain whose driving uniforms come
// from the storm field (so neighbouring regions share fronts); random access by replaying
// at most 20 days.
function regionWetDay(w,seed,ri,day,pi){const r=w.regs[ri],v=dirv(r.lat*D2R,r.lon*D2R);let wet=null;
  for(let d=day-20;d<=day;d++){const u=normCdf(WX.share*fieldAt(stormList(w,seed,d+0.5),v).zw+Math.sqrt(1-WX.share*WX.share)*gauss(seed,41,ri,d));
    if(wet===null)wet=u>1-pi;else{const pw=wet?pi+WX.rho*(1-pi):pi*(1-WX.rho);wet=u>1-pw;}}
  return wet;}
// the weather at a region and an hour: what the Almanack forecasts is exactly this call
function weatherAt(w,ri,t,o){o=o||{};t=Math.round(t*1440)/1440;const seed=o.seed!=null?o.seed:w.seed;const day=Math.floor(t);const reg=w.regs[ri];
  // during a transition (the new regime's year not yet worked out) the weather follows the live
  // model's rain and warmth at the region instead of the old regime's climatology
  const st=o.clim||(w.clim&&w.clim[regimeOf(w.s.sky,t)]);let cs;
  if(st)cs=st.region[ri];else if(w.s.steps>0){const R=w.regionW[ri],S=w.samples;let P=0,sw=0;for(let k=0;k<R.idx.length;k++){const i=R.idx[k];P+=S.w[i]*w.tmp.P[S.cell[i]];sw+=S.w[i];}cs={Tm:regionValues(w,ri).T,P:P/sw*DAY,live:true};}
  else{const l=w.clim&&w.clim.__last;cs=l?l.region[ri]:{Tm:10,P:2};}
  const pi=clamp(1-Math.exp(-cs.P/3),0.03,0.9);const wet=regionWetDay(w,seed,ri,day,pi);
  const v=dirv(reg.lat*D2R,reg.lon*D2R);const f=fieldAt(stormList(w,seed,t),v);
  const dT=-1.1*f.zw+2.0*f.zt;                           // storms bring cool air, spells bring warmth or cold
  const base=o.T!=null?o.T:cs.Tm;const T=base+dT;
  const intensity=wet?cs.P/pi*(0.4+1.2*uni(seed,31,ri,day))*clamp(0.6+0.5*f.zw,0.2,2):0;
  const snow=wet&&T<0.5,thunder=wet&&!!o.towerUnbound&&T>18&&intensity>8;
  const cloud=clamp(wet?0.75+0.08*f.zw:0.15+0.25*normCdf(f.zw),0,1);
  return {day,live:!!cs.live,wet,kind:thunder?'thunderstorm':(wet?(snow?(intensity>4?'blizzard':'snow'):(intensity>8?'heavy rain':'rain')):(cloud>0.45?'cloud':'clear')),
    rain:intensity,dT,T,cloud,pi};}

// ---------------------------------------------------------------- fine detail from baked terrain factors
// Fixed per-location factors on top of the coarse field. The coarse cell already holds the
// cell-mean elevation, so the lapse correction averages to zero over a cell.
function fineAt(w,lat,lon){const p=w.p,G=w.G,s=w.s;const c=findCell(G,lat,lon);const v=dirv(lat,lon);const t=w.terr(v[0],v[1],v[2]);
  const dl=0.25*D2R,ex=[Math.cos(lon),0,-Math.sin(lon)],no=[-Math.sin(lat)*Math.sin(lon),Math.cos(lat),-Math.sin(lat)*Math.cos(lon)];
  const at=(a,b)=>{const q=[v[0]+a*ex[0]+b*no[0],v[1]+a*ex[1]+b*no[1],v[2]+a*ex[2]+b*no[2]];const l=Math.hypot(q[0],q[1],q[2]);return w.terr(q[0]/l,q[1]/l,q[2]/l);};
  const zE=at(dl,0),zW=at(-dl,0),zN=at(0,dl),zS=at(0,-dl);const h=2*dl*A_E;const gx=(zE.elev-zW.elev)/h,gy=(zN.elev-zS.elev)/h;
  const ue=s.U[3*c]*ex[0]+s.U[3*c+1]*ex[1]+s.U[3*c+2]*ex[2],un=s.U[3*c]*no[0]+s.U[3*c+1]*no[1]+s.U[3*c+2]*no[2];
  const zc=w.fL[c]>=0.5?w.zL[c]:w.zc[c];const T=s.Tp[c]-p.lapse*(t.land?t.elev:0);
  // orographic factor: local ascent relative to the cell's resolved ascent
  const gzc=w.gz,wc=s.U[3*c]*gzc[3*c]+s.U[3*c+1]*gzc[3*c+1]+s.U[3*c+2]*gzc[3*c+2];const wl=ue*gx+un*gy;
  const oro=clamp(Math.exp(p.kW*1.5*(wl-wc)),0.25,4);
  // valley channelling: in a hollow, the wind turns along the contour
  const ring=(zE.elev+zW.elev+zN.elev+zS.elev)/4,depth=Math.max(0,ring-(t.land?t.elev:0)),ch=clamp(depth/400,0,1);
  let we=ue,wn=un;const gm=Math.hypot(gx,gy);if(gm>1e-6&&ch>0){const ax=-gy/gm,ay=gx/gm,along=ue*ax+un*ay;we=ue*(1-ch)+along*ax*(1+0.4*ch)*ch;wn=un*(1-ch)+along*ay*(1+0.4*ch)*ch;}
  // coastal breeze: land-sea contrast from the coarse field (slope of T on land fraction among neighbours)
  let sxy=0,sxx=0;for(let k=G.nbOff[c];k<G.nbOff[c+1];k++){const j=G.nb[k];const df=w.fL[j]-w.fL[c];sxy+=df*(s.Tp[j]-s.Tp[c]);sxx+=df*df;}
  const contrast=sxx>1e-3?sxy/sxx:0;const near=Math.exp(-Math.pow(t.inland/(1.2*D2R),2));
  let breeze=0;if(near>0.05){const ix=(zE.inland-zW.inland),iy=(zN.inland-zS.inland),im=Math.hypot(ix,iy)||1;breeze=clamp(contrast*0.25,-4,4)*near;we+=breeze*ix/im;wn+=breeze*iy/im;}
  return {cell:c,land:t.land,elev:t.land?t.elev:0,T,P:w.tmp.P[c]*DAY*oro,oro,wind:[we,wn],channel:ch,breeze,contrast};}

// ---------------------------------------------------------------- identities (from world.md) and checks
// Each identity cites what canon says. Checked per regime on region statistics. 'derived'
// marks a reading the lead or this prototype made, not a canon sentence.
const IDENTITIES={
 noonlands:{cite:'director ruling 2026-11-26 (follow the physics): under the held sun the Noonlands are the hottest and wettest place, a standing storm over the sun-point; once the Sun turns, cooler, with the rain spreading into an equatorial belt',
   heldHot:(x,h,ctx)=>{const top=maxRegion(ctx,'Tm');return x.Tm>=33&&top===ctx.ri?null:'held mean '+x.Tm.toFixed(1)+(top!==ctx.ri?', not the hottest region ('+ctx.w.regs[top].id+' is)':' (wants scorching, >=33)');},
   heldStorm:(x,h,ctx)=>{const top=maxRegion(ctx,'P');const pk=peakRainCell(ctx);return top===ctx.ri&&pk.dist<=20?null:'held rain '+x.P.toFixed(1)+' mm/day'+(top!==ctx.ri?', not the wettest region ('+ctx.w.regs[top].id+')':'')+'; the globe\'s wettest cell is '+pk.dist.toFixed(0)+' deg from the sun-point';},
   spinCool:(x,h)=>x.Tm<h.Tm-5?null:'turning mean '+x.Tm.toFixed(1)+' vs held '+h.Tm.toFixed(1)+' (must cool)',
   spinBelt:(x,h,ctx)=>{const b=beltRatio(ctx);return b>=2&&x.P<h.P?null:'equatorial belt ratio '+b.toFixed(2)+' (wants >=2), rain '+x.P.toFixed(1)+' vs held '+h.P.toFixed(1);}},
 bower:{cite:'§Layout table / §Regions: the living band, never scorched; growing country',
   held:x=>LIVING.includes(x.biome)?null:'held biome '+x.biome+' (wants living)',
   all:x=>x.biome!=='scorched'&&x.Tw<40?null:'scorched ('+x.biome+', warmest week '+x.Tw.toFixed(1)+')',
   spinLiving:x=>LIVING.includes(x.biome)?null:'turning biome '+x.biome+' (brief: living in both states)',
   side:(x,h,ctx)=>ctx.dist>=45&&ctx.dist<=95?null:'held distance from the sun '+ctx.dist.toFixed(0)+' (lower-sun country out to the twilight ring: 45..95)',
   heldTemperate:x=>x.Tm<=30?null:'held mean '+x.Tm.toFixed(1)+' (growing country, not a hothouse: <=30)',derived:['spinLiving','heldTemperate']},
 gallowwood:{cite:'§Layout table / §Regions: moved sunward, a living wood near the cold; low latitude',
   held:x=>(x.biome==='forest'||x.biome==='taiga'||x.biome==='jungle')?null:'held biome '+x.biome+' (wants a wood)',
   heldCool:x=>x.Tm<=16?null:'held mean '+x.Tm.toFixed(1)+' (wants near the cold, <=16)',derived:['heldCool'],
   geo:r=>Math.abs(r.lat)<=35?null:'latitude '+r.lat.toFixed(0)+' (wants low)'},
 stillmarsh:{cite:'§Layout table / §Regions: south; moved sunward, cold country near; candle-flat wetlands with ferries',
   geo:r=>r.lat<0?null:'not south',
   held:x=>x.Tw>0&&x.Tm>0?null:'held frozen (mean '+x.Tm.toFixed(1)+')',
   heldWet:x=>x.AI>=0.7?null:'held aridity '+x.AI.toFixed(2)+' (wetlands want AI>=0.7)',derived:['heldWet','heldCool'],
   heldCool:x=>x.Tm<=18?null:'held mean '+x.Tm.toFixed(1)+' (cold country near, <=18)'},
 confluence:{cite:'§Layout table / §Regions: south; a delta city where a sunward river and a river from the ice meet',
   geo:r=>r.lat<0?null:'not south',held:x=>x.Tm>0?null:'held frozen (mean '+x.Tm.toFixed(1)+')',
   catch:(x,h,ctx)=>ctx.iceNear&&ctx.warmNear?null:'catchment lacks '+(ctx.iceNear?'':'ice ')+(ctx.warmNear?'':'warm sunward land'),
   coast:(x,h,ctx)=>ctx.seaFrac>0.05?null:'no sea for the delta'},
 veil:{cite:'§Layout table / §Climate bands: the night side\'s ice edge, north; just past the twilight ring',
   geo:r=>r.lat>0?null:'not north',held:x=>x.Tm<=2&&x.Tm>=-14?null:'held mean '+x.Tm.toFixed(1)+' (ice edge wants -14..2)',
   side:(x,h,ctx)=>ctx.dist>=88&&ctx.dist<=130?null:'held distance from the sun '+ctx.dist.toFixed(0)+' (wants just past 90)'},
 mere:{cite:'§Regions: a frozen lake on the night side near the Mirrormarsh; once the Sun turns, the ice goes out',
   held:x=>x.Tw<0?null:'held warmest week '+x.Tw.toFixed(1)+' (must stay frozen)',spinThaw:x=>x.Tw>0?null:'turning: warmest week '+x.Tw.toFixed(1)+' (ice must go out)',
   near:(x,h,ctx)=>ctx.toMirror<=40?null:ctx.toMirror.toFixed(0)+' deg from the Mirrormarsh'},
 mirrormarsh:{cite:'§Regions: mirror-ice under the moon; opens into marsh with the Sun\'s thaw',
   held:x=>x.Tw<0?null:'held warmest week '+x.Tw.toFixed(1)+' (mirror-ice must hold)',spinThaw:x=>x.Tw>0&&x.AI>=0.6?null:'turning: warmest '+x.Tw.toFixed(1)+', AI '+x.AI.toFixed(2)+' (must open into marsh)'},
 hollows:{cite:'§Layout / §Climate bands: ring the Axis; the poles grow colder once the world turns; winters bring snow once Death turns the year',
   geo:r=>r.lat>=60?null:'latitude '+r.lat.toFixed(0)+' (rings the Axis)',
   colder:(x,h)=>x.Tm<h.Tm?null:'turning not colder than held ('+x.Tm.toFixed(1)+' vs '+h.Tm.toFixed(1)+')',
   snow:(x,h,ctx)=>ctx.key!=='SY'||(x.Tc<0&&x.snowDays>=3)?null:'no winter snow ('+x.snowDays+' snowy days)'},
 undervault:{cite:'§Regions: under the night side',side:(x,h,ctx)=>ctx.dist>=95?null:'held distance from the sun '+ctx.dist.toFixed(0)},
 wheelhouse:{cite:'§Layout adjacency: sits on the Longroad causeway',geo:r=>Math.abs(r.lat-ROAD_LAT)<=6?null:'latitude '+r.lat.toFixed(0)+' is off the Longroad ('+ROAD_LAT+')'}
};
IDENTITIES.veil.geoRoad=r=>Math.abs(r.lat-ROAD_LAT)<=6?null:'latitude '+r.lat.toFixed(0)+' is off the Longroad ('+ROAD_LAT+')';
IDENTITIES.veil.derived=['geoRoad'];
const ROAD_LAT=55; // the v1 page's Longroad latitude (draft; TBD in canon)
function maxRegion(ctx,k){let best=-1,bv=-1e9;ctx.w.regs.forEach((r,i)=>{if(r.noLand||r.court||r.underground)return;const v=ctx.st.region[i][k];if(v>bv){bv=v;best=i;}});return best;}
function peakRainCell(ctx){const w=ctx.w;let bi=0,bv=-1;for(let c=0;c<w.N;c++){const v=ctx.st.cell[c].P;if(v>bv){bv=v;bi=c;}}return {cell:bi,P:bv,dist:Math.acos(clamp(w.G.X[3*bi+2],-1,1))*R2D};}
function beltRatio(ctx){const w=ctx.w;let a=0,pa=0,g=0,pg=0;for(let c=0;c<w.N;c++){const A=w.G.area[c],P=ctx.st.cell[c].P;g+=A;pg+=A*P;if(Math.abs(w.G.lat[c])<12*D2R){a+=A;pa+=A*P;}}return (pa/a)/(pg/g);}
function angDeg(a,b){const u=dirv(a.lat*D2R,a.lon*D2R),v=dirv(b.lat*D2R,b.lon*D2R);return Math.acos(clamp(u[0]*v[0]+u[1]*v[1]+u[2]*v[2],-1,1))*R2D;}
// regionClim: {HH:{region:[stats], biome:{regions}}, ...}; returns a list of failures
function checkIdentities(w,clim){const fails=[];const regs=w.regs;const mm=regs.find(r=>r.id==='mirrormarsh');
  const heldKey=clim.HH?'HH':(clim.HY?'HY':null);
  for(let ri=0;ri<regs.length;ri++){const r=regs[ri],id=IDENTITIES[r.id];if(!id)continue;
    const dist=angDeg(r,{lat:0,lon:0});
    for(const key of Object.keys(clim)){const st=clim[key];const x=Object.assign({},st.region[ri],{biome:st.biome.regions[ri]});
      const hs=heldKey?Object.assign({},clim[heldKey].region[ri],{biome:clim[heldKey].biome.regions[ri]}):x;const spin=REGIMES[key].spin;
      const ctx={key,dist,toMirror:angDeg(r,mm),seaFrac:1-w.regionW[ri].landFrac,iceNear:false,warmNear:false,w,st,ri};
      if(r.id==='confluence'&&!spin){const hc=st;for(let c=0;c<w.N;c++){if(w.fL[c]<0.5)continue;const d=Math.acos(clamp(w.G.X[3*c]*Math.cos(r.lat*D2R)*Math.sin(r.lon*D2R)+w.G.X[3*c+1]*Math.sin(r.lat*D2R)+w.G.X[3*c+2]*Math.cos(r.lat*D2R)*Math.cos(r.lon*D2R),-1,1))*R2D;
        if(d<30&&hc.cell[c].Tw<0)ctx.iceNear=true;if(d<40&&hc.cell[c].Tm>20)ctx.warmNear=true;}}
      const add=(name,msg)=>{if(msg)fails.push({region:r.id,regime:key,rule:name,msg,derived:!!(id.derived&&id.derived.includes(name))});};
      for(const name of Object.keys(id)){if(name==='cite'||name==='derived')continue;const fn=id[name];
        if(name.startsWith('geo')){if(key===Object.keys(clim)[0])add(name,fn(r));continue;}
        const isHeld=name.startsWith('held'),isSpin=name.startsWith('spin'),isAll=name==='all';
        if(isHeld&&spin)continue;if(isSpin&&!spin)continue;
        if(name==='colder'&&!spin)continue;if((name==='side'||name==='catch'||name==='coast'||name==='near')&&spin)continue;
        if(!isHeld&&!isSpin&&!isAll&&['colder','snow','side','catch','coast','near'].indexOf(name)<0)continue;
        add(name,fn(x,hs,ctx));}}}
  return fails;}

// adjacency (world.md §Layout): the rim cycle plus the Longroad ring; a pair touches when
// no third region is nearer their midpoint and they are within 60 degrees.
const RIM=['bastion','assize','noonlands','prestige','bower','divide','chantry','maw','confluence','stillmarsh','mere','mirrormarsh','gallowwood','dim','spire'];
function adjacency(regs){const byId={};regs.forEach(r=>byId[r.id]=r);const cands=regs.filter(r=>!r.court&&!r.noLand&&!r.underground&&r.id!=='axis');const out=[];
  for(let i=0;i<RIM.length;i++){const a=byId[RIM[i]],b=byId[RIM[(i+1)%RIM.length]];const ua=dirv(a.lat*D2R,a.lon*D2R),ub=dirv(b.lat*D2R,b.lon*D2R);
    let m=[ua[0]+ub[0],ua[1]+ub[1],ua[2]+ub[2]];const l=Math.hypot(m[0],m[1],m[2])||1;m=m.map(x=>x/l);const da=m[0]*ua[0]+m[1]*ua[1]+m[2]*ua[2];
    let blocker=null;for(const c of cands){if(c===a||c===b)continue;const uc=dirv(c.lat*D2R,c.lon*D2R);if(m[0]*uc[0]+m[1]*uc[1]+m[2]*uc[2]>da+1e-9){blocker=c.id;break;}}
    const d=angDeg(a,b);out.push({a:a.id,b:b.id,deg:d,blocker,ok:!blocker&&d<=60});}
  return out;}

// ---------------------------------------------------------------- placement search
// A cheap proxy (equilibrium-ish, coarse grid, daily-mean sun) scores candidate positions
// against the identities and the adjacency; the winner is verified with the full sim.
const MIN_SEP=14;
const MOVABLE=['prestige','veil','bower','bastion','chantry','divide','maw','dim','wheelhouse','assize','gallowwood','stillmarsh','confluence','undervault','spire','mere','hollows'];
function proxyClimate(regs,shape,o){o=o||{};const out={};
  for(const key of ['HH','SH']){const w=createWorld({M:o.M||24,regions:regs,shape,seed:o.seed||1,params:o.params});
    w.s.sky=skyForRegime(key,0);w.s.dyn=skyAt(w.s.sky,0,w.p).dynTarget;w.opts.dailyMean=true;
    if(o.init&&o.init[key]){w.s.Tp.set(o.init[key].Tp);w.s.Td.set(o.init[key].Tp);w.s.W.set(o.init[key].W);w.s.ice.set(o.init[key].ice);w.s.snow.set(o.init[key].snow);w.s.soil.set(o.init[key].soil);}
    run(w,o.days||40,21600);const st=makeStats(w);for(let d=0;d<YEAR_DAYS;d+=4){for(let k=0;k<4;k++){step(w,21600);for(let q=0;q<4;q++)accumulate(w,st,d+q);}}
    finishStats(w,st);st.biome=biomeMaps(w,st);out[key]=st;out[key].world=w;}
  return out;}
function scorePlacement(regs,shape,o){const pc=proxyClimate(regs,shape,o);const w=pc.HH.world;const fails=checkIdentities(w,{HH:pc.HH,SH:pc.SH});
  const adj=adjacency(regs);let score=0;for(const f of fails)score+=f.derived?0.5:1;for(const a of adj)if(!a.ok)score+=0.6+Math.max(0,(a.deg-60)/40)+((o&&o.hard&&o.hard.includes(a.a+'-'+a.b))?10+(a.deg-60)/5:0);
  let move=0;for(const r of regs){const d=REGIONS.find(x=>x.id===r.id);if(d)move+=angDeg(r,d);}score+=move*0.002;
  // regions are places, not points: keep surface regions at least MIN_SEP degrees apart
  const surf=regs.filter(r=>!r.court&&!r.noLand&&!r.underground);let crowd=[];
  for(let i=0;i<surf.length;i++)for(let j=i+1;j<surf.length;j++){const d=angDeg(surf[i],surf[j]);if(d<MIN_SEP){score+=0.5*(1-d/MIN_SEP)+0.25;crowd.push(surf[i].id+'-'+surf[j].id);}}
  return {score,fails,adj,pc,crowd};}
// The search starts from a hand-seeded ring (the rim order laid east and west from the
// Noonlands, latitudes from the held and turning temperature profiles), then anneals.
const SEED_LAYOUT={regions:{prestige:[-45,30],bower:[-4,64],divide:[-30,58],chantry:[-18,84],maw:[8,74],confluence:[-60,72],stillmarsh:[-40,95],mere:[-15,147],
  gallowwood:[2,-82],dim:[30,-62],spire:[45,-40],bastion:[30,-22],assize:[22,-8],veil:[55,-150],wheelhouse:[55,-110],hollows:[75,0],undervault:[12,152]},
  shape:{seas:[{id:'confluence',dLat:-11,dLon:0,rad:7}]}};
function searchPlacement(o){o=o||{};const seed=o.seed||7;let regs=cloneRegions();const start=o.start===undefined?SEED_LAYOUT:o.start;if(start)applyPlacement(regs,start);const shape=o.shape!==undefined?o.shape:(start&&start.shape)||null;
  let cur=scorePlacement(regs,shape,o),best={score:cur.score,regs:cloneRegions(regs),fails:cur.fails,adj:cur.adj};const iters=o.iters||120;const log=[];
  for(let it=0;it<iters;it++){const cand=cloneRegions(regs);const k=Math.floor(uni(seed,1,it,0)*MOVABLE.length);
    // move a failing region more often
    let id=MOVABLE[k];if(cur.fails.length&&uni(seed,1,it,1)<0.7){const f=cur.fails[Math.floor(uni(seed,1,it,2)*cur.fails.length)];if(MOVABLE.includes(f.region))id=f.region;}
    const r=cand.find(x=>x.id===id);const step_=(3+9*uni(seed,1,it,3))*(1-0.6*it/iters);const a=TAU*uni(seed,1,it,4);
    r.lat=clamp(r.lat+step_*Math.sin(a),-80,85);r.lon=((r.lon+step_*Math.cos(a)/Math.max(0.3,Math.cos(r.lat*D2R))+540)%360)-180;
    if(id==='hollows'){r.lat=clamp(r.lat,62,82);}
    const sc=scorePlacement(cand,shape,o);const T=0.3*(1-it/iters)+0.03;
    if(sc.score<cur.score||uni(seed,2,it,0)<Math.exp((cur.score-sc.score)/T)){regs=cand;cur=sc;}
    if(cur.score<best.score)best={score:cur.score,regs:cloneRegions(regs),fails:cur.fails,adj:cur.adj,crowd:cur.crowd};
    log.push({it,id,score:sc.score,cur:cur.score,best:best.score});if(o.onIter)o.onIter(log[log.length-1]);if(best.score<0.2&&o.stopWhenClean)break;}
  const pl={regions:{}};for(const r of best.regs)if(!r.fixed)pl.regions[r.id]=[+r.lat.toFixed(1),+r.lon.toFixed(1)];pl.shape=shape;
  return {placement:pl,best,log};}

// ---------------------------------------------------------------- save state
function saveState(w){const s=w.s,N=w.N;const head=new Float64Array([s.t,s.dyn,s.sky.sunT==null?NaN:s.sky.sunT,s.sky.deathT==null?NaN:s.sky.deathT,w.seed,N,s.steps]);
  const body=new Float32Array(7*N);for(let c=0;c<N;c++){body[c]=s.Tp[c];body[N+c]=s.W[c];body[2*N+c]=s.snow[c];body[3*N+c]=s.ice[c];body[4*N+c]=s.soil[c];body[5*N+c]=s.LH[c];body[6*N+c]=s.Td[c];}
  // with currents: the ocean block (the overturning's adjusted spin rate and a reserved slot, then Psi and the deep layer on ocean cells only)
  let ob=null;if(w.oc){const O=w.ocean,sc=new Float64Array([s.ocW,0]),f=new Float32Array(2*O.no);for(let k=0;k<O.no;k++){f[k]=s.Psi[O.oidx[k]];f[O.no+k]=s.Tod[O.oidx[k]];}
    ob=new Uint8Array(16+f.byteLength);ob.set(new Uint8Array(sc.buffer),0);ob.set(new Uint8Array(f.buffer),16);}
  const buf=new Uint8Array(head.byteLength+body.byteLength+(ob?ob.byteLength:0));buf.set(new Uint8Array(head.buffer),0);buf.set(new Uint8Array(body.buffer),head.byteLength);if(ob)buf.set(ob,head.byteLength+body.byteLength);return buf;}
function loadState(w,buf){const head=new Float64Array(buf.slice(0,56).buffer),N=w.N,body=new Float32Array(buf.slice(56).buffer);const s=w.s;
  s.t=head[0];s.steps=head[6];s.dyn=head[1];s.sky={sunT:isNaN(head[2])?null:head[2],deathT:isNaN(head[3])?null:head[3]};
  for(let c=0;c<N;c++){s.Tp[c]=body[c];s.W[c]=body[N+c];s.snow[c]=body[2*N+c];s.ice[c]=body[3*N+c];s.soil[c]=body[4*N+c];s.LH[c]=body[5*N+c];s.Td[c]=body[6*N+c];}
  if(w.oc){const O=w.ocean,o0=56+28*N,sk=skyAt(s.sky,s.t,w.p);O.day=null;O.accT=0;O.tauAcc.fill(0);O.meInit=false;O.pend=0;O.dpend=0;O.fgOk=false;O.gPok=false;
    if(buf.byteLength>=o0+16+8*O.no){const sc=new Float64Array(buf.slice(o0,o0+16).buffer),f=new Float32Array(buf.slice(o0+16,o0+16+8*O.no).buffer);s.ocW=sc[0];
      s.Psi.fill(0);for(let k=0;k<O.no;k++){s.Psi[O.oidx[k]]=f[k];s.Tod[O.oidx[k]]=f[O.no+k];}s.PsiT.set(s.Psi);s.ocInit=true;}
    else{s.Tod.set(s.Tp);s.Psi.fill(0);s.PsiT.fill(0);s.ocW=sk.omega;s.ocInit=false;}}   // a save from a world without currents
  diagnoseWind(w,skyAt(s.sky,s.t,w.p));}

const api={PARAMS,REGIONS,DAY,YEAR_DAYS,SEASON_DAYS,D2R,R2D,TAU,A_E,
  clamp,dirv,fmix,hashU,uni,gauss,fbm,qsat,cloneRegions,applyPlacement,makeTerrain,makeGrid,findCell,gradient,cgSolve,
  skyAt,nextNoon,seasonAt,dailyMeanQ,createWorld,step,run,regionValues,diagnoseWind,
  DEFAULTS,setupOcean,oceanSolve,oceanStep,currentAt,
  REGIMES,skyForRegime,regimeOf,dynAt,makeStats,accumulate,finishStats,classify,biomeMaps,BIOMES,LIVING,spinUp,spinUpGen,normCdf,
  WX,stormList,fieldAt,regionWetDay,weatherAt,fineAt,IDENTITIES,checkIdentities,adjacency,RIM,MOVABLE,angDeg,
  proxyClimate,scorePlacement,searchPlacement,SEED_LAYOUT,saveState,loadState,pet,ROAD_LAT};
// The searched placement (climate2.test.mjs search, from SEED_LAYOUT, then hand-polished
// with the proxy; see climate-v2-report.md). Not canon: world.md §Layout owns placement.
api.PLACEMENT={regions:{prestige:[-26,30],veil:[55.4,-149.7],bower:[4,60],bastion:[47.6,-19.4],chantry:[10,88],divide:[-20,74],maw:[-6,103],
  dim:[30.9,-55.4],wheelhouse:[59.5,-120.8],assize:[28.5,11.5],gallowwood:[12,-84.4],stillmarsh:[-50,100],confluence:[-30,95],undervault:[18.5,136.5],
  spire:[51.7,-42.9],mere:[-16,150],hollows:[71.2,-27.2]},shape:{seas:[{id:'confluence',dLat:-11,dLon:0,rad:7}]}};
root.TarrockClimate2=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
