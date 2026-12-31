// Golden vectors for the climate model, v3 (docs/design/technical.md §The sky and the world underneath,
// "Golden test vectors"). Runs the fixed reference implementation, tools/climate-vectors/climate3.js,
// and writes tools/climate-vectors/climate-vectors.json, which a port (C#, Tarrock.Shared or an engine)
// must match within the stated tolerance.
//
// Usage (repo root, node 22, no installs, no network):
//   node tools/climate-vectors/generate.mjs
//
// What is in the file (all deterministic; arrays of numbers are little-endian base64, named *_f64 / *_f32 / *_i32):
//  - params: every model constant (climate3.js PARAMS, with the storms' steering table), and the units.
//  - grid: the reduced lat-lon grid (bands, per-cell centre, area, faces with their weights, lengths, normals,
//    neighbour lists), so a port can check its own grid builder.
//  - inputs: the terrain-derived per-cell inputs (land fraction, mean land height, cell-mean height, its gradient,
//    the deal's anomaly for seeds 1 and 2), so a port needs no terrain code to replay.
//  - drainage: the tree and the lakes (receivers, ice receivers, filled heights, flood order, travel times,
//    distances, widths, lake membership, capacity, outlets, river mouths).
//  - initial: two stated initial states, the settled held world (HH) and the settled turning world (SY), each
//    from seed 1 after climate3.js spinUp(..., {maxYears:4, minYears:2}) from createWorld({cells:3000, seed:1}),
//    stored in the v3 save format (saveState; loadState reads it). Every run starts from one of them, loaded.
//  - runs: seeds 1 and 2 in HH and SY, the Sun released at the next clock noon from HH, and Death released at
//    once from HH. For each: the full saved state after step 1, step 24 and day 7 (step 168), the water ledger
//    there, the sun direction used at every step, and the hourly series over the first 3 days at 60 sample
//    cells of every output a port must match.
//  - weather: weatherAt answers at 40 places and instants, with and without the Tower unbound.
//  - maths: which Math functions the model calls, and the measured growth of a last-bit difference.
import {createRequire} from 'module';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {fileURLToPath} from 'url';

const here=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(here,'..','..');
const outFile=path.join(here,'climate-vectors.json');
const require=createRequire(import.meta.url);
const modelFile=path.join(here,'climate3.js');
const C=require(modelFile);
const {DAY,R2D,D2R}=C;

const b64=(Ctor,a)=>Buffer.from(new Ctor(a).buffer).toString('base64');
const f64=a=>b64(Float64Array,a),f32=a=>b64(Float32Array,a),i32=a=>b64(Int32Array,a);
const t0=Date.now();const log=s=>console.log(s);

// ------------------------------------------------------------------ the two stated initial states (seed 1, settled)
log('settling HH and SY (seed 1)...');
const init={};for(const key of ['HH','SY']){const w=C.createWorld({cells:3000,seed:1});C.spinUp(w,key,{maxYears:4,minYears:2});init[key]={save:C.saveState(w),t:w.s.t,sky:Object.assign({},w.s.sky)};log('  '+key+' at day '+w.s.t.toFixed(4));}
const ref=C.createWorld({cells:3000,seed:1});const G=ref.G,N=ref.N,HY=ref.hydro,P=ref.p;

// ------------------------------------------------------------------ grid, inputs, drainage
const grid={M:G.M,N,E:G.E,dphi:G.dphi,bands:G.bands.map(b=>[b.ps,b.pn,b.pc,b.n,b.start]),lat_f64:f64(G.lat),lon_f64:f64(G.lon),area_f64:f64(G.area),X_f64:f64(G.X),
  faceA_i32:i32(G.ea),faceB_i32:i32(G.eb),faceW_f64:f64(G.ew),faceL_f64:f64(G.eL),faceNormal_f64:f64(G.en),nbOff_i32:i32(G.nbOff),nb_i32:i32(G.nb)};
const anomaly={};for(const seed of [1,2]){const w=C.createWorld({cells:3000,seed});anomaly[seed]=f64(w.Fa);}
const inputs={landFraction_f64:f64(ref.fL),landHeight_f64:f64(ref.zL),cellHeight_f64:f64(ref.zc),cellHeightGradient_f64:f64(ref.gz),anomaly_f64:anomaly,
  oceanCells:ref.oc?{count:ref.ocean.no,index_i32:i32(ref.ocean.oidx)}:null};
const drainage={note:'receiver codes: >= 0 a cell; -1 the sea; -2-k lake k',recv_i32:i32(HY.recv),recvIce_i32:i32(HY.recvI),next_i32:i32(HY.nxt),filledHeight_f64:f64(HY.zF),floodOrder_i32:i32(HY.ord),
  floodFrom_i32:i32(HY.fr),tau_f64:f64(HY.tau),distance_f64:f64(HY.dI),width_f64:f64(HY.wI),iceBed_f64:f64(HY.zI),lakeOf_i32:i32(HY.lakeOf),land:Array.from(HY.land),
  fineNetwork:(()=>{const F=ref.fine,h=a=>crypto.createHash('md5').update(Buffer.from(a.buffer)).digest('hex');return {note:'routed once per terrain by climate3.js fineRoute on a '+F.res+' deg raster ('+F.W+' x '+F.H+'); a port may load the coarse tree above as baked data; these checksums check a port that re-routes',width:F.W,height:F.H,receiver_md5:h(F.rcv),accumulation_md5:h(F.acc),order_md5:h(F.order)};})(),exitPixel_i32:i32(HY.exitPx),
  lakes:HY.lakes.map((L,k)=>({cells:L.cells,level:L.level,capacity:HY.lkCap[k],area:HY.lkA[k],outlet:HY.lkOut[k]})),mouths:Array.from(HY.mouths),topo_i32:i32(HY.topo),upstreamArea_f64:f64(HY.up)};

// ------------------------------------------------------------------ runs
// sample cells: 60, spread over the grid by a fixed stride, plus every region's centre cell
const sample=[];for(let k=0;k<40;k++)sample.push(Math.floor((k+0.5)*N/40));for(const r of ref.regionW)if(sample.indexOf(r.center)<0&&sample.length<60)sample.push(r.center);
const OUT=['T','windEast','windNorth','vapour','cloudWater','cloudFraction','precip','snowfall','snow','soil','groundwater','river','discharge','landIce','seaIce','currentEast','currentNorth'];
function sampleRow(w){const s=w.s,row=[];for(const c of sample){const T=s.Tp[c]-P.lapse*(w.fL[c]>=0.5?w.zL[c]:0),l=w.G.lon[c],la=w.G.lat[c];
    const ue=s.U[3*c]*Math.cos(l)-s.U[3*c+2]*Math.sin(l),un=-s.U[3*c]*Math.sin(la)*Math.sin(l)+s.U[3*c+1]*Math.cos(la)-s.U[3*c+2]*Math.sin(la)*Math.cos(l);const cu=C.currentAt(w,c);
    row.push(T,ue,un,s.W[c],s.Cw[c],1-Math.exp(-s.Cw[c]/P.cfW),w.tmp.P[c]*DAY,w.tmp.P[c]*DAY*w.tmp.sf[c],s.snow[c],s.soil[c],s.gw[c],s.riv[c],w.tmp.Qr[c],s.lice[c],s.ice[c],cu[0],cu[1]);}return row;}
function snapshot(w){const L=C.ledger(w);return {t:w.s.t,steps:w.s.steps,state_b64:Buffer.from(C.saveState(w)).toString('base64'),sea:L.sea,ledger:L};}
const runs=[];const weather=[];
const places=[];for(let k=0;k<13;k++){const la=Math.asin(2*((k*0.618034)%1)-1),lo=(k*2.39996)%(2*Math.PI);places.push({lat:la,lon:lo});}
function runOne(name,key,seed,setup){const w=C.createWorld({cells:3000,seed});C.loadState(w,init[key].save);if(setup)setup(w);
  const run={name,initial:key,seed,sky:Object.assign({},w.s.sky),t0:w.s.t,snapshots:{},sun:[],series:[]};
  for(let k=1;k<=168;k++){const sk=w.sun.at(w.s.sky,w.s.t+1/48,P);run.sun.push([w.s.t+1/48,sk.sun[0],sk.sun[1],sk.sun[2]]);C.step(w,3600);
    if(k<=72&&seed===1)run.series.push(...sampleRow(w));   // series for the seed-1 runs (seed 2 differs only in its storms and anomaly; its snapshots are kept)
    if(k===1||k===24||k===168)run.snapshots['step'+k]=snapshot(w);
    if(name==='seed1-SY'&&(k===24||k===48||k===72)||name==='sun-release'&&k===36){for(const q of places.slice(0,name==='sun-release'?4:12))weather.push({run:name,step:k,lat:q.lat,lon:q.lon,plain:C.weatherAt(w,q.lat,q.lon),towerUnbound:C.weatherAt(w,q.lat,q.lon,null,{towerUnbound:true})});}}
  run.sun_f64=f64(run.sun.flat());delete run.sun;if(run.series.length){run.series_f32=f32(run.series);run.seriesShape=[72,sample.length,OUT.length];}delete run.series;runs.push(run);log('  run '+name+' done');}
runOne('seed1-HH','HH',1);runOne('seed2-HH','HH',2);runOne('seed1-SY','SY',1);runOne('seed2-SY','SY',2);
runOne('sun-release','HH',1,w=>{w.s.sky.sunT=C.nextNoon(w.s.t);});
runOne('death-release','HH',1,w=>{w.s.sky.deathT=w.s.t;});

// ------------------------------------------------------------------ how fast a last-bit difference grows (for the port's tolerance)
function growth(key){const a=C.createWorld({cells:3000,seed:1}),b=C.createWorld({cells:3000,seed:1});C.loadState(a,init[key].save);C.loadState(b,init[key].save);
  for(let c=0;c<N;c++)b.s.Tp[c]*=1+Number.EPSILON;   // one unit in the last place
  const out={};for(let k=1;k<=168;k++){C.step(a,3600);C.step(b,3600);if(k===1||k===24||k===168){let dT=0,dW=0,dQ=0,dQr=0;for(let c=0;c<N;c++){dT=Math.max(dT,Math.abs(a.s.Tp[c]-b.s.Tp[c]));dW=Math.max(dW,Math.abs(a.s.W[c]-b.s.W[c])/(1e-3+a.s.W[c]));dQ=Math.max(dQ,Math.abs(a.tmp.P[c]-b.tmp.P[c])*DAY);dQr=Math.max(dQr,Math.abs(a.tmp.Qr[c]-b.tmp.Qr[c])/(1+a.tmp.Qr[c]));}
    out['step'+k]={maxTempK:dT,maxVapourRel:dW,maxPrecipMmDay:dQ,maxDischargeRel:dQr};}}return out;}
log('measuring the growth of a last-bit difference...');const sens={HH:growth('HH'),SY:growth('SY')};

// ------------------------------------------------------------------ write
const src=fs.readFileSync(modelFile);const params=Object.assign({},P);
const out={
  about:'Golden vectors for the climate model v3: technical.md §The sky and the world underneath. Generated by tools/climate-vectors/generate.mjs from tools/climate-vectors/climate3.js; do not edit by hand.',
  reference:{file:'tools/climate-vectors/climate3.js',md5:crypto.createHash('md5').update(src).digest('hex'),saveVersion:C.SAVE_VERSION},
  units:'time in game days (1 day = 86400 game seconds, one step = 3600 s); temperature deg C; water in mm (kg/m2); rates in the series in mm/day; discharge m3/s; wind and currents m/s (east, north); directions are unit vectors in the ground frame (+Y north pole, longitude 0 = the Noonlands on +Z, +X at longitude +90); ledger sums are mm x unit-sphere area',
  tolerance:{recommended:'see maths.recommendation',step1:{tempK:1e-6,relative:1e-6},step24:{tempK:0.02,relative:0.005},day7:{tempK:0.05,relative:0.02},ledgerRelative:1e-10},
  params,constants:{DAY,YEAR_DAYS:C.YEAR_DAYS,A_E:C.A_E,STORM_NORM:C.STORM_NORM},
  grid,inputs,drainage,
  initial:{HH:{t:init.HH.t,sky:init.HH.sky,state_b64:Buffer.from(init.HH.save).toString('base64')},SY:{t:init.SY.t,sky:init.SY.sky,state_b64:Buffer.from(init.SY.save).toString('base64')},
    how:'climate3.js createWorld({cells:3000, seed:1}) then spinUp(w, key, {maxYears:4, minYears:2}), saved with saveState; runs load it with loadState into createWorld({cells:3000, seed}) (the sea is re-derived on load)'},
  sampleCells:sample,seriesOutputs:OUT,seriesNote:'per run: 72 hourly rows (after steps 1..72), each sampleCells.length x seriesOutputs.length float32, cell-major. T is the land temperature (cell-mean land height) on land cells, the surface on sea cells; precip and snowfall are mm/day; discharge is the cell river\'s outflow (m3/s).',
  runs,weather,
  maths:{functions:['Math.exp','Math.pow','Math.log (seeded Gaussian only)','Math.sqrt','Math.hypot','Math.sin','Math.cos','Math.tan (daily-mean sun only)','Math.asin','Math.acos','Math.floor','Math.round','Math.abs','Math.max','Math.min','Math.imul (hashing, exact)'],
    lastBitGrowth:sens,
    recommendation:'Hashing (fmix, Math.imul, >>> 0) must match bit for bit: it is integer maths. Everything else: exp, pow, log, sin, cos, tan, asin, acos and hypot may differ in the last bit between V8 and .NET, and the conjugate-gradient solvers stop on a tolerance, so a last-bit difference can change an iteration count. lastBitGrowth shows what one unit in the last place on the temperature becomes after 1, 24 and 168 steps. Measured here: in the held world a last-bit change stays below 1e-9 K for a week, but in the turning world it reaches 3e-3 K within a day (a solver iteration count or a threshold flips) and then stays there. Compare step 1 to 1e-6 (absolute, deg C and mm) and 1e-6 relative; step 24 to 0.02 deg C and 0.5% relative; day 7 to 0.05 deg C and 2% relative per cell; and the water ledger to 1e-10 relative of the water off the sea at every snapshot (the port computes its own ledger: closure holds in any arithmetic).'}};
const json=JSON.stringify(out);fs.writeFileSync(outFile,json+'\n');
const md5=crypto.createHash('md5').update(json+'\n').digest('hex');
log('wrote '+path.relative(repo,outFile)+' ('+(json.length/1e6).toFixed(2)+' MB, md5 '+md5+') in '+((Date.now()-t0)/1000).toFixed(0)+' s');
log('last-bit growth: '+JSON.stringify(sens));
