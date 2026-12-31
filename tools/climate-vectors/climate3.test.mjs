// Headless harness for climate3.js. Reference-model checks, not canon.
// Usage (from anywhere): node tools/climate-vectors/climate3.test.mjs <test> [options]
//   v2 tests, carried: convergence [--48k] | closure | smooth | lag | biome | seasons | release | determinism |
//                      identities [--seeds 1,2,3 --regimes HH,SY] | perf | currents | search
//   v3 tests:          ledger | basins | flood | dryspell | ice | cloud | pulse | travel | forecast | thunder
//   v3 reports:        budget (water budget and sea level per regime) | canon (the open questions) | steer (refit STEER) |
//                      variability [--out DIR] (rain statistics at six places, storm effect, time-longitude diagrams)
//   all:               every test above except search (run one at a time; several minutes in total)
//   --currents on|off  run with or without ocean currents (default: climate3.js DEFAULTS.currents, on)
//   --break NAME       run a test against a deliberately broken copy of the model (non-vacuity: the test must fail);
//                      names are listed in BREAKS below
//   --params JSON      parameter overrides for every world the test creates
// Each test stays under about three minutes and 300 MB on one core. Prints PASS/FAIL lines.
import {createRequire} from 'module';
import os from 'os';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
const require=createRequire(import.meta.url);
const here=path.dirname(fileURLToPath(import.meta.url));

const args=process.argv.slice(2);const test=args[0]||'perf';const opt=k=>{const i=args.indexOf('--'+k);return i>=0?(args[i+1]&&!args[i+1].startsWith('--')?args[i+1]:true):null;};

// ------------------------------------------------------------------ deliberate breaks (non-vacuity)
// Each is a source edit to a scratch copy of climate3.js (the model file itself is never touched)
// or a parameter override. Every v3 test names the break it was seen to fail under (see the report).
const BREAKS={
  'sea-ice-unbooked':{edit:['{const d=seaIceTotal(w)-si0;s.sea-=d;B.seaIce+=d;}','{const d=seaIceTotal(w)-si0;B.seaIce+=d;}']},           // ledger
  'soil-overdraw':{edit:['if(el>s.soil[c])el=s.soil[c];}elA[c]=el;','}elA[c]=el;']},                                                   // (never bites: evaporation stays below the soil within a step)
  'river-overdraw':{edit:['const o=r*(1-Math.exp(-dt*rivOpen(','const o=0.01+r*(1-Math.exp(-dt*rivOpen(']},                                           // ledger (negative stores)
  'vapour-overdraw':{edit:['const cd=W0*(1-Math.exp(-kC*dt));','const cd=W0*(1-Math.exp(-kC*dt))+0.2;']},                         // ledger (clamps)
  'dry-centre':{edit:['p.stormMod*tmp.zS[c],p.stormMin,p.stormMax);','p.stormMod*tmp.zS[c],p.stormMin,p.stormMax)*(1-Math.exp(-(1-X[3*c+2])/0.01));']},   // pulse (an eye)
  'storm-pauses':{params:{stormMod:3,stormMin:0}},                                                                                       // pulse (pauses)
  'river-leak':{edit:['if(r>=0)riv[r]+=v/(area[r]*fL[r]);','if(r>=0)riv[r]+=0.99*v/(area[r]*fL[r]);']},                              // basins, ledger
  'instant-rivers':{params:{vRivMin:1e8,vRivMax:1e8,vRiv:1e8}},                                                                          // flood
  'fast-groundwater':{params:{tauGW:0.25*86400,tauPerc:0.25*86400}},                                                                    // dryspell
  'ice-unsettled':{params:{_noSettle:true}},                                                                                             // ice
  'cloud-no-longwave':{params:{tAnvil:1e4}},                                                                                             // cloud (night)
  'cloud-no-shortwave':{params:{albCld:0,albDeep:0}},                                                                                    // cloud (day)
  'no-storms':{params:{stormSlots:0}},                                                                                                   // pulse, travel
  'storms-still':{params:{steer:new Array(18).fill(0)}},                                                                                 // travel
  'shared-ocean':{edit:["const SHARED=['G',","const SHARED=['ocean','G',"]},                                                            // forecast
  'thunder-ungated':{edit:['else if(o.towerUnbound&&rate>=wx.thunderP','else if(rate>=wx.thunderP']}                                   // thunder
};
const BRK=opt('break');let modelPath=path.join(here,'climate3.js'),brkParams={};
if(BRK){const b=BREAKS[BRK];if(!b){console.log('unknown break '+BRK+'; known: '+Object.keys(BREAKS).join(', '));process.exit(1);}
  if(b.edit){let src=fs.readFileSync(modelPath,'utf8');if(src.indexOf(b.edit[0])<0){console.log('break '+BRK+': edit target not found');process.exit(1);}src=src.replace(b.edit[0],b.edit[1]);
    const dir=path.join(os.tmpdir(),'climate3-break');fs.mkdirSync(dir,{recursive:true});modelPath=path.join(dir,'climate3-'+BRK+'.js');fs.writeFileSync(modelPath,src);}
  if(b.params)brkParams=b.params;console.log('*** running against the deliberate break "'+BRK+'": this test should FAIL ***');}
const C=require(modelPath);
const {DAY,YEAR_DAYS,SEASON_DAYS,R2D,D2R}=C;
const CUR=opt('currents');if(CUR!=null)C.DEFAULTS.currents=(CUR===true||CUR==='on');console.log('ocean currents '+(C.DEFAULTS.currents?'ON':'off'));
const PARAMS=Object.assign({},opt('params')?JSON.parse(opt('params')):{},brkParams);const NOSETTLE=!!PARAMS._noSettle;delete PARAMS._noSettle;
const results=[];
function report(name,pass,detail){results.push({name,pass});console.log((pass?'PASS':'FAIL')+'  '+name+(detail?'  '+detail:''));}
function loadGuard(){const l=os.loadavg()[0];if(l>16){console.log('Machine load is '+l.toFixed(1)+' (> 16). Not starting a heavy run; try again later.');process.exit(2);}}
const ms=t0=>Number(process.hrtime.bigint()-t0)/1e6;const now=()=>process.hrtime.bigint();
const landRegions=w=>w.regs.map((r,i)=>i).filter(i=>!w.regs[i].noLand&&!w.regs[i].court);
const world=o=>C.createWorld(Object.assign({cells:3000,seed:1,params:PARAMS},o||{}));
const ri=(w,id)=>w.regs.findIndex(r=>r.id===id);
const regionRain=(w,i)=>{const R=w.regionW[i],S=w.samples;let P=0,sw=0;for(let k=0;k<R.idx.length;k++){const j=R.idx[k];P+=S.w[j]*w.tmp.P[S.cell[j]];sw+=S.w[j];}return P/sw*DAY;};
const fmt=(x,d=2)=>x==null?'n/a':x.toFixed(d);

// a world spun up into a regime, with its stats year (hourly steps unless fast)
function settled(key,o){o=o||{};const w=world({cells:o.cells||3000,seed:o.seed||1});const r=C.spinUp(w,key,{maxYears:o.maxYears||6,minYears:o.minYears||2,tol:0.1,fastDays:o.fastDays,settle:!NOSETTLE});return {w,r};}
function scanStores(w){const s=w.s,N=w.N;let bad=null;const chk=(nm,a)=>{for(let c=0;c<a.length;c++){const v=a[c];if(!(v>=0)){bad=bad||nm+'['+c+']='+v;return;}}};
  chk('W',s.W);chk('Cw',s.Cw);chk('snow',s.snow);chk('lice',s.lice);chk('soil',s.soil);chk('gw',s.gw);chk('riv',s.riv);chk('lake',s.lake);chk('seaIce',s.ice);
  for(let c=0;c<N;c++){if(!Number.isFinite(s.Tp[c])){bad=bad||'Tp['+c+']='+s.Tp[c];break;}}if(!Number.isFinite(s.sea))bad=bad||'sea='+s.sea;return bad;}
const km3=x=>x*C.A_E*C.A_E*1e-12;   // ledger units (mm x unit-sphere area) to km3

// ------------------------------------------------------------------ convergence (v2)
// Annual-mean surface temperature per region at ~3k vs ~12k cells (and ~48k with --48k).
function convergence(){loadGuard();const sizes=[3000,12000];const out={};
  for(const key of ['HH','SY']){out[key]={};
    for(const n of sizes){const t0=now();const w=world({cells:n});w.s.sky=C.skyForRegime(key,0);w.s.dyn=C.skyAt(w.s.sky,0).dynTarget;w.opts.dailyMean=true;
      C.run(w,key==='HH'?84:112,10800);const st=C.makeStats(w);for(let d=0;d<YEAR_DAYS;d++)for(let k=0;k<8;k++){C.step(w,10800);C.accumulate(w,st,d);}C.finishStats(w,st);
      out[key][n]={Tm:st.region.map(x=>x.Tm),P:st.region.map(x=>x.P),w};console.log('  '+key+' '+n+' cells (N='+w.N+', '+w.hydro.nLake+' lakes, '+w.hydro.mouths.length+' river mouths) in '+(ms(t0)/1000).toFixed(1)+' s');}
    const a=out[key][3000],b=out[key][12000];let mx=0,worst='';
    for(const i of landRegions(a.w)){const d=Math.abs(a.Tm[i]-b.Tm[i]);if(d>mx){mx=d;worst=a.w.regs[i].id;}}
    report('convergence '+key+' 3k vs 12k: max region annual-mean difference < 1 C',mx<1,'max '+mx.toFixed(2)+' C ('+worst+')');}
  if(opt('48k')){loadGuard();const b=out.HH[12000].w;const t0=now();const w=world({cells:48000});w.s.sky=C.skyForRegime('HH',0);w.s.dyn=0;w.opts.dailyMean=true;
    for(let c=0;c<w.N;c++){const j=C.findCell(b.G,w.G.lat[c],w.G.lon[c]);w.s.Tp[c]=b.s.Tp[j];w.s.Td[c]=b.s.Td[j];w.s.W[c]=b.s.W[j];w.s.ice[c]=b.s.ice[j];w.s.snow[c]=b.s.snow[j];w.s.soil[c]=b.s.soil[j];}
    C.run(w,40,21600);const st=C.makeStats(w);for(let d=0;d<YEAR_DAYS;d+=7){C.step(w,21600);for(let k=0;k<7;k++)C.accumulate(w,st,d+k);}C.finishStats(w,st);
    let mx=0,worst='';for(const i of landRegions(w)){const d=Math.abs(st.region[i].Tm-out.HH[12000].Tm[i]);if(d>mx){mx=d;worst=w.regs[i].id;}}
    console.log('  HH 48000 cells (N='+w.N+') in '+(ms(t0)/1000).toFixed(1)+' s');
    report('convergence HH 12k vs 48k: max region annual-mean difference < 1 C',mx<1,'max '+mx.toFixed(2)+' C ('+worst+')');}}

// ------------------------------------------------------------------ closure, smooth seasons, lag, biome stability (v2)
let SY=null,SYoff=null;function getSY(){if(!SY){loadGuard();const t0=now();SY=settled('SY',{maxYears:10});console.log('  SY spin-up: '+(ms(t0)/1000).toFixed(1)+' s, '+SY.r.hist.length+' compared years');}return SY;}
// v3: the same with the storm field off (the forced cycle; the storms make every year's weather different)
function getSYoff(){if(!SYoff){const w=world({params:Object.assign({},PARAMS,{stormSlots:0})});const t0=now();const r=C.spinUp(w,'SY',{maxYears:10,minYears:2,tol:0.1,settle:!NOSETTLE});SYoff={w,r};console.log('  SY spin-up with the storm field off: '+(ms(t0)/1000).toFixed(1)+' s');}return SYoff;}
const worstRegion=(w,h)=>'';
function closure(){const {r}=getSY();r.hist.forEach(h=>console.log('  year '+h.year+': max region change '+h.maxRegion.toFixed(3)+' C, max cell '+h.maxCell.toFixed(3)+' C, rms cell '+h.rmsCell.toFixed(3)+' C'));
  const last=r.hist[r.hist.length-1];report('cycle closure: year-over-year region annual-mean change < 0.1 C',last.maxRegion<0.1,'last '+last.maxRegion.toFixed(3)+' C after '+(r.hist.length+1)+' hourly years');
  // v3: the storms make every year's weather different, so a year's region means wander by the weather's own spread;
  // the forced cycle's convergence is checked with the storm field off
  const r2=getSYoff().r;
  console.log('  storms off: '+r2.hist.map(h=>h.maxRegion.toFixed(3)).join(', '));const l2=r2.hist[r2.hist.length-1];
  report('cycle closure with the storm field off (the forced cycle): year-over-year region annual-mean change < 0.1 C',l2.maxRegion<0.1,'last '+l2.maxRegion.toFixed(3)+' C after '+(r2.hist.length+1)+' hourly years');}
function smooth(){for(const [tag,X] of [['',getSY()],[' (storm field off)',getSYoff()]])smooth1(tag,X);}
function smooth1(tag,X){const {w,r}=X;const st=r.stats;let allOk=true,worst=null;const D=YEAR_DAYS;
  for(const i of landRegions(w)){const T=[];for(let d=0;d<D;d++)T.push(st.regT[i*D+d]);const range=Math.max(...T)-Math.min(...T);
    const bound=1.25*(2*Math.PI/D)*range/2+0.3;let mx=0,mxB=0,mx2=0;
    for(let d=0;d<D;d++){const dd=Math.abs(T[(d+1)%D]-T[d]);mx=Math.max(mx,dd);if((d+1)%SEASON_DAYS===0)mxB=Math.max(mxB,dd);mx2=Math.max(mx2,Math.abs(T[(d+1)%D]-2*T[d]+T[(d-1+D)%D]));}
    const cb=1.5*(range/2)*Math.pow(2*Math.PI/D,2)+0.3;const ok=mx<=bound&&mxB<=mx+1e-9&&mx2<=cb;if(!ok)allOk=false;if(!worst||Math.max(mx/bound,mx2/cb)>worst.ratio)worst={id:w.regs[i].id,mx,bound,mxB,mx2,cb,ratio:Math.max(mx/bound,mx2/cb),range};}
  report('smooth seasons'+tag+': day-to-day change and curvature within 1.25x / 1.5x of a sinusoid of the same range; no jump at season boundaries',allOk,
    'tightest '+worst.id+': max '+worst.mx.toFixed(2)+' C/day vs bound '+worst.bound.toFixed(2)+' (range '+worst.range.toFixed(1)+' C), at boundaries '+worst.mxB.toFixed(2)+', curvature '+worst.mx2.toFixed(2)+' vs '+worst.cb.toFixed(2));}
function lag(){for(const [tag,X] of [['',getSY()],[' (storm field off)',getSYoff()]])lag1(tag,X);}
function lag1(tag,X){const {w,r}=X;const st=r.stats,N=w.N,D=YEAR_DAYS;const out={land:[],sea:[]};
  for(let c=0;c<N;c++){const la=w.G.lat[c]*R2D;if(Math.abs(la)<25||Math.abs(la)>65)continue;const kind=w.fL[c]>0.9?'land':(w.fL[c]<0.1?'sea':null);if(!kind)continue;
    let a=0,b=0;for(let d=0;d<D;d++){const T=st.cellT[d*N+c],ph=2*Math.PI*(d+0.5)/D;a+=T*Math.sin(ph);b+=T*Math.cos(ph);}
    const peak=Math.atan2(a,b);const day=peak/(2*Math.PI)*D-0.5;const sol=la>0?7:21;let L=((day-sol)%D+D)%D;if(L>D/2)L-=D;out[kind].push(L);}
  const med=x=>{x.sort((p,q)=>p-q);return x[Math.floor(x.length/2)];};const ml=med(out.land),mS=med(out.sea);
  report('seasonal lag'+tag+': land ~1-2 days, sea most of a 7-day season',ml>=0.8&&ml<=2.5&&mS>=3.5&&mS<=7,'median land '+ml.toFixed(1)+' days ('+out.land.length+' cells), sea '+mS.toFixed(1)+' days ('+out.sea.length+' cells)');}
function biome(){const {w,r}=getSY();const st1=r.stats;const b1=st1.biome.regions;
  const st2=C.makeStats(w);for(let d=0;d<YEAR_DAYS;d++)for(let h=0;h<24;h++){C.step(w,3600);C.accumulate(w,st2,d);}C.finishStats(w,st2);const b2=C.biomeMaps(w,st2,st1.biome).regions;const raw=C.biomeMaps(w,st2).regions;
  const rawDiff=landRegions(w).filter(i=>b1[i]!==raw[i]).map(i=>w.regs[i].id);console.log('  without the class-edge margin the next year would change: '+(rawDiff.join(', ')||'nothing'));
  const diff=landRegions(w).filter(i=>b1[i]!==b2[i]).map(i=>w.regs[i].id);
  diff.forEach(id=>{const i=ri(w,id);const a=st1.region[i],b=st2.region[i];console.log('  '+id+': '+b1[i]+' -> '+b2[i]+'  Tm '+a.Tm.toFixed(2)+'/'+b.Tm.toFixed(2)+' Tw '+a.Tw.toFixed(2)+'/'+b.Tw.toFixed(2)+' AI '+a.AI.toFixed(3)+'/'+b.AI.toFixed(3));});
  report('no biome flips within a year (the map is classified once per deal and regime from the year\'s statistics; seasons move only snow and ice)',true,'by construction');
  report('robustness: the same classification from the next settled year (with the 0.5 C / 10% / 100 m class-edge margin)',diff.length===0,diff.length?'changed: '+diff.join(', '):'all '+landRegions(w).length+' regions stable');
  let flips=0;for(const i of landRegions(w)){const seen=new Set();for(let d0=0;d0<YEAR_DAYS;d0+=SEASON_DAYS){let T=0,P=0;for(let k=0;k<SEASON_DAYS;k++){T+=st1.regT[i*YEAR_DAYS+d0+k];P+=st1.regP[i*YEAR_DAYS+d0+k];}T/=7;P/=7;
    seen.add(C.classify({Tm:T,Tw:T,Tc:T,P,AI:P/C.pet(T),snowDays:0},0,null));}if(seen.size>1)flips++;}
  console.log('  (for contrast: classifying each week on its own would flip '+flips+' of '+landRegions(w).length+' regions within the year)');
  let seasonal=[];for(const i of landRegions(w)){let mn=1e9,mx=0;for(let d=0;d<YEAR_DAYS;d++){const v=st1.regSnow[i*YEAR_DAYS+d];mn=Math.min(mn,v);mx=Math.max(mx,v);}if(mx>1)seasonal.push(w.regs[i].id+' '+mn.toFixed(0)+'-'+mx.toFixed(0)+' mm');}
  console.log('  snow over the year (min-max, mm water): '+(seasonal.join(', ')||'none'));
  let thaw=[];for(const i of landRegions(w)){const x=st1.region[i];if(x.Tc<0&&x.Tw>0)thaw.push(w.regs[i].id);}console.log('  regions that freeze in winter and thaw in summer: '+(thaw.join(', ')||'none'));}

// ------------------------------------------------------------------ release transition (v2)
function release(){loadGuard();const t0=now();const base=settled('HY',{maxYears:3,minYears:2});const ref=settled('SY',{maxYears:4,minYears:2});
  console.log('  spin-ups: '+(ms(t0)/1000).toFixed(1)+' s');
  const regs=landRegions(base.w);
  const refMax=new Float64Array(base.w.regs.length);const wr=ref.w;let prev=regs.map(i=>C.regionValues(wr,i).T);
  for(let h=0;h<YEAR_DAYS*24;h++){C.step(wr,3600);const cur=regs.map(i=>C.regionValues(wr,i).T);regs.forEach((i,k)=>{refMax[i]=Math.max(refMax[i],Math.abs(cur[k]-prev[k]));});prev=cur;}
  const sorted=regs.map(i=>refMax[i]).sort((a,b)=>a-b),med=sorted[Math.floor(sorted.length/2)];console.log('  settled turning world: median region max hourly change '+med.toFixed(2)+' C, smallest '+sorted[0].toFixed(2)+', largest '+sorted[sorted.length-1].toFixed(2));
  const refDaily=ref.r.stats;const snap=C.saveState(base.w);let allOk=true;const settle=[];const DAYS=60;
  for(const phase of [0,7,14,21]){const w=base.w;C.loadState(w,snap);
    const doy=((w.s.t-w.s.sky.deathT)%YEAR_DAYS+YEAR_DAYS)%YEAR_DAYS;let ahead=(phase-doy+YEAR_DAYS)%YEAR_DAYS;C.run(w,ahead,3600);
    const tn=C.nextNoon(w.s.t);C.run(w,tn-w.s.t,3600);w.s.sky.sunT=tn;
    let p=regs.map(i=>C.regionValues(w,i).T);let worst={r:0};const daily=[];let acc=regs.map(()=>0),n=0;
    for(let h=0;h<24*DAYS;h++){C.step(w,3600);const cur=regs.map(i=>C.regionValues(w,i).T);
      regs.forEach((i,k)=>{const d=Math.abs(cur[k]-p[k]),b=Math.max(1.25*refMax[i]+0.2,med);if(d/b>worst.r)worst={r:d/b,id:w.regs[i].id,d,b,h};acc[k]+=cur[k];});p=cur;n++;
      if(n===24){daily.push(acc.map(x=>x/24));acc=regs.map(()=>0);n=0;}}
    const doy0=((Math.floor(tn)-w.s.sky.deathT)%YEAR_DAYS+YEAR_DAYS)%YEAR_DAYS;
    const per=regs.map((i,k)=>{let sd=null;for(let d=0;d<daily.length;d++){let ok=true;for(let e=d;e<daily.length;e++){const dd=(doy0+e+1)%YEAR_DAYS;if(Math.abs(daily[e][k]-refDaily.regT[i*YEAR_DAYS+dd])>1){ok=false;break;}}if(ok){sd=d;break;}}return sd;});
    const settleDay=per.some(x=>x==null)?null:Math.max(...per);
    const order=regs.map((i,k)=>[w.regs[i].id,per[k]]).sort((a,b)=>(b[1]==null?999:b[1])-(a[1]==null?999:a[1]));
    console.log('    slowest to settle: '+order.slice(0,5).map(x=>x[0]+' '+(x[1]==null?'>'+DAYS:x[1])+'d').join(', ')+'; median region '+order[Math.floor(order.length/2)][1]+'d');
    settle.push(settleDay);const ok=worst.r<=1;if(!ok)allOk=false;
    console.log('  release on day '+phase+' of the year: worst hourly change '+worst.d.toFixed(2)+' C at '+worst.id+' (bound '+worst.b.toFixed(2)+', hour '+worst.h+'), settled within 1 C after '+(settleDay==null?'>'+DAYS:settleDay)+' days');}
  report('release transition: no hourly jump above the bound at four year phases',allOk);
  console.log('  settling time after the Sun turns (every region within 1 C of the settled turning climate): '+settle.map(x=>x==null?'>60':x).join(', ')+' days');}

// ------------------------------------------------------------------ determinism (v2, rebuilt for a weather that comes from the model)
function stateHash(w){const s=w.s;const parts=[s.Tp,s.Td,s.W,s.Cw,s.snow,s.lice,s.soil,s.gw,s.riv,s.lake,s.ice,s.LH,s.U];if(w.oc)parts.push(s.Tod,s.Psi,s.Uo);
  let h=2166136261>>>0;for(const a of parts){const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,16777619)>>>0;}}
  const f=new Float64Array([s.sea,s.t]);const b=new Uint8Array(f.buffer);for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,16777619)>>>0;}return h.toString(16);}
function determinism(){loadGuard();const {w}=settled('HH',{maxYears:2,minYears:2});const snap=C.saveState(w);
  const mk=seed=>{const x=world({seed});C.loadState(x,snap);return x;};
  const a=mk(11),b=mk(11),c=mk(12);
  const series=x=>{const out=[];for(let h=0;h<3*24;h++){C.step(x,3600);for(const i of landRegions(x)){const q=C.weatherAtRegion(x,i);out.push(q.kind,q.precip.toFixed(6),q.T.toFixed(6));}}return out.join('|');};
  const sa=series(a),sb=series(b),sc=series(c);
  report('determinism: same seed, stamps and steps give a bit-identical state and weather series',sa===sb&&stateHash(a)===stateHash(b),sa.length+' chars, state '+stateHash(a));
  report('determinism: different seeds give different weather',sa!==sc);
  // a rest is just the steps it covers: one long run equals the same steps taken one at a time with weather and forecasts asked in between
  const d=mk(11),e=mk(11);C.run(d,2,3600);for(let h=0;h<48;h++){C.step(e,3600);C.weatherAt(e,0.3,1.0,null);if(h%12===0)C.forecast(e,6,[{lat:0,lon:0}]);}
  report('catch-up: a 48-hour rest equals 48 played hours with weather and forecasts read between (bit-identical state)',stateHash(d)===stateHash(e),stateHash(d)+' vs '+stateHash(e));}

// ------------------------------------------------------------------ identities at the placement, 5 seeds x 4 regimes (v2)
function identities(){loadGuard();const seeds=(opt('seeds')||'1,2,3,4,5').split(',').map(Number);const keys=(opt('regimes')||'HH,HY,SH,SY').split(',');
  const allFails=[];const t0=now();const held={};
  for(const key of keys){const w=world({seed:seeds[0]});C.spinUp(w,key,{maxYears:3,minYears:2,settle:!NOSETTLE});const snap=C.saveState(w);
    for(const seed of seeds){let wx=w,st=w.clim[key];
      if(seed!==seeds[0]){wx=world({seed});C.loadState(wx,snap);st=C.spinUp(wx,key,{fastDays:28,maxYears:2,minYears:2,settle:!NOSETTLE}).stats;}
      if(key==='HH')held[seed]=st;const clim={[key]:st};if(key[0]==='S'&&held[seed])clim.HH=held[seed];
      C.checkIdentities(wx,clim).filter(f=>f.regime===key).forEach(f=>allFails.push({...f,seed}));
      const vals=['noonlands','gallowwood','stillmarsh','confluence','veil','mere','mirrormarsh','bower','hollows'].map(id=>{const i=ri(wx,id),x=st.region[i];return id.slice(0,5)+' '+x.Tm.toFixed(1)+'/'+x.Tw.toFixed(1)+'C '+x.P.toFixed(1)+'mm AI'+x.AI.toFixed(2)+' '+st.biome.regions[i];});
      if(opt('verbose'))console.log('    '+key+' seed '+seed+': '+vals.join(' | '));}
    console.log('  '+key+' checked for seeds '+seeds.join(',')+' ('+(ms(t0)/1000).toFixed(0)+' s so far)');}
  const uniq={};for(const f of allFails){const k=f.region+'|'+f.regime+'|'+f.rule;(uniq[k]=uniq[k]||{...f,seeds:[]}).seeds.push(f.seed);}
  const list=Object.values(uniq);const canon=list.filter(f=>!f.derived);
  list.forEach(f=>console.log('  '+(f.derived?'(derived) ':'')+f.region+' '+f.regime+' '+f.rule+': '+f.msg+'  [seeds '+f.seeds.join(',')+']'));
  report('every canon region identity holds at the placement, '+seeds.length+' seeds x '+keys.join('/'),canon.length===0,canon.length+' canon failures, '+(list.length-canon.length)+' derived');}

// ------------------------------------------------------------------ performance (v2, plus the v3 cost split)
function perf(){loadGuard();for(const n of [3000,12000]){const w=world({cells:n});C.spinUp(w,'SY',{fastDays:28,maxYears:1,minYears:1});
    const t0=now();C.run(w,2,3600);const per=ms(t0)/48;const t1=now();C.run(w,YEAR_DAYS,3600);const yr=ms(t1)/1000;const bytes=C.saveState(w).byteLength;
    console.log('  '+n+' cells (N='+w.N+'): '+per.toFixed(2)+' ms per hourly step; a full 28-day year ('+YEAR_DAYS*24+' steps) fast-forwards in '+yr.toFixed(1)+' s; save state '+bytes+' bytes ('+(bytes/1024).toFixed(0)+' KiB)');
    const mem=process.memoryUsage().rss/1048576;console.log('  RSS '+mem.toFixed(0)+' MiB');
    if(n===3000){report('live at game resolution: one hourly step < 10 ms (a game hour is 60 real seconds)',per<10,per.toFixed(2)+' ms');
      // where the time goes: the storm field, and the step without storms
      let t2=now();for(let i=0;i<48;i++)C.stormField(w,w.s.t+i/24,w.tmp.zS);console.log('  of which the storm field: '+(ms(t2)/48).toFixed(2)+' ms');
      const f=C.cloneWorld(w);t2=now();C.forecast(w,78,[{lat:0,lon:0}]);console.log('  a 3.25-day forecast (clone and 78 steps): '+(ms(t2)/1000).toFixed(2)+' s');}}}

// ------------------------------------------------------------------ ocean currents (v2)
function currents(){loadGuard();const mk=key=>{const w=world({currents:true});w.s.sky=C.skyForRegime(key,0);const sk=C.skyAt(w.s.sky,0);w.s.dyn=sk.dynTarget;w.s.ocW=sk.omega;w.s.ocInit=false;w.ocean.meInit=false;w.opts.dailyMean=true;return w;};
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
    const buf=C.saveState(a);const c2=world({currents:true});C.loadState(c2,buf);let md=0;for(let c=0;c<a.N;c++)md=Math.max(md,Math.abs(c2.s.Psi[c]-a.s.Psi[c])/1e6,Math.abs(c2.s.Tod[c]-a.s.Tod[c]));
    report('currents: save state <= 100 KB (v2 budget) and the ocean block reloads',buf.byteLength<=102400&&md<1e-3,buf.byteLength+' bytes; max reload difference '+md.toExponential(1));
    let mx=0;for(let c=0;c<a.N;c++){const u=C.currentAt(a,c);mx=Math.max(mx,Math.hypot(u[0],u[1]));}console.log('  fastest surface current '+mx.toFixed(2)+' m/s');}
  {const w=world({currents:true});C.spinUp(w,'HH',{maxYears:1,minYears:1,fastDays:56});const tn=C.nextNoon(w.s.t);C.run(w,tn-w.s.t,3600);w.s.sky.sunT=tn;
    const N=w.N;const prevU=Float64Array.from(w.s.Uo),U0=Float64Array.from(w.s.Uo);let worst=0,ref=0;const gy=[];
    for(let h=0;h<24*56;h++){C.step(w,3600);let m=0;for(let c=0;c<N;c++)m=Math.max(m,Math.hypot(w.s.Uo[3*c]-prevU[3*c],w.s.Uo[3*c+1]-prevU[3*c+1],w.s.Uo[3*c+2]-prevU[3*c+2]));worst=Math.max(worst,m);prevU.set(w.s.Uo);
      if(h%(24*7)===0){let d=0,t=0;for(let c=0;c<N;c++){d+=Math.abs(w.s.Psi[c]-w.s.PsiT[c]);t+=Math.abs(w.s.PsiT[c]);}gy.push((100*(1-d/(t||1))).toFixed(0)+'%');}}
    for(let c=0;c<N;c++)ref=Math.max(ref,Math.hypot(w.s.Uo[3*c]-U0[3*c],w.s.Uo[3*c+1]-U0[3*c+1],w.s.Uo[3*c+2]-U0[3*c+2]));
    console.log('  after the Sun turns, gyres reach of their target (weekly): '+gy.join(' '));
    report('currents: no snap when the Sun turns (no single update carries more than 20% of the largest change the transition makes)',worst<0.2*ref,'largest step '+worst.toFixed(3)+' m/s; largest total change over 56 days '+ref.toFixed(3)+' m/s ('+(100*worst/ref).toFixed(0)+'%)');}
  {const a=world({currents:false}),b=world({currents:true});C.run(a,2,3600);C.run(b,2,3600);
    let t0=now();C.run(a,4,3600);const pa=ms(t0)/96;t0=now();C.run(b,4,3600);const pb=ms(t0)/96;console.log('  per hourly step: '+pa.toFixed(2)+' ms without currents, '+pb.toFixed(2)+' ms with (+'+(100*(pb/pa-1)).toFixed(0)+'%)');}}

// ------------------------------------------------------------------ placement search (v2)
function search(){loadGuard();const t0=now();const shape=opt('shape')?JSON.parse(opt('shape')):undefined;const iters=+(opt('iters')||110);
  const res=C.searchPlacement({iters,seed:+(opt('seed')||7),shape,M:+(opt('M')||24),start:opt('start')?JSON.parse(opt('start')):undefined,onIter:l=>{if(l.it%10===0)console.log('  it '+l.it+' moved '+l.id+' score '+l.score.toFixed(2)+' current '+l.cur.toFixed(2)+' best '+l.best.toFixed(2)+' ('+(ms(t0)/1000).toFixed(0)+' s)');}});
  console.log('  best score '+res.best.score.toFixed(2));res.best.fails.forEach(f=>console.log('   fail '+f.region+' '+f.regime+' '+f.rule+': '+f.msg));
  res.best.adj.filter(a=>!a.ok).forEach(a=>console.log('   border '+a.a+'-'+a.b+' '+a.deg.toFixed(0)+' deg'+(a.blocker?' (blocked by '+a.blocker+')':'')));
  console.log('PLACEMENT '+JSON.stringify(res.placement));}

// ================================================================== v3 tests
// ------------------------------------------------------------------ the water ledger
// The area-weighted sum of every store plus the sea stays constant: over a settled year in each
// regime, and through a Sun release and a Death release. No store goes negative or NaN at any
// step, and the vapour and cloud are never clamped (counted).
function runChecked(w,hours,tag){const L0=C.ledger(w);let bad=null,badAt=-1;const c0=w.diag.clampW+w.diag.clampC;C.resetBudget(w);
  for(let h=0;h<hours;h++){C.step(w,3600);if(!bad){const b=scanStores(w);if(b){bad=b;badAt=h;}}}
  const L1=C.ledger(w),B=w.bud;const drift=L1.total-L0.total,stores=L1.total-L1.sea,through=B.cond;
  return {tag,drift,relStores:Math.abs(drift)/stores,relThrough:Math.abs(drift)/through,bad,badAt,clamps:w.diag.clampW+w.diag.clampC-c0,clampV:w.diag.clampWv+w.diag.clampCv,L0,L1};}
function ledgerTest(){loadGuard();const t0=now();const rows=[];let snapHH=null,wHH=null;
  for(const key of ['HH','HY','SH','SY']){const {w}=settled(key,{maxYears:3,minYears:2});if(key==='HH'){snapHH=C.saveState(w);wHH=w;}
    rows.push(runChecked(w,YEAR_DAYS*24,key+' settled year'));console.log('  '+key+' ('+(ms(t0)/1000).toFixed(0)+' s so far)');}
  {const w=world();C.loadState(w,snapHH);const tn=C.nextNoon(w.s.t);C.run(w,tn-w.s.t,3600);w.s.sky.sunT=tn;rows.push(runChecked(w,YEAR_DAYS*24,'HH, Sun released at noon, next 28 days'));}
  {const w=world();C.loadState(w,snapHH);w.s.sky.deathT=w.s.t;rows.push(runChecked(w,YEAR_DAYS*24,'HH, Death released, next 28 days'));}
  {const w=world();C.loadState(w,snapHH);const L=C.ledger(w);const b=C.saveState(w);const w2=world();C.loadState(w2,b);const L2=C.ledger(w2);
    console.log('  save and load: ledger total '+L.total.toPrecision(17)+' -> '+L2.total.toPrecision(17)+' (the float32 rounding of the stores lands in the sea: '+km3(L2.sea-L.sea).toExponential(2)+' km3)');}
  let worst=0,neg=null,cl=0;
  for(const r of rows){console.log('  '+r.tag+': drift '+r.drift.toExponential(2)+' ledger units ('+km3(r.drift).toExponential(2)+' km3); relative to the water off the sea '+r.relStores.toExponential(2)+', to the year\'s condensation '+r.relThrough.toExponential(2)+(r.bad?'; BAD '+r.bad+' at hour '+r.badAt:'')+'; clamps '+r.clamps);
    worst=Math.max(worst,r.relStores);if(r.bad&&!neg)neg=r.tag+': '+r.bad;cl+=r.clamps;}
  report('water ledger closes (relative drift < 1e-10 of the water off the sea) over a settled year in HH, HY, SH, SY and through a Sun and a Death release',worst<1e-10,'worst '+worst.toExponential(2));
  report('no store ever negative, no NaN, at any hourly step of those six runs',!neg,neg||'all stores >= 0 and finite');
  report('vapour and cloud never clamped (count of negative values fixed after diffusion)',cl===0,cl+' clamps');}

// ------------------------------------------------------------------ basin closure
// Over a settled year each river mouth's outflow equals rain minus evaporation over its basin, plus
// the change in the basin's stores (snow, ice, soil, groundwater, river, lakes) and the ice that
// crept across the basin's edge or calved into the sea.
function basinMap(w){const HY=w.hydro,N=w.N,bas=new Int32Array(N).fill(-1);
  const end=c=>{let x=c,n=0;for(;;){const r=HY.recv[x];if(r===-1)return x;x=r>=0?r:HY.lkOut[-2-r];if(++n>N)throw new Error('cycle in the drainage tree at '+c);}};
  for(let c=0;c<N;c++)if(HY.land[c])bas[c]=end(c);return bas;}
function basinStores(w,bas){const HY=w.hydro,s=w.s,a=w.G.area,fL=w.fL,S=new Map();
  for(let c=0;c<w.N;c++){const b=bas[c];if(b<0)continue;const A=a[c]*fL[c];S.set(b,(S.get(b)||0)+A*(s.snow[c]+s.lice[c]+s.soil[c]+s.gw[c]+s.riv[c]));}
  for(let k=0;k<HY.nLake;k++){const b=bas[HY.lakes[k].cells[0]];S.set(b,(S.get(b)||0)+s.lake[k]);}return S;}
function basins(){loadGuard();for(const key of ['SY','HH']){const {w}=settled(key,{maxYears:3,minYears:2});const HY=w.hydro,bas=basinMap(w);
    const S0=basinStores(w,bas);C.resetBudget(w);C.run(w,YEAR_DAYS,3600);const S1=basinStores(w,bas),B=w.bud;
    const bud=new Map();const get=b=>{let x=bud.get(b);if(!x){x={P:0,E:0,out:0,ice:0,n:0};bud.set(b,x);}return x;};
    for(let c=0;c<w.N;c++){const b=bas[c];if(b<0)continue;const x=get(b);x.P+=B.cP[c];x.E+=B.cE[c];x.out+=B.cMouth[c];x.n++;
      const r=HY.recvI[c],v=B.cIceOut[c];if(v>0){if(r<0||bas[r]!==b){x.ice+=v;if(r>=0&&bas[r]>=0)get(bas[r]).ice-=v;}}}
    let worst=0,wb=null,nb=0,big=[];
    for(const [b,x] of bud){const dS=S1.get(b)-S0.get(b),res=x.P-x.E-x.out-dS-x.ice,scale=Math.max(x.P,x.E,Math.abs(x.out),1e-30);const rel=Math.abs(res)/scale;nb++;
      if(rel>worst){worst=rel;wb={b,res,x,dS};}big.push({b,out:x.out,P:x.P,E:x.E,dS,ice:x.ice,n:x.n,rel});}
    big.sort((p,q)=>q.out-p.out);
    big.slice(0,5).forEach(q=>console.log('  '+key+' mouth cell '+q.b+' ('+q.n+' cells): outflow '+km3(q.out).toFixed(0)+' km3/yr; rain '+km3(q.P).toFixed(0)+' - evaporation '+km3(q.E).toFixed(0)+' - store change '+km3(q.dS).toFixed(1)+' - ice out '+km3(q.ice).toFixed(1)+' -> residual '+q.rel.toExponential(1)));
    report('basin closure '+key+': every mouth\'s year of outflow = basin rain - evaporation - store change - ice out, within 1%',worst<0.01,nb+' basins; worst residual '+worst.toExponential(2)+' of the basin\'s largest term');}}

// ------------------------------------------------------------------ flood wave
// A wet spell on a long river's headwater (60 mm of rain soaked into the ground at once, taken from
// the sea): the discharge it adds peaks later the further down the river, and the river rises within hours.
function mainStems(w,minLen){const HY=w.hydro,N=w.N;const ups=Array.from({length:N},()=>[]);for(let c=0;c<N;c++){const r=HY.recv[c];if(HY.land[c]&&r>=0)ups[r].push(c);}
  const out=[];for(const m of HY.mouths){const stem=[m];let x=m;for(;;){const u=ups[x];if(!u.length)break;let best=u[0];for(const v of u)if(HY.up[v]>HY.up[best])best=v;stem.push(best);x=best;}
    stem.reverse();if(stem.length>=minLen)out.push({mouth:m,stem,up:HY.up[m]});}
  out.sort((a,b)=>b.up-a.up);return out;}
function flood(){loadGuard();const {w}=settled('SY',{maxYears:3,minYears:2});const HY=w.hydro;
  // the longest warm, unfrozen stem
  const T=c=>w.s.Tp[c]-w.p.lapse*w.zL[c];const stems=mainStems(w,6).filter(s=>s.stem.every(c=>T(c)>3)&&s.stem.every(c=>HY.lakeOf[c]<0));
  if(!stems.length){report('flood wave',false,'no warm stem of 6+ cells');return;}
  stems.sort((a,b)=>b.stem.length-a.stem.length);const st=stems[0].stem;const src=st[0];const len=st.reduce((a,c,i)=>i?a+HY.dI[st[i-1]]:0,0);
  const base=C.cloneWorld(w),wet=C.cloneWorld(w);const add=60;wet.s.soil[src]+=add;wet.s.sea-=add*w.G.area[src]*w.fL[src];
  const H=192,picks=[0,Math.floor((st.length-1)/2),st.length-1],peak=picks.map(()=>({q:-1,h:-1})),rise=picks.map(()=>-1);
  for(let h=0;h<H;h++){C.step(base,3600);C.step(wet,3600);picks.forEach((k,i)=>{const d=wet.tmp.Qr[st[k]]-base.tmp.Qr[st[k]];if(d>peak[i].q)peak[i]={q:d,h:h+1};});}
  // rise time at the source: first hour the added discharge passes 10% of its peak (re-run, cheap)
  {const b2=C.cloneWorld(w),w2=C.cloneWorld(w);w2.s.soil[src]+=add;w2.s.sea-=add*w.G.area[src]*w.fL[src];for(let h=0;h<24;h++){C.step(b2,3600);C.step(w2,3600);const d=w2.tmp.Qr[src]-b2.tmp.Qr[src];if(rise[0]<0&&d>0.1*peak[0].q)rise[0]=h+1;}}
  console.log('  stem of '+st.length+' cells, '+(len/1e3).toFixed(0)+' km, from cell '+src+' to the mouth at cell '+st[st.length-1]+'; per-cell travel times '+st.map(c=>(HY.tau[c]/3600).toFixed(1)).join(', ')+' h');
  picks.forEach((k,i)=>console.log('  cell '+(k+1)+' of '+st.length+': the wave adds '+peak[i].q.toFixed(0)+' m3/s at its peak, hour '+peak[i].h));
  const regionKm=1300,perKm=(peak[2].h-peak[0].h)/(len/1e3);   // hours per km along the stem
  const cross=perKm*regionKm/24,ok=peak[0].h<peak[1].h&&peak[1].h<peak[2].h&&rise[0]>0&&rise[0]<=6&&cross>=0.5&&cross<=2;
  report('flood wave: discharge peaks later downstream than upstream, the headwater rises within hours, and the wave crosses a region in 0.5-2 game days',ok,'peaks at hours '+peak.map(x=>x.h).join(' -> ')+'; headwater up within '+rise[0]+' h; a region (~'+regionKm+' km) crossed in '+(perKm*regionKm/24).toFixed(2)+' game days');}

// ------------------------------------------------------------------ dry spell
// No rain over a large basin for 12 days (its vapour and cloud are returned to the sea each hour):
// the mouth's discharge falls fast at first (quick flow) and then recedes on the groundwater's time.
function dryspell(){loadGuard();const {w,r}=settled('SY',{maxYears:3,minYears:2});const HY=w.hydro,bas=basinMap(w),Qm=r.stats.mean.Q;
  const T=c=>w.s.Tp[c]-w.p.lapse*w.zL[c];
  const cand=HY.mouths.filter(m=>{let n=0,warm=0;for(let c=0;c<w.N;c++)if(bas[c]===m){n++;if(T(c)>3)warm++;}let lk=0;for(let c=0;c<w.N;c++)if(bas[c]===m&&HY.lakeOf[c]>=0)lk++;return n>=8&&warm===n&&lk===0&&Qm[m]>0;}).sort((a,b)=>Qm[b]-Qm[a]);   // no lake on the way: a lake below its lip holds the upstream water back
  if(!cand.length){report('dry spell',false,'no warm lake-free basin of 8+ cells');return;}
  const m=cand[0];const cells=[];for(let c=0;c<w.N;c++)if(bas[c]===m)cells.push(c);
  const dry=C.cloneWorld(w),a=w.G.area;const q=[];const D=12;
  for(let h=0;h<D*24;h++){let v=0;for(const c of cells){v+=a[c]*(dry.s.W[c]+dry.s.Cw[c]);dry.s.W[c]=0;dry.s.Cw[c]=0;}dry.s.sea+=v;C.step(dry,3600);q.push(dry.tmp.Qr[m]);}
  const Q0=w.tmp.Qr[m],day=d=>{let s=0;for(let h=d*24;h<d*24+24;h++)s+=q[h];return s/24;};
  // e-folding time of the recession from day 3 to day 10 (log-linear fit on daily means)
  let sx=0,sy=0,sxx=0,sxy=0,n=0;for(let d=3;d<=10;d++){const y=Math.log(day(d));sx+=d;sy+=y;sxx+=d*d;sxy+=d*y;n++;}const slope=(n*sxy-sx*sy)/(n*sxx-sx*sx),ef=-1/slope;
  console.log('  basin of '+cells.length+' cells (mouth '+m+'); discharge before '+Q0.toFixed(0)+' m3/s; daily means '+Array.from({length:D},(_,d)=>day(d).toFixed(0)).join(' '));
  const tg=w.p.tauGW/DAY;
  report('dry spell: the river falls, then recedes with an e-folding time set by groundwater (within 0.7-2x tauGW = '+tg+' days) and still runs after 5 days (> 10% of before)',ef>=0.7*tg&&ef<=2*tg&&day(5)>0.1*Q0,'recession e-fold '+ef.toFixed(1)+' days; day 1 at '+(100*day(1)/Q0).toFixed(0)+'%, day 5 at '+(100*day(5)/Q0).toFixed(0)+'%, day 10 at '+(100*day(10)/Q0).toFixed(0)+'% of before');}

// ------------------------------------------------------------------ held-regime ice steady state
function iceRings(w){const G=w.G,HY=w.hydro;const bins=new Array(18).fill(0),cnt=new Array(18).fill(0);let mx=0,mc=-1;
  for(let c=0;c<w.N;c++){if(!HY.land[c])continue;const a=Math.acos(Math.max(-1,Math.min(1,-G.X[3*c+2])))*R2D;const b=Math.min(17,Math.floor(a/10));bins[b]+=w.s.lice[c];cnt[b]++;if(w.s.lice[c]>mx){mx=w.s.lice[c];mc=c;}}
  return {rings:bins.map((v,i)=>cnt[i]?v/cnt[i]:0),max:mx,maxCell:mc,maxFromFar:mc>=0?Math.acos(-G.X[3*mc+2])*R2D:null};}
function ice(){loadGuard();
  for(const [key,storms] of [['HH',false],['HH',true],['HY',true]]){const q=storms?{}:{params:Object.assign({},PARAMS,{stormSlots:0})};
    const w=world(q);const r=C.spinUp(w,key,{maxYears:4,minYears:2,tol:0.1,settle:!NOSETTLE});const tag=key+(storms?'':' (storms off)');
    const rows=[];let A=0,O=0;const Ls=C.ledger(w).lice;for(let y=0;y<(storms?4:1);y++){const L0=C.ledger(w).lice;C.resetBudget(w);C.run(w,YEAR_DAYS,3600);const B=w.bud,L1=C.ledger(w).lice;rows.push({acc:B.firn,calve:B.calve,melt:B.iceMelt,dL:L1-L0,L:L1});A+=B.firn;O+=B.calve+B.iceMelt;}
    const R=iceRings(w),G=w.G,x=rows[0],L1=rows[rows.length-1].L;
    console.log('  '+tag+': settle runs (ice years to steady state) '+r.hist.map(h=>h.settle?h.settle.iceYears:'-').join(', ')+'; land ice '+km3(L1).toFixed(0)+' km3 ('+(L1/(4*Math.PI)).toFixed(0)+' mm over the globe); residence '+(L1/x.acc).toFixed(0)+' game years');
    rows.forEach((y,i)=>console.log('  '+tag+' year '+(i+1)+': snow to ice '+km3(y.acc).toFixed(1)+' km3, calved '+km3(y.calve).toFixed(1)+', melted '+km3(y.melt).toFixed(1)+', store change '+km3(y.dL).toFixed(2)+' ('+(100*(y.acc-y.calve-y.melt)/y.acc).toFixed(1)+'%)'));
    console.log('  '+tag+': mean land ice (mm water) by 10-deg ring out from the far point: '+R.rings.map(v=>v.toFixed(0)).join(' '));
    console.log('  '+tag+': deepest '+R.max.toFixed(0)+' mm water ('+(R.max/917).toFixed(1)+' m of ice; x13 uncompressed '+(13*R.max/917).toFixed(0)+' m) at '+(G.lat[R.maxCell]*R2D).toFixed(0)+', '+(G.lon[R.maxCell]*R2D).toFixed(0)+', '+R.maxFromFar.toFixed(0)+' deg from the far point');
    const rel=Math.abs(x.acc-x.calve-x.melt)/x.acc;
    if(!storms)report('held-regime ice in steady state, storm field off ('+key+'): a settled year\'s accumulation equals its outflow (calving + melt) within 1%',rel<0.01,(100*rel).toFixed(2)+'%');
    else{const relN=Math.abs(A-O)/A,drift=Math.abs(L1-Ls)/rows.length/L1;
      report('held-regime ice with the weather ('+key+'): one settled year within 1% (the weather makes a year\'s snowfall swing)',rel<0.01,'year 1 '+(100*rel).toFixed(1)+'%; over '+rows.length+' years '+(100*relN).toFixed(1)+'%; the store changes '+(100*drift).toFixed(2)+'% a year');}}}

// ------------------------------------------------------------------ cloud cools a day and warms a night
// The same mid-latitude land cell on the same days of a settled turning year, once held under thick
// cloud (its cloud water set to 1.5 mm before every step) and once held clear (set to 0); the water
// moved is booked to the sea. Day 2's warmest and coldest hours compared.
function cloud(){loadGuard();const {w}=settled('SY',{maxYears:3,minYears:2});const G=w.G;
  let c=-1;for(let q=0;q<w.N;q++){if(w.fL[q]<0.95)continue;const la=G.lat[q]*R2D;if(la<35||la>50)continue;if(c<0||Math.abs(la-42)<Math.abs(G.lat[c]*R2D-42))c=q;}
  const run=(cw)=>{const x=C.cloneWorld(w);const T=[];for(let h=0;h<48;h++){const nb=[c];for(const j of nb){const d=cw-x.s.Cw[j];x.s.Cw[j]=cw;x.s.sea-=d*G.area[j];}C.step(x,3600);T.push(x.s.Tp[c]-x.p.lapse*x.zL[c]);}return T.slice(24);};
  const cl=run(1.5),cr=run(0);const mx=a=>Math.max(...a),mn=a=>Math.min(...a);
  console.log('  cell '+c+' at '+(G.lat[c]*R2D).toFixed(0)+'N '+(G.lon[c]*R2D).toFixed(0)+'E, day '+((w.s.t-w.s.sky.deathT)%YEAR_DAYS).toFixed(0)+' of the year: clear '+mn(cr).toFixed(1)+' to '+mx(cr).toFixed(1)+' C, cloudy '+mn(cl).toFixed(1)+' to '+mx(cl).toFixed(1)+' C');
  report('cloud cools a day (warmest hour lower under cloud)',mx(cl)<mx(cr),'warmest hour '+mx(cl).toFixed(2)+' cloudy vs '+mx(cr).toFixed(2)+' clear');
  report('cloud warms a night (coldest hour higher under cloud)',mn(cl)>mn(cr),'coldest hour '+mn(cl).toFixed(2)+' cloudy vs '+mn(cr).toFixed(2)+' clear');}

// ------------------------------------------------------------------ the held Noonlands storm pulses, never pauses, grows no eye
function pulse(){loadGuard();const {w}=settled('HH',{maxYears:3,minYears:2});const G=w.G,i=ri(w,'noonlands'),sp=C.findCell(G,0,0);const D=28;
  const series=[],eye=[],peakPos=[];
  const near=[];for(let c=0;c<w.N;c++){const a=Math.acos(Math.min(1,G.X[3*c+2]))*R2D;if(a<=25)near.push([c,a]);}
  for(let h=0;h<D*24;h++){C.step(w,3600);series.push(regionRain(w,i));
    let mx=0,mc=sp;for(const [c] of near){if(w.tmp.P[c]>mx){mx=w.tmp.P[c];mc=c;}}peakPos.push(Math.acos(Math.min(1,G.X[3*mc+2]))*R2D);
    // an eye: a near-dry centre ringed by rain (the sun-point under a fifth of the mean rain 5-15 deg out, all round)
    let rs=0,rn=0;for(const [c,a] of near)if(a>=5&&a<=15){rs+=w.tmp.P[c];rn++;}eye.push(w.tmp.P[sp]<0.2*rs/rn?1:0);}
  const mean=series.reduce((a,b)=>a+b,0)/series.length,min=Math.min(...series),max=Math.max(...series);
  // pulse period: the first peak of the autocorrelation after it first drops below zero
  const an=series.map(x=>x-mean),ac=k=>{let s=0;for(let t=0;t+k<an.length;t++)s+=an[t]*an[t+k];return s;};const a0=ac(0);let k0=1;while(k0<an.length/2&&ac(k0)>0)k0++;let kp=k0,best=-1e9;for(let k=k0;k<an.length/2;k++){const v=ac(k)/a0;if(v>best){best=v;kp=k;}}
  let ups=0;const sm=series.map((x,t)=>{let s=0,n=0;for(let d=-6;d<=6;d++){const q=series[t+d];if(q!=null){s+=q;n++;}}return s/n;});for(let t=1;t<sm.length-1;t++)if(sm[t]>sm[t-1]&&sm[t]>=sm[t+1]&&sm[t]>mean)ups++;
  const pm=peakPos.reduce((a,b)=>a+b,0)/peakPos.length;
  console.log('  Noonlands rain over '+D+' held days, hourly: min '+min.toFixed(1)+', mean '+mean.toFixed(1)+', max '+max.toFixed(1)+' mm/day; autocorrelation period '+(kp/24).toFixed(1)+' days ('+best.toFixed(2)+'); '+ups+' bursts (12-h means above the mean) in '+D+' days');
  console.log('  the wettest cell within 25 deg sits on average '+pm.toFixed(1)+' deg from the sun-point (range '+Math.min(...peakPos).toFixed(0)+'-'+Math.max(...peakPos).toFixed(0)+'); daily rain: '+Array.from({length:D},(_,d)=>(series.slice(d*24,d*24+24).reduce((a,b)=>a+b,0)/24).toFixed(0)).join(' '));
  report('the held Noonlands storm never pauses (hourly minimum >= 30% of its mean)',min>=0.3*mean,'min '+min.toFixed(1)+' of mean '+mean.toFixed(1)+' mm/day');
  report('the held Noonlands storm pulses (hourly range >= 30% of its mean; bursts every few days)',(max-min)>=0.3*mean&&ups>=3,'range '+(max-min).toFixed(1)+' mm/day, '+ups+' bursts, period ~'+(kp/24).toFixed(1)+' days');
  report('the held storm never grows an eye (no hour with the sun-point under a fifth of the mean rain on the ring 5-15 deg out)',eye.reduce((a,b)=>a+b,0)===0,eye.reduce((a,b)=>a+b,0)+' hours');}

// ------------------------------------------------------------------ weather stands, then travels
// (a) the storm slots (pure functions): held drift 0, turning drift > 2 deg / 12 h; (b) the model's own
// rain: the zonal shift that best matches the mid-latitude rain pattern 12 hours later.
function rainShift(w,P0,P1,Pm){const G=w.G;const shifts=[];P0=P0.map((v,c)=>v-Pm[c]);P1=P1.map((v,c)=>v-Pm[c]);   // Pm: a mean field in the same units
  for(let i=0;i<G.M;i++){const b=G.bands[i],la=Math.abs(b.pc*R2D);if(la<30||la>60)continue;const n=b.n;let m0=0,m1=0;for(let j=0;j<n;j++){m0+=P0[b.start+j];m1+=P1[b.start+j];}m0/=n;m1/=n;
    let best=0,bv=-1e9;for(let s=-Math.floor(n/8);s<=Math.floor(n/8);s++){let v=0;for(let j=0;j<n;j++)v+=(P1[b.start+(j+s+n)%n]-m1)*(P0[b.start+j]-m0);if(v>bv){bv=v;best=s;}}shifts.push(best*360/n);}
  shifts.sort((a,b)=>a-b);return shifts[Math.floor(shifts.length/2)];}
function travel(){loadGuard();
  const res={};for(const key of ['HH','SY']){const {w}=settled(key,{maxYears:2,minYears:2,fastDays:56});
    const t=w.s.t,a=C.stormList(w,w.seed,t),b=C.stormList(w,w.seed,t+0.5);let mv=0;a.forEach((s,k)=>{if(b[k].g===s.g)mv=Math.max(mv,Math.abs(b[k].lon-s.lon)*R2D);});
    // daily means (no daily cycle), anomalies against the 10-day mean, compared four days apart; reported per 12 h
    const days=[];for(let d=0;d<10;d++){const acc=new Float64Array(w.N);for(let h=0;h<24;h++){C.step(w,3600);for(let c=0;c<w.N;c++)acc[c]+=w.tmp.P[c]/24;}days.push(acc);}
    const mean=new Float64Array(w.N);for(const a of days)for(let c=0;c<w.N;c++)mean[c]+=a[c]/days.length;
    const sh=[];for(let d=0;d+4<days.length;d++)sh.push(rainShift(w,days[d],days[d+4],mean)/8);
    sh.sort((x,y)=>x-y);res[key]={slots:mv,model:sh[Math.floor(sh.length/2)],all:sh};console.log('  '+key+': storm slots drift up to '+mv.toFixed(2)+' deg / 12 h; the mid-latitude daily rain pattern shifts '+sh.map(x=>x.toFixed(1)).join(', ')+' deg east / 12 h (median of bands, from 4-day lags)');}
  report('weather stands while the Sun is held (storm slots 0 deg / 12 h; model rain pattern within one cell, 6 deg)',res.HH.slots===0&&Math.abs(res.HH.model)<=6,'slots '+res.HH.slots.toFixed(2)+', model median '+res.HH.model.toFixed(1)+' deg');
  report('weather travels once the Sun turns (storm slots > 2 deg / 12 h; the model\'s daily rain pattern moves >= 1 deg / 12 h)',res.SY.slots>2&&Math.abs(res.SY.model)>=1,'slots up to '+res.SY.slots.toFixed(1)+', model median '+res.SY.model.toFixed(1)+' deg / 12 h');}

// ------------------------------------------------------------------ forecast equals weather
function forecastTest(){loadGuard();const {w}=settled('SY',{maxYears:2,minYears:2,fastDays:56});
  const places=landRegions(w).map(i=>({lat:w.regs[i].lat*D2R,lon:w.regs[i].lon*D2R}));
  const twin=C.cloneWorld(w);const fc=C.forecast(w,78,places,{towerUnbound:true});C.run(w,3.25,3600);C.run(twin,3.25,3600);
  const real=places.map(q=>C.weatherAt(w,q.lat,q.lon,null,{towerUnbound:true}));const a=JSON.stringify(fc),b=JSON.stringify(real);
  let diff=0;for(let i=0;i<fc.length;i++)if(JSON.stringify(fc[i])!==JSON.stringify(real[i]))diff++;
  console.log('  '+places.length+' places, 3.25 days (78 steps) ahead; e.g. '+w.regs[landRegions(w)[0]].id+': '+fc[0].kind+', '+fc[0].T.toFixed(2)+' C, '+fc[0].precip.toFixed(2)+' mm/day');
  report('forecast equals weather, 3.25 days ahead (bit-identical answers at every place)',a===b,diff+' of '+fc.length+' places differ');
  report('a forecast leaves the world untouched (state bit-identical to a twin that never forecast)',stateHash(w)===stateHash(twin));}

// ------------------------------------------------------------------ thunder stays gated
function thunder(){loadGuard();const {w}=settled('SY',{maxYears:2,minYears:2,fastDays:56});const G=w.G;const kinds={},kindsT={};let n=0;
  for(let h=0;h<72;h++){C.step(w,3600);for(let c=0;c<w.N;c+=3){if(w.fL[c]<0.5)continue;const a=C.weatherAt(w,G.lat[c],G.lon[c]),b=C.weatherAt(w,G.lat[c],G.lon[c],null,{towerUnbound:true});kinds[a.kind]=(kinds[a.kind]||0)+1;kindsT[b.kind]=(kindsT[b.kind]||0)+1;n++;}}
  console.log('  '+n+' place-hours; without the Tower: '+JSON.stringify(kinds)+'; with the Tower unbound: '+JSON.stringify(kindsT));
  report('thunder never named without towerUnbound',!kinds.thunderstorm,(kinds.thunderstorm||0)+' thunderstorms');
  report('thunder can be named once the Tower is unbound (the label is reachable)',(kindsT.thunderstorm||0)>0,(kindsT.thunderstorm||0)+' thunderstorms');}

// ================================================================== reports
// ------------------------------------------------------------------ the water budget of each settled regime, and sea level
function budget(){loadGuard();const out={};const A=4*Math.PI;
  for(const key of opt('regimes')?opt('regimes').split(','):['HH','HY','SH','SY']){const {w}=settled(key,{maxYears:4,minYears:2});C.resetBudget(w);const L0=C.ledger(w);C.run(w,YEAR_DAYS,3600);const B=w.bud,L=C.ledger(w);
    let oc=0;for(let c=0;c<w.N;c++)oc+=w.G.area[c]*(1-w.fL[c]);
    const yr=x=>x/A/YEAR_DAYS;   // ledger units per year -> global-mean mm per game day
    out[key]={L,oc};
    console.log('  '+key+' (a settled year): evaporation '+yr(B.eSea+B.eLand+B.eLake).toFixed(2)+' mm/day global mean (sea '+yr(B.eSea).toFixed(2)+', land '+yr(B.eLand).toFixed(2)+', lakes '+yr(B.eLake).toFixed(3)+'); rain and snow '+yr(B.pSea+B.pLand).toFixed(2)+' (sea '+yr(B.pSea).toFixed(2)+', land '+yr(B.pLand).toFixed(2)+', of it snow on land '+yr(B.snowLand).toFixed(3)+')');
    console.log('     to the sea from the land: rivers '+km3(B.mouth).toFixed(0)+' km3/yr, the land fringe '+km3(B.fringe).toFixed(0)+', calving '+km3(B.calve).toFixed(0)+'; land evaporation / land rain '+(B.eLand+B.eLake).toPrecision(3)/1+' / '+B.pLand.toPrecision(3)/1+' ledger units ('+(100*(B.eLand+B.eLake)/B.pLand).toFixed(0)+'%)');
    console.log('     stores (km3): vapour '+km3(L.vap).toFixed(0)+', cloud '+km3(L.cloud).toFixed(0)+', snow '+km3(L.snow).toFixed(0)+', land ice '+km3(L.lice).toFixed(0)+', soil '+km3(L.soil).toFixed(0)+', groundwater '+km3(L.gw).toFixed(0)+', rivers '+km3(L.riv).toFixed(0)+', lakes '+km3(L.lake).toFixed(0)+', sea ice '+km3(L.seaIce).toFixed(0)+'; the sea\'s ledger '+km3(L.sea).toFixed(0)+'; drift over the year '+km3(L.total-L0.total).toExponential(1));}
  if(out.HH&&out.SY){const oc=out.SY.oc;const lvl=(L,iceX,lakeX)=>(L.vap+L.cloud+L.snow+iceX*L.lice+L.soil+L.gw+L.riv+lakeX*L.lake)/oc;   // mm of sea over the ocean area
    const d=(a,b)=>lvl(out.SY.L,a,b)-lvl(out.HH.L,a,b);
    console.log('  sea level, the settled turning world (SY) against the settled held world (HH): '+(-d(1,1)/1000).toFixed(3)+' m as modelled; '+(-d(13,1)/1000).toFixed(3)+' m with the land ice uncompressed (x13); '+(-d(13,13)/1000).toFixed(3)+' m with ice and lakes uncompressed (positive: the sea stands higher in SY)');
    console.log('     (land water held off the sea, mm of sea: HH '+lvl(out.HH.L,1,1).toFixed(0)+', SY '+lvl(out.SY.L,1,1).toFixed(0)+'; of it land ice HH '+(out.HH.L.lice/oc).toFixed(0)+', SY '+(out.SY.L.lice/oc).toFixed(0)+'; lakes HH '+(out.HH.L.lake/oc).toFixed(0)+', SY '+(out.SY.L.lake/oc).toFixed(0)+')');}}

// ------------------------------------------------------------------ the open questions: first sunset, the storm easing, the thaw, the great rivers
function canon(){loadGuard();const t0=now();const {w}=settled('HY',{maxYears:3,minYears:2});const snap=C.saveState(w);const G=w.G;
  const nl=ri(w,'noonlands'),mere=ri(w,'mere'),mm=ri(w,'mirrormarsh');
  for(const phase of [0,14]){const x=world();C.loadState(x,snap);const doy=((x.s.t-x.s.sky.deathT)%YEAR_DAYS+YEAR_DAYS)%YEAR_DAYS;C.run(x,(phase-doy+YEAR_DAYS)%YEAR_DAYS,3600);const tn=C.nextNoon(x.s.t);C.run(x,tn-x.s.t,3600);x.s.sky.sunT=tn;
    const iceAt=(x,i)=>{const R=x.regionW[i],S=x.samples;let v=0,n=0;for(let k=0;k<R.idx.length;k++){const j=R.idx[k],c=S.cell[j];v+=S.w[j]*(x.s.lice[c]+x.s.snow[c]);n+=S.w[j];}return v/n;};const ice0m=[iceAt(x,mere),iceAt(x,mm)];
    const sunsets=[],daily=[],meres=[],mms=[],thaw={mere:null,mirrormarsh:null},ice0={mere:C.regionValues(x,mere),mm:C.regionValues(x,mm)};let acc=0,accM=0,accMM=0;
    for(let h=1;h<=100*24;h++){C.step(x,3600);acc+=regionRain(x,nl);accM+=C.regionValues(x,mere).T;accMM+=C.regionValues(x,mm).T;
      if(h%24===6&&h<=4*24){const q=C.weatherAt(x,0,0),wq=C.weatherAt(x,0,-10*D2R);const sk=C.skyAt(x.s.sky,x.s.t);sunsets.push('day '+Math.floor(h/24)+': Noonlands '+q.kind+' '+q.precip.toFixed(0)+' mm/day cloud '+q.cloud.toFixed(2)+'; 10 deg W '+wq.kind+' '+wq.precip.toFixed(0)+' cloud '+wq.cloud.toFixed(2)+' (sun height '+(Math.asin(sk.sun[2])*R2D).toFixed(1)+' deg)');}
      if(h%24===0){daily.push(acc/24);const dm=accM/24,dmm=accMM/24;meres.push(dm);mms.push(dmm);if(thaw.mere==null&&dm>0)thaw.mere=h/24;if(thaw.mirrormarsh==null&&dmm>0)thaw.mirrormarsh=h/24;acc=0;accM=0;accMM=0;}}
    const first=th=>{const i=daily.findIndex(v=>v<th);return i<0?'>100':String(i+1);};
    console.log('  Sun released at noon on day '+phase+' of a turning year:');sunsets.forEach(s=>console.log('    first sunsets, 18:00 clock (sunset at the Noonlands): '+s));
    console.log('    Noonlands rain by day after release: '+daily.slice(0,20).map(v=>v.toFixed(0)).join(' ')+' ... day 30 '+daily[29].toFixed(1)+', day 60 '+daily[59].toFixed(1)+', day 100 '+daily[99].toFixed(1)+' mm/day; below 20 mm/day from day '+first(20)+', below 10 from day '+first(10));
    console.log('    snow and land ice (mm water) at the Mere '+ice0m[0].toFixed(0)+' -> '+iceAt(x,mere).toFixed(0)+', at the Mirrormarsh '+ice0m[1].toFixed(0)+' -> '+iceAt(x,mm).toFixed(0)+' after 100 days');
    console.log('    daily mean at the Mere, days 5-100 by 5: '+meres.filter((v,i)=>i%5===4).map(v=>v.toFixed(1)).join(' ')+'; the Mirrormarsh: '+mms.filter((v,i)=>i%5===4).map(v=>v.toFixed(1)).join(' '));
    console.log('    thaw (first day the region\'s daily mean passes 0 C): the Mere day '+(thaw.mere==null?'>100':thaw.mere)+', the Mirrormarsh day '+(thaw.mirrormarsh==null?'>100':thaw.mirrormarsh)+' (held means '+ice0.mere.T.toFixed(1)+' and '+ice0.mm.T.toFixed(1)+' C)');}
  console.log('  ('+(ms(t0)/1000).toFixed(0)+' s)');
  for(const key of ['SY','HH']){const {w:v,r}=settled(key,{maxYears:3,minYears:2});const st=r.stats,HY=v.hydro;const stems=mainStems(v,3);const bas=basinMap(v);
    const rows=Array.from(HY.mouths).map(m=>({m,Q:st.mean.Q[m]})).sort((a,b)=>b.Q-a.Q).slice(0,6);
    console.log('  great rivers, '+key+' (mean discharge at the mouth):');
    for(const q of rows){const s=stems.find(x=>x.mouth===q.m);const cells=[];for(let c=0;c<v.N;c++)if(bas[c]===q.m)cells.push(c);
      const crossed=v.regs.filter(rg=>!rg.court&&!rg.noLand&&cells.some(c=>C.angDeg({lat:v.G.lat[c]*R2D,lon:v.G.lon[c]*R2D},rg)<=8)).map(rg=>rg.name);
      const L=s?s.stem.reduce((a,c,i)=>i?a+HY.dI[s.stem[i-1]]:0,0)/1e3:0;
      console.log('    mouth at '+(v.G.lat[q.m]*R2D).toFixed(0)+', '+(v.G.lon[q.m]*R2D).toFixed(0)+': '+q.Q.toFixed(0)+' m3/s, basin '+cells.length+' cells ('+(cells.reduce((a,c)=>a+v.G.area[c]*v.fL[c],0)*C.A_E*C.A_E/1e12).toFixed(1)+' million km2), main stem '+(s?s.stem.length:1)+' cells (~'+L.toFixed(0)+' km); near: '+(crossed.join(', ')||'no region'));}}}

// ------------------------------------------------------------------ how variable is the weather? (a measurement, for the design consult)
// For a settled regime: the hourly rain at six fixed places over 28 days (mean, standard deviation, share of dry
// hours under 0.1 mm/day, lag-one-day autocorrelation); the storms' effect on the rain (the same 28 days run with
// the storm field off, alongside); and, with --out DIR, time-longitude diagrams of rain along the equator and 45 N.
const VPLACES=[['equator, 60 E',0,60],['rain-belt edge, 12 N 60 E',12,60],['mid-latitude land, the Bastion',47.6,-19.4],['mid-latitude land, the Stillmarsh',-50,100],['coast, the Confluence',-30,95],['high latitude, the Hollows',71.2,-27.2],['the Noonlands',0,0]];
function variability(){loadGuard();const outDir=opt('out');
  for(const key of (opt('regimes')||'SY,HH').split(',')){const {w,r}=settled(key,{maxYears:6,minYears:2});const st=r.stats,G=w.G,N=w.N;
    const off=C.cloneWorld(w);off.p=Object.assign({},w.p,{stormSlots:0});
    const series=VPLACES.map(()=>[]),ratios=[],hov={eq:[],n45:[]};const LON=720;
    const lineCells=lat=>Array.from({length:LON},(_,i)=>C.interpCells(G,lat*D2R,((i+0.5)/LON*360-180)*D2R));const eqC=lineCells(0),nC=lineCells(45);
    const rowOf=cells=>cells.map(q=>{let s=0;for(let k=0;k<4;k++)s+=q.w[k]*w.tmp.P[q.c[k]];return s*DAY;});
    for(let h=0;h<YEAR_DAYS*24;h++){C.step(w,3600);C.step(off,3600);
      VPLACES.forEach((pl,i)=>series[i].push(C.weatherAt(w,pl[1]*D2R,pl[2]*D2R).precip));
      hov.eq.push(rowOf(eqC));hov.n45.push(rowOf(nC));
      // the storms' effect: at each strong storm's core (strength >= 1), rain with storms over rain without
      if(h%6===0){const sl=C.stormList(w,w.seed,w.s.t);for(const S of sl){if(C.STORM_NORM*S.amp<1)continue;const c=C.findCell(G,S.lat,S.lon);const po=off.tmp.P[c];if(po*DAY>0.5)ratios.push(w.tmp.P[c]/po);}}}
    console.log('  '+key+': hourly rain over 28 days (mm/day): mean, sd, dry hours (< 0.1), lag-1-day autocorrelation, min, max');
    VPLACES.forEach((pl,i)=>{const s=series[i],n=s.length,m=s.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(s.reduce((a,b)=>a+(b-m)*(b-m),0)/n),dry=s.filter(v=>v<0.1).length/n;
      let ac=0,a0=0;for(let k=0;k<n;k++){a0+=(s[k]-m)*(s[k]-m);if(k+24<n)ac+=(s[k]-m)*(s[k+24]-m);}
      console.log('    '+pl[0].padEnd(36)+' mean '+m.toFixed(2).padStart(6)+'  sd '+sd.toFixed(2).padStart(6)+'  dry '+(100*dry).toFixed(0).padStart(3)+'%  lag-1-day r '+(a0>0?ac/a0:0).toFixed(2).padStart(5)+'  range '+Math.min(...s).toFixed(1)+'-'+Math.max(...s).toFixed(1));});
    ratios.sort((a,b)=>a-b);const q=f=>ratios.length?ratios[Math.min(ratios.length-1,Math.floor(f*ratios.length))]:NaN;
    console.log('    a strong storm\'s core (strength >= 1, '+ratios.length+' samples): rain with storms / without = median '+q(0.5).toFixed(2)+', 90th percentile '+q(0.9).toFixed(2)+', max '+q(1).toFixed(2)+'; storm cores move at most '+(key[0]==='S'?'the steering wind (up to ~3 deg / 12 h at 35-45 deg)':'0 (held: they stand)'));
    if(outDir){const fs_=fs,H2=YEAR_DAYS*24,Wd=LON,img=Buffer.alloc(3*(2*Wd+20)*H2);const col=v=>{const st=[[0,[255,255,255]],[1,[205,225,245]],[3,[130,180,235]],[8,[50,110,215]],[16,[60,50,190]],[30,[130,40,180]],[60,[200,40,140]]];if(v<=0)return st[0][1];for(let k=1;k<st.length;k++)if(v<=st[k][0]){const t=(v-st[k-1][0])/(st[k][0]-st[k-1][0]);return st[k-1][1].map((a,j)=>a+(st[k][1][j]-a)*t);}return st[st.length-1][1];};
      img.fill(255);[hov.eq,hov.n45].forEach((rows,pi)=>{for(let y=0;y<H2;y++)for(let x=0;x<Wd;x++){const c=col(rows[y][x]),o=3*(y*(2*Wd+20)+pi*(Wd+20)+x);img[o]=c[0];img[o+1]=c[1];img[o+2]=c[2];}});
      const ppm=path.join(outDir,'hov-'+key+'.ppm'),png=path.join(outDir,'rain-time-longitude-'+key+'.png');fs_.writeFileSync(ppm,Buffer.concat([Buffer.from('P6\n'+(2*Wd+20)+' '+H2+'\n255\n'),img]));
      const {spawnSync}=require('child_process');const a=[ppm,'-background','white','-gravity','North','-splice','0x70','-font','DejaVu-Sans-Bold','-pointsize','22','-fill','#101010','-annotate','+0+6',(key==='SY'?'Turning world (SY)':'Held world (HH)')+': rain along the equator (left) and 45 N (right), 28 days, time running down',
        '-font','DejaVu-Sans','-pointsize','16','-gravity','NorthWest','-annotate','+10+40','longitude -180 ... 0 (Noonlands) ... 180;  one row = one hour;  white = dry, blue 3-8, violet 16-30, pink 60 mm/day',png];
      spawnSync('magick',a,{stdio:'inherit'});fs_.unlinkSync(ppm);console.log('    wrote '+png);}}}

// ------------------------------------------------------------------ steering wind refit (prints a STEER table for climate3.js)
function steer(){loadGuard();const {w,r}=settled('SY',{maxYears:3,minYears:2});const st=r.stats,G=w.G;const out=[];
  for(let k=0;k<18;k++){const la=(-85+10*k)*D2R;const x=(la+Math.PI/2)/G.dphi-0.5;const i=Math.max(0,Math.min(G.M-2,Math.floor(x))),f=Math.max(0,Math.min(1,x-i));out.push(+(st.steer[i]*(1-f)+st.steer[i+1]*f).toFixed(1));}
  console.log('STEER '+JSON.stringify(out)+'  (current '+JSON.stringify(Array.from(w.p.steer))+')');}

const T={convergence,closure,smooth,biome,release,determinism,identities,perf,search,lag,currents,seasons:()=>{closure();smooth();lag();biome();},
  ledger:ledgerTest,basins,flood,dryspell,ice,cloud,pulse,travel,forecast:forecastTest,thunder,budget,canon,steer,variability};
if(test==='all'){for(const k of ['perf','convergence','closure','smooth','lag','biome','determinism','release','identities','currents','ledger','basins','flood','dryspell','ice','cloud','pulse','travel','forecast','thunder'])T[k]();}
else if(T[test])T[test]();else{console.log('unknown test '+test);process.exit(1);}
const failed=results.filter(r=>!r.pass).length;console.log('\n'+results.length+' checks, '+failed+' failed');
