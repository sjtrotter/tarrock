// Tarrock climate v4: climate v3 (the closed water cycle) with a dynamical atmosphere as its only
// moving air. Reference implementation for the C# port, not canon: docs/design/world.md wins wherever
// this disagrees with it. Copied from tools/climate-vectors/climate3.js (which stays, unchanged, as the
// fallback). Written to be ported: plain arrays, plain loops, no library, a fixed order of operations.
//
// What v3 had (see climate3.js): a reduced lat-lon finite-volume grid (~3,000 cells), a time-stepped
// energy balance (land skin over a deeper store, sea, sea ice, snow, cloud that shades and warms), one
// water ledger (sea, vapour, cloud, snow, land ice, sea ice, soil, groundwater, rivers, lakes), a fine
// drainage raster, creeping land ice, a reduced two-layer ocean, biomes and the region identities.
//
// What v4 changes (the weather; see climate4-report in the lead's notes and the brief of 2026-12-22):
//  - The air is integrated, not diagnosed. air.mjs (the design consult's core): two wind levels (400 and
//    800 hPa) and one temperature (thickness) field on the sphere, spectral T21 (T31 optional), three-
//    stage Runge-Kutta, Coriolis from the sky's actual sidereal rate (zero while locked; the spin starts
//    as a step), relaxed toward a free-air target fitted to the surface temperature (degrees 1-5, an
//    18 h memory). Travelling highs and lows grow on their own from the temperature contrast.
//    Removed: the diagnosed wind (thermal lows, the imposed ridge, the 25 m/s cap), the seeded storm
//    field and its steering table, the storm-track rain term, and the convergence and ascent terms that
//    were computed from the diagnosed wind.
//  - The water is carried by that air on this model's own cells, by conservative face fluxes: the mean
//    wind from streamfunction differences at the face's ends (every cell closes exactly), the shear with
//    opposite signs above and below, and the vertical exchange from its discrete divergence. Vapour is
//    two stores (W below 600 hPa, Wu above), cloud one (carried at the level mean).
//  - Rain from the model's own physics, driven by real ascent: rising air lifts low vapour into the cold
//    upper layer (the vertical exchange), where it saturates; each layer condenses into cloud (v3's
//    sub-grid rate above RHc, then a saturation adjustment solved together with the warming it causes);
//    the 800 hPa wind over the terrain gives the orographic lift. Cloud rains or snows out and
//    re-evaporates as in v3. A seam, convection(), is left for a convective closure.
//  - Heat both ways (stage c, the default): the latent heat warms the air where the water condenses
//    (its degree-0 part straight back to the surface), the air hands its heat to the surface where it
//    stands warmer than its target (the relaxation, over airTau), and the surface's own horizontal
//    diffusion is cut to a small residual. Stage 'a' (one way) and 'b' are kept behind PARAMS.airStage.
//  - The seed enters only through the air's tiny initial disturbance and the per-deal anomaly.
//
// Time: one game day = 24 game hours = 86400 game seconds (24 real minutes). The air runs in real game
// seconds on an Earth-sized sphere (its clock is not compressed); storage terms are compressed as in v3.
// Water amounts are in mm (kg m-2); ledger sums are mm times unit-sphere area.
(function(root){
'use strict';
// the air: a two-level spherical atmosphere (air.mjs, the design consult's core), loaded once
const AIRLIB=(typeof require!=='undefined')?require(typeof __dirname!=='undefined'?__dirname+'/air.mjs':'./air.mjs'):root.TarrockAir;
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
  CE:1.3e-3,rhoAir:1.2,Umin:7,   // v4: Umin 7 m/s (v3: 4), the surface wind the resolved air lacks (gusts, the boundary layer): see the report
  Wfac:2200,RHc:0.6,tauP:1.0*DAY,kW:8,Hb:1500,RHmax:1.6,
  qFrac:1.0,qFracHeld:1.0,Lv:2.5e6,latentL:4.0e6,latentEvery:4,   // latentL, latentEvery: the v3 latent-heat smear, kept only for stage a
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
  iceDrift:0.02,      // sea ice drifts at 2% of the wind (Nansen), times iceCompress so its latent heat moves in real units
  // ---- v3: clouds (replace v2's fixed albAtm and eps; those two stay above for reference only)
  albClr:0.113,       // clear-sky atmospheric reflection (calibrated: see the report)
  albCld:0.10,        // extra reflection of a full cover of thin cloud
  albDeep:0.25,       // and of deep cloud on top of that (a deep convective deck reflects ~0.5-0.7 in all)
  epsClr:0.643,       // clear-sky effective emissivity, OLR = eps sigma T^4 (calibrated: see the report)
  tAnvil:220,         // a cloud emits from its top: thin low cloud at about the surface temperature, deep cloud at a
                      //   fixed anvil temperature (~220 K, Hartmann & Larson 2002): Ttop = T - depth * max(0, T - tAnvil)
  cDeep:0.6,          // depth = 1 - exp(-Cw/cDeep): how much of the cloud is deep (mm of cloud water)
  cfW:0.2,            // cloud fraction = 1 - exp(-Cw/cfW), Cw in mm
  tauRain:1.5*3600,   // rain-out time of thin cloud water (s); Earth's condensate path / rain rate is ~1-2 h
  cAuto:0.05,         // below about this much cloud water (mm) cloud droplets barely rain (autoconversion threshold)
  cRain:1.0,          // rain-out speeds up as (1 + Cw/cRain): heavy cloud rains out faster (collection)
  tauCev:2*3600,      // cloud evaporates into air drier than RHc over about this time
  // ---- v3: soil, groundwater, rivers, lakes (storage and travel compressed to the 28-day year)
  gwShare:0.35,       // share of soil overflow that sinks to groundwater (the rest runs off at once)
  tauPerc:3*DAY,      // soil wetter than 0.75 of capacity drains to groundwater over this time
  tauGW:4*DAY,        // groundwater feeds its river (baseflow) over this time: the recession after a dry spell
  vRiv:20,            // compressed river travel speed (m/s) at slope sRef: a flood crosses a region (~3 cells) in about a game day
  sRef:2.5e-4,vRivMin:8,vRivMax:30,   // (sRef: a typical cell-to-cell fall of ~100 m over ~400 km on the coarse grid)
  rivFrozen:0.05,     // below freezing a river runs at 5% of its open rate (under ice), fully open above +1 C
  lakeComp:13,        // lake storage compressed like the rest: a depression's volume / 13
  routeRes:0.25,      // the fine drainage raster (degrees): the river network is routed on it, once per terrain
  routeRelief:120,    // sub-grid relief (m, +-) added to land heights for routing only: the procedural terrain is smooth
  routeFreq:60,       //   below ~4 degrees, and real land is not (set 0 for sculpted terrain, which has its own)
  // ---- v3: land ice (compressed: see iceStep)
  firnMax:150,        // snow deeper than this (mm water) turns to glacier ice
  tauFirn:5*DAY,      // over about this time
  iceQ:33,            // creep flux (kg per m of width per s) of ice iceH thick on surface slope iceS
  iceH:500,iceS:1e-3, // (sets the night side's ice to settle over ~tens of game years: see iceStep)
  iceSmin:1e-4,       // a coarse cell hides sub-grid fall lines: the slope the ice feels is never below 1e-4
  iceMelt:7.5/DAY,    // exposed glacier ice melts 1.5x faster than snow per degree (lower albedo, denser)
  iceAlbW:50,         // land-ice cover = 1 - exp(-ice/iceAlbW)
  albLandIce:0.50,
  iceEvery:24,        // the ice creeps once a game day (24 hourly steps) over the time since it last moved
  // ---- v4: the air (air.mjs) and its coupling
  airT:21,            // spectral truncation of the air: 21 (64 x 32 Gaussian grid) or 31 (96 x 48)
  airDt:1800,         // dynamics step (s): two three-stage Runge-Kutta steps per game hour (use 900 at T31)
  airSub:3,           // tracer substeps per dynamics step (600 s): the outgoing-fraction check stays far below 1 (see airTransport)
  airC:38,            // internal gravity-wave speed (m/s), the static stability
  airTau:10,          // relaxation of the air's temperature toward its free-air target (days)
  airDragL:1.5,airDragU:40,   // linear drag on the 800 and 400 hPa winds (days)
  airCut:0.2,         // scale-selective damping: the top degree decays in this many days
  airGain:1,          // the free-air target's contrast per unit of surface contrast
  airMemory:18,
  airTargetDeg:5,     // the target's highest spherical degree (the brief: degrees 1-5; > 5 is a sensitivity test)       // the target's exponential memory (game hours)
  airStage:'c',       // the coupling: 'a' one way; 'b' + latent heat into the air and the air's heat back to the surface; 'c' + the surface diffusion cut to D_res
  airM:80000/9.81,    // mass of the air column the core represents (kg/m2, 200-1000 hPa): 1 mm condensed warms it 0.305 K
  satLow:0.85,        // the lower layer's (1000-600 hPa) share of the column's saturation vapour (a ~2.2 km vapour scale height)
  windSea:0.7,windLand:0.5,   // surface wind / 800 hPa wind: the drag reduction over open sea and over land
  RHcLow:0.8,         // the lower layer's critical humidity for sub-grid condensation (v3's RHc, 0.6, was for the whole column; 0.8 is the usual low-cloud value)
  D_resHeld:1.5,      // stage c: the residual diffusion while the world is held, scaled to D_res with the spin as v3's D_slow (3.6) to D_fast (0.25): the
                      //   resolved air alone leaves the twilight ring frozen under the held sun (see the report); null: D_res in every regime
  D_res:0.1,          // stage c: the surface's remaining horizontal heat diffusion (W/m2/K on the unit sphere): unresolved mixing (see the report)
  airBlock:false,     // terrain blocking of the lower layer's vapour flux (see setupAir); the hybrid preset sets it
  seedNoise:1,
  // ---- v4: convection (the relaxed convective adjustment in convection(); convOn false: stage c as first built)
  convOn:true,
  convTau:2,          // relaxation time of the convecting column (h)
  convRH:0.75,        // the reference profile's relative humidity (each layer)
  convCIN:1,          // inhibition threshold on the parcel excess (K)
  convQs:2,           // surface-air humidity / the lower layer's mean (the same 2.2 km vapour scale height as satLow)
  convReevap:0.5,     // share of falling rain that re-evaporates into fully dry lower air (scaled by its dryness)
  convTauB:6,         // recovery of the lower layer's departure s.bl (h)        // scales the air's initial disturbance (the consult's 0.002 K per coefficient, degrees <= 16)
  // ---- v3: local winds and the weather label
  katV:6,             // katabatic (cold-air drainage) speed scale, m/s, on a 1% slope fully chilled
  wx:{wet:1.0,heavy:12,thunderP:12,thunderT:16,thunderCw:0.25,blizzSnow:3,blizzWind:9,fogRH:0.9,fogWind:3,cloudy:0.5}
};
// Named presets: params.preset applies these over PARAMS, under the caller's own params. The default stays stage c.
// 'hybrid': the surface keeps v3's own heat transport (its latent-heat smear and spin-scaled diffusion: stage a) and
// the air only listens to it, while the air's wind carries the water and makes the weather; with convection, and the
// lower layer's vapour blocked by high ground.
const PRESETS={hybrid:{airStage:'a',convOn:true,airBlock:true}};
const DEFAULTS={currents:true};   // createWorld's default for opts.currents (v3: on; v2 had it off)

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

// ---------------------------------------------------------------- the sun, through one object
// Every use of the sun in the model goes through w.sun.at(sky, t, p), which returns skyAt's
// answer: {sun:[x,y,z] (unit vector, ground frame), decl, omega (spin rate, 1/s), spinOn,
// yearOn, dynTarget, ...}. The default is skyAt itself; a port passes the game's own sky query
// (opts.sun) and the model never calls skyAt directly.
const SUN_DEFAULT={at:function(sky,t,p){return skyAt(sky,t,p);}};

// ---------------------------------------------------------------- the terrain, through one sampler
// opts.terrain(x,y,z) gives the height in metres at a unit direction (sea where negative), or
// v2's {land, elev, inland} object (makeTerrain, the default). A height-only sampler has no
// 'inland' (signed angular distance to the coast): fineAt then finds the coast by a ring search.
function terrainSampler(fn){return function(x,y,z){const t=fn(x,y,z);if(typeof t==='number')return t>=0?{land:1,elev:t,inland:NaN}:{land:0,elev:0,inland:NaN};return t;};}

// ---------------------------------------------------------------- the world
// opts: {cells, M, regions, shape, seed, params, samplesPerCell, currents, terrain, sun}
function createWorld(opts){
  opts=opts||{};const pr=opts.params&&opts.params.preset;if(pr&&!PRESETS[pr])throw new Error('unknown preset '+pr);const p=Object.assign({},PARAMS,pr?PRESETS[pr]:{},opts.params||{});
  const M=opts.M||cellsForTarget(opts.cells||3000);const G=makeGrid(M);const N=G.N;
  const pl=opts.placement!==undefined?opts.placement:api.PLACEMENT;
  const regs=opts.regions?cloneRegions(opts.regions):applyPlacement(cloneRegions(),pl);
  const terr=terrainSampler(opts.terrain||makeTerrain(regs,opts.shape!==undefined?opts.shape:(pl||{}).shape));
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
  const w={terrKey:JSON.stringify([regs.map(r=>[r.id,r.lat,r.lon]),opts.shape!==undefined?opts.shape:(pl||{}).shape]),G,N,p,regs,terr,opts,samples:{x:sx,z:sz,land:sl,cell:sc,w:sw,n:S},fL,zL,zc,gz,seed:(opts.seed>>>0)||1,sun:opts.sun||SUN_DEFAULT};
  w.Fa=dealAnomaly(w,w.seed);
  // region weights: land samples inside each region's disk (all samples if none are land)
  w.regionW=regs.map(r=>{const v=dirv(r.lat*D2R,r.lon*D2R),cr=Math.cos(p.regionRadius);const idx=[],idxAll=[];
    for(let i=0;i<S;i++){const d=sx[3*i]*v[0]+sx[3*i+1]*v[1]+sx[3*i+2]*v[2];if(d>cr){idxAll.push(i);if(sl[i])idx.push(i);}}
    return {id:r.id,idx:Int32Array.from(idx.length>=Math.max(3,idxAll.length*0.15)?idx:idxAll),landFrac:idxAll.length?idx.length/idxAll.length:0,center:findCell(G,r.lat*D2R,r.lon*D2R)};});
  // working arrays
  const F=()=>new Float64Array(N);
  w.work={r:F(),z:F(),p:F(),q:F(),pre:F()};
  w.tmp={diag:F(),rhs:F(),Q:F(),C:F(),E:F(),EL:F(),P:F(),phi:F(),g3:new Float64Array(3*N),gTp:new Float64Array(3*N),div:F(),vn:new Float64Array(G.E),alb:F(),abs:F(),
    cf:F(),sf:F(),cnd:F(),cev:F(),prA:F(),eoA:F(),elA:F(),lkA:F(),lkF:F(),rOut:F(),iOut:F(),Qr:F(),cndL:F(),cndU:F(),QL:F(),FA:F(),rev:F(),prC:F(),cvx:F(),cvE:F()};
  w.s={t:0,Tp:F(),Td:F(),W:F(),Wu:F(),bl:F(),snow:F(),ice:F(),soil:F(),LH:F(),U:new Float64Array(3*N),dyn:0,sky:{sunT:null,deathT:null},Pacc:F(),steps:0,
    Cw:F(),lice:F(),gw:F(),riv:F(),lake:null,sea:0,total:0,iceClock:0};
  w.diag={cgIters:0,clampW:0,clampWv:0,clampC:0,clampCv:0,airMaxOut:0,airLimited:0};
  w.ebud=makeEnergyBudget(N);
  w.oc=opts.currents!==undefined?!!opts.currents:!!DEFAULTS.currents;
  setupHydro(w);
  w.s.lake=new Float64Array(w.hydro.nLake);
  w.bud=makeBudget(w);
  initState(w);
  setupAir(w);
  if(w.oc)setupOcean(w);
  w.prev={t:w.s.t,Tp:Float64Array.from(w.s.Tp),U:Float64Array.from(w.s.U),W:Float64Array.from(w.s.W),Wu:Float64Array.from(w.s.Wu),Cw:Float64Array.from(w.s.Cw),P:F(),Qr:F()};
  w.s.total=ledger(w).total;
  return w;
}

function dealAnomaly(w,seed){const {G,N,p}=w;const F=new Float64Array(N);const K=7;
  for(let k=0;k<K;k++){const la=Math.asin(2*uni(seed,101,k,0)-1),lo=TAU*uni(seed,101,k,1),g=gauss(seed,101,k,2),v=dirv(la,lo),s=0.6+0.5*uni(seed,101,k,3);
    for(let c=0;c<N;c++){const d=Math.acos(clamp(G.X[3*c]*v[0]+G.X[3*c+1]*v[1]+G.X[3*c+2]*v[2],-1,1))/s;F[c]+=g*Math.exp(-d*d);}}
  let m=0,a=0;for(let c=0;c<N;c++){m+=F[c]*G.area[c];a+=G.area[c];}m/=a;let v2=0;for(let c=0;c<N;c++){F[c]-=m;v2+=F[c]*F[c]*G.area[c];}
  const rms=Math.sqrt(v2/a)||1;for(let c=0;c<N;c++)F[c]*=p.anomAmp/rms;return F;}

function initState(w){const {G,N,p,s}=w;const sk=w.sun.at(s.sky,s.t,p);
  for(let c=0;c<N;c++){const mu=G.X[3*c]*sk.sun[0]+G.X[3*c+1]*sk.sun[1]+G.X[3*c+2]*sk.sun[2];
    s.Tp[c]=clamp(-25+75*Math.max(0,mu)+15*Math.max(0,mu+0.3),-35,50);s.Td[c]=s.Tp[c];s.W[c]=10*p.satLow;s.Wu[c]=10*(1-p.satLow);s.soil[c]=p.soilCap*0.5;s.snow[c]=0;s.ice[c]=0;
    s.Cw[c]=0;s.lice[c]=0;s.gw[c]=0;s.riv[c]=0;}
  s.lake.fill(0);s.sea=0;s.iceClock=0;}

// ---------------------------------------------------------------- the air (v4)
// The atmosphere in motion is air.mjs's two-level spherical core: winds at 400 and 800 hPa (V their
// mean, B their half difference), one thickness temperature, spectral T21 (or T31), relaxed toward a
// free-air target fitted to this model's surface temperature. Nothing here diagnoses a wind.
// The cells see the air through point evaluations of the spectral state (sampler tables built once):
// winds, the air's temperature departure and its divergence at cell centres, the streamfunctions of V
// and B at the face end-points (vertices), and B's velocity potential at cell centres.

// The face end-points of the reduced grid, in makeGrid's edge order: E-W faces (south end, north end),
// then N-S faces (east end, west end), so that psi(vs) - psi(ve) is the flux from ea to eb of a flow
// with streamfunction psi (u = -dpsi/dy, v = dpsi/dx). One vertex per pole. Shared with the ocean's gyres.
function gridVertices(G){if(G.vert)return G.vert;const M=G.M,bands=G.bands;
  const vkey=(i,l)=>{if(i===0||i===M)return i*1e7;let q=((l%TAU)+TAU)%TAU;if(q>TAU-1e-7)q=0;return i*1e7+Math.round(q*1e6);};
  const vmap=new Map(),vcell=[],vBand=[],vLon=[];
  const vid=(i,l)=>{const k=vkey(i,l);let v=vmap.get(k);if(v===undefined){v=vcell.length;vmap.set(k,v);vcell.push([]);vBand.push(i);let q=((l%TAU)+TAU)%TAU;if(q>TAU-1e-7||i===0||i===M)q=0;vLon.push(q);}return v;};
  const vs=new Int32Array(G.E),ve=new Int32Array(G.E);let e=0;
  bands.forEach((b,i)=>{const dl=TAU/b.n;for(let j=0;j<b.n;j++){const lf=(j+1)*dl;vs[e]=vid(i,lf);ve[e]=vid(i+1,lf);e++;}});
  for(let i=0;i<M-1;i++){const lo=bands[i],up=bands[i+1],na=lo.n,nb=up.n;let ia=0,ib=0,x=0;
    while(ia<na&&ib<nb){const ea_=(ia+1)*TAU/na,eb_=(ib+1)*TAU/nb,en_=Math.min(ea_,eb_),ov=en_-x;
      if(ov>1e-12){vs[e]=vid(i+1,en_);ve[e]=vid(i+1,x);e++;}
      x=en_;if(ea_-en_<1e-12)ia++;if(eb_-en_<1e-12)ib++;}}
  if(e!==G.E)throw new Error('vertex rebuild: '+e+' faces vs '+G.E);
  for(let f=0;f<G.E;f++){for(const v of [vs[f],ve[f]]){const L=vcell[v];if(L.indexOf(G.ea[f])<0)L.push(G.ea[f]);if(L.indexOf(G.eb[f])<0)L.push(G.eb[f]);}}
  G.vert={vs,ve,V:vcell.length,vcell,vBand:Int32Array.from(vBand),vLon:Float64Array.from(vLon)};return G.vert;}

// Build the air's tables (read-only, shared by clones: w.airK), its state (s.air: the core's spectral
// fields; s.tgt: the filtered target, K) and the per-cell fields read by the physics (w.air, derived).
// The air starts at rest at its target, plus the core's tiny seeded disturbance (the seed's only way in
// besides the per-deal anomaly).
function setupAir(w){const {G,N,p,s}=w;const K=AIRLIB.core(p.airT),M=G.M;
  if(Math.abs(3600/p.airDt-Math.round(3600/p.airDt))>1e-9)throw new Error('airDt must divide the game hour');
  const smC=K.sampler(Float64Array.from(G.bands.map(b=>b.pc)),Int32Array.from(G.band),Float64Array.from(G.lon));
  const V=gridVertices(G),edge=new Float64Array(M+1);for(let i=0;i<=M;i++)edge[i]=i===0?-Math.PI/2:(i===M?Math.PI/2:-Math.PI/2+i*G.dphi);
  const smV=K.sampler(edge,V.vBand,V.vLon);
  const gd=new Float64Array(3*N);for(let c=0;c<N;c++){gd[c]=G.lat[c];gd[N+c]=G.lon[c];gd[2*N+c]=G.area[c];}
  // terrain blocking (PARAMS.airBlock): the share of the lower layer (1000-600 hPa) above a cell's mean ground,
  // (p_s - 600)/400 with p_s = 1000 exp(-z/8 km), at least 0.1; a face passes lower-layer vapour in proportion to the
  // smaller of its two cells' shares, and the vertical exchange within a cell in proportion to its own (the 800 hPa
  // level is under the summit of a 3.9 km mountain)
  const open=new Float64Array(N),blk=new Float64Array(G.E);for(let c=0;c<N;c++)open[c]=clamp((1000*Math.exp(-w.zc[c]/8000)-600)/400,0.1,1);
  for(let f=0;f<G.E;f++)blk[f]=p.airBlock?Math.min(open[G.ea[f]],open[G.eb[f]]):1;
  if(!p.airBlock)open.fill(1);const gW=p.airBlock?{N,E:G.E,ea:G.ea,eb:G.eb,ew:Float64Array.from(G.ew,(x,f)=>x*blk[f])}:G;   // the lower layer's eddy diffusion, blocked alike
  w.airK={K,smC,smV,vs:V.vs,ve:V.ve,fit:K.buildTargetFit(gd),blk,open,gW};
  const F=()=>new Float64Array(N),E=G.E;
  w.air={w4:new Float64Array(4*N),L:new Float64Array(3*N),Uup:new Float64Array(3*N),dev:F(),div:F(),tq:new Float64Array(2*K.S),raw:new Float64Array(2*K.S),spec:new Float64Array(2*K.S),
    psiV:new Float64Array(V.V),psiB:new Float64Array(V.V),chiB:F(),fm:new Float64Array(E),fs:new Float64Array(E),sh:F(),ol:F(),ou:F(),oc:F(),dl:F(),du:F(),dc:F(),dT:F()};
  s.tgt=new Float64Array(2*K.S);K.projectTarget(w.airK.fit,s.Tp,s.tgt);
  s.air=K.create({physics:'dry',seed:hashU(w.seed,97,0,0),noise:p.seedNoise,c:p.airC,relax:p.airTau,drag:p.airDragL,upperDrag:p.airDragU,cut:p.airCut,gain:p.airGain,
    forcing:{target0:s.tgt,omega:w.sun.at(s.sky,s.t,p).omega}});
  airFields(w);}

// The air at the cells, from its spectral state: the 800 hPa wind L and the 400 hPa wind (3D, m/s), the
// surface wind s.U (L reduced by the surface's drag: windSea over open sea, windLand over land), the
// air's temperature departure from its target dev (K; positive: the air stands warmer than the surface
// below would make it) and the midlevel divergence div (1/s; positive: ascent, lower convergence).
function airFields(w){const {G,N,p,s,fL}=w,AK=w.airK,K=AK.K,AF=w.air,a=s.air;
  K.evalWind(a.modes,AK.smC,AF.w4);
  const g=a.gain*K.THERM/a.c;for(let i=0;i<2*K.S;i++)AF.tq[i]=s.tgt[i]*g;
  K.evalScalar(a.modes,AK.smC,6,false,AF.dev,AF.tq);K.evalScalar(a.modes,AK.smC,4,false,AF.div);
  const kT=a.c/K.THERM,L=AF.L,Uu=AF.Uup,U=s.U,w4=AF.w4;
  for(let c=0;c<N;c++){const l=G.lon[c],la=G.lat[c],sl=Math.sin(l),cl=Math.cos(l),sp=Math.sin(la),cp=Math.cos(la);
    const ve=w4[4*c],vn=w4[4*c+1],be=w4[4*c+2],bn=w4[4*c+3],le=ve-be,ln=vn-bn,ue=ve+be,un=vn+bn;
    L[3*c]=le*cl-ln*sp*sl;L[3*c+1]=ln*cp;L[3*c+2]=-le*sl-ln*sp*cl;
    Uu[3*c]=ue*cl-un*sp*sl;Uu[3*c+1]=un*cp;Uu[3*c+2]=-ue*sl-un*sp*cl;
    const r=p.windSea+(p.windLand-p.windSea)*fL[c];U[3*c]=r*L[3*c];U[3*c+1]=r*L[3*c+1];U[3*c+2]=r*L[3*c+2];
    AF.dev[c]*=kT;AF.div[c]/=A_E;}}

// Face fluxes (m2/s, from ea to eb) of the air's two levels, on this model's cells. The mean wind V is
// non-divergent: its flux is the difference of its streamfunction at the face's two ends, so every
// cell's mean fluxes close exactly. The shear B: the same for its rotational part, plus its divergent
// part from its velocity potential across the face. Below, V - B; above, V + B; sh is each cell's net
// shear outflow: the lower air converging there (sh > 0) rises into the upper layer.
function airFluxes(w){const {G,s}=w,AK=w.airK,K=AK.K,AF=w.air;const {E,ea,eb,ew}=G,vs=AK.vs,ve=AK.ve;
  K.evalScalar(s.air.modes,AK.smV,0,true,AF.psiV);K.evalScalar(s.air.modes,AK.smV,2,true,AF.psiB);K.evalScalar(s.air.modes,AK.smC,4,true,AF.chiB);
  const pv=AF.psiV,pb=AF.psiB,cb=AF.chiB,fm=AF.fm,fs=AF.fs,sh=AF.sh;sh.fill(0);
  for(let f=0;f<E;f++){const a=ea[f],b=eb[f];fm[f]=A_E*(pv[vs[f]]-pv[ve[f]]);const x=A_E*((pb[vs[f]]-pb[ve[f]])+ew[f]*(cb[b]-cb[a]));fs[f]=x;sh[a]+=x;sh[b]-=x;}}

// Carry the water over one dynamics step (dt s) in the winds the air has at its end, in airSub fixed
// substeps: first-order upwind face transfers, each amount taken from one cell and given to the other
// (lower vapour W by V - B, upper vapour Wu by V + B, cloud Cw by V), then the vertical exchange inside
// each cell (the donor layer's vapour, in the amount of air that crossed). A cell's summed outgoing
// fraction (faces plus the vertical) is checked every time: above 1 the donor's transfers are scaled
// down (counted in w.diag.airLimited; with airSub 3 at T21 it never fires, see the report).
function airTransport(w,dt){const {G,N,p,s}=w,AF=w.air,{E,ea,eb,area}=G,n=p.airSub,h=dt/n,A2=A_E*A_E;
  airFluxes(w);
  const fm=AF.fm,fs=AF.fs,sh=AF.sh,ol=AF.ol,ou=AF.ou,oc=AF.oc;ol.fill(0);ou.fill(0);oc.fill(0);
  const blk=w.airK.blk;for(let f=0;f<E;f++){const lo=(fm[f]-fs[f])*blk[f],hi=fm[f]+fs[f],m=fm[f];ol[lo>=0?ea[f]:eb[f]]+=Math.abs(lo);ou[hi>=0?ea[f]:eb[f]]+=Math.abs(hi);oc[m>=0?ea[f]:eb[f]]+=Math.abs(m);}
  const opn=w.airK.open;for(let c=0;c<N;c++){ol[c]+=Math.max(0,sh[c])*opn[c];ou[c]+=Math.max(0,-sh[c])*opn[c];const ar=area[c]*A2;
    const mx=Math.max(ol[c],ou[c],oc[c])*h/ar;if(mx>w.diag.airMaxOut)w.diag.airMaxOut=mx;if(mx>1)w.diag.airLimited++;
    ol[c]=ol[c]*h>ar?ar/(ol[c]*h):1;ou[c]=ou[c]*h>ar?ar/(ou[c]*h):1;oc[c]=oc[c]*h>ar?ar/(oc[c]*h):1;}
  const W=s.W,Wu=s.Wu,Cw=s.Cw,dl=AF.dl,du=AF.du,dc=AF.dc;
  for(let k=0;k<n;k++){dl.fill(0);du.fill(0);dc.fill(0);
    for(let f=0;f<E;f++){const a=ea[f],b=eb[f],lo=(fm[f]-fs[f])*blk[f],hi=fm[f]+fs[f],m=fm[f];
      const dL=lo>=0?a:b,dU=hi>=0?a:b,dC=m>=0?a:b;
      const xl=lo*h*W[dL]*ol[dL],xu=hi*h*Wu[dU]*ou[dU],xc=m*h*Cw[dC]*oc[dC];
      dl[a]-=xl;dl[b]+=xl;du[a]-=xu;du[b]+=xu;dc[a]-=xc;dc[b]+=xc;}
    for(let c=0;c<N;c++){const ar=area[c]*A2,x=sh[c]*opn[c];const up=x*h*(x>=0?W[c]*ol[c]:Wu[c]*ou[c]);
      W[c]+=(dl[c]-up)/ar;Wu[c]+=(du[c]+up)/ar;Cw[c]+=dc[c]/ar;}}}

// The free-air target follows the surface: the area-weighted least-squares fit of degrees 1..5 to the
// surface temperature (Tp is already reduced to sea level with the standard lapse, so a mountain is not
// a deep thermal low), with an airMemory-hour exponential memory (the filter state is s.tgt, saved).
function airTarget(w,dt){const AK=w.airK,s=w.s,raw=w.air.raw,L=w.p.airTargetDeg;if(L>5){airTargetFine(w,raw,L);}else AK.K.projectTarget(AK.fit,s.Tp,raw);const k=Math.exp(-dt/3600/w.p.airMemory);for(let i=0;i<raw.length;i++)s.tgt[i]=k*s.tgt[i]+(1-k)*raw[i];}
// a finer target (PARAMS.airTargetDeg > 5, a sensitivity test against the brief's degrees 1-5): the quadrature
// projection of Tp onto degrees 1..L on this model's cells (the least-squares fit is built for degree 5 only)
function airTargetFine(w,raw,L){const AK=w.airK,K=AK.K;K.projectCells(AK.smC,w.G.area,w.s.Tp,raw);for(let m=0;m<=K.T;m++)for(let l=Math.max(1,m);l<=K.T;l++)if(l>L){const k=K.mode(l,m);raw[2*k]=0;raw[2*k+1]=0;}}
// Warm the air by a column temperature increment given on the cells (K): its degrees 1..T go into the
// air's thickness (the degree-0 part, the area mean, is the caller's: it is handed to the surface).
function airHeat(w,dT){const AK=w.airK;AK.K.projectCells(AK.smC,w.G.area,dT,w.air.spec);AK.K.addThickness(w.s.air,w.air.spec);}

// Saturation adjustment of the two vapour layers, solved together with the warming it causes:
// x_k = max(0, R_k - s_k Q(T + kap X)), X = x_l + x_u, where Q(T) = Wfac qsat(T) is the column's saturation
// vapour, s_k the layer's share of it (satLow below) and kap the column's warming per mm condensed (0 in
// stage a, where the latent heat is not the air's). Bounded Newton on X in [0, R_l + R_u], a fixed six
// iterations (deterministic); the condensation can never exceed the vapour there is.
function satAdjust(p,T,Rl,Ru,kap,out,offU){const sl=p.satLow,su=1-p.satLow,o=offU||0;out.l=0;out.u=0;
  const Q=t=>p.Wfac*qsat(t),dQ=(t,q)=>q*17.67*243.5/((t+243.5)*(t+243.5));   // offU: the upper layer's saturation at T + offU (airBlock)
  if(!(Rl>sl*Q(T))&&!(Ru>su*Q(T+o)))return out;
  const hi=Math.max(0,Rl)+Math.max(0,Ru);let X=0;
  for(let it=0;it<6;it++){const Tx=T+kap*X,q=Q(Tx),qu=o?Q(Tx+o):q;let f=-X,df=-1;
    if(Rl>sl*q){f+=Rl-sl*q;df-=sl*dQ(Tx,q)*kap;}if(Ru>su*qu){f+=Ru-su*qu;df-=su*dQ(Tx+o,qu)*kap;}X=clamp(X-f/df,0,hi);}
  const q=Q(T+kap*X),qu=o?Q(T+kap*X+o):q;out.l=Math.max(0,Rl-sl*q);out.u=Math.max(0,Ru-su*qu);return out;}

// Convection: a relaxed convective adjustment of the Betts-Miller kind, simplified as Frierson (2007) does for
// intermediate models and reduced to the two layers. The seam's contract: convection(w, c, dt, col) is called once
// per cell and step before the large-scale condensation, with the column {T: the air's column temperature, Tsfc: the
// surface air, W, Wu: the layers' vapour, Cw, dev: the air's departure from its target, Q: the column's saturation
// vapour}; it returns null (no convection: stage c as first built, PARAMS.convOn false) or {lift: vapour moved from
// the lower layer to the upper (mm, negative downward), cl, cu: vapour condensed into the cloud store from each
// layer (mm), heat: a column warming (K) beyond the latent heat (0 here)}. The step books every millimetre through
// the stores and the latent heat of cl + cu into the air (as all condensation is), so water and enthalpy close.
//  - Trigger: a surface parcel (the surface air, cooled by the lower layer's departure s.bl, with convQs times the
//    lower layer's mean humidity) against the upper layer's saturation moist static energy (the column on the standard
//    lapse, warmed by s.bl's compensating departure above). In K: E = -dev + 2 bl - convDry + K610 (convQs W - Wu*),
//    convDry = (g/cp - lapse) x 7.2 km (the dry stability to 400 hPa, 23.5 K), K610 = Lv / (cp 400 hPa/g) = 0.611 K/mm,
//    Wu* the upper layer's saturation vapour. Convection where E > convCIN.
//  - Deep (the Betts-Miller temperature branch): the column relaxes over convTau toward neutrality (E = convCIN). The
//    condensation that does it, x, is drawn from the lower layer: x = f (E - convCIN) / (dE/dx), where dE/dx counts the
//    parcel's drying (convQs K610 per mm), the heat released aloft (the upper layer warms by K610 x against the lower:
//    the departure s.bl falls by half of it, the column's mean warming comes through the air) and the upper layer's
//    saturation rising with its temperature; f = 1 - exp(-dt / convTau). The upper layer is moistened from the lower
//    toward convRH of its saturation (detrainment). No more is condensed than the lower layer holds.
//  - s.bl recovers toward 0 over convTauB (surface fluxes and mixing); falling rain re-evaporating into dry lower air
//    cools it (see step). No timers, no random draws.
const K610=2.5e6/1004*9.81/40000;
function convection(w,c,dt,col){const p=w.p;if(!p.convOn)return null;
  const sL=p.satLow*col.Q,sU=(1-p.satLow)*(col.Qu??col.Q),bl=w.s.bl[c],dry=(9.81/1004-p.lapse)*7200;
  const E=-col.dev+2*bl-dry+K610*(p.convQs*col.W-sU),o=w.convOut||(w.convOut={lift:0,cl:0,cu:0,heat:0,E:0,x:0});o.lift=0;o.cl=0;o.cu=0;o.E=E;o.x=0;
  if(!(E>p.convCIN))return o;
  const f=1-Math.exp(-dt/(p.convTau*3600)),Tu=col.T+(col.offU||0)-p.lapse*7200,au=17.67*243.5/((Tu+243.5)*(Tu+243.5));
  const dEdx=K610*(p.convQs+1.5+1.5*K610*sU*au);
  const x=Math.min(f*(E-p.convCIN)/dEdx,col.W);o.cl=x;o.x=x;
  o.lift=Math.min(f*Math.max(0,p.convRH*sU-col.Wu),col.W-x);
  w.s.bl[c]-=K610/2*x;
  return o;}

// Energy audit (stages b and c): global-mean W/m2 times seconds, since the last reset. latent: latent heat
// released into the air (condensation less cloud evaporation, plus freezing); toSfc0: its degree-0 part,
// handed straight to the surface; ret / take: what the air's relaxation gives the surface / takes from it;
// evap: the surface's evaporative cooling; smear: stage a's smeared latent heat; diffusion is the surface's
// own horizontal diffusion (always zero in the global mean). cR, cDiff, cLat: per-cell time sums (W/m2 s)
// of the air's net heat to the surface, the surface diffusion's convergence and the latent heating.
function makeEnergyBudget(N){const F=()=>N?new Float64Array(N):null;return {time:0,latent:0,toSfc0:0,ret:0,take:0,evap:0,smear:0,cR:F(),cDiff:F(),cLat:F()};}
function resetEnergyBudget(w){const b=w.ebud;for(const k of Object.keys(b)){if(typeof b[k]==='number')b[k]=0;else if(b[k])b[k].fill(0);}}
// diagnostics of the air itself (air.mjs: eddy wind 30-60 deg, the poleward heat proxy, peak wind, the share
// of kinetic energy in the top fifth of degrees, the divergence rms)
function airDiag(w){return w.airK.K.diagnostics(w.s.air);}
// the air at a place: 800 and 400 hPa winds (east, north; m/s), the surface wind, the air's departure from
// its target (K) and the midlevel divergence (1/s), blended between cells like the rest of weatherAt
function airAt(w,lat,lon){const iw=interpCells(w.G,lat,lon),AF=w.air,U=w.s.U;let L=[0,0,0],H=[0,0,0],S=[0,0,0],dv=0,dz=0;
  for(let q=0;q<4;q++){const c=iw.c[q],g=iw.w[q];for(let k=0;k<3;k++){L[k]+=g*AF.L[3*c+k];H[k]+=g*AF.Uup[3*c+k];S[k]+=g*U[3*c+k];}dv+=g*AF.dev[c];dz+=g*AF.div[c];}
  const ex=[Math.cos(lon),0,-Math.sin(lon)],no=[-Math.sin(lat)*Math.sin(lon),Math.cos(lat),-Math.sin(lat)*Math.cos(lon)],en=v=>[v[0]*ex[0]+v[2]*ex[2],v[0]*no[0]+v[1]*no[1]+v[2]*no[2]];
  return {wind800:en(L),wind400:en(H),surface:en(S),dev:dv,div:dz};}

function rivOpen(p,T){return p.rivFrozen+(1-p.rivFrozen)*clamp((T+1)/2,0,1);}   // a river's (and soil's, and a lake's) open fraction: ice-bound below -1 C

// one fixed step of dt game seconds (whole game hours; default one). Order: the surface and the water's
// column physics over the step (reading the air as it stood at the step's start), the rivers and the ice;
// then the air: its target follows the new surface, the step's latent heat warms it (stages b, c), and
// it runs dt/airDt dynamics steps, each followed by the water's transport in its new wind.
function step(w,dt){dt=dt||3600;const {G,N,p,s,tmp,fL,zL,zc,gz,Fa}=w;const HY=w.hydro,B=w.bud,area=G.area,AF=w.air,EB=w.ebud;
  if(!(dt>=3600)||Math.abs(dt/3600-Math.round(dt/3600))>1e-9)throw new Error('climate4 steps whole game hours (the air runs hour by hour)');
  const stage=p.airStage,coupled=stage!=='a';
  const sk=w.sun.at(s.sky,s.t+dt/DAY/2,p);
  s.dyn+=(sk.dynTarget-s.dyn)*(1-Math.exp(-dt/p.tauDyn));
  // the surface's horizontal heat diffusion: v3's spin-scaled diffusivity in stages a and b; in stage c only
  // the residual the resolved air does not carry
  const D=stage==='c'?(p.D_resHeld!=null?p.D_resHeld*Math.pow(p.D_res/p.D_resHeld,s.dyn):p.D_res):p.D_slow*Math.pow(p.D_fast/p.D_slow,s.dyn);
  const X=G.X,Tp=s.Tp,W=s.W,Wu=s.Wu,Cw=s.Cw,U=s.U,L8=AF.L,useMean=w.opts.dailyMean&&sk.spinOn;
  const {diag,rhs,Q,C,E,EL,P}=tmp;const cfA=tmp.cf,sfA=tmp.sf,cnd=tmp.cnd,cev=tmp.cev,prA=tmp.prA,eoA=tmp.eoA,elA=tmp.elA,lkA=tmp.lkA,lkF=tmp.lkF,cndL=tmp.cndL,cndU=tmp.cndU;
  const LI=p.rhoIce*p.Lf/p.iceCompress,cpM=1004*p.airM,kap=coupled?p.Lv/cpM:0,adj={l:0,u:0},conv=w.convection||convection;
  savePrev(w);
  const si0=seaIceTotal(w);
  lakePrep(w,dt);
  let eSea=0,pSea=0;
  for(let c=0;c<N;c++){
    const fl=fL[c],fo=1-fl;
    let q;if(useMean)q=dailyMeanQ(G.lat[c],sk.decl,p.S0);else{const mu=X[3*c]*sk.sun[0]+X[3*c+1]*sk.sun[1]+X[3*c+2]*sk.sun[2];q=mu>0?p.S0*mu:0;}Q[c]=q;
    const ai=Math.min(1,s.ice[c]/p.h0),snowF=1-Math.exp(-s.snow[c]/10),iceF=1-Math.exp(-s.lice[c]/p.iceAlbW);
    let aL=p.albWet+(p.albDry-p.albWet)*(1-s.soil[c]/p.soilCap);aL+=(p.albLandIce-aL)*iceF;aL+=(p.albSnow-aL)*snowF;
    const aO=p.albOcean+(p.albIce-p.albOcean)*ai,alb=fl*aL+fo*aO;tmp.alb[c]=alb;
    // cloud: its fraction from its water; it reflects sunlight and holds warmth in
    const Cw0=Cw[c],cf=1-Math.exp(-Cw0/p.cfW);cfA[c]=cf;
    const dz=1-Math.exp(-Cw0/p.cDeep),absb=q*(1-(p.albClr+cf*(p.albCld+p.albDeep*dz)))*(1-alb);tmp.abs[c]=absb;
    const Cc=fl*p.C_skin+fo*((1-ai)*p.C_ocean+ai*p.C_ice);C[c]=Cc;
    // the column: surface air at the cell-mean height, plus (stages b, c) the air's own departure from the
    // temperature the surface below implies; the column's saturation vapour split between the two layers
    const T=Tp[c],TL=T-p.lapse*zL[c],Tcol=T-p.lapse*zc[c],Ta=Tcol+(coupled?AF.dev[c]:0);
    let Wl=W[c],Wh=Wu[c];
    // with airBlock the upper layer's saturation is the free air's (the column temperature without the cell's height:
    // a mountain does not chill the air at 400 hPa); otherwise both layers share the column temperature as in v3
    const offU=p.airBlock?p.lapse*zc[c]:0,Qs=p.Wfac*qsat(Ta),Qu=offU?p.Wfac*qsat(Ta+offU):Qs,sL=p.satLow*Qs,sU=(1-p.satLow)*Qu;
    // convection (the seam): moves vapour between the layers (lift) and condenses it into cloud (cl, cu), before
    // the large-scale condensation below, which then acts on what is left
    const cv=conv(w,c,dt,{T:Ta,Tsfc:Tcol,W:Wl,Wu:Wh,Cw:Cw0,dev:AF.dev[c],Q:Qs,Qu,offU});let lift=0,ccl=0,ccu=0;
    if(cv){lift=clamp(cv.lift||0,-Wh,Wl);Wl-=lift;Wh+=lift;ccl=clamp(cv.cl||0,0,Wl);ccu=clamp(cv.cu||0,0,Wh);Wl-=ccl;Wh-=ccu;}
    const RHl=Wl/sL,RHu=Wh/sU,cc=ccl+ccu;tmp.cvx[c]=cc;tmp.cvE[c]=cv?(cv.E??0):0;
    // evaporation into the lower layer: the surface wind from the air, and the humidity deficit between the
    // surface's saturation and the lower layer's own humidity, qa = W / (satLow Wfac) (v3's (1 - RH) qsat(T),
    // which assumed the air as warm as the ground; v4's air can stand warmer or colder than its ground)
    const um=Math.max(p.Umin,Math.hypot(U[3*c],U[3*c+1],U[3*c+2])),qa=Wl/(p.satLow*p.Wfac),k0=p.rhoAir*p.CE*um;
    const eo=fo>0?k0*Math.max(0,qsat(T)-qa)*(1-ai)*dt:0;eoA[c]=eo;eSea+=area[c]*fo*eo;
    // the soil gives at most what it holds
    let el=0;if(fl>0){const beta=Math.min(1,s.soil[c]/(0.75*p.soilCap));el=k0*Math.max(0,qsat(TL)-qa)*beta*(1-0.8*snowF)*dt;if(el>s.soil[c])el=s.soil[c];}elA[c]=el;
    EL[c]=el/dt;E[c]=(fo*eo+fl*(el+lkA[c]))/dt;
    // large-scale condensation into cloud, each layer: v3's sub-grid rate above RHc, the humidity raised in the rate
    // by the air's resolved vertical motion in the lower layer (Hb x the lower convergence, in place of v3's Hb x
    // the diagnosed convergence) and, below, by the orographic lift (the 800 hPa wind up the cell's mean slope,
    // negative in the lee); then the saturation adjustment solved with the warming it causes (the convective
    // condensation's warming included). The resolved ascent has also lifted low vapour into the cold upper layer.
    const wr=p.Hb*AF.div[c],wo=L8[3*c]*gz[3*c]+L8[3*c+1]*gz[3*c+1]+L8[3*c+2]*gz[3*c+2];
    const RHe=Math.min(p.RHmax,RHl+p.kW*(wr+wo)),RHeu=Math.min(p.RHmax,RHu+p.kW*wr),rcL=p.RHcLow;
    const kl=Math.max(0,RHe-rcL)/(1-rcL)/p.tauP,ku=Math.max(0,RHeu-p.RHc)/(1-p.RHc)/p.tauP;
    let cl=Wl*(1-Math.exp(-kl*dt)),cu=Wh*(1-Math.exp(-ku*dt));
    satAdjust(p,Ta+kap*(cc+cl+cu),Wl-cl,Wh-cu,kap,adj,offU);cl+=adj.l;cu+=adj.u;
    const cd=cc+cl+cu;let cw=Cw0+cd;
    // cloud evaporates into upper air drier than RHc
    const Ta2=Ta+kap*cd,RHu2=(Wh-cu)/((1-p.satLow)*p.Wfac*qsat(Ta2+offU));
    const kE=RHu2<p.RHc?(p.RHc-RHu2)/p.RHc/p.tauCev:0;const ce=cw*(1-Math.exp(-kE*dt));cw-=ce;
    // rain-out: slow for thin cloud (below cAuto), faster the more there is
    const kP=cw/(cw+p.cAuto)*(1+cw/p.cRain)/p.tauRain;const pr=cw*(1-Math.exp(-kP*dt));
    // with convection on: part of the falling rain re-evaporates into lower air drier than saturation, and cools it
    // (the lower layer's departure s.bl; the vapour returns to the lower layer, the rain that lands is the rest)
    let re=0;if(cv&&p.convReevap>0&&pr>0){const wl2=Wl-cl;re=Math.min(pr*p.convReevap*Math.max(0,1-wl2/sL),Math.max(0,sL-wl2));s.bl[c]-=K610/2*re;}
    tmp.rev[c]=re;tmp.prC[c]=pr;
    cndL[c]=ccl+cl+lift-re;cndU[c]=ccu+cu-lift;cnd[c]=cd;cev[c]=ce;prA[c]=pr-re;P[c]=(pr-re)/dt;pSea+=area[c]*fo*(pr-re);   // (lift: a layer-to-layer move; re: back to the lower layer)
    sfA[c]=fl>0?clamp((1-TL)/2,0,1):0;
    // latent heat released in the air this step (W/m2), net of cloud and rain evaporation, and a closure's own warming
    tmp.QL[c]=(p.Lv*(cd-ce-re)+p.Lf*fl*sfA[c]*(pr-re))/dt+(cv&&cv.heat?cv.heat*cpM/dt:0);
    // temperature: semi-implicit radiation, ice conduction, evaporative cooling (linearised)
    const es=p.epsClr*p.sigma,Tk=T+273.15,hot=Tk>p.tAnvil,Tt=hot?Tk-dz*(Tk-p.tAnvil):Tk,dT=hot?1-dz:1;
    const Bk=4*es*((1-cf)*Tk*Tk*Tk+cf*dT*Tt*Tt*Tt),olr=es*((1-cf)*Tk*Tk*Tk*Tk+cf*Tt*Tt*Tt*Tt),dE=p.Lv*E[c]*17.67*243.5/((T+243.5)*(T+243.5));
    let dg=Cc/dt+Bk+dE,rh=Cc/dt*T+absb-olr+Bk*T+Fa[c]-p.Lv*E[c]+dE*T;
    if(s.ice[c]>0&&T<p.Tf){const kc=fo*ai*p.kIce/Math.max(0.1,s.ice[c]);dg+=kc;rh+=kc*p.Tf;}
    if(fl>0.001){const kg=fl*p.kGround;dg+=kg;rh+=kg*s.Td[c];}   // the skin exchanges heat with the deep store
    diag[c]=G.area[c]*dg;rhs[c]=G.area[c]*rh;}
  let at=0,evq=0;for(let c=0;c<N;c++){at+=area[c];evq+=area[c]*p.Lv*E[c];}
  if(!coupled){
    // stage a: v3's latent heat, released at the surface and spread by a conservative Helmholtz smoothing
    // over ~latentL metres (re-solved every latentEvery steps; the spread field LH is part of the state)
    const LH=s.LH,d2=tmp.d2||(tmp.d2=new Float64Array(N)),r2=tmp.r2||(tmp.r2=new Float64Array(N));
    if(s.steps%p.latentEvery===0){let a2=0;for(let c=0;c<N;c++){d2[c]=area[c];r2[c]=area[c]*(p.Lv*(cnd[c]-cev[c]-tmp.rev[c])+p.Lf*fL[c]*sfA[c]*prA[c])/dt;a2+=area[c];}
      w.diag.cgL=cgSolve(G,d2,(p.latentL/A_E)*(p.latentL/A_E),r2,LH,1e-3,80,w.work);
      let s1=0,s2=0;for(let c=0;c<N;c++){s1+=r2[c];s2+=area[c]*LH[c];}
      if(s1>0&&s2>0){const fix=s1/s2;for(let c=0;c<N;c++)LH[c]*=fix;}else{const fix=(s1-s2)/a2;for(let c=0;c<N;c++)LH[c]+=fix;}}
    let sm=0;for(let c=0;c<N;c++){rhs[c]+=area[c]*LH[c];sm+=area[c]*LH[c];}EB.smear+=sm/at*dt;}
  else{
    // stages b, c: the air's heat back to the surface. The step's latent heat goes into the air (below,
    // after the surface); its degree-0 part, the global mean, comes straight back to the surface. The air
    // hands the surface the heat of its departure from its target, cpM dev / airTau (what the core's
    // relaxation removes; negative where the air stands colder: it takes heat there), its mean removed
    // (the core's relaxation of degrees >= 1 moves heat sideways and makes none). Energy closes exactly:
    // the surface gets back, summed over the globe, exactly the latent heat the air received.
    const QL=tmp.QL,FA=tmp.FA,dev=AF.dev,kR=cpM/(p.airTau*DAY);let ql=0,rm=0;
    for(let c=0;c<N;c++){ql+=area[c]*QL[c];rm+=area[c]*kR*dev[c];}ql/=at;rm/=at;
    let ret=0,take=0;for(let c=0;c<N;c++){const r=kR*dev[c]-rm;FA[c]=ql+r;rhs[c]+=area[c]*FA[c];if(r>0)ret+=area[c]*r;else take-=area[c]*r;EB.cR[c]+=FA[c]*dt;EB.cLat[c]+=QL[c]*dt;}
    EB.latent+=ql*dt;EB.toSfc0+=ql*dt;EB.ret+=ret/at*dt;EB.take+=take/at*dt;}
  EB.evap+=evq/at*dt;EB.time+=dt;
  w.diag.cgIters=cgSolve(G,diag,D,rhs,Tp,p.cgTol,200,w.work);
  // the surface diffusion's convergence this step (W/m2, per cell; for the energy audit and the cut)
  {const cd=EB.cDiff,{E:nE,ea,eb,ew}=G;for(let e=0;e<nE;e++){const a=ea[e],b=eb[e],fl=D*ew[e]*(Tp[a]-Tp[b])*dt;cd[a]-=fl/area[a];cd[b]+=fl/area[b];}}
  {const a=p.C_deep/dt,k=p.kGround;for(let c=0;c<N;c++){s.Td[c]=fL[c]>0.001?(a*s.Td[c]+k*Tp[c])/(a+k):Tp[c];}}
  // currents move heat and ice every ocStride steps, over the time since they last moved
  if(w.oc){const O=w.ocean;O.pend+=dt;if(s.steps%p.ocStride===0){oceanStep(w,sk,O.pend);O.pend=0;}}
  // phase changes, the land's water, the column (all energy-conserving against the cell's heat capacity)
  for(let c=0;c<N;c++){const fl=fL[c],fo=1-fl,Cc=C[c];
    if(fo>0.001){let h=s.ice[c];const ai=Math.min(1,h/p.h0);
      if(Tp[c]<p.Tf){if(ai<1){const q=fo*(1-ai)*p.C_ocean*(p.Tf-Tp[c]);Tp[c]+=q/Cc;h+=q/(fo*LI);}
        if(h>0.05&&h<p.hMax){h+=p.kIce*(p.Tf-Tp[c])/(LI*h)*dt;}h=Math.min(h,p.hMax);}
      else if(h>0){const q=Math.min(Cc*(Tp[c]-p.Tf),h*fo*LI);Tp[c]-=q/Cc;h-=q/(fo*LI);if(h<1e-6)h=0;}   // a residue under 1 um melts into the sea (counted)
      s.ice[c]=h;}
    if(fl>0.001){const A=area[c]*fl,TL=Tp[c]-p.lapse*zL[c],pr=prA[c],sf=sfA[c];
      let sn=s.snow[c]+pr*sf,melt=0;
      if(TL>0&&sn>0){melt=Math.min(sn,p.snowMelt*TL*dt);const q=melt*p.Lf*fl;Tp[c]-=q/Cc;sn-=melt;}
      // snow past the firn threshold becomes glacier ice
      let li=s.lice[c],rv=s.riv[c];
      if(sn>p.firnMax){const cv=(sn-p.firnMax)*(1-Math.exp(-dt/p.tauFirn));sn-=cv;li+=cv;B.firn+=A*cv;B.cFirn[c]+=A*cv;}
      // bare glacier ice melts on warm ground; its water joins the river
      if(TL>0&&!(sn>0)){B.meltPot[c]+=p.iceMelt*TL*dt;if(li>0){const im=Math.min(li,p.iceMelt*TL*dt);li-=im;Tp[c]-=im*p.Lf*fl/Cc;rv+=im;B.iceMelt+=A*im;B.cIceMelt[c]+=A*im;}}
      s.snow[c]=sn;s.lice[c]=li;
      // the soil bucket: overflow splits between groundwater and the river; wet soil drains
      // to groundwater; groundwater feeds the river (all slowed where the ground is frozen)
      let so=s.soil[c]+pr*(1-sf)+melt-elA[c];const op=rivOpen(p,TL);let gw=s.gw[c];
      if(so>p.soilCap){const ex=so-p.soilCap;so=p.soilCap;const g=p.gwShare*ex;gw+=g;rv+=ex-g;B.runoff+=A*(ex-g);B.recharge+=A*g;}
      const fc=0.75*p.soilCap;if(so>fc){const pc=(so-fc)*(1-Math.exp(-dt*op/p.tauPerc));so-=pc;gw+=pc;B.recharge+=A*pc;}
      const bf=gw*(1-Math.exp(-dt*op/p.tauGW));gw-=bf;rv+=bf;B.baseflow+=A*bf;
      s.soil[c]=so;s.gw[c]=gw;s.riv[c]=rv;
      B.pLand+=A*pr;B.snowLand+=A*pr*sf;B.eLand+=A*elA[c];B.cP[c]+=A*pr;B.cE[c]+=A*(elA[c]+lkA[c]);
      if(lkA[c]>0){const kk=HY.lakeOf[c];const v=A*lkA[c];s.lake[kk]-=v;B.eLake+=v;B.lkE[kk]+=v;}}
    // the column: evaporation into the lower layer, condensation from each, cloud evaporation into the upper, rain
    W[c]+=(fo*eoA[c]+fl*(elA[c]+lkA[c]))-cndL[c];Wu[c]+=cev[c]-cndU[c];Cw[c]+=cnd[c]-cev[c]-tmp.prC[c];s.Pacc[c]+=prA[c];
    B.cond+=area[c]*cnd[c];B.cevap+=area[c]*cev[c];}
  s.sea+=pSea-eSea;B.pSea+=pSea;B.eSea+=eSea;
  // rivers run down the tree, lakes spill, the ice creeps (once a game day)
  routeRivers(w,dt);
  lakeSpill(w);
  s.iceClock+=dt;if(s.iceClock>=p.iceEvery*3600-1e-6){iceStep(w,s.iceClock);s.iceClock=0;}
  // sea ice is sea water in another form: whatever it gained (froze) or lost (melted, drifted
  // off a cell, a residue cleared) this step came from or went to the sea
  {const d=seaIceTotal(w)-si0;s.sea-=d;B.seaIce+=d;}
  // the air: its target follows the new surface; the step's latent heat warms it (degrees >= 1; the mean
  // went to the surface above); then its dynamics, hour by hour, each step followed by the water's transport
  {const k=Math.exp(-dt/(p.convTauB*3600));for(let c=0;c<N;c++)s.bl[c]*=k;}   // the lower layer's departure recovers (surface fluxes, mixing)
  airTarget(w,dt);
  if(coupled){const dTa=AF.dT,k=dt/cpM;for(let c=0;c<N;c++)dTa[c]=tmp.QL[c]*k;airHeat(w,dTa);}
  const nd=Math.round(dt/p.airDt),AK=w.airK;
  for(let k=0;k<nd;k++){const tm=s.t+(k+0.5)*p.airDt/DAY,om=w.sun.at(s.sky,tm,p).omega;AK.K.advance(s.air,om,s.tgt,p.airDt);airTransport(w,p.airDt);}
  airFields(w);
  // eddy diffusion of vapour and cloud (implicit): what the resolved air does not carry. K = D a^2 g / (cp ps)
  // with the step's surface diffusivity (in stage c the residual), times qFrac
  const kq=(p.qFracHeld+(p.qFrac-p.qFracHeld)*s.dyn)*D*9.81/(1004*1e5);
  w.diag.cgW=diffuseWater(w,W,kq,dt,'W',w.airK.gW);diffuseWater(w,Wu,kq,dt,'W');diffuseWater(w,Cw,kq,dt,'C');
  s.t+=dt/DAY;s.steps++;
}

// implicit eddy diffusion of a water field; the solver's residual is returned (the field is
// rescaled to its exact total) so water closes; any negative value is counted, never hidden
function diffuseWater(w,f,kq,dt,tag,gr){const {G,N,tmp}=w;const diag=tmp.diag,rhs=tmp.rhs,area=G.area;let t0=0;
  for(let c=0;c<N;c++){diag[c]=area[c]/dt;rhs[c]=diag[c]*f[c];t0+=area[c]*f[c];}
  const it=cgSolve(gr||G,diag,kq,rhs,f,1e-6,200,w.work);
  let neg=0,negV=0;for(let c=0;c<N;c++)if(f[c]<0){neg++;negV-=area[c]*f[c];f[c]=0;}
  if(neg){if(tag==='W'){w.diag.clampW+=neg;w.diag.clampWv+=negV;}else{w.diag.clampC+=neg;w.diag.clampCv+=negV;}}
  let t1=0;for(let c=0;c<N;c++)t1+=area[c]*f[c];
  if(t1>0){const r=t0/t1;for(let c=0;c<N;c++)f[c]*=r;}
  return it;}

// ---------------------------------------------------------------- the water ledger
// Every store, area-weighted (mm x unit-sphere area). The sea is one global number, the
// counterweight: everything the sea gives or takes is booked against it.
function seaIceTotal(w){const {G,N,fL,s,p}=w;let t=0;for(let c=0;c<N;c++){const fo=1-fL[c];if(fo>0.001)t+=G.area[c]*fo*s.ice[c];}return t*p.rhoIce/p.iceCompress;}
function ledger(w){const {G,N,fL,s,p}=w;const a=G.area;let vap=0,cloud=0,snow=0,lice=0,soil=0,gw=0,riv=0,lake=0;
  for(let c=0;c<N;c++){vap+=a[c]*(s.W[c]+s.Wu[c]);cloud+=a[c]*s.Cw[c];const A=a[c]*fL[c];if(fL[c]>0.001){snow+=A*s.snow[c];lice+=A*s.lice[c];soil+=A*s.soil[c];gw+=A*s.gw[c];riv+=A*s.riv[c];}}
  for(let k=0;k<s.lake.length;k++)lake+=s.lake[k];
  const seaIce=seaIceTotal(w),land=snow+lice+soil+gw+riv+lake;
  return {vap,cloud,snow,lice,soil,gw,riv,lake,seaIce,sea:s.sea,land,total:vap+cloud+land+seaIce+s.sea};}
// budget accumulators (fluxes, mm x unit-sphere area, summed since the last resetBudget)
function makeBudget(w){const N=w.N,L=w.hydro.nLake,F=n=>new Float64Array(n);
  return {eSea:0,pSea:0,eLand:0,eLake:0,pLand:0,snowLand:0,cond:0,cevap:0,runoff:0,recharge:0,baseflow:0,mouth:0,fringe:0,calve:0,firn:0,iceMelt:0,spill:0,seaIce:0,time:0,
    cP:F(N),cE:F(N),cMouth:F(N),cIceOut:F(N),cCalve:F(N),cFirn:F(N),cIceMelt:F(N),meltPot:F(N),cQ:F(N),lkIn:F(L),lkE:F(L),lkSpill:F(L),lkPot:F(L)};}
function resetBudget(w){const B=w.bud;for(const k of Object.keys(B)){if(typeof B[k]==='number')B[k]=0;else B[k].fill(0);}}

// ---------------------------------------------------------------- the fine drainage network
// The rivers are routed on a fine lat-lon raster (routeRes degrees) sampled from the terrain sampler,
// not on the model's cells: on the coarse cells, lowest-neighbour routing over smooth terrain draws
// straight, parallel, right-angled channels. Land heights get a fixed sub-grid relief (routeRelief, a
// pure function of position) so channels branch. A priority flood from the sea with a small epsilon
// (Barnes et al. 2014) fills pits and gives flats a gradient; each land pixel then drains to its
// steepest-descent neighbour of eight on the conditioned surface (slopes over the true distances,
// exact ties broken by a hash, never by grid axis); flow accumulation follows in flood order. The
// model's cell-to-cell tree is read from where each cell's main fine channel leaves it (setupHydro).
// Built once per terrain and cached; immutable at run time.
const FINE_CACHE=new Map(),FINE_FN_CACHE=new WeakMap();
function fineRoute(w){const p=w.p,G=w.G,res=p.routeRes;const key=[res,p.routeRelief,p.routeFreq,G.M].join('|');
  let cache=FINE_CACHE,ck=key+'|'+w.terrKey;if(w.opts.terrain){cache=FINE_FN_CACHE.get(w.opts.terrain);if(!cache){cache=new Map();FINE_FN_CACHE.set(w.opts.terrain,cache);}ck=key;}
  if(cache.has(ck))return cache.get(ck);
  const W=Math.round(360/res),H=Math.round(180/res),n=W*H,dl=res*D2R;
  const z=new Float32Array(n),land=new Uint8Array(n),cell=new Int32Array(n),pa=new Float64Array(n),cw=new Float64Array(H);
  for(let y=0;y<H;y++){const lat=Math.PI/2-(y+0.5)*dl,ar=dl*(Math.sin(lat+dl/2)-Math.sin(lat-dl/2));cw[y]=Math.cos(lat);
    for(let x=0;x<W;x++){const lon=(x+0.5)*dl,i=y*W+x,v=dirv(lat,lon),t=w.terr(v[0],v[1],v[2]);land[i]=t.land;let h=t.land?t.elev:-1;
      if(t.land&&p.routeRelief>0){const f=p.routeFreq;h+=p.routeRelief*(2*fbm(v[0]*f+5.3,v[1]*f+7.1,v[2]*f+2.9,3)-1);}z[i]=h;cell[i]=findCell(G,lat,lon);pa[i]=ar;}}
  // priority flood with epsilon, binary heap on (level, push order)
  const zf=new Float64Array(n),inq=new Uint8Array(n),order=new Int32Array(n),hk=new Float64Array(n),hs=new Int32Array(n),hc=new Int32Array(n);let hn=0,seq=0,on=0;const EPS=1e-3;
  const less=(i,j)=>hk[i]<hk[j]||(hk[i]===hk[j]&&hs[i]<hs[j]);
  const swap=(i,j)=>{let t=hk[i];hk[i]=hk[j];hk[j]=t;t=hs[i];hs[i]=hs[j];hs[j]=t;t=hc[i];hc[i]=hc[j];hc[j]=t;};
  const push=(k,c)=>{let i=hn++;hk[i]=k;hs[i]=seq++;hc[i]=c;while(i>0){const q=(i-1)>>1;if(less(i,q)){swap(i,q);i=q;}else break;}};
  const pop=()=>{const c=hc[0];hn--;if(hn>0){hk[0]=hk[hn];hs[0]=hs[hn];hc[0]=hc[hn];let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hn&&less(l,m))m=l;if(r<hn&&less(r,m))m=r;if(m===i)break;swap(i,m);i=m;}}return c;};
  const DX=[-1,0,1,-1,1,-1,0,1],DY=[-1,-1,-1,0,0,1,1,1];
  for(let i=0;i<n;i++)if(!land[i]){zf[i]=-1;inq[i]=1;push(-1,i);}
  while(hn>0){const c=pop();order[on++]=c;const x=c%W,y=(c-x)/W;
    for(let k=0;k<8;k++){const yy=y+DY[k];if(yy<0||yy>=H)continue;const xx=(x+DX[k]+W)%W,q=yy*W+xx;if(inq[q])continue;inq[q]=1;zf[q]=Math.max(z[q],zf[c]+EPS);push(zf[q],q);}}
  // steepest descent on the conditioned surface (true distances; hashed tie-break)
  const rcv=new Int32Array(n).fill(-1);
  for(let i=0;i<n;i++){if(!land[i])continue;const x=i%W,y=(i-x)/W;let best=-1,bs=-1,bh=0;
    for(let k=0;k<8;k++){const yy=y+DY[k];if(yy<0||yy>=H)continue;const xx=(x+DX[k]+W)%W,q=yy*W+xx;if(!(zf[q]<zf[i]))continue;
      const ex=DX[k]*0.5*(cw[y]+cw[yy]),dist=Math.sqrt(ex*ex+DY[k]*DY[k]),s=(zf[i]-zf[q])/dist,hh=hashU(7,i,q,0);
      if(s>bs||(s===bs&&hh<bh)){bs=s;best=q;bh=hh;}}
    rcv[i]=best;}
  // flow accumulation (unit-sphere area) from the highest pixel down
  const acc=new Float64Array(n);for(let i=0;i<n;i++)if(land[i])acc[i]=pa[i];
  for(let k=n-1;k>=0;k--){const i=order[k];if(!land[i])continue;const r=rcv[i];if(r>=0&&land[r])acc[r]+=acc[i];}
  const F={W,H,res,n,z,zf,land,cell,pa,rcv,acc,order};cache.set(ck,F);return F;}

// ---------------------------------------------------------------- the drainage tree, lakes and rivers
// Built once from the cell-mean land height (zL). Land cells are those at least half land;
// the land fringe of a sea cell drains straight to the sea. A priority flood from the sea
// (keyed on height, ties by the order cells were reached) gives every land cell its filled
// height zF: a cell in a basin with no way out gets the height of the basin's lowest lip.
// Connected cells with zF above their bed are one lake (they share one water level, see
// the report). Each land cell drains to its lowest neighbour, a lake counted at its water
// level and ties broken by the flood order (that order makes the tree acyclic); a lake
// cell drains into its lake; a lake spills over its lip (the first cell outside it on the
// flood's path). Land ice creeps on the same filled surface (a frozen lake is a flat it
// crosses) and calves where its next cell is sea.
function setupHydro(w){const {G,N,fL,zL,p}=w;const area=G.area,X=G.X,nb=G.nb,nbOff=G.nbOff;
  const land=new Uint8Array(N);let nSea=0;for(let c=0;c<N;c++){land[c]=fL[c]>=0.5?1:0;if(!land[c])nSea++;}
  if(!nSea)throw new Error('the terrain has no sea cell: the drainage tree needs one');
  // binary heap on (key, push order)
  const hk=new Float64Array(N),hs=new Int32Array(N),hc=new Int32Array(N);let hn=0;
  const less=(i,j)=>hk[i]<hk[j]||(hk[i]===hk[j]&&hs[i]<hs[j]);
  const swap=(i,j)=>{let t=hk[i];hk[i]=hk[j];hk[j]=t;t=hs[i];hs[i]=hs[j];hs[j]=t;t=hc[i];hc[i]=hc[j];hc[j]=t;};
  const push=(k,sq,c)=>{let i=hn++;hk[i]=k;hs[i]=sq;hc[i]=c;while(i>0){const pa=(i-1)>>1;if(less(i,pa)){swap(i,pa);i=pa;}else break;}};
  const pop=()=>{const c=hc[0],k=hk[0];hn--;if(hn>0){hk[0]=hk[hn];hs[0]=hs[hn];hc[0]=hc[hn];let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hn&&less(l,m))m=l;if(r<hn&&less(r,m))m=r;if(m===i)break;swap(i,m);i=m;}}return [k,c];};
  const zF=new Float64Array(N),ord=new Int32Array(N).fill(-1),fr=new Int32Array(N).fill(-1),inq=new Uint8Array(N);let seq=0,o=0;
  for(let c=0;c<N;c++)if(!land[c]){zF[c]=-1;inq[c]=1;push(-1,seq++,c);}
  while(hn>0){const [k,c]=pop();ord[c]=o++;for(let q=nbOff[c];q<nbOff[c+1];q++){const n=nb[q];if(inq[n])continue;inq[n]=1;zF[n]=Math.max(zL[n],k);fr[n]=c;push(zF[n],seq++,n);}}
  // lakes: connected flooded cells (one level each)
  const lakeOf=new Int32Array(N).fill(-1),lakes=[];
  for(let c=0;c<N;c++){if(!land[c]||lakeOf[c]>=0||!(zF[c]>zL[c]+1e-6))continue;const k=lakes.length,cells=[c];lakeOf[c]=k;
    for(let i=0;i<cells.length;i++){const x=cells[i];for(let q=nbOff[x];q<nbOff[x+1];q++){const n=nb[q];if(land[n]&&lakeOf[n]<0&&zF[n]>zL[n]+1e-6){lakeOf[n]=k;cells.push(n);}}}
    cells.sort((a,b)=>a-b);lakes.push({cells,level:zF[c]});}
  const nLake=lakes.length,lkCap=new Float64Array(nLake),lkA=new Float64Array(nLake),lkOut=new Int32Array(nLake);
  for(let k=0;k<nLake;k++){const L=lakes[k];let cap=0,A=0;for(const c of L.cells){cap+=area[c]*fL[c]*(zF[c]-zL[c])*1000/p.lakeComp;A+=area[c]*fL[c];}lkCap[k]=cap;lkA[k]=A;
    let x=L.cells[0];while(lakeOf[x]===k)x=fr[x];lkOut[k]=x;}
  // receivers: where each land cell's main fine channel leaves it (its exit pixel with the most upstream
  // area), followed down the fine network to the first cell that lies lower in the coarse flood order (a
  // lake counted at its level), or to the sea; a cell with no fine land falls back to its lowest neighbour
  // on the filled surface. Lower in the flood order at every link keeps the tree acyclic.
  const key=n=>land[n]?zF[n]:-1;
  const FN=fineRoute(w);w.fine=FN;const exitPx=new Int32Array(N).fill(-1);
  for(let i=0;i<FN.n;i++){if(!FN.land[i])continue;const c=FN.cell[i],r=FN.rcv[i];if(r<0)continue;if(FN.cell[r]===c&&FN.land[r])continue;if(exitPx[c]<0||FN.acc[i]>FN.acc[exitPx[c]])exitPx[c]=i;}
  const lower=(a,b)=>key(a)<zF[b]||(key(a)===zF[b]&&ord[a]<ord[b]);   // a lies lower than b in the coarse flood order
  const fineRecv=c=>{const e=exitPx[c];if(e<0)return -3;let q=FN.rcv[e],guard=0;
    while(q>=0&&guard++<FN.n){if(!FN.land[q])return -1;const cq=FN.cell[q];if(cq!==c){if(!land[cq])return -1;if(lower(cq,c))return lakeOf[cq]>=0?-2-lakeOf[cq]:cq;}q=FN.rcv[q];}
    return -1;};
  const recv=new Int32Array(N),recvI=new Int32Array(N),nxt=new Int32Array(N).fill(-1),tau=new Float64Array(N),dI=new Float64Array(N),wI=new Float64Array(N),zI=new Float64Array(N);
  const arc=(a,b)=>{const d=X[3*a]*X[3*b]+X[3*a+1]*X[3*b+1]+X[3*a+2]*X[3*b+2];return Math.acos(clamp(d,-1,1))*A_E;};
  for(let c=0;c<N;c++){wI[c]=Math.sqrt(area[c])*A_E;zI[c]=land[c]?zF[c]:0;
    let best=-1;for(let q=nbOff[c];q<nbOff[c+1];q++){const n=nb[q];if(best<0||key(n)<key(best)||(key(n)===key(best)&&ord[n]<ord[best]))best=n;}
    nxt[c]=best;const d=arc(c,best);dI[c]=d;
    if(!land[c]){recv[c]=-1;recvI[c]=-1;const S=Math.max(1e-5,zL[c]/d);tau[c]=d/clamp(p.vRiv*Math.sqrt(S/p.sRef),p.vRivMin,p.vRivMax);continue;}
    if(!(key(best)<zF[c]||(key(best)===zF[c]&&ord[best]<ord[c])))throw new Error('drainage: cell '+c+' has no lower neighbour');
    recvI[c]=land[best]?best:-1;
    recv[c]=lakeOf[c]>=0?-2-lakeOf[c]:(!land[best]?-1:(lakeOf[best]>=0?-2-lakeOf[best]:best));
    if(lakeOf[c]<0){const fr_=fineRecv(c);if(fr_!==-3)recv[c]=fr_;}
    const S=Math.max(1e-5,(zF[c]-Math.max(0,key(best)))/d);
    tau[c]=(lakeOf[c]>=0?Math.sqrt(area[c])*A_E/p.vRivMax:d/clamp(p.vRiv*Math.sqrt(S/p.sRef),p.vRivMin,p.vRivMax));}
  // order from the highest cell down (upstream first), and upstream land area along the river tree
  const topo=Array.from({length:N},(_,i)=>i).filter(c=>land[c]).sort((a,b)=>zF[b]-zF[a]||ord[b]-ord[a]);
  const up=new Float64Array(N),lkUp=new Float64Array(nLake),outL={};for(let k=0;k<nLake;k++)(outL[lkOut[k]]||(outL[lkOut[k]]=[])).push(k);
  for(const c of topo){const ls=outL[c];if(ls)for(const k of ls)up[c]+=lkUp[k];up[c]+=area[c]*fL[c];const r=recv[c];if(r>=0)up[r]+=up[c];else if(r<=-2)lkUp[-2-r]+=up[c];}
  const mouths=[];for(const c of topo)if(recv[c]===-1)mouths.push(c);
  const lakeCells=[];for(let c=0;c<N;c++)if(lakeOf[c]>=0)lakeCells.push(c);
  w.hydro={exitPx,land,zF,ord,fr,lakeOf,lakes,nLake,lkCap,lkA,lkOut,recv,recvI,nxt,tau,dI,wI,zI,topo:Int32Array.from(topo),up,mouths:Int32Array.from(mouths),lakeCells:Int32Array.from(lakeCells),lkScale:new Float64Array(nLake)};}

function savePrev(w){const s=w.s,pv=w.prev,t=w.tmp;pv.t=s.t;pv.Tp.set(s.Tp);pv.U.set(s.U);pv.W.set(s.W);pv.Wu.set(s.Wu);pv.Cw.set(s.Cw);pv.P.set(t.P);pv.Qr.set(t.Qr);}

// lakes lose water only to the air: the open surface grows with the volume (a bowl: area ~ V^(2/3)),
// evaporates at the open-water rate (slowed when frozen over), and never gives more than it holds
function lakePrep(w,dt){const HY=w.hydro,{G,p,s,fL,zL,zc,tmp}=w,lkA=tmp.lkA,lkF=tmp.lkF;lkA.fill(0);lkF.fill(0);const L=HY.nLake;if(!L)return;
  const frac=tmp.lkFrac||(tmp.lkFrac=new Float64Array(L)),dem=tmp.lkDem||(tmp.lkDem=new Float64Array(L));dem.fill(0);
  for(let k=0;k<L;k++){const cap=HY.lkCap[k];frac[k]=cap>0?Math.pow(Math.min(1,Math.max(0,s.lake[k])/cap),2/3):0;}
  const U=s.U,W=s.W,Tp=s.Tp,B=w.bud,cells=HY.lakeCells;
  for(let i=0;i<cells.length;i++){const c=cells[i],k=HY.lakeOf[c];const T=Tp[c],TL=T-p.lapse*zL[c],Tcol=T-p.lapse*zc[c];
    const qa=W[c]/(p.satLow*p.Wfac),um=Math.max(p.Umin,Math.hypot(U[3*c],U[3*c+1],U[3*c+2]));const k0=p.rhoAir*p.CE*um;
    const pot=k0*Math.max(0,qsat(TL)-qa)*rivOpen(p,TL)*dt,A=G.area[c]*fL[c];B.lkPot[k]+=pot*A;
    const d=pot*frac[k];lkA[c]=d;lkF[c]=frac[k];dem[k]+=d*A;}
  for(let i=0;i<cells.length;i++){const c=cells[i],k=HY.lakeOf[c];if(dem[k]>s.lake[k])lkA[c]*=dem[k]>0?Math.max(0,s.lake[k])/dem[k]*(1-1e-9):0;}}

// rivers: each cell's river store is a linear reservoir draining over its travel time tau (cell
// length over a slope-dependent compressed speed) into its receiver; below freezing it runs
// at rivFrozen of that rate. Outflows are taken from the start-of-step stores, then delivered
// in ascending cell order. tmp.Qr is each cell's discharge (m3/s) this step.
function routeRivers(w,dt){const {G,N,p,s,fL,zL}=w,HY=w.hydro,B=w.bud,area=G.area,out=w.tmp.rOut,Qr=w.tmp.Qr,riv=s.riv,Tp=s.Tp,k2=A_E*A_E/1000/dt;
  for(let c=0;c<N;c++){out[c]=0;Qr[c]=0;if(fL[c]<=0.001)continue;const r=riv[c];if(!(r>0))continue;
    const o=r*(1-Math.exp(-dt*rivOpen(p,Tp[c]-p.lapse*zL[c])/HY.tau[c]));out[c]=o;Qr[c]=o*area[c]*fL[c]*k2;}
  for(let c=0;c<N;c++){const o=out[c];if(o===0)continue;riv[c]-=o;const v=o*area[c]*fL[c],r=HY.recv[c];B.cQ[c]+=v;
    if(r>=0)riv[r]+=v/(area[r]*fL[r]);
    else if(r===-1){s.sea+=v;if(HY.land[c]){B.mouth+=v;B.cMouth[c]+=v;}else B.fringe+=v;}
    else{const k=-2-r;s.lake[k]+=v;B.lkIn[k]+=v;}}}
// a lake fuller than its basin spills over its lip into the lip cell's river
function lakeSpill(w){const HY=w.hydro,{G,s,fL}=w,B=w.bud;for(let k=0;k<HY.nLake;k++){const cap=HY.lkCap[k];if(s.lake[k]>cap){const ex=s.lake[k]-cap;s.lake[k]=cap;const c=HY.lkOut[k];s.riv[c]+=ex/(G.area[c]*fL[c]);B.spill+=ex;B.lkSpill[k]+=ex;}}}

// land ice creeps down the filled-surface tree (a frozen lake is a flat it crosses). Flux per metre
// of width: q = iceQ (H/iceH)^5 (S/iceS)^3, the shape of Glen's law in the shallow-ice limit
// (n = 3: q ~ H^(n+2) S^n), with S the ice-surface slope to the next cell (bed plus ice), never
// below iceSmin. Compressed: iceQ sets how thick the ice stands for a given accumulation, chosen
// so the night side's ice settles over tens of game years (see the report). Explicit, upwind,
// limited to half a cell's ice per step; ice whose next cell is sea calves into the sea.
function iceStep(w,dtI){const {G,N,p,s,fL}=w,HY=w.hydro,B=w.bud,li=s.lice,out=w.tmp.iOut,area=G.area,AE2=A_E*A_E;
  for(let c=0;c<N;c++){out[c]=0;const h=li[c];if(!(h>0)||fL[c]<=0.001)continue;const r=HY.recvI[c];
    const sc=HY.zI[c]+h/p.rhoIce,sr=r>=0?HY.zI[r]+li[r]/p.rhoIce:0;const S=Math.max(p.iceSmin,(sc-sr)/HY.dI[c]);
    const x=h/p.iceH,y=S/p.iceS;let m=p.iceQ*x*x*x*x*x*y*y*y*HY.wI[c]*dtI/(area[c]*fL[c]*AE2);if(m>0.5*h)m=0.5*h;out[c]=m;}
  let calve=0;
  for(let c=0;c<N;c++){const m=out[c];if(m===0)continue;li[c]-=m;const v=m*area[c]*fL[c],r=HY.recvI[c];B.cIceOut[c]+=v;
    if(r>=0)li[r]+=v/(area[r]*fL[r]);else{calve+=v;B.cCalve[c]+=v;}}
  s.sea+=calve;B.calve+=calve;return calve;}

// Slow stores at spin-up (asynchronous coupling, as ice-sheet models do): after a simulated year,
// set each lake to the level where its evaporation balances that year's inflow (full and spilling
// if it cannot), and run the land ice alone, under that year's accumulation and melt potential,
// to its steady state. Every millimetre moved comes from or goes to the sea, so the ledger stays
// closed. Not used in play: it stands for the Stall's 300 years.
function settleSlow(w,T,o){o=o||{};const {G,N,p,s,fL}=w,HY=w.hydro,B=w.bud,area=G.area;
  // this year's forcing per cell: snow turned to ice, melt potential, and the net gain of a snowpack that
  // never melted out (o.perennial; a perennial snowpack that grew is still filling towards the firn threshold, which at a few tenths of a millimetre a day takes
  // decades; its gain is the ice's accumulation once it is full). The weather makes years differ, so the ice
  // is settled against the mean of the years run so far (up to the last three), kept in o.hist.
  const yr={acc:new Float64Array(N),mp:new Float64Array(N),gain:new Float64Array(N),lkIn:Float64Array.from(B.lkIn),lkPot:Float64Array.from(B.lkPot)};
  for(let c=0;c<N;c++){if(fL[c]<=0.001)continue;yr.acc[c]=B.cFirn[c]/(area[c]*fL[c])/T;yr.mp[c]=B.meltPot[c]/T;if(o.snow0)yr.gain[c]=(s.snow[c]-o.snow0[c])/T;}
  const H=o.hist||[];H.push(yr);while(H.length>2)H.shift();
  // lakes: the level at which evaporation from the lake's surface balances the mean inflow (full and spilling if it cannot)
  if(o.lakes!==false)for(let k=0;k<HY.nLake;k++){let I=0,Ep=0;for(let i=0;i<H.length;i++){I+=H[i].lkIn[k];Ep+=H[i].lkPot[k];}let V;if(!(Ep>0)||I>=Ep)V=HY.lkCap[k];else V=HY.lkCap[k]*Math.pow(I/Ep,1.5);s.sea-=V-s.lake[k];s.lake[k]=V;}
  const acc=new Float64Array(N),mp=new Float64Array(N);
  for(let c=0;c<N;c++){let a=0,m=0,g=0;for(let i=0;i<H.length;i++){a+=H[i].acc[c];m+=H[i].mp[c];g+=H[i].gain[c];}a/=H.length;m/=H.length;g/=H.length;
    if(g>0&&(!o.perennial||o.perennial[c])){a+=g;if(s.snow[c]<p.firnMax){const add=p.firnMax-s.snow[c];s.snow[c]=p.firnMax;s.sea-=add*area[c]*fL[c];}}acc[c]=a;mp[c]=m;}
  const dtI=o.iceDt||DAY,per=Math.round(YEAR_DAYS*DAY/dtI),li=s.lice,maxY=o.maxIceYears||20000;let y=0,inT=0,outT=0;
  for(;y<maxY;y++){inT=0;outT=0;
    for(let n=0;n<per;n++){for(let c=0;c<N;c++){if(fL[c]<=0.001)continue;const A=area[c]*fL[c],a=acc[c]*dtI;li[c]+=a;const m=Math.min(li[c],mp[c]*dtI);li[c]-=m;inT+=a*A;outT+=m*A;s.sea+=(m-a)*A;}
      outT+=iceStep(w,dtI);}
    if(y>=10&&Math.abs(inT-outT)<=1e-4*inT)break;if(!(inT>0)&&!(outT>0))break;}
  resetBudget(w);return {iceYears:y,iceIn:inT,iceOut:outT};}

// ---------------------------------------------------------------- clone and forecast
// Nothing in play writes into the model and the weather is the model's own, so the forecast is the
// model run ahead on a copy: the same answers the world will then give. (airK: the air's tables, read-only.)
const SHARED=['fine','terrKey','G','p','regs','terr','opts','samples','fL','zL','zc','gz','Fa','regionW','hydro','clim','sun','seed','N','oc','airK'];
function deepCopy(x){if(x===null||typeof x!=='object')return x;if(ArrayBuffer.isView(x))return x.slice();if(Array.isArray(x))return x.map(deepCopy);const o={};for(const k of Object.keys(x))o[k]=deepCopy(x[k]);return o;}
function cloneWorld(w){const o={};for(const k of Object.keys(w))o[k]=SHARED.indexOf(k)>=0?w[k]:deepCopy(w[k]);o.opts=Object.assign({},w.opts);return o;}
// places: [{lat, lon}] in radians; returns weatherAt for each, `hours` whole hourly steps ahead
function forecast(w,hours,places,o){const f=cloneWorld(w);const n=Math.round(hours);for(let i=0;i<n;i++)step(f,3600);return places.map(q=>weatherAt(f,q.lat,q.lon,null,o));}

// ---------------------------------------------------------------- the local weather (layer 3)
// bilinear weights on the reduced grid: the two nearest bands, the two nearest cells in each
function interpCells(G,lat,lon){const c=[0,0,0,0],wt=[0,0,0,0];const fi=(lat+Math.PI/2)/G.dphi-0.5;let i0=Math.floor(fi),wy=fi-i0,i1=i0+1;
  if(i0<0){i0=0;i1=0;wy=0;}else if(i1>G.M-1){i0=G.M-1;i1=G.M-1;wy=0;}
  const L=wrap2pi(lon),bi=[i0,i1],bw=[1-wy,wy];
  for(let h=0;h<2;h++){const b=G.bands[bi[h]],n=b.n,fj=L/(TAU/n)-0.5;let j0=Math.floor(fj);const wx=fj-j0;j0=((j0%n)+n)%n;const j1=(j0+1)%n;
    c[2*h]=b.start+j0;wt[2*h]=bw[h]*(1-wx);c[2*h+1]=b.start+j1;wt[2*h+1]=bw[h]*wx;}
  return {c,w:wt};}
// What the Fool feels at a place (lat, lon in radians) and instant: the model's own fields, blended
// between cells and between the model's last two steps, refined by fineAt's terrain factors. t
// must lie within the model's last step (default: the model's time); later hours are forecast().
// o.towerUnbound: thunder may be named (canon: the Tower's office holds the lightning).
function weatherAt(w,lat,lon,t,o){o=o||{};const s=w.s,p=w.p,pv=w.prev,G=w.G,fL=w.fL;let a=1;
  if(t!=null){if(t>s.t+1e-9||t<pv.t-1e-9)throw new Error('weatherAt: the model stands at day '+s.t+' (its last step began at '+pv.t+'); ask forecast() for later hours');a=s.t>pv.t?(t-pv.t)/(s.t-pv.t):1;}
  const iw=interpCells(G,lat,lon);let Tp=0,ux=0,uy=0,uz=0,Wv=0,Cv=0,P=0,RH=0,lw=0,sn=0,li=0,so=0;
  for(let q=0;q<4;q++){const c=iw.c[q],g=iw.w[q];if(g===0)continue;
    const T1=pv.Tp[c]+(s.Tp[c]-pv.Tp[c])*a,W1=pv.W[c]+pv.Wu[c]+(s.W[c]+s.Wu[c]-pv.W[c]-pv.Wu[c])*a;Tp+=g*T1;Wv+=g*W1;
    ux+=g*(pv.U[3*c]+(s.U[3*c]-pv.U[3*c])*a);uy+=g*(pv.U[3*c+1]+(s.U[3*c+1]-pv.U[3*c+1])*a);uz+=g*(pv.U[3*c+2]+(s.U[3*c+2]-pv.U[3*c+2])*a);
    Cv+=g*(pv.Cw[c]+(s.Cw[c]-pv.Cw[c])*a);P+=g*(pv.P[c]+(w.tmp.P[c]-pv.P[c])*a);RH+=g*W1/(p.Wfac*qsat(T1-p.lapse*w.zc[c]));
    const gl=g*fL[c];lw+=gl;sn+=gl*s.snow[c];li+=gl*s.lice[c];so+=gl*s.soil[c];}
  if(lw>0){sn/=lw;li/=lw;so/=lw;}
  const f=fineAt(w,lat,lon,{Tp,U:[ux,uy,uz],P});
  const wx=p.wx,rate=f.P,sf=clamp((1-f.T)/2,0,1),snowRate=rate*sf,speed=Math.hypot(f.wind[0],f.wind[1]),cf=1-Math.exp(-Cv/p.cfW);
  let kind;
  if(rate>=wx.wet){if(sf>=0.5)kind=(snowRate>=wx.blizzSnow&&speed>=wx.blizzWind)?'blizzard':'snow';
    else if(o.towerUnbound&&rate>=wx.thunderP&&f.T>=wx.thunderT&&Cv>=wx.thunderCw)kind='thunderstorm';
    else kind=rate>=wx.heavy?'heavy rain':'rain';}
  else if(RH>=wx.fogRH&&speed<=wx.fogWind&&f.T>-10)kind='fog';
  else kind=cf>=wx.cloudy?'cloud':'clear';
  const rv=riverAt(w,lat,lon);
  return {t:t!=null?t:s.t,kind,T:f.T,wind:f.wind,speed,RH,cloud:cf,cloudWater:Cv,vapour:Wv,precip:rate,rain:rate-snowRate,snowRate,
    snow:sn,landIce:li,soil:so/p.soilCap,river:rv.Q,riverRatio:rv.ratio,oro:f.oro,katabatic:f.katabatic,land:f.land};}
// a weather call at a region's centre
function weatherAtRegion(w,ri,t,o){const r=w.regs[ri];return weatherAt(w,r.lat*D2R,r.lon*D2R,t,o);}
// the river at a place: its cell's discharge (m3/s) and its ratio to the cell's settled-year mean
// under the current sky regime (null until that regime has been settled)
// The fine channel at the place carries the share of its cell's river given by its upstream area against
// the cell's main exit channel (capped at 1); the ratio to the settled mean is the cell's.
function riverAt(w,lat,lon){const c=findCell(w.G,lat,lon),HY=w.hydro,F=w.fine;const Qc=w.tmp.Qr[c];
  const x=Math.min(F.W-1,Math.floor(wrap2pi(lon)/(F.res*D2R))),y=Math.min(F.H-1,Math.max(0,Math.floor((Math.PI/2-lat)/(F.res*D2R)))),px=y*F.W+x,e=HY.exitPx[c];
  const share=F.land[px]&&e>=0&&F.acc[e]>0?Math.min(1,F.acc[px]/F.acc[e]):0,Q=Qc*share;
  const st=w.clim&&(w.clim[regimeOf(w.s.sky,w.s.t)]||w.clim.__last);const Qm=st&&st.mean?st.mean.Q[c]:null;const k=HY.lakeOf[c];
  return {cell:c,pixel:px,share,upstreamKm2:F.acc[px]*A_E*A_E/1e6,Q,Qcell:Qc,Qmean:Qm,ratio:Qm>0?Qc/Qm:null,lake:k>=0?{id:k,fill:HY.lkCap[k]>0?w.s.lake[k]/HY.lkCap[k]:0}:null};}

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
  // face end-points (vertices): the grid's own (gridVertices, shared with the air's streamfunction)
  const GV=gridVertices(G),vs=GV.vs,ve=GV.ve,vcell=GV.vcell;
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
function dynAt(sun,sky,t,p){p=p||PARAMS;sun=sun||SUN_DEFAULT;const ev=[sky.sunT,sky.deathT].filter(x=>x!=null&&x<=t).sort((a,b)=>a-b);
  let d=sun.at({sunT:null,deathT:null},0,p).dynTarget;
  for(let i=0;i<ev.length;i++){const e=ev[i],tg=sun.at(sky,e+1e-9,p).dynTarget,end=i+1<ev.length?ev[i+1]:t;d=tg+(d-tg)*Math.exp(-(end-e)*DAY/p.tauDyn);}
  return d;}

function pet(T){return 0.3+0.17*Math.max(0,T);}               // mm/day, a Thornthwaite-like proxy
// accumulate daily means per cell and per region over one year (or one 28-day window)
function makeStats(w){const N=w.N,R=w.regs.length,D=YEAR_DAYS;return {N,R,D,cellT:new Float32Array(N*D),cellP:new Float32Array(N*D),cellSnow:new Float32Array(N*D),cellIce:new Float32Array(N*D),
  regT:new Float64Array(R*D),regP:new Float64Array(R*D),regSnow:new Float64Array(R*D),count:new Int32Array(D),steer:null,u:new Float64Array(w.G.M),
  mean:{Q:new Float64Array(N),cf:new Float64Array(N),Cw:new Float64Array(N),W:new Float64Array(N),P:new Float64Array(N),E:new Float64Array(N),soil:new Float64Array(N),gw:new Float64Array(N),riv:new Float64Array(N),lice:new Float64Array(N),snow:new Float64Array(N),T:new Float64Array(N),U:new Float64Array(3*N)},nMean:0};}
function accumulate(w,st,day){const {N,p,s,zL,fL,tmp}=w;const o=day*N;
  for(let c=0;c<N;c++){st.cellT[o+c]+=s.Tp[c]-p.lapse*(fL[c]>=0.5?zL[c]:0);st.cellP[o+c]+=tmp.P[c]*DAY;st.cellSnow[o+c]+=s.snow[c];st.cellIce[o+c]+=s.ice[c];}
  for(let r=0;r<st.R;r++){const R=w.regionW[r],S=w.samples;let T=0,P=0,sn=0,sw=0;
    for(let k=0;k<R.idx.length;k++){const i=R.idx[k],c=S.cell[i],wt=S.w[i];T+=wt*(s.Tp[c]-p.lapse*S.z[i]);P+=wt*tmp.P[c];sn+=wt*s.snow[c];sw+=wt;}
    st.regT[r*st.D+day]+=T/sw;st.regP[r*st.D+day]+=P/sw*DAY;st.regSnow[r*st.D+day]+=sn/sw;}
  // zonal-mean eastward wind per band (steering for travelling weather)
  const G=w.G;for(let i=0;i<G.M;i++){const b=G.bands[i];let u=0;for(let j=0;j<b.n;j++){const c=b.start+j,l=G.lon[c];u+=s.U[3*c]*Math.cos(l)-s.U[3*c+2]*Math.sin(l);}st.u[i]+=u/b.n;}
  const m=st.mean,cfW=p.cfW;for(let c=0;c<N;c++){m.Q[c]+=tmp.Qr[c];m.Cw[c]+=s.Cw[c];m.cf[c]+=1-Math.exp(-s.Cw[c]/cfW);m.W[c]+=s.W[c]+s.Wu[c];m.P[c]+=tmp.P[c]*DAY;m.E[c]+=tmp.E[c]*DAY;m.soil[c]+=s.soil[c];m.gw[c]+=s.gw[c];m.riv[c]+=s.riv[c];m.lice[c]+=s.lice[c];m.snow[c]+=s.snow[c];m.T[c]+=s.Tp[c];}
  for(let i=0;i<3*N;i++)m.U[i]+=s.U[i];st.nMean++;
  st.count[day]++;}
function finishStats(w,st){const {N,R,D}=st;let n=0;
  for(let d=0;d<D;d++){const k=st.count[d]||1;n+=st.count[d];for(let c=0;c<N;c++){st.cellT[d*N+c]/=k;st.cellP[d*N+c]/=k;st.cellSnow[d*N+c]/=k;st.cellIce[d*N+c]/=k;}
    for(let r=0;r<R;r++){st.regT[r*D+d]/=k;st.regP[r*D+d]/=k;st.regSnow[r*D+d]/=k;}}
  st.steer=Float64Array.from(st.u,v=>v/(n||1));
  {const m=st.mean,k=st.nMean||1;for(const f of Object.keys(m)){const a=m[f];for(let i=0;i<a.length;i++)a[i]/=k;}}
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
// A settled state with weather in it (v4): v3 required every region's year mean to repeat within tol (0.1 C), which
// a 28-day year of real weather never does (year-to-year region swings of 2-3 C). 'noise' (the default) asks instead
// that the slow stores have stopped moving, judged by their trend over the last three years (a least-squares slope, so
// one noisy year does not decide it): the global mean surface temperature under 0.05 C a year, the deep ocean's mean
// under 0.05 C a year, the land ice under 1% and the lakes under 2% a year. 'regions': v3's rule.
function trend3(H){const q=H.slice(-3),f=k=>(q[2].global[k]-q[0].global[k])/2,r=k=>f(k)/Math.max(1e-9,Math.abs(q[2].global[k]));return {T:f('T'),deep:f('deep'),ice:r('ice'),lake:r('lake')};}
function slowState(w,st){const G=w.G,N=w.N;let A=0,T=0,Ao=0,D=0;for(let c=0;c<N;c++){A+=G.area[c];T+=G.area[c]*st.cell[c].Tm;if(w.oc&&w.ocean.om[c]){Ao+=G.area[c];D+=G.area[c]*w.s.Tod[c];}}
  const L=ledger(w);return {T:T/A,deep:Ao?D/Ao:0,ice:L.lice,lake:L.lake};}
function* spinUpGen(w,key,o){o=o||{};const t0=w.s.t;w.s.sky=skyForRegime(key,t0);
  const sk=w.sun.at(w.s.sky,w.s.t,w.p);w.s.dyn=sk.dynTarget;const chunk=o.chunk||1e9;
  if(w.oc){w.s.ocW=sk.omega;w.s.ocInit=false;w.ocean.meInit=false;}   // a settled sky: the currents start at their target, as dyn does
  const fastDays=o.fastDays!=null?o.fastDays:84,tol=o.tol!=null?o.tol:0.1,maxYears=o.maxYears||6,minYears=o.minYears||2,dt=o.dt||3600,fdt=o.fastDt||10800;
  const total=fastDays*DAY/fdt+maxYears*YEAR_DAYS*DAY/dt;let done=0;
  const dm=w.opts.dailyMean;w.opts.dailyMean=true;const nf=Math.round(fastDays*DAY/fdt);
  for(let i=0;i<nf;i++){step(w,fdt);if(++done%chunk===0)yield done/total;}
  w.opts.dailyMean=!!o.dailyMean;
  const align=(YEAR_DAYS-((w.s.t%YEAR_DAYS)+YEAR_DAYS)%YEAR_DAYS)%YEAR_DAYS;if(align>1e-9)run(w,align,dt);
  const crit=o.criterion||'noise';let prevG=null;const hist=[],slowHist=[];let settling=true,prev=null,prevR=null,st=null,prevMap=(w.clim&&w.clim[key]&&w.clim[key].biome)||null;const spd=Math.round(DAY/dt);
  for(let y=0;y<maxYears;y++){st=makeStats(w);resetBudget(w);const li0=ledger(w).lice,snow0=Float64Array.from(w.s.snow);
    for(let d=0;d<YEAR_DAYS;d++)for(let h=0;h<spd;h++){step(w,dt);accumulate(w,st,d);if(++done%chunk===0)yield done/total;}
    finishStats(w,st);const B=w.bud;st.iceBal={firn:B.firn,calve:B.calve,melt:B.iceMelt,dIce:ledger(w).lice-li0};st.budget=JSON.parse(JSON.stringify({eSea:B.eSea,pSea:B.pSea,eLand:B.eLand,eLake:B.eLake,pLand:B.pLand,mouth:B.mouth,fringe:B.fringe,calve:B.calve,firn:B.firn,iceMelt:B.iceMelt,spill:B.spill,cond:B.cond,cevap:B.cevap,snowLand:B.snowLand}));
    if(o.settle!==false&&settling&&y<(o.settleYears!=null?o.settleYears:1e9)){const per=new Uint8Array(w.N);for(let c=0;c<w.N;c++){let m=1e9;for(let d=0;d<YEAR_DAYS;d++){const v=st.cellSnow[d*w.N+c];if(v<m)m=v;}per[c]=m>1?1:0;}
      st.settle=settleSlow(w,YEAR_DAYS*DAY,Object.assign({},o,{snow0,hist:slowHist,perennial:per,lakes:y<(o.settleLakeYears!=null?o.settleLakeYears:3)}));}const cm=st.cell.map(x=>x.Tm),rm=st.region.map(x=>x.Tm);st.biome=biomeMaps(w,st,prevMap);prevMap=st.biome;
    if(prev){let mc=0,rmsc=0;for(let c=0;c<w.N;c++){const d=Math.abs(cm[c]-prev[c]);if(d>mc)mc=d;rmsc+=d*d;}let mr=0;for(let r=0;r<rm.length;r++)mr=Math.max(mr,Math.abs(rm[r]-prevR[r]));
      const g=slowState(w,st),dg=prevG?{T:Math.abs(g.T-prevG.T),deep:Math.abs(g.deep-prevG.deep),ice:Math.abs(g.ice-prevG.ice)/Math.max(1e-9,g.ice),lake:Math.abs(g.lake-prevG.lake)/Math.max(1e-9,g.lake)}:null;
      hist.push({year:y,maxCell:mc,rmsCell:Math.sqrt(rmsc/w.N),maxRegion:mr,iceBal:st.iceBal,settle:st.settle,global:g,dGlobal:dg});
      const tr=hist.length>=3?trend3(hist):null;if(tr)hist[hist.length-1].trend=tr;
      if(y+1>=minYears&&(crit==='regions'?(mr<tol&&mc<tol*3):(tr&&Math.abs(tr.T)<0.05&&Math.abs(tr.deep)<0.05&&Math.abs(tr.ice)<0.01&&Math.abs(tr.lake)<0.02)))break;
      if(mr<(o.settleUntil!=null?o.settleUntil:0.25))settling=false;}   // the slow stores stop being set once the climate has nearly settled, so the last years run free
    prev=cm;prevR=rm;prevG=slowState(w,st);}
  w.opts.dailyMean=dm;st.key=key;w.clim=w.clim||{};w.clim[key]=st;Object.defineProperty(w.clim,'__last',{value:st,writable:true,configurable:true,enumerable:false});return {key,hist,stats:st};}

// ---------------------------------------------------------------- fine detail from baked terrain factors
// Fixed per-location factors on top of the coarse field. The coarse cell already holds the
// cell-mean elevation, so the lapse correction averages to zero over a cell. bl (optional): the
// coarse values blended to the place ({Tp, U:[x,y,z], P}); without it, the cell's own values.
// v3 adds cold-air drainage (katabatic): air chilled over cold or icy ground runs down the fall
// line, at katV x sqrt(slope / 1%) (capped at 2x) x how chilled the ground is, weakened by day.
function coastNear(w,v,ex,no){const land=w.terr(v[0],v[1],v[2]).land,radii=[0.3,0.6,1.2,2.4,4.8];
  for(let r=0;r<radii.length;r++){const a=radii[r]*D2R;let sx=0,sy=0,n=0;
    for(let j=0;j<12;j++){const b=TAU*j/12,cx=Math.cos(b)*a,cy=Math.sin(b)*a;const q=[v[0]+cx*ex[0]+cy*no[0],v[1]+cx*ex[1]+cy*no[1],v[2]+cx*ex[2]+cy*no[2]];const l=Math.hypot(q[0],q[1],q[2]);
      if(w.terr(q[0]/l,q[1]/l,q[2]/l).land!==land){sx+=Math.cos(b);sy+=Math.sin(b);n++;}}
    if(n){const sg=land?1:-1;return {inland:sg*a,ix:-sg*sx,iy:-sg*sy};}}
  return {inland:(land?1:-1)*6*D2R,ix:0,iy:0};}
function fineAt(w,lat,lon,bl){const p=w.p,G=w.G,s=w.s;const c=findCell(G,lat,lon);const v=dirv(lat,lon);const t=w.terr(v[0],v[1],v[2]);
  const dl=0.25*D2R,ex=[Math.cos(lon),0,-Math.sin(lon)],no=[-Math.sin(lat)*Math.sin(lon),Math.cos(lat),-Math.sin(lat)*Math.cos(lon)];
  const at=(a,b)=>{const q=[v[0]+a*ex[0]+b*no[0],v[1]+a*ex[1]+b*no[1],v[2]+a*ex[2]+b*no[2]];const l=Math.hypot(q[0],q[1],q[2]);return w.terr(q[0]/l,q[1]/l,q[2]/l);};
  const zE=at(dl,0),zW=at(-dl,0),zN=at(0,dl),zS=at(0,-dl);const h=2*dl*A_E;const gx=(zE.elev-zW.elev)/h,gy=(zN.elev-zS.elev)/h;
  const U=bl?bl.U:[s.U[3*c],s.U[3*c+1],s.U[3*c+2]],Tp=bl?bl.Tp:s.Tp[c],Pc=bl?bl.P:w.tmp.P[c];
  const ue=U[0]*ex[0]+U[1]*ex[1]+U[2]*ex[2],un=U[0]*no[0]+U[1]*no[1]+U[2]*no[2];
  const T=Tp-p.lapse*(t.land?t.elev:0);
  // orographic factor: local ascent relative to the cell's resolved ascent
  const gzc=w.gz,wc=U[0]*gzc[3*c]+U[1]*gzc[3*c+1]+U[2]*gzc[3*c+2];const wl=ue*gx+un*gy;
  const oro=clamp(Math.exp(p.kW*1.5*(wl-wc)),0.25,4);
  // valley channelling: in a hollow, the wind turns along the contour
  const ring=(zE.elev+zW.elev+zN.elev+zS.elev)/4,depth=Math.max(0,ring-(t.land?t.elev:0)),ch=clamp(depth/400,0,1);
  let we=ue,wn=un;const gm=Math.hypot(gx,gy);if(gm>1e-6&&ch>0){const ax=-gy/gm,ay=gx/gm,along=ue*ax+un*ay;we=ue*(1-ch)+along*ax*(1+0.4*ch)*ch;wn=un*(1-ch)+along*ay*(1+0.4*ch)*ch;}
  // coastal breeze: land-sea contrast from the coarse field (slope of T on land fraction among neighbours)
  let sxy=0,sxx=0;for(let k=G.nbOff[c];k<G.nbOff[c+1];k++){const j=G.nb[k];const df=w.fL[j]-w.fL[c];sxy+=df*(s.Tp[j]-s.Tp[c]);sxx+=df*df;}
  const contrast=sxx>1e-3?sxy/sxx:0;
  let inl=t.inland,ix,iy;if(inl!==inl){const cn=coastNear(w,v,ex,no);inl=cn.inland;ix=cn.ix;iy=cn.iy;}else{ix=zE.inland-zW.inland;iy=zN.inland-zS.inland;}
  const near=Math.exp(-Math.pow(inl/(1.2*D2R),2));
  let breeze=0;if(near>0.05){const im=Math.hypot(ix,iy)||1;breeze=clamp(contrast*0.25,-4,4)*near;we+=breeze*ix/im;wn+=breeze*iy/im;}
  // cold-air drainage down the fall line
  let kat=0;if(t.land&&gm>1e-6){const cold=Math.max(clamp(-T/10,0,1),1-Math.exp(-(s.lice[c]+s.snow[c])/p.iceAlbW));
    const sk=w.sun.at(s.sky,s.t,p),mu=v[0]*sk.sun[0]+v[1]*sk.sun[1]+v[2]*sk.sun[2],day=mu>0?Math.max(0,1-4*mu):1;
    kat=p.katV*Math.sqrt(Math.min(4,gm/0.01))*cold*day;we-=kat*gx/gm;wn-=kat*gy/gm;}
  return {cell:c,land:t.land,elev:t.land?t.elev:0,T,P:Pc*DAY*oro,oro,wind:[we,wn],channel:ch,breeze,contrast,katabatic:kat};}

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
    w.s.sky=skyForRegime(key,0);w.s.dyn=w.sun.at(w.s.sky,0,w.p).dynTarget;w.opts.dailyMean=true;
    if(o.init&&o.init[key]){w.s.Tp.set(o.init[key].Tp);w.s.Td.set(o.init[key].Tp);w.s.W.set(o.init[key].W);if(o.init[key].Wu)w.s.Wu.set(o.init[key].Wu);w.s.ice.set(o.init[key].ice);w.s.snow.set(o.init[key].snow);w.s.soil.set(o.init[key].soil);}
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
// v4 layout (little-endian, all float64, so a load continues bit-identically where v3's float32 did not):
// a header [version 4, t, dyn, sunT, deathT, seed, N, steps, water total, ice clock, lake count, the sea,
// air truncation, air coefficient count S, reserved x2], then per cell Tp, W, Wu, the lower layer's convective departure bl, snow, sea ice, soil, LH,
// Td, Cw, land ice, groundwater, river, the last step's precipitation rate and discharge, then the lake
// volumes, then the air (its spectral state, 8 S values, and its filtered target, 2 S values), then (with
// currents) the ocean block: its clocks and flags, then every array it carries from step to step (Psi and its
// target, the deep layer, the day's stress accumulator, the Ekman transport, the cached gyre fluxes and Psi's
// gradient, the surface current), so that a load continues bit-identically (v3 saved only Psi and the deep layer).
const SAVE_VERSION=4,SAVE_FIELDS=15,SAVE_HEAD=16;
function oceanArrays(w){const s=w.s,O=w.ocean;return [s.Psi,s.PsiT,s.Tod,s.Uo,O.tauAcc,O.Me,O.Fg,O.gP];}
function saveFields(w){const s=w.s;return [s.Tp,s.W,s.Wu,s.bl,s.snow,s.ice,s.soil,s.LH,s.Td,s.Cw,s.lice,s.gw,s.riv,w.tmp.P,w.tmp.Qr];}
function saveState(w){const s=w.s,N=w.N,L=w.hydro.nLake,S=w.airK.K.S;
  const head=new Float64Array([SAVE_VERSION,s.t,s.dyn,s.sky.sunT==null?NaN:s.sky.sunT,s.sky.deathT==null?NaN:s.sky.deathT,w.seed,N,s.steps,s.total,s.iceClock,L,s.sea,w.p.airT,S,0,0]);
  const F=saveFields(w),body=new Float64Array(SAVE_FIELDS*N+L+10*S);let o=0;
  for(const a of F){body.set(a.subarray(0,N),o);o+=N;}for(let k=0;k<L;k++)body[o++]=s.lake[k];
  body.set(s.air.modes,o);o+=8*S;body.set(s.tgt,o);o+=2*S;
  let ob=null;if(w.oc){const O=w.ocean,a=oceanArrays(w);let n=8;for(const x of a)n+=x.length;ob=new Float64Array(n);
    ob.set([s.ocW,s.ocInit?1:0,O.meInit?1:0,O.fgOk?1:0,O.gPok?1:0,O.day==null?NaN:O.day,O.accT,O.pend],0);let q=8;for(const x of a){ob.set(x,q);q+=x.length;}ob=new Float64Array([O.dpend,...ob]);}
  const buf=new Uint8Array(head.byteLength+body.byteLength+(ob?ob.byteLength:0));buf.set(new Uint8Array(head.buffer),0);buf.set(new Uint8Array(body.buffer),head.byteLength);if(ob)buf.set(new Uint8Array(ob.buffer),head.byteLength+body.byteLength);return buf;}
function loadState(w,buf){const H=8*SAVE_HEAD,head=new Float64Array(buf.slice(0,H).buffer),N=w.N,L=w.hydro.nLake,S=w.airK.K.S;const s=w.s;
  if(head[0]!==SAVE_VERSION)throw new Error('loadState: save version '+head[0]+', this model reads '+SAVE_VERSION+' (a v3 save has no air: start the air from its target instead)');
  if(head[6]!==N||head[10]!==L)throw new Error('loadState: the save is for a different grid or drainage tree');
  if(head[12]!==w.p.airT||head[13]!==S)throw new Error('loadState: the save is for a different air truncation (T'+head[12]+')');
  const nb=SAVE_FIELDS*N+L+10*S,body=new Float64Array(buf.slice(H,H+8*nb).buffer);
  s.t=head[1];s.dyn=head[2];s.sky={sunT:isNaN(head[3])?null:head[3],deathT:isNaN(head[4])?null:head[4]};s.steps=head[7];s.total=head[8];s.iceClock=head[9];s.sea=head[11];
  const F=saveFields(w);let o=0;for(const a of F){a.set(body.subarray(o,o+N));o+=N;}for(let k=0;k<L;k++)s.lake[k]=body[o++];
  s.air.modes.set(body.subarray(o,o+8*S));o+=8*S;s.tgt.set(body.subarray(o,o+2*S));o+=2*S;
  if(w.oc){const O=w.ocean,o0=H+8*nb,a=oceanArrays(w);let n=9;for(const x of a)n+=x.length;
    if(buf.byteLength<o0+8*n)throw new Error('loadState: the save has no ocean block (a world without currents)');
    const f=new Float64Array(buf.slice(o0,o0+8*n).buffer);O.dpend=f[0];s.ocW=f[1];s.ocInit=f[2]===1;O.meInit=f[3]===1;O.fgOk=f[4]===1;O.gPok=f[5]===1;O.day=isNaN(f[6])?null:f[6];O.accT=f[7];O.pend=f[8];
    let q=9;for(const x of a){x.set(f.subarray(q,q+x.length));q+=x.length;}}
  airFields(w);savePrev(w);}

const api={PARAMS,REGIONS,DAY,YEAR_DAYS,SEASON_DAYS,D2R,R2D,TAU,A_E,
  clamp,dirv,fmix,hashU,uni,gauss,fbm,qsat,cloneRegions,applyPlacement,makeTerrain,makeGrid,findCell,gradient,cgSolve,
  skyAt,nextNoon,seasonAt,dailyMeanQ,createWorld,step,run,regionValues,
  DEFAULTS,setupOcean,oceanSolve,oceanStep,currentAt,
  REGIMES,skyForRegime,regimeOf,dynAt,makeStats,accumulate,finishStats,classify,biomeMaps,BIOMES,LIVING,spinUp,spinUpGen,
  fineAt,IDENTITIES,checkIdentities,adjacency,RIM,MOVABLE,angDeg,
  proxyClimate,scorePlacement,searchPlacement,SEED_LAYOUT,saveState,loadState,pet,ROAD_LAT,
  // v3
  SUN_DEFAULT,terrainSampler,SAVE_VERSION,ledger,seaIceTotal,makeBudget,resetBudget,setupHydro,
  fineRoute,routeRivers,lakeSpill,iceStep,settleSlow,rivOpen,cloneWorld,forecast,interpCells,weatherAt,weatherAtRegion,riverAt,coastNear,savePrev,
  // v4
  PRESETS,AIRLIB,setupAir,airFields,airFluxes,airTransport,airTarget,airHeat,gridVertices,satAdjust,convection,slowState,K610,makeEnergyBudget,resetEnergyBudget,airAt,airDiag};
// The searched placement (climate2.test.mjs search, from SEED_LAYOUT, then hand-polished
// with the proxy; see climate-v2-report.md). Not canon: world.md §Layout owns placement.
api.PLACEMENT={regions:{prestige:[-26,30],veil:[55.4,-149.7],bower:[4,60],bastion:[47.6,-19.4],chantry:[10,88],divide:[-20,74],maw:[-6,103],
  dim:[30.9,-55.4],wheelhouse:[59.5,-120.8],assize:[28.5,11.5],gallowwood:[12,-84.4],stillmarsh:[-50,100],confluence:[-30,95],undervault:[18.5,136.5],
  spire:[51.7,-42.9],mere:[-16,150],hollows:[71.2,-27.2]},shape:{seas:[{id:'confluence',dLat:-11,dLon:0,rad:7}]}};
root.TarrockClimate4=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
