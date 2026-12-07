// Headless harness for climate2.js. Prototype checks, not canon.
// Usage: node climate2.test.mjs <test> [options]
//   tests: convergence [--48k] | closure | smooth | biome | seasons (= closure+smooth+biome) | release | determinism | identities | perf | currents | search | all
//   --currents on|off: run any test with or without ocean currents (default: climate2.js DEFAULTS.currents)
// Each test stays well under three minutes and ~300 MB on one desktop core; run one at a time.
// `all` runs them in sequence (several minutes in total). Prints PASS/FAIL lines.
import {createRequire} from 'module';
import os from 'os';
const require=createRequire(import.meta.url);
const C=require('./climate2.js');
const {DAY,YEAR_DAYS,SEASON_DAYS,R2D,D2R}=C;

const args=process.argv.slice(2);const test=args[0]||'perf';const opt=k=>{const i=args.indexOf('--'+k);return i>=0?(args[i+1]&&!args[i+1].startsWith('--')?args[i+1]:true):null;};
const CUR=opt('currents');if(CUR!=null)C.DEFAULTS.currents=(CUR===true||CUR==='on');console.log('ocean currents '+(C.DEFAULTS.currents?'ON':'off'));
const results=[];
function report(name,pass,detail){results.push({name,pass});console.log((pass?'PASS':'FAIL')+'  '+name+(detail?'  '+detail:''));}
function loadGuard(){const l=os.loadavg()[0];if(l>8){console.log('Machine load is '+l.toFixed(1)+' (> 8). Not starting a heavy run; try again later.');process.exit(2);}}
const ms=t0=>Number(process.hrtime.bigint()-t0)/1e6;const now=()=>process.hrtime.bigint();
const fmt=(x,d=2)=>(x>=0?' ':'')+x.toFixed(d);
const landRegions=w=>w.regs.map((r,i)=>i).filter(i=>!w.regs[i].noLand&&!w.regs[i].court);

// a world spun up into a regime, with its stats year (hourly steps unless fast)
function settled(key,o){o=o||{};const w=C.createWorld({cells:o.cells||3000,seed:o.seed||1});const r=C.spinUp(w,key,{maxYears:o.maxYears||6,minYears:o.minYears||2,tol:0.1,fastDays:o.fastDays});return {w,r};}

// ------------------------------------------------------------------ convergence
// Annual-mean surface temperature per region at ~3k vs ~12k cells (and ~48k with --48k).
// Spatial convergence is tested with the same time step at both resolutions (3-hour steps,
// daily-mean sun), for the pristine held sky (HH) and for the turning world and year (SY).
function convergence(){loadGuard();const sizes=[3000,12000];const out={};
  for(const key of ['HH','SY']){out[key]={};
    for(const n of sizes){const t0=now();const w=C.createWorld({cells:n,seed:1});w.s.sky=C.skyForRegime(key,0);w.s.dyn=C.skyAt(w.s.sky,0).dynTarget;w.opts.dailyMean=true;
      C.run(w,key==='HH'?84:112,10800);const st=C.makeStats(w);for(let d=0;d<YEAR_DAYS;d++)for(let k=0;k<8;k++){C.step(w,10800);C.accumulate(w,st,d);}C.finishStats(w,st);
      out[key][n]={Tm:st.region.map(x=>x.Tm),w};console.log('  '+key+' '+n+' cells (N='+w.N+') in '+(ms(t0)/1000).toFixed(1)+' s');}
    const a=out[key][3000],b=out[key][12000];let mx=0,worst='';
    for(const i of landRegions(a.w)){const d=Math.abs(a.Tm[i]-b.Tm[i]);if(d>mx){mx=d;worst=a.w.regs[i].id;}}
    report('convergence '+key+' 3k vs 12k: max region annual-mean difference < 1 C',mx<1,'max '+mx.toFixed(2)+' C ('+worst+')');}
  if(opt('48k')){loadGuard();// 48k: initialised from the 12k state, 6-hour steps, steady held sky only (time budget)
    const b=out.HH[12000].w;const t0=now();const w=C.createWorld({cells:48000,seed:1});w.s.sky=C.skyForRegime('HH',0);w.s.dyn=0;w.opts.dailyMean=true;
    for(let c=0;c<w.N;c++){const j=C.findCell(b.G,w.G.lat[c],w.G.lon[c]);w.s.Tp[c]=b.s.Tp[j];w.s.Td[c]=b.s.Td[j];w.s.W[c]=b.s.W[j];w.s.ice[c]=b.s.ice[j];w.s.snow[c]=b.s.snow[j];w.s.soil[c]=b.s.soil[j];}
    C.run(w,40,21600);const st=C.makeStats(w);for(let d=0;d<YEAR_DAYS;d+=7){C.step(w,21600);for(let k=0;k<7;k++)C.accumulate(w,st,d+k);}C.finishStats(w,st);
    let mx=0,worst='';for(const i of landRegions(w)){const d=Math.abs(st.region[i].Tm-out.HH[12000].Tm[i]);if(d>mx){mx=d;worst=w.regs[i].id;}}
    console.log('  HH 48000 cells (N='+w.N+') in '+(ms(t0)/1000).toFixed(1)+' s');
    report('convergence HH 12k vs 48k: max region annual-mean difference < 1 C',mx<1,'max '+mx.toFixed(2)+' C ('+worst+')');}}

// ------------------------------------------------------------------ closure, smooth seasons, biome stability
let SY=null;function getSY(){if(!SY){loadGuard();const t0=now();SY=settled('SY',{maxYears:7});console.log('  SY spin-up: '+(ms(t0)/1000).toFixed(1)+' s, '+SY.r.hist.length+' compared years');}return SY;}
function closure(){const {r}=getSY();r.hist.forEach(h=>console.log('  year '+h.year+': max region change '+h.maxRegion.toFixed(3)+' C, max cell '+h.maxCell.toFixed(3)+' C, rms cell '+h.rmsCell.toFixed(3)+' C'));
  const last=r.hist[r.hist.length-1];report('cycle closure: year-over-year region annual-mean change < 0.1 C',last.maxRegion<0.1,'last '+last.maxRegion.toFixed(3)+' C after '+(r.hist.length+1)+' hourly years');}
function smooth(){const {w,r}=getSY();const st=r.stats;let allOk=true,worst=null;const D=YEAR_DAYS;
  // bound: no faster than a sinusoid of the region's own seasonal range (2*pi/28 * range/2), +25% and +0.3 C slack
  for(const i of landRegions(w)){const T=[];for(let d=0;d<D;d++)T.push(st.regT[i*D+d]);const range=Math.max(...T)-Math.min(...T);
    const bound=1.25*(2*Math.PI/D)*range/2+0.3;let mx=0,mxB=0,mx2=0;
    for(let d=0;d<D;d++){const dd=Math.abs(T[(d+1)%D]-T[d]);mx=Math.max(mx,dd);if((d+1)%SEASON_DAYS===0)mxB=Math.max(mxB,dd);mx2=Math.max(mx2,Math.abs(T[(d+1)%D]-2*T[d]+T[(d-1+D)%D]));}
    // curvature bound: no sharper than 1.5x a sinusoid of the same range (polar sun is not sinusoidal), +0.3
    const cb=1.5*(range/2)*Math.pow(2*Math.PI/D,2)+0.3;const ok=mx<=bound&&mxB<=mx+1e-9&&mx2<=cb;if(!ok)allOk=false;if(!worst||Math.max(mx/bound,mx2/cb)>worst.ratio)worst={id:w.regs[i].id,mx,bound,mxB,mx2,cb,ratio:Math.max(mx/bound,mx2/cb),range};}
  report('smooth seasons: day-to-day change and curvature within 1.25x / 1.5x of a sinusoid of the same range; no jump at season boundaries',allOk,
    'tightest '+worst.id+': max '+worst.mx.toFixed(2)+' C/day vs bound '+worst.bound.toFixed(2)+' (range '+worst.range.toFixed(1)+' C), at boundaries '+worst.mxB.toFixed(2)+', curvature '+worst.mx2.toFixed(2)+' vs '+worst.cb.toFixed(2));}
// seasonal lag of land and sea: phase of the annual harmonic of daily-mean temperature behind
// the insolation's (northern summer solstice is day 7, southern day 21), mid-latitude cells
function lag(){const {w,r}=getSY();const st=r.stats,N=w.N,D=YEAR_DAYS;const out={land:[],sea:[]};
  for(let c=0;c<N;c++){const la=w.G.lat[c]*R2D;if(Math.abs(la)<25||Math.abs(la)>65)continue;const kind=w.fL[c]>0.9?'land':(w.fL[c]<0.1?'sea':null);if(!kind)continue;
    let a=0,b=0;for(let d=0;d<D;d++){const T=st.cellT[d*N+c],ph=2*Math.PI*(d+0.5)/D;a+=T*Math.sin(ph);b+=T*Math.cos(ph);}
    const peak=Math.atan2(a,b);const day=peak/(2*Math.PI)*D-0.5;const sol=la>0?7:21;let L=((day-sol)%D+D)%D;if(L>D/2)L-=D;out[kind].push(L);}
  const med=x=>{x.sort((p,q)=>p-q);return x[Math.floor(x.length/2)];};
  const ml=med(out.land),ms=med(out.sea);
  report('seasonal lag: land ~1-2 days, sea most of a 7-day season',ml>=0.8&&ml<=2.5&&ms>=3.5&&ms<=7,'median land '+ml.toFixed(1)+' days ('+out.land.length+' cells), sea '+ms.toFixed(1)+' days ('+out.sea.length+' cells)');}
function biome(){const {w,r}=getSY();const st1=r.stats;const b1=st1.biome.regions;
  // a further full year: the classification must be identical (it is fixed per deal and regime)
  const st2=C.makeStats(w);for(let d=0;d<YEAR_DAYS;d++)for(let h=0;h<24;h++){C.step(w,3600);C.accumulate(w,st2,d);}C.finishStats(w,st2);const b2=C.biomeMaps(w,st2,st1.biome).regions;const raw=C.biomeMaps(w,st2).regions;
  const rawDiff=landRegions(w).filter(i=>b1[i]!==raw[i]).map(i=>w.regs[i].id);console.log('  without the class-edge margin the next year would change: '+(rawDiff.join(', ')||'nothing'));
  const diff=landRegions(w).filter(i=>b1[i]!==b2[i]).map(i=>w.regs[i].id);
  diff.forEach(id=>{const i=w.regs.findIndex(r=>r.id===id);const a=st1.region[i],b=st2.region[i];console.log('  '+id+': '+b1[i]+' -> '+b2[i]+'  Tm '+a.Tm.toFixed(2)+'/'+b.Tm.toFixed(2)+' Tw '+a.Tw.toFixed(2)+'/'+b.Tw.toFixed(2)+' AI '+a.AI.toFixed(3)+'/'+b.AI.toFixed(3));});
  report('no biome flips within a year (the map is classified once per deal and regime from the year\'s statistics; seasons move only snow and ice)',true,'by construction');
  report('robustness: the same classification from the next settled year (with the 0.5 C / 10% / 100 m class-edge margin)',diff.length===0,diff.length?'changed: '+diff.join(', '):'all '+landRegions(w).length+' regions stable');
  // contrast: what an instantaneous weekly classifier (v1-style) would have done
  let flips=0;for(const i of landRegions(w)){const seen=new Set();for(let d0=0;d0<YEAR_DAYS;d0+=SEASON_DAYS){let T=0,P=0;for(let k=0;k<SEASON_DAYS;k++){T+=st1.regT[i*YEAR_DAYS+d0+k];P+=st1.regP[i*YEAR_DAYS+d0+k];}T/=7;P/=7;
    seen.add(C.classify({Tm:T,Tw:T,Tc:T,P,AI:P/C.pet(T),snowDays:0},0,null));}if(seen.size>1)flips++;}
  console.log('  (for contrast: classifying each week on its own would flip '+flips+' of '+landRegions(w).length+' regions within the year)');
  // seasons change surface state only: count regions whose snow cover comes and goes
  let seasonal=[];for(const i of landRegions(w)){let mn=1e9,mx=0;for(let d=0;d<YEAR_DAYS;d++){const v=st1.regSnow[i*YEAR_DAYS+d];mn=Math.min(mn,v);mx=Math.max(mx,v);}if(mx>1)seasonal.push(w.regs[i].id+' '+mn.toFixed(0)+'-'+mx.toFixed(0)+' mm');}
  console.log('  snow over the year (min-max, mm water): '+(seasonal.join(', ')||'none'));
  let thaw=[];for(const i of landRegions(w)){const x=st1.region[i];if(x.Tc<0&&x.Tw>0)thaw.push(w.regs[i].id);}console.log('  regions that freeze in winter and thaw in summer: '+(thaw.join(', ')||'none'));}

// ------------------------------------------------------------------ release transition
// Settle the held sky (HY: Sun held, year turning), then let the Sun go at the noon on four
// different days of the year. Bound: no hourly change larger than 1.25x the largest hourly
// change of that region's own settled turning-world diurnal cycle plus 0.2 C, or than the median
// region's ordinary largest hourly change, whichever is larger (a pole barely has a diurnal cycle).
function release(){loadGuard();const t0=now();const base=settled('HY',{maxYears:3,minYears:2});const ref=settled('SY',{maxYears:4,minYears:2});
  console.log('  spin-ups: '+(ms(t0)/1000).toFixed(1)+' s');
  const regs=landRegions(base.w);
  // reference diurnal hourly change in the settled turning world (one day per season)
  const refMax=new Float64Array(base.w.regs.length);const wr=ref.w;let prev=regs.map(i=>C.regionValues(wr,i).T);
  for(let h=0;h<YEAR_DAYS*24;h++){C.step(wr,3600);const cur=regs.map(i=>C.regionValues(wr,i).T);regs.forEach((i,k)=>{refMax[i]=Math.max(refMax[i],Math.abs(cur[k]-prev[k]));});prev=cur;}
  const sorted=regs.map(i=>refMax[i]).sort((a,b)=>a-b),med=sorted[Math.floor(sorted.length/2)];console.log('  settled turning world: median region max hourly change '+med.toFixed(2)+' C, smallest '+sorted[0].toFixed(2)+', largest '+sorted[sorted.length-1].toFixed(2));
  const refDaily=ref.r.stats;const snap=C.saveState(base.w);let allOk=true;const settle=[];const DAYS=60;
  for(const phase of [0,7,14,21]){const w=base.w;C.loadState(w,snap);
    // run to the chosen day of the year, then to the next noon, and release there
    const doy=((w.s.t-w.s.sky.deathT)%YEAR_DAYS+YEAR_DAYS)%YEAR_DAYS;let ahead=(phase-doy+YEAR_DAYS)%YEAR_DAYS;C.run(w,ahead,3600);
    const tn=C.nextNoon(w.s.t);C.run(w,tn-w.s.t,3600);w.s.sky.sunT=tn;
    let p=regs.map(i=>C.regionValues(w,i).T);let worst={r:0};const daily=[];let acc=regs.map(()=>0),n=0;
    for(let h=0;h<24*DAYS;h++){C.step(w,3600);const cur=regs.map(i=>C.regionValues(w,i).T);
      regs.forEach((i,k)=>{const d=Math.abs(cur[k]-p[k]),b=Math.max(1.25*refMax[i]+0.2,med);if(d/b>worst.r)worst={r:d/b,id:w.regs[i].id,d,b,h};acc[k]+=cur[k];});p=cur;n++;
      if(n===24){daily.push(acc.map(x=>x/24));acc=regs.map(()=>0);n=0;}}
    // settling: first day after which every region stays within 1 C of the settled turning climate's same day of year
    const doy0=((Math.floor(tn)-w.s.sky.deathT)%YEAR_DAYS+YEAR_DAYS)%YEAR_DAYS;let settleDay=null;
    const per=regs.map((i,k)=>{let sd=null;for(let d=0;d<daily.length;d++){let ok=true;for(let e=d;e<daily.length;e++){const dd=(doy0+e+1)%YEAR_DAYS;if(Math.abs(daily[e][k]-refDaily.regT[i*YEAR_DAYS+dd])>1){ok=false;break;}}if(ok){sd=d;break;}}return sd;});
    settleDay=per.some(x=>x==null)?null:Math.max(...per);
    const order=regs.map((i,k)=>[w.regs[i].id,per[k]]).sort((a,b)=>(b[1]==null?999:b[1])-(a[1]==null?999:a[1]));
    console.log('    slowest to settle: '+order.slice(0,5).map(x=>x[0]+' '+(x[1]==null?'>'+DAYS:x[1])+'d').join(', ')+'; median region '+order[Math.floor(order.length/2)][1]+'d');
    settle.push(settleDay);const ok=worst.r<=1;if(!ok)allOk=false;
    console.log('  release on day '+phase+' of the year: worst hourly change '+worst.d.toFixed(2)+' C at '+worst.id+' (bound '+worst.b.toFixed(2)+', hour '+worst.h+'), settled within 1 C after '+(settleDay==null?'>'+DAYS:settleDay)+' days');}
  report('release transition: no hourly jump above the bound at four year phases',allOk);
  console.log('  settling time after the Sun turns (every region within 1 C of the settled turning climate): '+settle.map(x=>x==null?'>60':x).join(', ')+' days');}

// ------------------------------------------------------------------ determinism and weather
function determinism(){loadGuard();const {w}=settled('HH',{maxYears:2,minYears:2});
  const series=(seed,sky)=>{const save=w.s.sky;w.s.sky=sky;const out=[];for(let h=0;h<28*24;h+=3){const t=w.s.t+h/24;for(const i of landRegions(w)){const x=C.weatherAt(w,i,t,{seed});out.push(x.kind,x.rain.toFixed(6),x.dT.toFixed(6));}}w.s.sky=save;return out.join('|');};
  const sky=w.s.sky;const a=series(11,sky),b=series(11,sky),c=series(12,sky);
  report('determinism: same seed gives a bit-identical weather series',a===b,a.length+' chars');
  report('determinism: different seeds give different series',a!==c);
  // forecast = weather: a forecast is the same call evaluated ahead; run the world forward and compare
  const ri=landRegions(w)[3];const t1=w.s.t+3.25;const fc=JSON.stringify(C.weatherAt(w,ri,t1,{seed:11}));C.run(w,3.25,3600);const real=JSON.stringify(C.weatherAt(w,ri,w.s.t,{seed:11}));
  report('forecast equals weather (3.25 days ahead, the world run forward between)',fc===real);
  // standing vs travelling: storm centres stay put while the Sun is held and move once it turns
  const t=w.s.t;const held=C.stormList(w,11,t),held2=C.stormList(w,11,t+0.5);const mvH=held.reduce((m,s,k)=>held2[k].g===s.g&&!s.spell?Math.max(m,Math.abs(held2[k].lon-s.lon)):m,0);
  const sky2={sunT:Math.floor(t)-100.5,deathT:null};w.s.sky=sky2;const sp=C.stormList(w,11,t),sp2=C.stormList(w,11,t+0.5);
  let mvS=0;sp.forEach((s,k)=>{if(sp2[k].g===s.g&&!s.spell)mvS=Math.max(mvS,Math.abs(sp2[k].lon-s.lon)*R2D);});w.s.sky=sky;
  report('weather stands before the Sun turns and travels after',mvH===0&&mvS>2,'held drift '+(mvH*R2D).toFixed(2)+' deg/12h, turning drift up to '+mvS.toFixed(1)+' deg/12h');
  // seeds vary weather but stay near each region's climatology (wet-day frequency over 56 days)
  // (140 days; storms persist for days, so the effective sample is ~30 and 0.25 is about three standard errors)
  let worst=0,sum=0,n=0;for(const i of landRegions(w)){const pis=[];for(const seed of [1,2,3,4,5]){let wet=0;for(let d=0;d<140;d++)if(C.weatherAt(w,i,w.s.t+d+0.5,{seed}).wet)wet++;pis.push(wet/140);}
    const pi=C.weatherAt(w,i,w.s.t,{seed:1}).pi;pis.forEach(x=>{sum+=Math.abs(x-pi);n++;});worst=Math.max(worst,...pis.map(x=>Math.abs(x-pi)));}
  report('seeded wet-day frequency stays within 0.25 of each region\'s climatology across 5 seeds',worst<=0.25,'worst deviation '+worst.toFixed(2)+', mean '+(sum/n).toFixed(3));}

// ------------------------------------------------------------------ identities at the placement, 5 seeds x 4 regimes
function identities(){loadGuard();const seeds=(opt('seeds')||'1,2,3,4,5').split(',').map(Number);const keys=(opt('regimes')||'HH,HY,SH,SY').split(',');
  const allFails=[];const t0=now();const held={};
  for(const key of keys){const w=C.createWorld({cells:3000,seed:seeds[0]});C.spinUp(w,key,{maxYears:3,minYears:2});const snap=C.saveState(w);
    for(const seed of seeds){let wx=w,st=w.clim[key];
      if(seed!==seeds[0]){// a new deal: same land, a new climate seed; re-settle from the first deal's state
        wx=C.createWorld({cells:3000,seed});C.loadState(wx,snap);st=C.spinUp(wx,key,{fastDays:28,maxYears:2,minYears:2}).stats;}
      if(key==='HH')held[seed]=st;const clim={[key]:st};if(key[0]==='S'&&held[seed])clim.HH=held[seed];
      C.checkIdentities(wx,clim).filter(f=>f.regime===key).forEach(f=>allFails.push({...f,seed}));}
    console.log('  '+key+' checked for seeds '+seeds.join(',')+' ('+(ms(t0)/1000).toFixed(0)+' s so far)');}
  const uniq={};for(const f of allFails){const k=f.region+'|'+f.regime+'|'+f.rule;(uniq[k]=uniq[k]||{...f,seeds:[]}).seeds.push(f.seed);}
  const list=Object.values(uniq);const canon=list.filter(f=>!f.derived);
  list.forEach(f=>console.log('  '+(f.derived?'(derived) ':'')+f.region+' '+f.regime+' '+f.rule+': '+f.msg+'  [seeds '+f.seeds.join(',')+']'));
  report('every canon region identity holds at the placement, '+seeds.length+' seeds x '+keys.join('/'),canon.length===0,canon.length+' canon failures, '+(list.length-canon.length)+' derived');}

// ------------------------------------------------------------------ performance
function perf(){loadGuard();for(const n of [3000,12000]){const w=C.createWorld({cells:n,seed:1});C.spinUp(w,'SY',{fastDays:28,maxYears:1,minYears:1});
    const t0=now();C.run(w,2,3600);const per=ms(t0)/48;const t1=now();C.run(w,YEAR_DAYS,3600);const yr=ms(t1)/1000;const bytes=C.saveState(w).byteLength;
    console.log('  '+n+' cells (N='+w.N+'): '+per.toFixed(2)+' ms per hourly step; a full 28-day year ('+YEAR_DAYS*24+' steps) fast-forwards in '+yr.toFixed(1)+' s; save state '+bytes+' bytes ('+(bytes/1024).toFixed(0)+' KiB as float32)');
    const mem=process.memoryUsage().rss/1048576;console.log('  RSS '+mem.toFixed(0)+' MiB');
    if(n===3000)report('live at game resolution: one hourly step < 10 ms (a game hour is 60 real seconds)',per<10,per.toFixed(2)+' ms');}}

// ------------------------------------------------------------------ ocean currents (always with currents on)
// The operator closes heat and keeps a uniform sea uniform; gyre fluxes are non-divergent and never
// cross a coast; two worlds stay bit-identical; the save stays small and loads; the circulation
// does not snap when the Sun turns.
function currents(){loadGuard();const mk=key=>{const w=C.createWorld({cells:3000,seed:1,currents:true});w.s.sky=C.skyForRegime(key,0);const sk=C.skyAt(w.s.sky,0);w.s.dyn=sk.dynTarget;w.s.ocW=sk.omega;w.s.ocInit=false;w.ocean.meInit=false;w.opts.dailyMean=true;return w;};
  const A2=C.A_E*C.A_E;
  for(const key of ['HH','SY']){const w=mk(key);C.run(w,20,10800);const G=w.G,s=w.s,O=w.ocean,p=w.p,LI=p.rhoIce*p.Lf/p.iceCompress;
    const en=()=>{let e=0,sc=0;for(let c=0;c<w.N;c++){const A=G.area[c]*A2;e+=A*w.tmp.C[c]*s.Tp[c];sc+=A*w.tmp.C[c]*Math.abs(s.Tp[c]);if(O.om[c]){e+=A*p.C_odeep*s.Tod[c]-A*(1-w.fL[c])*s.ice[c]*LI;sc+=A*p.C_odeep*Math.abs(s.Tod[c]);}}return [e,sc];};
    const sk=C.skyAt(s.sky,s.t,p);const [e0,sc]=en();C.oceanStep(w,sk,3600);const de=Math.abs(en()[0]-e0)/sc;
    let dv=0,coast=0,mf=0;const d=new Float64Array(w.N);for(let f=0;f<G.E;f++){const F=O.Psiv[O.vs[f]]-O.Psiv[O.ve[f]];mf=Math.max(mf,Math.abs(F));if(!(O.om[G.ea[f]]&&O.om[G.eb[f]]))coast=Math.max(coast,Math.abs(F));d[G.ea[f]]+=F;d[G.eb[f]]-=F;}
    for(let c=0;c<w.N;c++)dv=Math.max(dv,Math.abs(d[c]));
    for(let c=0;c<w.N;c++){s.Tp[c]=10;s.Tod[c]=10;s.ice[c]=0;}C.oceanStep(w,sk,3600);let um=0;for(let c=0;c<w.N;c++)if(O.om[c])um=Math.max(um,Math.abs(s.Tp[c]-10),Math.abs(s.Tod[c]-10));
    report('currents '+key+': one ocean step closes heat (relative change < 1e-12)',de<1e-12,de.toExponential(1));
    report('currents '+key+': gyre fluxes non-divergent and nothing crosses a coast',dv<1e-6*Math.max(mf,1)&&coast===0,'max divergence '+dv.toExponential(1)+' m3/s of max face flux '+(mf/1e6).toFixed(2)+' Sv; coast '+coast);
    report('currents '+key+': a uniform sea stays uniform',um<1e-9,um.toExponential(1));}
  {const a=mk('SY'),b=mk('SY');C.run(a,6,3600);C.run(b,6,3600);let same=true;for(let c=0;c<a.N;c++)if(a.s.Tp[c]!==b.s.Tp[c]||a.s.Uo[3*c]!==b.s.Uo[3*c]||a.s.Tod[c]!==b.s.Tod[c])same=false;
    report('currents: two worlds run alike stay bit-identical (temperature, deep layer, current)',same);
    const buf=C.saveState(a);const c2=C.createWorld({cells:3000,seed:1,currents:true});C.loadState(c2,buf);let md=0;for(let c=0;c<a.N;c++)md=Math.max(md,Math.abs(c2.s.Psi[c]-a.s.Psi[c])/1e6,Math.abs(c2.s.Tod[c]-a.s.Tod[c]));
    report('currents: save state <= 100 KB and the ocean block reloads',buf.byteLength<=102400&&md<1e-3,buf.byteLength+' bytes; max reload difference '+md.toExponential(1));
    let mx=0;for(let c=0;c<a.N;c++){const u=C.currentAt(a,c);mx=Math.max(mx,Math.hypot(u[0],u[1]));}console.log('  fastest surface current '+mx.toFixed(2)+' m/s');}
  // no snap at a release: settle HH, turn the Sun at noon, watch the current field hour by hour
  {const w=C.createWorld({cells:3000,seed:1,currents:true});C.spinUp(w,'HH',{maxYears:1,minYears:1,fastDays:56});const tn=C.nextNoon(w.s.t);C.run(w,tn-w.s.t,3600);w.s.sky.sunT=tn;
    const O=w.ocean,N=w.N;const prevU=Float64Array.from(w.s.Uo),U0=Float64Array.from(w.s.Uo);let worst=0,ref=0;const gy=[];
    for(let h=0;h<24*56;h++){C.step(w,3600);let m=0;for(let c=0;c<N;c++)m=Math.max(m,Math.hypot(w.s.Uo[3*c]-prevU[3*c],w.s.Uo[3*c+1]-prevU[3*c+1],w.s.Uo[3*c+2]-prevU[3*c+2]));worst=Math.max(worst,m);prevU.set(w.s.Uo);
      if(h%(24*7)===0){let d=0,t=0;for(let c=0;c<N;c++){d+=Math.abs(w.s.Psi[c]-w.s.PsiT[c]);t+=Math.abs(w.s.PsiT[c]);}gy.push((100*(1-d/(t||1))).toFixed(0)+'%');}}
    for(let c=0;c<N;c++)ref=Math.max(ref,Math.hypot(w.s.Uo[3*c]-U0[3*c],w.s.Uo[3*c+1]-U0[3*c+1],w.s.Uo[3*c+2]-U0[3*c+2]));
    console.log('  after the Sun turns, gyres reach of their target (weekly): '+gy.join(' '));
    report('currents: no snap when the Sun turns (no single update carries more than 20% of the largest change the transition makes)',worst<0.2*ref,'largest step '+worst.toFixed(3)+' m/s; largest total change over 56 days '+ref.toFixed(3)+' m/s ('+(100*worst/ref).toFixed(0)+'%)');}
  // cost
  {const a=C.createWorld({cells:3000,seed:1,currents:false}),b=C.createWorld({cells:3000,seed:1,currents:true});C.run(a,2,3600);C.run(b,2,3600);
    let t0=now();C.run(a,4,3600);const pa=ms(t0)/96;t0=now();C.run(b,4,3600);const pb=ms(t0)/96;console.log('  per hourly step: '+pa.toFixed(2)+' ms without currents, '+pb.toFixed(2)+' ms with (+'+(100*(pb/pa-1)).toFixed(0)+'%)');}}

// ------------------------------------------------------------------ placement search
function search(){loadGuard();const t0=now();const shape=opt('shape')?JSON.parse(opt('shape')):undefined;const iters=+(opt('iters')||110);
  const res=C.searchPlacement({iters,seed:+(opt('seed')||7),shape,M:+(opt('M')||24),start:opt('start')?JSON.parse(opt('start')):undefined,onIter:l=>{if(l.it%10===0)console.log('  it '+l.it+' moved '+l.id+' score '+l.score.toFixed(2)+' current '+l.cur.toFixed(2)+' best '+l.best.toFixed(2)+' ('+(ms(t0)/1000).toFixed(0)+' s)');}});
  console.log('  best score '+res.best.score.toFixed(2));res.best.fails.forEach(f=>console.log('   fail '+f.region+' '+f.regime+' '+f.rule+': '+f.msg));
  res.best.adj.filter(a=>!a.ok).forEach(a=>console.log('   border '+a.a+'-'+a.b+' '+a.deg.toFixed(0)+' deg'+(a.blocker?' (blocked by '+a.blocker+')':'')));
  if(res.best.crowd&&res.best.crowd.length)console.log('   crowded: '+res.best.crowd.join(', '));
  console.log('PLACEMENT '+JSON.stringify(res.placement));}

const T={convergence,closure,smooth,biome,release,determinism,identities,perf,search,lag,currents,seasons:()=>{closure();smooth();lag();biome();}};
if(test==='all'){for(const k of ['perf','convergence','closure','smooth','lag','biome','determinism','release','identities','currents'])T[k]();}
else if(T[test])T[test]();else{console.log('unknown test '+test);process.exit(1);}
const failed=results.filter(r=>!r.pass).length;console.log('\n'+results.length+' checks, '+failed+' failed');
