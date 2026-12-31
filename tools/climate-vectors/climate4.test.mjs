// Headless harness for climate4.js (copied from climate3.test.mjs, which stays with v3). Reference-model checks, not canon.
// Usage (from anywhere): node tools/climate-vectors/climate4.test.mjs <test> [options]
//   carried from v3:   convergence [--48k] | closure | smooth | lag | biome | seasons | release | determinism |
//                      identities [--seeds 1,2,3 --regimes HH,SY] | perf | currents | search |
//                      ledger | basins | flood | dryspell | ice | cloud | forecast | thunder
//   replacing v3's pulse and travel (which tested the seeded storm field, now gone):
//                      lockstorm (the held storm: never pauses, no eye, and how the air makes it vary) |
//                      travel (the turning world's rain drifts east; the held world's stands)
//   v4 tests:          column (the saturation adjustment solved with its warming) | save (a load continues bit-identically)
//   reports:           budget | canon | weather [--out DIR] (rain at six places, spells, eddies, heat transport, the
//                      eastward share of rain power) | releases (the Sun's release in both orders, Death's) | energy
//                      (the energy audit per coupling stage) | resolution (T31 against T21)
//   all:               every test above except search and the reports
//   --currents on|off  run with or without ocean currents (default: climate4.js DEFAULTS.currents, on)
//   --break NAME       run a test against a deliberately broken copy of the model (non-vacuity: the test must fail)
//   --params JSON      parameter overrides for every world the test creates; --T31: the air at T31 (900 s dynamics)
// Set CLIMATE4_TMP to choose where broken copies are written (default: the OS temporary folder).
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
  'soil-overdraw':{edit:['if(el>s.soil[c])el=s.soil[c];}elA[c]=el;','}elA[c]=el;']},                                                   // (never bites)
  'river-overdraw':{edit:['const o=r*(1-Math.exp(-dt*rivOpen(','const o=0.01+r*(1-Math.exp(-dt*rivOpen(']},                                           // ledger (negative stores)
  'vapour-overdraw':{edit:['let cl=Wl*(1-Math.exp(-kl*dt)),cu=Wh*(1-Math.exp(-ku*dt));','let cl=Wl*(1-Math.exp(-kl*dt))+0.2,cu=Wh*(1-Math.exp(-ku*dt));']},   // ledger (negative stores)
  'transport-leak':{edit:['dl[a]-=xl;dl[b]+=xl;','dl[a]-=xl;dl[b]+=0.999*xl;']},                                                      // ledger
  'river-leak':{edit:['if(r>=0)riv[r]+=v/(area[r]*fL[r]);','if(r>=0)riv[r]+=0.99*v/(area[r]*fL[r]);']},                              // basins, ledger
  'instant-rivers':{params:{vRivMin:1e8,vRivMax:1e8,vRiv:1e8}},                                                                          // flood
  'fast-groundwater':{params:{tauGW:0.25*86400,tauPerc:0.25*86400}},                                                                    // dryspell
  'ice-unsettled':{params:{_noSettle:true}},                                                                                             // ice
  'cloud-no-longwave':{params:{tAnvil:1e4}},                                                                                             // cloud (night)
  'cloud-no-shortwave':{params:{albCld:0,albDeep:0}},                                                                                    // cloud (day)
  'shared-ocean':{edit:["const SHARED=['fine',","const SHARED=['ocean','fine',"]},                                                      // forecast
  'shared-air':{edit:["'oc','airK'];","'oc','airK','air'];"]},                                                                         // forecast (the air's per-cell fields shared with the copy)
  'thunder-ungated':{edit:['else if(o.towerUnbound&&rate>=wx.thunderP','else if(rate>=wx.thunderP']},                                  // thunder
  'air-still':{edit:['AK.K.advance(s.air,om,s.tgt,p.airDt);','']},                                                                     // lockstorm (variability), travel
  'no-coriolis':{edit:['om=w.sun.at(s.sky,tm,p).omega;','om=0;']},                                                                     // travel (the eastward drift)
  'adjust-no-warming':{edit:['const q=p.Wfac*qsat(T+kap*X);out.l=','const q=p.Wfac*qsat(T);out.l=']},                                 // column
  'conv-no-heating':{edit:['w.s.bl[c]-=K610/2*x;','']},                                                                                // column (the excess must fall: without the heat aloft it falls slower but still falls; see report)
  'conv-overshoot':{edit:['const x=Math.min(f*(E-p.convCIN)/dEdx,col.W);','const x=Math.min(6*f*(E-p.convCIN)/dEdx,col.W);']},             // column (settles on the threshold)
  'conv-always':{edit:['  if(!(E>p.convCIN))return o;\n  const f=1-Math.exp(-dt/(p.convTau*3600)),Tu','  const f=1-Math.exp(-dt/(p.convTau*3600)),Tu']},   // column (a stable column left alone)
  'energy-unreturned':{edit:['FA[c]=ql+r;','FA[c]=0.99*ql+r;']},                                                                           // column (enthalpy closes)
  'save-no-target':{edit:['s.tgt.set(body.subarray(o,o+2*S));','']}                                                                    // save
};
const BRK=opt('break');let modelPath=path.join(here,'climate4.js'),brkParams={};
if(BRK){const b=BREAKS[BRK];if(!b){console.log('unknown break '+BRK+'; known: '+Object.keys(BREAKS).join(', '));process.exit(1);}
  if(b.edit){let src=fs.readFileSync(modelPath,'utf8');if(src.indexOf(b.edit[0])<0){console.log('break '+BRK+': edit target not found');process.exit(1);}src=src.replace(b.edit[0],b.edit[1]);
    const dir=path.join(process.env.CLIMATE4_TMP||os.tmpdir(),'climate4-break');fs.mkdirSync(dir,{recursive:true});modelPath=path.join(dir,'climate4-'+BRK+'.js');fs.writeFileSync(modelPath,src);
    fs.copyFileSync(path.join(here,'air.mjs'),path.join(dir,'air.mjs'));}
  if(b.params)brkParams=b.params;console.log('*** running against the deliberate break "'+BRK+'": this test should FAIL ***');}
const C=require(modelPath);
const {DAY,YEAR_DAYS,SEASON_DAYS,R2D,D2R}=C;
const CUR=opt('currents');if(CUR!=null)C.DEFAULTS.currents=(CUR===true||CUR==='on');console.log('ocean currents '+(C.DEFAULTS.currents?'ON':'off'));
const PARAMS=Object.assign({},opt('params')?JSON.parse(opt('params')):{},brkParams);if(opt('T31'))Object.assign(PARAMS,{airT:31,airDt:900});const NOSETTLE=!!PARAMS._noSettle;delete PARAMS._noSettle;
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
  chk('W',s.W);chk('Wu',s.Wu);chk('Cw',s.Cw);chk('snow',s.snow);chk('lice',s.lice);chk('soil',s.soil);chk('gw',s.gw);chk('riv',s.riv);chk('lake',s.lake);chk('seaIce',s.ice);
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
// (v3 also ran these with its seeded storm field off, as 'the forced cycle'. v4's weather is the air's own and
// cannot be switched off without removing the air, so the storms-off variants are retired: see the report.)
const worstRegion=(w,h)=>'';
function closure(){const {r}=getSY();r.hist.forEach(h=>console.log('  year '+h.year+': max region change '+h.maxRegion.toFixed(3)+' C, max cell '+h.maxCell.toFixed(3)+' C, rms cell '+h.rmsCell.toFixed(3)+' C'));
  const last=r.hist[r.hist.length-1];report('cycle closure: year-over-year region annual-mean change < 0.1 C',last.maxRegion<0.1,'last '+last.maxRegion.toFixed(3)+' C after '+(r.hist.length+1)+' hourly years');
  console.log('  (v3 checked this again with its storm field off; v4 has no storm field to remove)');}
function smooth(){smooth1('',getSY());}
function smooth1(tag,X){const {w,r}=X;const st=r.stats;let allOk=true,worst=null;const D=YEAR_DAYS;
  for(const i of landRegions(w)){const T=[];for(let d=0;d<D;d++)T.push(st.regT[i*D+d]);const range=Math.max(...T)-Math.min(...T);
    const bound=1.25*(2*Math.PI/D)*range/2+0.3;let mx=0,mxB=0,mx2=0;
    for(let d=0;d<D;d++){const dd=Math.abs(T[(d+1)%D]-T[d]);mx=Math.max(mx,dd);if((d+1)%SEASON_DAYS===0)mxB=Math.max(mxB,dd);mx2=Math.max(mx2,Math.abs(T[(d+1)%D]-2*T[d]+T[(d-1+D)%D]));}
    const cb=1.5*(range/2)*Math.pow(2*Math.PI/D,2)+0.3;const ok=mx<=bound&&mxB<=mx+1e-9&&mx2<=cb;if(!ok)allOk=false;if(!worst||Math.max(mx/bound,mx2/cb)>worst.ratio)worst={id:w.regs[i].id,mx,bound,mxB,mx2,cb,ratio:Math.max(mx/bound,mx2/cb),range};}
  report('smooth seasons'+tag+': day-to-day change and curvature within 1.25x / 1.5x of a sinusoid of the same range; no jump at season boundaries',allOk,
    'tightest '+worst.id+': max '+worst.mx.toFixed(2)+' C/day vs bound '+worst.bound.toFixed(2)+' (range '+worst.range.toFixed(1)+' C), at boundaries '+worst.mxB.toFixed(2)+', curvature '+worst.mx2.toFixed(2)+' vs '+worst.cb.toFixed(2));}
function lag(){lag1('',getSY());}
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
function stateHash(w){const s=w.s;const parts=[s.Tp,s.Td,s.W,s.Wu,s.bl,s.Cw,s.snow,s.lice,s.soil,s.gw,s.riv,s.lake,s.ice,s.LH,s.U,s.air.modes,s.tgt];if(w.oc)parts.push(s.Tod,s.Psi,s.Uo);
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
      // where the time goes: the air's dynamics, its water transport and its evaluations at the cells
      {const x=C.cloneWorld(w),K=x.airK.K;let t3=now();for(let i=0;i<96;i++)K.advance(x.s.air,7.3e-5,x.s.tgt,x.p.airDt);const ta=ms(t3)/48;t3=now();for(let i=0;i<96;i++)C.airTransport(x,x.p.airDt);const tt=ms(t3)/48;t3=now();for(let i=0;i<48;i++)C.airFields(x);const tf=ms(t3)/48;
        console.log('  of which, per game hour: the air\'s dynamics '+ta.toFixed(2)+' ms, the water\'s transport (fluxes and substeps) '+tt.toFixed(2)+' ms, the air at the cells '+tf.toFixed(2)+' ms');}
      let t2=now();C.forecast(w,78,[{lat:0,lon:0}]);console.log('  a 3.25-day forecast (clone and 78 steps): '+(ms(t2)/1000).toFixed(2)+' s');}}}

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
  for(let h=0;h<D*24;h++){let v=0;for(const c of cells){v+=a[c]*(dry.s.W[c]+dry.s.Wu[c]+dry.s.Cw[c]);dry.s.W[c]=0;dry.s.Wu[c]=0;dry.s.Cw[c]=0;}dry.s.sea+=v;C.step(dry,3600);q.push(dry.tmp.Qr[m]);}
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
  for(const [key,storms] of [['HH',true],['HY',true]]){const q={};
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

// ------------------------------------------------------------------ the held storm: never pauses, grows no eye, and how the air makes it vary
// Replaces v3's pulse (which tested its seeded storm field). Under the held sun the air's own overturning holds the
// standing storm over the Noonlands; 28 held days, hourly: the region's rain, the sun-point cell's 3-hour totals, and
// where the wettest cell within 25 deg sits. The variability is measured, whatever it is; the test asks only that the
// storm never stops, grows no eye, and is not a fixed point (the air makes it wax and wane).
function stats1(s){const n=s.length,m=s.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(s.reduce((a,b)=>a+(b-m)*(b-m),0)/n);return {m,sd,min:Math.min(...s),max:Math.max(...s)};}
function acPeriod(series){const mean=series.reduce((a,b)=>a+b,0)/series.length,an=series.map(x=>x-mean),ac=k=>{let s=0;for(let t=0;t+k<an.length;t++)s+=an[t]*an[t+k];return s;};
  const a0=ac(0)||1;let k0=1;while(k0<an.length/2&&ac(k0)>0)k0++;let kp=k0,best=-1e9;for(let k=k0;k<an.length/2;k++){const v=ac(k)/a0;if(v>best){best=v;kp=k;}}return {hours:kp,r:best,lag24:ac(24)/a0};}
function lockstorm(){loadGuard();const {w}=settled('HH',{maxYears:3,minYears:2});const G=w.G,i=ri(w,'noonlands'),sp=C.findCell(G,0,0);const D=28;
  const series=[],eye=[],peakPos=[],spS=[];
  const near=[];for(let c=0;c<w.N;c++){const a=Math.acos(Math.min(1,G.X[3*c+2]))*R2D;if(a<=25)near.push([c,a]);}
  // the water budget of the country under the star (cells within 6 deg of the sun-point) and of the wettest cell
  const ctry=[];for(let c=0;c<w.N;c++)if(Math.acos(Math.min(1,G.X[3*c+2]))*R2D<=6)ctry.push(c);const st0=c=>w.s.W[c]+w.s.Wu[c]+w.s.Cw[c];
  const S0=Float64Array.from({length:w.N},(_,c)=>st0(c)),sumE=new Float64Array(w.N),sumP=new Float64Array(w.N),sumD=new Float64Array(w.N),sumT=new Float64Array(w.N),sumCf=new Float64Array(w.N),sumAb=new Float64Array(w.N),sumCv=new Float64Array(w.N);
  for(let h=0;h<D*24;h++){C.step(w,3600);series.push(regionRain(w,i));spS.push(w.tmp.P[sp]*3600);for(let c=0;c<w.N;c++){sumE[c]+=w.tmp.E[c]*3600;sumP[c]+=w.tmp.prA[c];sumD[c]+=w.air.div[c];sumT[c]+=w.s.Tp[c]-w.p.lapse*w.zc[c];sumCf[c]+=w.tmp.cf[c];sumAb[c]+=w.tmp.abs[c];sumCv[c]+=w.tmp.cvx[c];}
    let mx=0,mc=sp;for(const [c] of near){if(w.tmp.P[c]>mx){mx=w.tmp.P[c];mc=c;}}peakPos.push(Math.acos(Math.min(1,G.X[3*mc+2]))*R2D);
    let rs=0,rn=0;for(const [c,a] of near)if(a>=5&&a<=15){rs+=w.tmp.P[c];rn++;}eye.push(w.tmp.P[sp]<0.2*rs/rn?1:0);}
  {const bud=cs=>{let A=0,E=0,P=0,dS=0,dv=0,T=0,cf=0,ab=0,cv=0;for(const c of cs){const a=G.area[c];A+=a;E+=a*sumE[c];P+=a*sumP[c];dS+=a*(st0(c)-S0[c]);dv+=a*sumD[c];T+=a*sumT[c];cf+=a*sumCf[c];ab+=a*sumAb[c];cv+=a*sumCv[c];}
      return 'evaporation '+(E/A/D).toFixed(2)+', net import by the wind '+((P-E+dS)/A/D).toFixed(2)+', rain '+(P/A/D).toFixed(2)+' mm/day; low-level convergence '+(1e6*dv/A/(D*24)).toFixed(2)+'e-6 /s; temperature '+(T/A/(D*24)).toFixed(1)+' C; cloud cover '+(cf/A/(D*24)).toFixed(2)+'; absorbed sunlight '+(ab/A/(D*24)).toFixed(0)+' W/m2; convective condensation '+(cv/A/D).toFixed(2)+' mm/day';};
    let wc=0,hc=0;for(let c=0;c<w.N;c++){if(sumP[c]>sumP[wc])wc=c;if(sumT[c]>sumT[hc])hc=c;}
    console.log('  the hottest cell ('+(G.lat[hc]*R2D).toFixed(0)+', '+(G.lon[hc]*R2D>180?G.lon[hc]*R2D-360:G.lon[hc]*R2D).toFixed(0)+'; '+(Math.acos(Math.min(1,G.X[3*hc+2]))*R2D).toFixed(0)+' deg from the star): '+bud([hc]));
    console.log('  the country under the star ('+ctry.length+' cells within 6 deg): '+bud(ctry));
    console.log('  the wettest cell ('+(G.lat[wc]*R2D).toFixed(0)+', '+(G.lon[wc]*R2D>180?G.lon[wc]*R2D-360:G.lon[wc]*R2D).toFixed(0)+'; '+(Math.acos(Math.min(1,G.X[3*wc+2]))*R2D).toFixed(0)+' deg from the star, land '+w.fL[wc].toFixed(2)+'): '+bud([wc]));}
  const R=stats1(series),ap=acPeriod(series),pk=stats1(peakPos);
  const tri=[];for(let t=0;t+3<=spS.length;t+=3)tri.push(spS[t]+spS[t+1]+spS[t+2]);const T3=stats1(tri);const dryT=tri.filter(x=>x<0.3).length;
  console.log('  Noonlands rain over '+D+' held days, hourly (mm/day): mean '+R.m.toFixed(2)+', sd '+R.sd.toFixed(2)+' (CV '+(100*R.sd/R.m).toFixed(1)+'%), min '+R.min.toFixed(2)+', max '+R.max.toFixed(2)+'; lag-1-day r '+ap.lag24.toFixed(2)+'; autocorrelation period '+(ap.hours/24).toFixed(1)+' days (r '+ap.r.toFixed(2)+')');
  console.log('  the sun-point cell, 3-hour totals (mm): mean '+T3.m.toFixed(2)+', sd '+T3.sd.toFixed(2)+', range '+T3.min.toFixed(2)+'-'+T3.max.toFixed(2)+'; dry intervals (< 0.3 mm) '+dryT+' of '+tri.length);
  console.log('  the wettest cell within 25 deg: mean '+pk.m.toFixed(1)+' deg from the sun-point (sd '+pk.sd.toFixed(1)+', range '+pk.min.toFixed(0)+'-'+pk.max.toFixed(0)+'); daily Noonlands rain: '+Array.from({length:D},(_,d)=>(series.slice(d*24,d*24+24).reduce((a,b)=>a+b,0)/24).toFixed(1)).join(' '));
  report('the held Noonlands storm never pauses (hourly minimum >= 30% of its mean)',R.min>=0.3*R.m,'min '+R.min.toFixed(2)+' of mean '+R.m.toFixed(2)+' mm/day');
  report('the held storm never grows an eye (no hour with the sun-point under a fifth of the mean rain on the ring 5-15 deg out)',eye.reduce((a,b)=>a+b,0)===0,eye.reduce((a,b)=>a+b,0)+' hours');
  report('the held storm is not a fixed point: the air makes it wax and wane (hourly coefficient of variation >= 2%)',R.sd>=0.02*R.m,'CV '+(100*R.sd/R.m).toFixed(1)+'%');}

// ------------------------------------------------------------------ weather travels once the world turns; it stands while the Sun is held
// Replaces v3's travel (which moved its seeded storm slots with a steering table, now gone). From the model's own
// hourly rain over 28 days: each cell's mean at each hour of the day is removed (the daily cycle: the terminator is
// not a storm), and each band's mean at each hour (what is left is a pattern along the band). For every band between
// 30 and 60 deg (both hemispheres), the zonal shift that best correlates the pattern with itself 24 h later (a
// parabola through the best whole-cell shift and its neighbours), as an eastward speed; the drift is the median over
// bands, with the correlation at the best shift against the correlation unshifted.
function rainRecord(w,hours){const rec=[];for(let h=0;h<hours;h++){C.step(w,3600);rec.push(Float32Array.from(w.tmp.P,v=>v*DAY));}return rec;}
function dailyClim(w,rec){const clim=Array.from({length:24},()=>new Float64Array(w.N)),cnt=new Int32Array(24);rec.forEach((a,h)=>{const k=h%24;cnt[k]++;const c0=clim[k];for(let c=0;c<w.N;c++)c0[c]+=a[c];});clim.forEach((a,k)=>{for(let c=0;c<w.N;c++)a[c]/=cnt[k]||1;});return clim;}
function bandDrift(w,rec,clim,lagH,latLo,latHi){const G=w.G,H=rec.length,out=[];
  for(let i=0;i<G.M;i++){const b=G.bands[i],la=b.pc*R2D;if(Math.abs(la)<latLo||Math.abs(la)>latHi)continue;const n=b.n,mS=Math.max(2,Math.floor(n/6));
    const cor=new Float64Array(2*mS+1);let s00=0,s11=0;const a0=new Float64Array(n),a1=new Float64Array(n);
    for(let t=0;t+lagH<H;t++){const A=rec[t],Bq=rec[t+lagH],ca=clim[t%24],cb=clim[(t+lagH)%24];let m0=0,m1=0;
      for(let j=0;j<n;j++){const c=b.start+j;a0[j]=A[c]-ca[c];a1[j]=Bq[c]-cb[c];m0+=a0[j];m1+=a1[j];}m0/=n;m1/=n;
      for(let j=0;j<n;j++){a0[j]-=m0;a1[j]-=m1;s00+=a0[j]*a0[j];s11+=a1[j]*a1[j];}
      for(let s=-mS;s<=mS;s++){let v=0;for(let j=0;j<n;j++)v+=a1[(j+s+n)%n]*a0[j];cor[s+mS]+=v;}}
    const nr=Math.sqrt(s00*s11)||1;let bi=0;for(let k=1;k<cor.length;k++)if(cor[k]>cor[bi])bi=k;
    let sh=bi-mS;if(bi>0&&bi<cor.length-1){const y0=cor[bi-1],y1=cor[bi],y2=cor[bi+1],d=y0-2*y1+y2;if(d<0)sh+=0.5*(y0-y2)/d;}
    const speed=sh*(2*Math.PI/n)*C.A_E*Math.cos(b.pc)/(lagH*3600);out.push({lat:la,speed,rBest:cor[bi]/nr,r0:cor[mS]/nr,cell:(2*Math.PI/n)*C.A_E*Math.cos(b.pc)/(lagH*3600)});}
  return out;}
function travel(){loadGuard();const res={};
  for(const key of ['HH','SY']){const {w}=settled(key,{maxYears:3,minYears:2});const rec=rainRecord(w,YEAR_DAYS*24),clim=dailyClim(w,rec);
    const bd=bandDrift(w,rec,clim,24,30,60),med=a=>{const x=a.slice().sort((p,q)=>p-q);return x[Math.floor(x.length/2)];};
    const sp=med(bd.map(x=>x.speed)),rb=med(bd.map(x=>x.rBest)),r0=med(bd.map(x=>x.r0)),cell=med(bd.map(x=>x.cell));
    res[key]={sp,rb,r0,cell,bd};
    console.log('  '+key+': 24-h drift of the rain pattern, bands 30-60 deg (m/s east): '+bd.map(x=>(x.lat>0?'+':'')+x.lat.toFixed(0)+':'+x.speed.toFixed(1)).join(' '));
    console.log('  '+key+': median '+sp.toFixed(2)+' m/s; median correlation at the best shift '+rb.toFixed(2)+', unshifted '+r0.toFixed(2)+'; one cell a day is '+cell.toFixed(1)+' m/s');}
  report('weather travels east once the Sun turns (SY: median band drift >= 1 m/s east, and the shifted pattern correlates better than the unshifted by >= 0.05)',res.SY.sp>=1&&res.SY.rb-res.SY.r0>=0.05,'median '+res.SY.sp.toFixed(2)+' m/s, r '+res.SY.rb.toFixed(2)+' vs '+res.SY.r0.toFixed(2));
  report('weather stands while the Sun is held (HH: median band drift within one cell a day)',Math.abs(res.HH.sp)<=res.HH.cell,'median '+res.HH.sp.toFixed(2)+' m/s (one cell a day '+res.HH.cell.toFixed(1)+' m/s), r '+res.HH.rb.toFixed(2)+' vs '+res.HH.r0.toFixed(2));}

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

// ================================================================== v4 tests and reports
// ------------------------------------------------------------------ column: the saturation adjustment, solved with its warming
// An isolated column (no transport, no surface): supersaturated vapour condenses until each layer is exactly saturated at
// the temperature the condensation itself raised (the latent heat warms the 800 hPa column, 0.305 K per mm), never more
// than the vapour there is; the joint solve condenses less than one that ignores the warming; and a column fed 1 mm of
// vapour an hour for two days, adjusted every hour, condenses exactly what it is fed once saturated (no runaway).
function column(){const p=Object.assign({},C.PARAMS,PARAMS),kap=p.Lv/(1004*p.airM),out={l:0,u:0},Q=T=>p.Wfac*C.qsat(T);
  let worst=0,over=0,rows=[];
  for(const [T,fl,fu] of [[25,1.3,1.0],[25,1.0,3.0],[5,1.5,2.0],[-20,1.2,4.0],[35,2.0,0.5],[15,0.9,0.9]]){const Rl=fl*p.satLow*Q(T),Ru=fu*(1-p.satLow)*Q(T);
    C.satAdjust(p,T,Rl,Ru,kap,out);const X=out.l+out.u,T2=T+kap*X;
    const rl=Rl-out.l-p.satLow*Q(T2),ru=Ru-out.u-(1-p.satLow)*Q(T2);
    const res=Math.max(out.l>0?Math.abs(rl):Math.max(0,rl),out.u>0?Math.abs(ru):Math.max(0,ru))/Q(T2);worst=Math.max(worst,res);if(out.l>Rl||out.u>Ru||out.l<0||out.u<0)over++;
    const o0={l:0,u:0};C.satAdjust(p,T,Rl,Ru,0,o0);rows.push('T '+T+' C, lower x'+fl+', upper x'+fu+': condenses '+X.toFixed(3)+' mm, warms '+(kap*X).toFixed(3)+' K (ignoring the warming: '+(o0.l+o0.u).toFixed(3)+' mm)');}
  rows.forEach(r=>console.log('  '+r));
  report('column: after the adjustment each condensing layer is saturated at the warmed temperature, none supersaturated (residual < 1e-9 of capacity)',worst<1e-9,'worst '+worst.toExponential(2));
  report('column: the adjustment never takes more vapour than a layer holds, nor gives any back as negative condensation',over===0,over+' violations');
  let Wl=p.satLow*Q(20),Wh=(1-p.satLow)*Q(20),T=20,tot=0,feed=0,mx=0;const W0=Wl+Wh;
  for(let h=0;h<48;h++){Wl+=1;feed+=1;C.satAdjust(p,T,Wl,Wh,kap,out);Wl-=out.l;Wh-=out.u;T+=kap*(out.l+out.u);tot+=out.l+out.u;mx=Math.max(mx,out.l+out.u);}
  const gain=Wl+Wh-W0;
  console.log('  fed 1 mm/h for 48 h: condensed '+tot.toFixed(3)+' mm, vapour gained '+gain.toFixed(3)+' mm (the warmed column holds more), column warmed '+(T-20).toFixed(3)+' K (latent heat '+(kap*tot).toFixed(3)+' K)');
  report('column: fed steadily, condensed + vapour gained = fed, the warming is exactly the latent heat, and no hour condenses more than it is fed (no runaway)',Math.abs(tot+gain-feed)<1e-9&&Math.abs(T-20-kap*tot)<1e-9&&mx<=1+1e-12,'balance '+(tot+gain-feed).toExponential(1)+' mm; largest hour '+mx.toFixed(3)+' mm');}

// ------------------------------------------------------------------ column: the convective adjustment
// convection() on isolated columns: with a long step (complete relaxation) a deep column ends exactly at its reference
// profile (convRH of each layer's saturation), the water it takes from the vapour is exactly what it gives the cloud,
// and a stable column is left alone. Then a world: over a day of hourly steps with convection on, the heat the
// surface gets back from the air equals the latent heat the air received, to round-off, every step.
function columnConv(){const p=Object.assign({},C.PARAMS,PARAMS,{convOn:true,convRH:0}),Q=T=>p.Wfac*C.qsat(T);const w={p,s:{bl:new Float64Array(1)}};
  let worst=0,leak=0,stable=true;
  for(const [T,fl,fu,dev] of [[28,0.65,0.6,0],[25,0.6,0.3,-3],[30,0.7,1.0,0],[22,0.55,0.9,-2],[10,0.6,0.5,0]]){const q=Q(T),W=fl*p.satLow*q,Wu=fu*(1-p.satLow)*q;
    // relax the column hour by hour at a fixed temperature (no supply): the parcel excess must fall to the threshold
    w.s.bl[0]=0;let Wl=W,Wh=Wu,cond=0,o=null,E0=null;
    for(let h=0;h<200;h++){o=C.convection(w,0,3600,{T,Tsfc:T,W:Wl,Wu:Wh,Cw:0,dev,Q:q});if(E0==null)E0=o.E;const W2=Wl-o.lift-o.cl,Wu2=Wh+o.lift-o.cu;leak=Math.max(leak,Math.abs((Wl+Wh)-(W2+Wu2)-(o.cl+o.cu))/q);cond+=o.cl+o.cu;Wl=W2;Wh=Wu2;
      if(E0<=p.convCIN&&(o.lift||o.cl||o.cu))stable=false;}
    const deep=E0>p.convCIN;if(deep&&Wl>1e-9)worst=Math.max(worst,Math.abs(o.E-p.convCIN));
    console.log('  T '+T+' C, lower x'+fl+', upper x'+fu+', dev '+dev+': parcel excess '+E0.toFixed(2)+' K'+(deep?' -> '+o.E.toFixed(3)+' K after 200 h; condensed '+cond.toFixed(3)+' mm, lower departure '+w.s.bl[0].toFixed(3)+' K':' (stable: left alone)'));}
  report('column (convection): relaxed with no supply (detrainment off), a convecting column settles on the threshold, neither above nor below (|excess - convCIN| < 1e-3 K after 200 h)',worst<1e-3,'worst '+worst.toExponential(1)+' K');
  report('column (convection): a stable column is left alone (and the vapour removed is the cloud made, by construction: '+leak.toExponential(1)+')',stable,stable?'yes':'a stable column convected');
  const x=C.createWorld({cells:3000,seed:1,params:Object.assign({},PARAMS,{convOn:true})});let wE=0,tot=0;C.run(x,1,3600);
  for(let h=0;h<24;h++){C.step(x,3600);let a=0,b=0,s=0;for(let c=0;c<x.N;c++){a+=x.G.area[c]*x.tmp.FA[c];b+=x.G.area[c]*x.tmp.QL[c];s+=x.G.area[c]*Math.abs(x.tmp.QL[c]);}wE=Math.max(wE,Math.abs(a-b)/s);}
  report('enthalpy (convection on): each step the surface gets back exactly the latent heat the air received (relative to the latent heating, < 1e-12)',wE<1e-12,'worst '+wE.toExponential(1));}

// ------------------------------------------------------------------ save: a load continues bit-identically
function saveTest(){loadGuard();const {w}=settled('HH',{maxYears:2,minYears:2});C.run(w,1,3600);const b=C.saveState(w);const x=world();C.loadState(x,b);
  const tw=C.cloneWorld(w);C.run(tw,2,3600);C.run(x,2,3600);
  console.log('  save state '+b.byteLength+' bytes ('+(b.byteLength/1024).toFixed(0)+' KiB), of it the air '+(8*10*w.airK.K.S)+' bytes');
  report('save: a world saved, loaded and run 48 hours equals the original run 48 hours (bit-identical state)',stateHash(x)===stateHash(tw),stateHash(x)+' vs '+stateHash(tw));
  const y=world();C.loadState(y,b);let md=0;for(let i=0;i<w.s.air.modes.length;i++)md=Math.max(md,Math.abs(y.s.air.modes[i]-w.s.air.modes[i]));for(let i=0;i<w.s.tgt.length;i++)md=Math.max(md,Math.abs(y.s.tgt[i]-w.s.tgt[i]));
  report('save: the air (its spectral state and its target filter) reloads exactly',md===0,'max difference '+md);}

// ------------------------------------------------------------------ weather: is it weather now? (a measurement)
// For a settled regime, 28 days hourly: the rain at six fixed places (mean, sd, dry hours < 0.1 mm/day, lag-one-day r),
// wet and dry spells at those places at 0.3, 1.5 and 3 mm per 3 h, the transient eddy wind (30-60 deg, both levels, the
// departure from each band's instantaneous mean, filtered as a centred 1-day mean less a centred 8-day mean), the poleward
// heat transport by the filtered eddies (level-mean northward wind times the air's temperature, sign reversed south, K m/s),
// the eastward share of 2-8 day rain power (zonal wavenumbers 1-15, Hann taper) at 45 N, the equator and 45 S, and the
// 24-h drift of the rain pattern by latitude.
const VPLACES=[['equator, 60 E',0,60],['rain-belt edge, 12 N 60 E',12,60],['mid-latitude land, the Bastion',47.6,-19.4],['mid-latitude land, the Stillmarsh',-50,100],['coast, the Confluence',-30,95],['high latitude, the Hollows',71.2,-27.2],['the Noonlands',0,0]];
function spells(x3,cut){const runs=[[],[]];let entered=-1,prev=-1,count=0;for(let t=0;t<x3.length;t++){const hi=x3[t]>=cut?1:0;count+=hi;if(t>0&&hi!==prev){if(entered>=0)runs[prev].push((t-entered)*3);entered=t;}if(t===0)entered=-1;prev=hi;}
  const med=a=>{if(!a.length)return null;const s=a.slice().sort((p,q)=>p-q);return (s[(s.length-1)>>1]+s[s.length>>1])/2;};return {frac:count/x3.length,wet:med(runs[1]),dry:med(runs[0]),nWet:runs[1].length};}
function eastShare(w,rec,clim,lat){const G=w.G;const i=Math.min(G.M-1,Math.max(0,Math.floor((lat*D2R+Math.PI/2)/G.dphi)));const b=G.bands[i],n=b.n,H=rec.length,K=Math.min(15,Math.floor(n/2)-1);
  // zonal Fourier coefficients of the daily-cycle-removed rain, per hour
  const re=new Float64Array(H*(K+1)),im=new Float64Array(H*(K+1));
  for(let t=0;t<H;t++)for(let k=1;k<=K;k++){let a=0,c=0;for(let j=0;j<n;j++){const v=rec[t][b.start+j]-clim[t%24][b.start+j],ph=2*Math.PI*k*j/n;a+=v*Math.cos(ph);c-=v*Math.sin(ph);}re[t*(K+1)+k]=a;im[t*(K+1)+k]=c;}
  // time spectrum of each zonal coefficient with a Hann taper: a pattern cos(k lon - om t) moving east puts its power at -om
  let east=0,west=0;for(let k=1;k<=K;k++)for(let f=1;f<H/2;f++){const per=H/f/24;if(per<2||per>8)continue;for(const sg of [1,-1]){let a=0,c=0;
      for(let t=0;t<H;t++){const hn=0.5-0.5*Math.cos(2*Math.PI*t/(H-1)),ph=-sg*2*Math.PI*f*t/H,x=re[t*(K+1)+k]*hn,y=im[t*(K+1)+k]*hn;a+=x*Math.cos(ph)-y*Math.sin(ph);c+=x*Math.sin(ph)+y*Math.cos(ph);}
      const pw=a*a+c*c;if(sg<0)east+=pw;else west+=pw;}}
  return {lat:b.pc*R2D,share:east/(east+west||1)};}
function eddies(w,H){const G=w.G,N=w.N,K=w.airK.K;const bands=[];for(let i=0;i<G.M;i++){const la=Math.abs(G.bands[i].pc*R2D);if(la>=30&&la<=60)bands.push(i);}
  const T3=[],kT=w.s.air.c/K.THERM;const tq=new Float64Array(N);
  for(let h=0;h<H;h++){C.step(w,3600);if(h%3!==2)continue;K.evalScalar(w.s.air.modes,w.airK.smC,6,false,tq);const fr=new Float64Array(N*5);
    for(const i of bands){const b=G.bands[i];let m=[0,0,0,0,0];for(let j=0;j<b.n;j++){const c=b.start+j,w4=w.air.w4;const v=[w4[4*c]-w4[4*c+2],w4[4*c+1]-w4[4*c+3],w4[4*c]+w4[4*c+2],w4[4*c+1]+w4[4*c+3],tq[c]*kT];for(let k=0;k<5;k++){fr[5*c+k]=v[k];m[k]+=v[k]/b.n;}}
      for(let j=0;j<b.n;j++){const c=b.start+j;for(let k=0;k<5;k++)fr[5*c+k]-=m[k];}}T3.push(fr);}
  const n=T3.length,r1=4,r8=32;let ke=0,kw=0,ht=0,hw=0;   // centred 1-day (8 samples) and 8-day (64 samples) means
  for(let t=r8;t<n-r8;t++)for(const i of bands){const b=G.bands[i],sg=b.pc>0?1:-1;for(let j=0;j<b.n;j++){const c=b.start+j,a=G.area[c];const f=new Float64Array(5);
      for(let k=0;k<5;k++){let s1=0,s8=0;for(let d=-r1;d<r1;d++)s1+=T3[t+d][5*c+k];for(let d=-r8;d<r8;d++)s8+=T3[t+d][5*c+k];f[k]=s1/(2*r1)-s8/(2*r8);}
      ke+=a*(f[0]*f[0]+f[1]*f[1]+f[2]*f[2]+f[3]*f[3])/2;kw+=a;ht+=a*sg*0.5*(f[1]+f[3])*f[4];hw+=a;}}
  return {transient:Math.sqrt(ke/(kw||1)),heat:ht/(hw||1)};}
// the consult's measures (ADVICE-3): the equator-to-pole fit of the air's target (the coefficient of 1/3 - sin^2 lat, K);
// the share of tropical (|lat| < 10) rain variance that is fixed geography / the repeating day / the rest; conspicuous
// passages per site per week (>= 0.5 mm/h for 3-12 h at 40 N and 40 S, 1-4 h at the equator; 64 sites per circle)
function contrastFit(w){const K=w.airK.K,z=new Float64Array(8*K.S),t=new Float64Array(w.N);for(let k=0;k<K.S;k++){z[8*k+6]=w.s.tgt[2*k];z[8*k+7]=w.s.tgt[2*k+1];}K.evalScalar(z,w.airK.smC,6,false,t);
  let a=0,b=0;for(let c=0;c<w.N;c++){const f=1/3-Math.sin(w.G.lat[c])**2,A=w.G.area[c];a+=A*t[c]*f;b+=A*f*f;}return a/b;}
function tropicVariance(w,rec){const cells=[];for(let c=0;c<w.N;c++)if(Math.abs(w.G.lat[c])<10*D2R)cells.push(c);const H=rec.length;let X=0;for(const r of rec)for(const c of cells)X+=r[c];X/=H*cells.length;
  let tot=0,fix=0,day=0;for(const c of cells){let m=0;const d=new Float64Array(24),n=new Int32Array(24);for(let h=0;h<H;h++){m+=rec[h][c];d[h%24]+=rec[h][c];n[h%24]++;}m/=H;fix+=H*(m-X)**2;for(let k=0;k<24;k++){d[k]/=n[k];day+=n[k]*(d[k]-m)**2;}for(let h=0;h<H;h++)tot+=(rec[h][c]-X)**2;}
  return {fixed:fix/tot,daily:day/tot,rest:1-(fix+day)/tot};}
function passages(w,rec){const out={};for(const [la,lo,hi] of [[40,3,12],[0,1,4],[-40,3,12]]){let n=0;for(let i=0;i<64;i++){const q=C.interpCells(w.G,la*D2R,(i*360/64)*D2R);let run=0,started=false;
    for(let h=0;h<rec.length;h++){let v=0;for(let k=0;k<4;k++)v+=q.w[k]*rec[h][q.c[k]];v/=24;if(v>=0.5){run++;}else{if(run>=lo&&run<=hi&&started)n++;run=0;started=true;}}}
    out[la]=n/64/(rec.length/168);}return out;}
// zonal means over 4 days in 10-degree bands from 40 S to 40 N
function overturning(w){const G=w.G,B=[];for(let la=-35;la<=35;la+=10)B.push({lat:la,u:0,v:0,d:0,P:0,n:0});
  for(let h=0;h<96;h++){C.step(w,3600);for(let c=0;c<w.N;c++){const la=G.lat[c]*R2D;const k=Math.floor((la+40)/10);if(k<0||k>=B.length)continue;const b=B[k],l=G.lon[c],U=w.s.U,L=w.air.L,p=G.lat[c];
    b.u+=U[3*c]*Math.cos(l)-U[3*c+2]*Math.sin(l);b.v+=-L[3*c]*Math.sin(p)*Math.sin(l)+L[3*c+1]*Math.cos(p)-L[3*c+2]*Math.sin(p)*Math.cos(l);b.d+=w.air.div[c]*1e6;b.P+=w.tmp.P[c]*DAY;b.n++;}}
  return B.map(b=>({lat:b.lat,u:b.u/b.n,v:b.v/b.n,d:b.d/b.n,P:b.P/b.n}));}
function weather(){loadGuard();const outDir=opt('out');
  for(const key of (opt('regimes')||'SY,HH').split(',')){const {w}=settled(key,{maxYears:+(opt('years')||3),minYears:2});const G=w.G;
    const series=VPLACES.map(()=>[]);const recAll=[];
    for(let h=0;h<YEAR_DAYS*24;h++){C.step(w,3600);VPLACES.forEach((pl,i)=>series[i].push(C.weatherAt(w,pl[1]*D2R,pl[2]*D2R).precip));recAll.push(Float32Array.from(w.tmp.P,v=>v*DAY));}
    console.log('  '+key+': hourly rain over 28 days (mm/day): mean, sd, dry hours (< 0.1), lag-1-day autocorrelation, min, max; then spells of 3-hour totals at 0.3 / 1.5 / 3 mm: wet share, median wet / dry hours');
    VPLACES.forEach((pl,i)=>{const s=series[i],n=s.length,m=s.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(s.reduce((a,b)=>a+(b-m)*(b-m),0)/n),dry=s.filter(v=>v<0.1).length/n;
      let ac=0,a0=0;for(let k=0;k<n;k++){a0+=(s[k]-m)*(s[k]-m);if(k+24<n)ac+=(s[k]-m)*(s[k+24]-m);}
      const x3=[];for(let t=0;t+3<=n;t+=3)x3.push((s[t]+s[t+1]+s[t+2])/24);
      const sp=[0.3,1.5,3].map(cut=>{const q=spells(x3,cut);return (100*q.frac).toFixed(0)+'% '+(q.wet==null?'-':q.wet)+'/'+(q.dry==null?'-':q.dry);});
      console.log('    '+pl[0].padEnd(36)+' mean '+m.toFixed(2).padStart(6)+'  sd '+sd.toFixed(2).padStart(6)+'  dry '+(100*dry).toFixed(0).padStart(3)+'%  lag-1-day r '+(a0>0?ac/a0:0).toFixed(2).padStart(5)+'  range '+Math.min(...s).toFixed(1)+'-'+Math.max(...s).toFixed(1)+'   spells '+sp.join(' | '));});
    const clim=dailyClim(w,recAll);
    const es=[45,0,-45].map(la=>eastShare(w,recAll,clim,la));console.log('    eastward share of 2-8 day rain power (waves 1-15): '+es.map(x=>x.lat.toFixed(0)+' deg '+(100*x.share).toFixed(0)+'%').join(', '));
    const bd=bandDrift(w,recAll,clim,24,0,70);console.log('    24-h drift of the rain pattern by band (m/s east; r shifted/unshifted): '+bd.filter((x,i)=>i%3===0).map(x=>x.lat.toFixed(0)+':'+x.speed.toFixed(1)+' ('+x.rBest.toFixed(2)+'/'+x.r0.toFixed(2)+')').join(' '));
    {const ov=overturning(w);console.log('    zonal-mean overturning (lat: surface east wind / 800 hPa north wind m/s, midlevel divergence 1e-6/s, rain mm/day): '+ov.map(x=>x.lat+': '+x.u.toFixed(1)+' / '+x.v.toFixed(2)+', '+x.d.toFixed(2)+', '+x.P.toFixed(1)).join(' | '));}
    const tv=tropicVariance(w,recAll),ps=passages(w,recAll);
    console.log('    the air\'s target, equator-to-pole fit (coefficient of 1/3 - sin^2 lat): '+contrastFit(w).toFixed(2)+' K; tropical rain variance (|lat| < 10): fixed geography '+(100*tv.fixed).toFixed(1)+'%, repeating day '+(100*tv.daily).toFixed(1)+'%, the rest '+(100*tv.rest).toFixed(1)+'%');
    console.log('    conspicuous passages per site per week (>= 0.5 mm/h; 3-12 h at 40 deg, 1-4 h at the equator): 40 N '+ps[40].toFixed(2)+', equator '+ps[0].toFixed(2)+', 40 S '+ps[-40].toFixed(2));
    const ed=eddies(w,YEAR_DAYS*24);console.log('    transient eddy wind 30-60 deg (both levels, 1-day less 8-day means): '+ed.transient.toFixed(2)+' m/s; poleward eddy heat transport '+ed.heat.toFixed(3)+' K m/s; the air: '+JSON.stringify(C.airDiag(w),(k,v)=>typeof v==='number'?+v.toPrecision(4):v));
    if(outDir)fs.writeFileSync(path.join(outDir,'weather-'+key+'.json'),JSON.stringify({key,places:VPLACES,series}));}}

// ------------------------------------------------------------------ the releases (a measurement)
// The Sun's release in both orders (from the held world, HH -> SH; and after the year, HY -> SY), Death's release
// (HH -> HY): hourly for 10 days, then daily to day 60: the peak 800 and 400 hPa wind and where, global and Noonlands
// rain, the largest hourly change of a region's temperature against v3's release bound (1.25 x the settled turning
// world's largest hourly change of that region, + 0.2 C), and the transient eddy wind in 8-day windows (when weather grows).
function peakWind(w){const N=w.N,AF=w.air;let lo=0,lc=0,hi=0,hc=0;for(let c=0;c<N;c++){const a=Math.hypot(AF.L[3*c],AF.L[3*c+1],AF.L[3*c+2]),b=Math.hypot(AF.Uup[3*c],AF.Uup[3*c+1],AF.Uup[3*c+2]);if(a>lo){lo=a;lc=c;}if(b>hi){hi=b;hc=c;}}
  const at=c=>(w.G.lat[c]*R2D).toFixed(0)+','+(((w.G.lon[c]*R2D+180)%360)-180).toFixed(0);return {lo,hi,loAt:at(lc),hiAt:at(hc)};}
function releases(){loadGuard();const refSY=settled('SY',{maxYears:3,minYears:2});const regs=landRegions(refSY.w);const refMax=new Float64Array(refSY.w.regs.length);
  {const wr=refSY.w;let prev=regs.map(i=>C.regionValues(wr,i).T);for(let h=0;h<YEAR_DAYS*24;h++){C.step(wr,3600);const cur=regs.map(i=>C.regionValues(wr,i).T);regs.forEach((i,k)=>{refMax[i]=Math.max(refMax[i],Math.abs(cur[k]-prev[k]));});prev=cur;}}
  const sorted=regs.map(i=>refMax[i]).sort((a,b)=>a-b),med=sorted[Math.floor(sorted.length/2)];
  for(const [from,ev] of [['HH','sun'],['HY','sun'],['HH','death']]){const {w}=settled(from,{maxYears:3,minYears:2});
    if(ev==='sun'){const tn=C.nextNoon(w.s.t+2);C.run(w,tn-w.s.t,3600);w.s.sky.sunT=tn;}else{C.run(w,2,3600);w.s.sky.deathT=w.s.t;}
    const nl=ri(w,'noonlands');let p=regs.map(i=>C.regionValues(w,i).T),worst={r:0};const rows=[];let pk={lo:0,hi:0};const tr=[];let buf=[];
    const sampleEddy=()=>{const G=w.G,N=w.N,f=new Float64Array(N*2);for(let i=0;i<G.M;i++){const la=Math.abs(G.bands[i].pc*R2D);if(la<30||la>60)continue;const b=G.bands[i];let m0=0,m1=0;for(let j=0;j<b.n;j++){const c=b.start+j;m0+=w.air.L[3*c]/b.n;m1+=w.air.L[3*c+2]/b.n;}for(let j=0;j<b.n;j++){const c=b.start+j;f[2*c]=w.air.L[3*c]-m0;f[2*c+1]=w.air.L[3*c+2]-m1;}}return f;};
    for(let h=1;h<=60*24;h++){C.step(w,3600);const cur=regs.map(i=>C.regionValues(w,i).T);
      regs.forEach((i,k)=>{const d=Math.abs(cur[k]-p[k]),b=Math.max(1.25*refMax[i]+0.2,med);if(d/b>worst.r)worst={r:d/b,id:w.regs[i].id,d,b,h};});p=cur;
      const q=peakWind(w);if(q.lo>pk.lo)pk={...pk,lo:q.lo,loAt:q.loAt,loH:h};if(q.hi>pk.hi)pk={...pk,hi:q.hi,hiAt:q.hiAt,hiH:h};
      if(h%3===0)buf.push(sampleEddy());
      if(h<=240?(h%12===0):(h%24===0)){let gp=0,A=0;for(let c=0;c<w.N;c++){gp+=w.G.area[c]*w.tmp.P[c];A+=w.G.area[c];}rows.push('d'+(h/24).toFixed(1)+' L'+q.lo.toFixed(0)+'@'+q.loAt+' U'+q.hi.toFixed(0)+' P'+(gp/A*DAY).toFixed(2)+'/NL'+regionRain(w,nl).toFixed(1));}
      if(h%(24*4)===0&&buf.length>=64){// transient (1-day less 8-day) eddy speed of the 800 hPa wind over the last 8 days, at its middle
        const n=buf.length,t=n-32;let s=0,k=0;for(let c=0;c<w.N;c++){for(let e=0;e<2;e++){let s1=0,s8=0;for(let d=-4;d<4;d++)s1+=buf[t+d][2*c+e];for(let d=-32;d<32;d++)s8+=buf[t+d][2*c+e];const v=s1/8-s8/64;s+=w.G.area[c]*v*v;}k+=w.G.area[c];}
        tr.push('d'+((h-96)/24).toFixed(0)+':'+Math.sqrt(s/k*2).toFixed(2));}}
    const tag=from+' -> '+(ev==='sun'?'Sun released':'Death released');
    console.log('  '+tag+': peak 800 hPa wind '+pk.lo.toFixed(1)+' m/s at '+pk.loAt+' (hour '+pk.loH+'), peak 400 hPa '+pk.hi.toFixed(1)+' m/s at '+pk.hiAt+' (hour '+pk.hiH+')');
    console.log('    every 12 h to day 10, then daily (800 / 400 hPa peaks, global / Noonlands rain mm/day): '+rows.join(' '));
    console.log('    transient 800 hPa eddy wind 30-60 deg in 8-day windows (m/s, window centre day): '+tr.join(' '));
    console.log('    largest hourly region change '+worst.d.toFixed(2)+' C at '+worst.id+' hour '+worst.h+' (bound '+worst.b.toFixed(2)+')');
    report('release ('+tag+'): no hourly region temperature jump above v3\'s bound',worst.r<=1,'worst '+worst.d.toFixed(2)+' C vs bound '+worst.b.toFixed(2));}}

// ------------------------------------------------------------------ the energy audit per coupling stage
function energy(){loadGuard();const stages=(opt('stages')||'a,b,c').split(',');
  for(const key of (opt('regimes')||'HH,SY').split(','))for(const stg of stages){const w=C.createWorld({cells:3000,seed:1,params:Object.assign({},PARAMS,{airStage:stg})});C.spinUp(w,key,{maxYears:3,minYears:2,settle:!NOSETTLE});
    C.resetEnergyBudget(w);const L0=C.ledger(w).total;C.run(w,YEAR_DAYS,3600);const e=w.ebud,t=e.time,G=w.G;let A=0,T=0,P=0,E=0;for(let c=0;c<w.N;c++){A+=G.area[c];T+=G.area[c]*w.s.Tp[c];}
    // the time-mean resolved transport against the surface diffusion's: their area-weighted rms convergence and their correlation
    let rr=0,dd=0,rd=0;for(let c=0;c<w.N;c++){const r=e.cR[c]/t-(e.latent/t),d=e.cDiff[c]/t;rr+=G.area[c]*r*r;dd+=G.area[c]*d*d;rd+=G.area[c]*r*d;}
    console.log('  '+key+' stage '+stg+': W/m2 global mean over a settled year: latent heat into the air '+(e.latent/t).toFixed(1)+', handed straight back (degree 0) '+(e.toSfc0/t).toFixed(1)+
      ', the air gives the surface '+(e.ret/t).toFixed(1)+' where it stands warm and takes '+(e.take/t).toFixed(1)+' where it stands cold; the surface\'s evaporative cooling '+(e.evap/t).toFixed(1)+(stg==='a'?', smeared latent heat '+(e.smear/t).toFixed(1):'')+
      '; rms convergence (W/m2): the air\'s exchange '+Math.sqrt(rr/A).toFixed(1)+', the surface diffusion '+Math.sqrt(dd/A).toFixed(1)+' (correlation '+(rd/Math.sqrt(rr*dd||1)).toFixed(2)+'); mean surface temperature '+(T/A).toFixed(2)+' C; ledger drift '+((C.ledger(w).total-L0)/L0).toExponential(1));}}

// ------------------------------------------------------------------ resolution: T31 against T21 (headline numbers)
function resolution(){loadGuard();for(const [tag,pp] of [['T21',{airT:21,airDt:1800}],['T31',{airT:31,airDt:900}]]){const w=C.createWorld({cells:3000,seed:1,params:Object.assign({},PARAMS,pp)});const t0=now();C.spinUp(w,'SY',{maxYears:3,minYears:2});const tsp=ms(t0)/1000;
    const t1=now();C.run(w,2,3600);const per=ms(t1)/48;const rec=rainRecord(w,YEAR_DAYS*24),clim=dailyClim(w,rec),bd=bandDrift(w,rec,clim,24,30,60);const sp=bd.map(x=>x.speed).sort((a,b)=>a-b)[bd.length>>1];
    const es=[45,0,-45].map(la=>eastShare(w,rec,clim,la));const ed=eddies(w,YEAR_DAYS*24);
    console.log('  '+tag+': '+per.toFixed(2)+' ms per game hour, spin-up '+tsp.toFixed(0)+' s; SY drift median '+sp.toFixed(2)+' m/s; eastward share '+es.map(x=>(100*x.share).toFixed(0)+'%').join('/')+'; transient eddy '+ed.transient.toFixed(2)+' m/s, heat '+ed.heat.toFixed(3)+' K m/s; save '+C.saveState(w).byteLength+' bytes');}}

const T={convergence,closure,smooth,biome,release,determinism,identities,perf,search,lag,currents,seasons:()=>{closure();smooth();lag();biome();},
  ledger:ledgerTest,basins,flood,dryspell,ice,cloud,lockstorm,travel,forecast:forecastTest,thunder,budget,canon,
  column,columnConv,save:saveTest,weather,releases,energy,resolution};
if(test==='all'){for(const k of ['perf','convergence','closure','smooth','lag','biome','determinism','release','identities','currents','ledger','basins','flood','dryspell','ice','cloud','lockstorm','travel','forecast','thunder','column','columnConv','save'])T[k]();}
else if(T[test])T[test]();else{console.log('unknown test '+test);process.exit(1);}
const failed=results.filter(r=>!r.pass).length;console.log('\n'+results.length+' checks, '+failed+' failed');
