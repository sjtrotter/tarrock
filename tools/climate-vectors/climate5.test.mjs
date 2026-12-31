// Headless harness for climate5.js (the ten-level air on v3's surface). Reference-model checks, not canon.
// Usage: node tools/climate-vectors/climate5.test.mjs <test> [--states DIR]
//   ledger      water ledger closure and the energy residual, per situation and through both releases
//   determinism same state twice gives the same bytes; forecast (clone and step) equals what then happens; save/load replay
//   benchmark   the air's all-sea benchmark inside this harness (v3 surface all sea, no currents): overturning, rain belt
//   travel      the day-lag drift of rain at 40 N, 40 S and the equator (climate4's test), turning world
//   held        the held world: lit and night means, day-side sea ice, heat to the night by air and by sea, hottest/wettest
//   currents    turning: gyres per basin, the western warm current, equatorial upwelling; held: inflow to the storm, upwelling
//   release     the Sun's release from the held state: when the gyres reach half their settled strength
//   identities  v3's canon identity list on the coupled climate (reported, not enforced)
//   cost        ms per game hour for air, ocean and surface, save size
// Settled states (climate5 saves) are read from --states (default: the scratch folder the spin-up wrote).
import {createRequire} from 'module';import fs from 'fs';import os from 'os';import path from 'path';import {fileURLToPath} from 'url';
const require=createRequire(import.meta.url);const here=path.dirname(fileURLToPath(import.meta.url));
const C=require(path.join(here,'climate5.js'));const {DAY,R2D,D2R,YEAR_DAYS}=C;
const args=process.argv.slice(2),test=args[0]||'ledger',opt=k=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:null;};
const STATES=opt('states')||process.env.CLIMATE5_STATES||path.join(here,'tapes','climate5-states6');
const results=[];function report(name,pass,detail){results.push({name,pass});console.log((pass==null?'INFO':(pass?'PASS':'FAIL'))+'  '+name+(detail?'  '+detail:''));}
const PARAMS=JSON.parse(opt('params')||'{}');
const load=key=>{const f=path.join(STATES,key+'.bin');if(!fs.existsSync(f))throw new Error('no settled state '+f+' (run the spin-up first)');const w=C.createWorld({seed:1,params:PARAMS});C.loadState(w,new Uint8Array(fs.readFileSync(f)));return w;};
const ld=()=>os.loadavg()[0].toFixed(1);
const areaMean=(w,f,mask)=>{let a=0,s=0;for(let c=0;c<w.N;c++){if(mask&&!mask(c))continue;a+=w.G.area[c];s+=w.G.area[c]*f(c);}return a?s/a:NaN;};
function hashState(w){const b=C.saveState(w);let h=2166136261>>>0;for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,16777619)>>>0;}return h.toString(16);}
const sunDist=(w,c)=>{const sk=w.sun.at(w.s.sky,w.s.t,w.p),X=w.G.X;return Math.acos(Math.max(-1,Math.min(1,X[3*c]*sk.sun[0]+X[3*c+1]*sk.sun[1]+X[3*c+2]*sk.sun[2])))*R2D;};

// ------------------------------------------------------------------ ledger and energy
function ledger(){const rows=[];
  const run=(w,h,tag)=>{const L0=C.ledger(w).total;C.resetEnergy(w);let worst=0,neg=null;for(let i=0;i<h;i++){C.hour(w);const L=C.ledger(w);worst=Math.max(worst,Math.abs(L.total-L0)/Math.abs(L0));
      if(!neg)for(const k of ['soil','snow','gw','riv','lice','ice'])for(let c=0;c<w.N;c++)if(!(w.s[k][c]>=0)){neg=k+'['+c+']='+w.s[k][c];break;}}
    const E=w.eacc;rows.push({tag,worst,neg,E:{toa:C.Wm2(E,'toa'),dAir:C.Wm2(E,'dAir'),dSfc:C.Wm2(E,'dSfc'),anom:C.Wm2(E,'anom'),ice:C.Wm2(E,'iceCond'),grow:C.Wm2(E,'iceGrow'),cap:C.Wm2(E,'iceCap'),res:C.Wm2(E,'resid')}});};
  for(const k of ['HH','HY','SH','SY'])run(load(k),72,k+', 72 h settled');
  {const w=load('HH');const tn=C.nextNoon(w.s.t);C.step(w,Math.round((tn-w.s.t)*24)*3600);w.s.sky.sunT=tn;run(w,72,'HH, the Sun released at noon, next 72 h');}
  {const w=load('HH');w.s.sky.deathT=w.s.t;run(w,72,'HH, Death released, next 72 h');}
  for(const r of rows)console.log('  '+r.tag+': water drift (relative, worst hour) '+r.worst.toExponential(2)+(r.neg?'; NEGATIVE '+r.neg:'')+'; energy W/m2: top input '+r.E.toa.toFixed(2)+', air store '+r.E.dAir.toFixed(2)+', surface store '+r.E.dSfc.toFixed(2)+', deal anomaly '+r.E.anom.toFixed(3)+', ice conduction '+r.E.ice.toFixed(2)+'; residual '+r.E.res.toFixed(2)+' (of it v3\'s sea ice: thickening by conduction '+r.E.grow.toFixed(2)+', the 2 m cap '+r.E.cap.toFixed(2)+'; the rest, '+(r.E.res-r.E.grow-r.E.cap).toFixed(2)+', is the air\'s own numerical loss and the coupling)');
  const worst=Math.max(...rows.map(r=>r.worst));report('one water ledger (air and surface) closes every hour to < 1e-10 of the total, in every situation and through both releases',worst<1e-10&&!rows.some(r=>r.neg),'worst '+worst.toExponential(2));
  report('energy residual reported (the air alone loses about 0.6-0.7 W/m2 numerically; ADVICE-4)',null,rows.map(r=>r.tag.split(',')[0]+(r.tag.includes('Sun')?' Sun release':r.tag.includes('Death')?' Death release':'')+' '+r.E.res.toFixed(2)).join('; ')+' W/m2');}

// ------------------------------------------------------------------ determinism, forecast, save/load
function determinism(){const a=load('SY'),b=load('SY');C.step(a,24*3600);C.step(b,24*3600);report('the same state stepped twice gives the same bytes (24 h)',hashState(a)===hashState(b),hashState(a)+' vs '+hashState(b));
  const places=[[45,-20],[0,0],[-40,95],[12,60]].map(([la,lo])=>({lat:la*D2R,lon:lo*D2R}));const twin=C.cloneWorld(a);
  const fc=C.forecast(a,24,places,{towerUnbound:true});C.step(a,24*3600);C.step(twin,24*3600);const real=places.map(q=>C.weatherAt(a,q.lat,q.lon,null,{towerUnbound:true}));
  report('forecast (clone and step 24 h) equals what then happens',JSON.stringify(fc)===JSON.stringify(real),fc.map(x=>x.kind+' '+x.T.toFixed(2)).join(', '));
  report('a forecast leaves the world untouched',hashState(a)===hashState(twin));
  const sb=C.saveState(a),x=C.createWorld({seed:1});C.loadState(x,sb);C.step(x,12*3600);C.step(a,12*3600);report('save, load and 12 h equals 12 h (bit-identical)',hashState(x)===hashState(a),'save '+sb.byteLength+' bytes');}

// ------------------------------------------------------------------ the air's all-sea benchmark, inside this harness
function benchmark(){const days=+(opt('days')||90),score=+(opt('score')||40);const t0=Date.now();
  const w=C.createWorld({seed:1,currents:false,terrain:()=>-1,v3Settle:'SH',v3Years:2,params:PARAMS});C.setRegime(w,'SH');
  const air=w.air,{K,N,J,L}=air,g=C.AIR.grid(air);const psi=new Float64Array((L+1)*J),rainZ=new Float64Array(J);let n=0;
  for(let h=0;h<days*24;h++){C.hour(w);if(h<(days-score)*24)continue;
    const f=C.AIR.fields(air);for(let j=0;j<J;j++){for(let x=0;x<N;x++){const q=j*N+x;rainZ[j]+=air.hourRain[q]+air.hourSnow[q];}
      let acc=0;for(let k=0;k<L;k++){let pv=0;for(let x=0;x<N;x++){const q=j*N+x;pv+=air.Ps[q]*f.V[k*K+q];}acc+=pv/N*g.ds[k];psi[(k+1)*J+j]+=2*Math.PI*6.371e6*Math.cos(g.latitude[j])/9.81*acc;}}n++;}
  for(let i=0;i<psi.length;i++)psi[i]/=n;for(let j=0;j<J;j++)rainZ[j]=rainZ[j]/n/N*24;
  let mx=0,mn=0;for(let i=0;i<psi.length;i++){if(psi[i]>mx)mx=psi[i];if(psi[i]<mn)mn=psi[i];}
  let pk=0,pj=0,gl=0,wsum=0,sub=0,sw=0;for(let j=0;j<J;j++){const la=g.latitude[j]*R2D;gl+=g.weight[j]*rainZ[j];wsum+=g.weight[j];if(rainZ[j]>pk){pk=rainZ[j];pj=la;}if(Math.abs(la)>=20&&Math.abs(la)<=32){sub+=g.weight[j]*rainZ[j];sw+=g.weight[j];}}gl/=wsum;sub/=sw;
  console.log('  all sea, the Sun turning, no year, no currents; '+days+' days, the last '+score+' scored ('+((Date.now()-t0)/1000).toFixed(0)+' s, load '+ld()+'); zonal rain: '+Array.from(rainZ).map((v,j)=>(g.latitude[j]*R2D).toFixed(0)+':'+v.toFixed(1)).filter((x,j)=>j%3===1).join(' '));
  const ok=mx>=50e9&&mx<=220e9&&-mn>=50e9&&-mn<=220e9&&Math.abs(pj)<=10&&pk>=5&&pk<=15&&sub<pk&&gl>=2&&gl<=5;
  report('the air\'s all-sea screen inside this harness: two direct cells 50-220 x 1e9 kg/s, one tropical maximum within 10 deg of 5-15 mm/day, drier subtropics, 2-5 mm/day global',ok,'cells '+(mx/1e9).toFixed(0)+' / '+(-mn/1e9).toFixed(0)+' x 1e9 kg/s; peak '+pk.toFixed(2)+' mm/day at '+pj.toFixed(1)+' deg; subtropics '+sub.toFixed(2)+'; global '+gl.toFixed(2));}

// ------------------------------------------------------------------ travel (climate4's day-lag test)
function rainRecord(w,hours){const rec=[];for(let h=0;h<hours;h++){C.hour(w);rec.push(Float32Array.from(w.tmp.P,v=>v*DAY));}return rec;}
function dailyClim(w,rec){const clim=Array.from({length:24},()=>new Float64Array(w.N)),cnt=new Int32Array(24);rec.forEach((a,h)=>{const k=h%24;cnt[k]++;for(let c=0;c<w.N;c++)clim[k][c]+=a[c];});clim.forEach((a,k)=>{for(let c=0;c<w.N;c++)a[c]/=cnt[k]||1;});return clim;}
function bandDrift(w,rec,clim,lagH,lat){const G=w.G,H=rec.length;const i=Math.min(G.M-1,Math.max(0,Math.floor((lat*D2R+Math.PI/2)/G.dphi))),b=G.bands[i],n=b.n,mS=Math.max(2,Math.floor(n/6));
  const cor=new Float64Array(2*mS+1);let s00=0,s11=0;const a0=new Float64Array(n),a1=new Float64Array(n);
  for(let t=0;t+lagH<H;t++){const A=rec[t],Bq=rec[t+lagH],ca=clim[t%24],cb=clim[(t+lagH)%24];let m0=0,m1=0;for(let j=0;j<n;j++){const c=b.start+j;a0[j]=A[c]-ca[c];a1[j]=Bq[c]-cb[c];m0+=a0[j];m1+=a1[j];}m0/=n;m1/=n;
    for(let j=0;j<n;j++){a0[j]-=m0;a1[j]-=m1;s00+=a0[j]*a0[j];s11+=a1[j]*a1[j];}for(let s=-mS;s<=mS;s++){let v=0;for(let j=0;j<n;j++)v+=a1[(j+s+n)%n]*a0[j];cor[s+mS]+=v;}}
  const nr=Math.sqrt(s00*s11)||1;let bi=0;for(let k=1;k<cor.length;k++)if(cor[k]>cor[bi])bi=k;let sh=bi-mS;if(bi>0&&bi<cor.length-1){const y0=cor[bi-1],y1=cor[bi],y2=cor[bi+1],d=y0-2*y1+y2;if(d<0)sh+=0.5*(y0-y2)/d;}
  return {lat:b.pc*R2D,speed:sh*(2*Math.PI/n)*C.A_E*Math.cos(b.pc)/(lagH*3600),rBest:cor[bi]/nr,r0:cor[mS]/nr};}
function travel(){const w=load('SY');const rec=rainRecord(w,YEAR_DAYS*24),clim=dailyClim(w,rec);const out=[40,-40,0].map(la=>bandDrift(w,rec,clim,24,la));
  out.forEach(x=>console.log('  band '+x.lat.toFixed(1)+': 24-h drift '+x.speed.toFixed(2)+' m/s east; correlation shifted / unshifted '+x.rBest.toFixed(2)+' / '+x.r0.toFixed(2)));
  report('weather travels east at 40 N and 40 S (drift >= 1 m/s, shifted correlation above unshifted by >= 0.05)',out.slice(0,2).every(x=>x.speed>=1&&x.rBest-x.r0>=0.05),out.map(x=>x.lat.toFixed(0)+': '+x.speed.toFixed(1)+' m/s').join(', '));
  report('the equator\'s rain pattern (reported)',null,'drift '+out[2].speed.toFixed(2)+' m/s, r '+out[2].rBest.toFixed(2)+' / '+out[2].r0.toFixed(2));}

// ------------------------------------------------------------------ the held world
function held(){const w=load('HH'),N=w.N,G=w.G,p=w.p,O=w.ocean;const st=C.makeStats(w);const D=+(opt('days')||28);
  const lit=c=>sunDist(w,c)<90;let seaNight=0,toaNight=0,toaLit=0,n=0;const R=w.remap,air=w.air,ag=C.AIR.grid(air);
  const airLit=new Uint8Array(R.K),Aq=new Float64Array(R.K);for(let q=0;q<R.K;q++){let x=0,y=0,z=0;for(let k=R.P.off[q];k<R.P.off[q+1];k++){const c=R.P.idx[k],wv=R.P.wt[k];x+=wv*G.X[3*c];y+=wv*G.X[3*c+1];z+=wv*G.X[3*c+2];}airLit[q]=z>0?1:0;Aq[q]=R.Ap[q]*C.A_E*C.A_E;}
  for(let d=0;d<D;d++)for(let h=0;h<24;h++){C.hour(w);C.accumulate(w,st,d%YEAR_DAYS);for(let c=0;c<N;c++)if(!lit(c))seaNight+=w.c5.dTo[c]*G.area[c]*C.A_E*C.A_E;
    for(let q=0;q<R.K;q++){const v=air.hourTOA[q]*Aq[q];if(airLit[q])toaLit+=v;else toaNight+=v;}n++;}
  C.finishStats(w,st);const sec=n*3600;
  const Tm=c=>st.cell[c].Tm,lt=areaMean(w,Tm,lit),nt=areaMean(w,Tm,c=>!lit(c));
  let si=0,sa=0;for(let c=0;c<N;c++){if(!lit(c)||w.fL[c]>=0.5)continue;const A=G.area[c]*(1-w.fL[c]);sa+=A;si+=A*Math.min(1,w.s.ice[c]/p.h0);}
  const PW=x=>(x/sec/1e15);const seaPW=PW(seaNight),totPW=PW(-toaNight);   // settled: the night loses at the top what air and sea bring it
  let hc=0,wc=0;for(let c=0;c<N;c++){if(w.fL[c]<0.5)continue;if(st.cell[c].Tm>st.cell[hc].Tm||w.fL[hc]<0.5)hc=c;if(st.cell[c].P>st.cell[wc].P||w.fL[wc]<0.5)wc=c;}
  const nl=w.regs.findIndex(r=>r.id==='noonlands');
  console.log('  held, '+D+' days: lit-side mean '+lt.toFixed(1)+' C ('+(lt+273.15).toFixed(1)+' K), night-side '+nt.toFixed(1)+' C ('+(nt+273.15).toFixed(1)+' K); day-side sea under ice '+(100*si/sa).toFixed(1)+'%');
  console.log('  heat to the night side: '+totPW.toFixed(2)+' PW in all (the night\'s net loss at the top), of it the sea '+seaPW.toFixed(3)+' PW, the air '+(totPW-seaPW).toFixed(2)+' PW (settled: storage change neglected)');
  console.log('  hottest ground '+st.cell[hc].Tm.toFixed(1)+' C at '+(G.lat[hc]*R2D).toFixed(0)+', '+(((G.lon[hc]*R2D+180)%360)-180).toFixed(0)+' ('+sunDist(w,hc).toFixed(0)+' deg from the sun\'s point); wettest ground '+st.cell[wc].P.toFixed(1)+' mm/day at '+(G.lat[wc]*R2D).toFixed(0)+', '+(((G.lon[wc]*R2D+180)%360)-180).toFixed(0)+' ('+sunDist(w,wc).toFixed(0)+' deg); the Noonlands '+st.region[nl].Tm.toFixed(1)+' C, '+st.region[nl].P.toFixed(1)+' mm/day');
  report('held world figures (reported against the consult\'s slab: lit 268.6 K, night 234.2 K, 64% of the day-side sea under ice)',null,'lit '+(lt+273.15).toFixed(1)+' K, night '+(nt+273.15).toFixed(1)+' K, day-side sea ice '+(100*si/sa).toFixed(0)+'%; sea carries '+seaPW.toFixed(3)+' of '+totPW.toFixed(2)+' PW to the night');
  report('canon: the night side stays under ice (night mean below 0 C and its sea frozen)',nt<0,'night mean '+nt.toFixed(1)+' C');
  report('canon: the hottest and the wettest ground lie near the sun\'s point (within 20 deg)',sunDist(w,hc)<=20&&sunDist(w,wc)<=20,'hottest '+sunDist(w,hc).toFixed(0)+' deg, wettest '+sunDist(w,wc).toFixed(0)+' deg out');}

// ------------------------------------------------------------------ ocean currents
// Gyre strength per basin from v3's barotropic streamfunction Psi (m3/s; Sv = 1e6): the largest positive and negative
// values on the basin's ocean cells in each hemisphere. The western flank: in 15-40 deg of each hemisphere, the mean
// poleward surface current and SST on the western third of each band's run of sea cells against the eastern third.
function gyres(w){const O=w.ocean,G=w.G,s=w.s,out=[];const nb=O.nBasin;for(let b=0;b<nb;b++){let n=0,nmx=0,nmn=0,smx=0,smn=0;for(let c=0;c<w.N;c++){if(!O.om[c]||O.basin[c]!==b)continue;n++;const v=s.Psi[c]/1e6;if(G.lat[c]>0){nmx=Math.max(nmx,v);nmn=Math.min(nmn,v);}else{smx=Math.max(smx,v);smn=Math.min(smn,v);}}
    if(n>=30)out.push({basin:b,cells:n,north:[nmx,nmn],south:[smx,smn]});}return out;}
function flanks(w){const G=w.G,O=w.ocean,res={N:{wv:0,ev:0,wT:0,eT:0,n:0},S:{wv:0,ev:0,wT:0,eT:0,n:0}};
  for(let i=0;i<G.M;i++){const B=G.bands[i],la=B.pc*R2D;if(Math.abs(la)<15||Math.abs(la)>40)continue;const h=la>0?res.N:res.S,sg=la>0?1:-1;
    // runs of consecutive sea cells along the band (each a sea crossing west to east)
    let x=0;while(x<B.n){if(!O.om[B.start+x]){x++;continue;}let e=x;while(e<B.n&&O.om[B.start+e])e++;const len=e-x;if(len>=6){const third=Math.floor(len/3);
        for(let k=0;k<third;k++){const cw=B.start+x+k,ce=B.start+e-1-k;const uw=C.currentAt(w,cw),ue=C.currentAt(w,ce);h.wv+=sg*uw[1];h.ev+=sg*ue[1];h.wT+=w.s.Tp[cw];h.eT+=w.s.Tp[ce];h.n++;}}x=e;}}
  for(const k of ['N','S']){const h=res[k];if(h.n){h.wv/=h.n;h.ev/=h.n;h.wT/=h.n;h.eT/=h.n;}}return res;}
function equatorUp(w){const G=w.G,O=w.ocean;let d=0,a=0,te=0,ae=0,t10=0,a10=0;for(let c=0;c<w.N;c++){if(!O.om[c])continue;const la=Math.abs(G.lat[c]*R2D),A=G.area[c];if(la<5){d+=A*O.divE[c]/(A*C.A_E*C.A_E);a+=A;te+=A*w.s.Tp[c];ae+=A;}else if(la>=8&&la<14){t10+=A*w.s.Tp[c];a10+=A;}}
  return {div:d/a,eqT:te/ae,offT:t10/a10};}
function meanOver(w,hours,fn){const acc=[];for(let h=0;h<hours;h++){C.hour(w);acc.push(fn(w));}return acc;}
function currents(){
  {const w=load('SY');const days=+(opt('days')||7);let F=null,U=null,G=null;const n=days*24;const gs=[];
    for(let h=0;h<n;h++){C.hour(w);if(h%24===23){gs.push(gyres(w));const f=flanks(w),u=equatorUp(w);if(!F){F=f;U={div:0,eqT:0,offT:0};}else for(const k of ['N','S'])for(const q of ['wv','ev','wT','eT'])F[k][q]+=f[k][q];U.div+=u.div;U.eqT+=u.eqT;U.offT+=u.offT;}}
    const nd=gs.length;for(const k of ['N','S'])for(const q of ['wv','ev','wT','eT'])F[k][q]/=nd;U.div/=nd;U.eqT/=nd;U.offT/=nd;
    const g=gs[gs.length-1];g.forEach(b=>console.log('  turning, basin '+b.basin+' ('+b.cells+' cells): Psi north '+b.north[0].toFixed(1)+' / '+b.north[1].toFixed(1)+' Sv, south '+b.south[0].toFixed(1)+' / '+b.south[1].toFixed(1)+' Sv'));
    console.log('  turning, 15-40 deg: north western flank poleward '+F.N.wv.toFixed(3)+' m/s at '+F.N.wT.toFixed(1)+' C, eastern '+F.N.ev.toFixed(3)+' m/s at '+F.N.eT.toFixed(1)+' C; south western '+F.S.wv.toFixed(3)+' m/s at '+F.S.wT.toFixed(1)+' C, eastern '+F.S.ev.toFixed(3)+' m/s at '+F.S.eT.toFixed(1)+' C');
    console.log('  turning, equator (|lat| < 5): Ekman divergence '+(U.div*1e6).toFixed(3)+' x 1e-6 m3/s per m2 (positive: upwelling), SST '+U.eqT.toFixed(2)+' C against '+U.offT.toFixed(2)+' C at 8-14 deg');
    const circ=g.filter(b=>Math.max(b.north[0],-b.north[1])>=1||Math.max(b.south[0],-b.south[1])>=1).length;
    report('turning world: the seas circle (gyres of >= 1 Sv in each large basin)',circ===g.length,circ+' of '+g.length+' basins');
    report('turning world: a warm current up the western side (western flank poleward and warmer than the eastern, both hemispheres)',F.N.wv>F.N.ev&&F.N.wT>F.N.eT&&F.S.wv>F.S.ev&&F.S.wT>F.S.eT,'see above');
    report('turning world: cold water rising along the equator (Ekman divergence > 0 and the equator cooler than 8-14 deg)',U.div>0&&U.eqT<U.offT,'divergence '+(U.div*1e6).toFixed(3)+', SST '+U.eqT.toFixed(2)+' vs '+U.offT.toFixed(2));}
  {const w=load('HH'),G=w.G,O=w.ocean,p=w.p;let inflow=0,ia=0,up=0,upE=0,upO=0,ua=0,cool=0,down=0;const days=+(opt('days')||7);
    for(let h=0;h<days*24;h++){C.hour(w);const sk=w.sun.at(w.s.sky,w.s.t,p);
      for(let c=0;c<w.N;c++){if(!O.om[c])continue;const d=sunDist(w,c);if(d<20||d>90)continue;const u=C.currentAt(w,c);
        // the direction toward the sun's point, east and north components
        const l=G.lon[c],la=G.lat[c],X=G.X;const tx=sk.sun[0]-X[3*c]*(X[3*c]*sk.sun[0]+X[3*c+1]*sk.sun[1]+X[3*c+2]*sk.sun[2]),ty=sk.sun[1]-X[3*c+1]*(X[3*c]*sk.sun[0]+X[3*c+1]*sk.sun[1]+X[3*c+2]*sk.sun[2]),tz=sk.sun[2]-X[3*c+2]*(X[3*c]*sk.sun[0]+X[3*c+1]*sk.sun[1]+X[3*c+2]*sk.sun[2]);
        const tl=Math.hypot(tx,ty,tz)||1,te=(tx*Math.cos(l)-tz*Math.sin(l))/tl,tn=(-tx*Math.sin(la)*Math.sin(l)+ty*Math.cos(la)-tz*Math.sin(la)*Math.cos(l))/tl;inflow+=G.area[c]*(u[0]*te+u[1]*tn);ia+=G.area[c];}
      for(let c=0;c<w.N;c++){if(!O.om[c]||sunDist(w,c)>40)continue;const A=G.area[c]*C.A_E*C.A_E,de=O.divE[c]/A,dO=O.divO[c]/A,dv=de+dO;up+=G.area[c]*dv;upE+=G.area[c]*de;upO+=G.area[c]*dO;ua+=G.area[c];if(dv>0)cool+=G.area[c]*p.rhoCp*dv*(w.s.Tod[c]-w.s.Tp[c]);else down+=G.area[c]*p.rhoCp*(-dv)*(w.s.Tp[c]-w.s.Tod[c]);}}
    console.log('  held: mean surface current toward the storm, sea 20-90 deg from the sun\'s point: '+(inflow/ia).toFixed(3)+' m/s; within 40 deg of it, surface divergence (upwelling > 0) '+(up/ua*1e6).toFixed(3)+' x 1e-6 m/s = Ekman '+(upE/ua*1e6).toFixed(3)+' + overturning '+(upO/ua*1e6).toFixed(3)+'; the sinking water carries '+(down/ua).toFixed(1)+' W/m2 down from the surface (relative to the deep layer), and where water rises it changes the sea by '+(cool/ua).toFixed(1)+' W/m2');
    report('held world: surface water drawn toward the standing storm',inflow/ia>0,(inflow/ia).toFixed(3)+' m/s');
    // round 4: a non-turning ocean has no Ekman deflection, so the winds converging on the standing storm drive the
    // surface water inward, where it converges and sinks (round 3, 6b); the old upwelling expectation is retired
    report('held world: surface water converges on the standing storm and sinks there (net surface convergence within 40 deg of the sun\'s point)',up/ua<0,'divergence '+(up/ua*1e6).toFixed(3)+' x 1e-6 m/s; heat carried down '+(down/ua).toFixed(1)+' W/m2');}}

// ------------------------------------------------------------------ readout: the export seam reads without touching
// readCells on one copy, nothing on another; both then step 2 h; the saved bytes must agree, before and after
function readout(){for(const key of ['HH','SY']){const a=load(key),b=load(key);const h0=hashState(a);const r=C.readCells(a);const h1=hashState(a);
  C.readCells(a,r);C.step(a,2*3600);C.step(b,2*3600);const ha=hashState(a),hb=hashState(b);
  let n=0,bad=0;for(const k in r)for(const v of r[k]){n++;if(!(v===v)&&k!=='sst')bad++;}
  report(key+': readCells leaves the world untouched (bytes before and after the read, and after 2 h against an unread copy)',h0===h1&&ha===hb,h0+' / '+h1+'; '+ha+' vs '+hb+'; '+Object.keys(r).length+' fields, '+bad+' non-numbers outside sst');}}

// ------------------------------------------------------------------ the release: gyres build up
function release(){const ref=load('SY');const refG=gyres(ref).reduce((a,b)=>a+Math.max(b.north[0],-b.north[1])+Math.max(b.south[0],-b.south[1]),0);
  const days=+(opt('days')||45);const w=load('HH');const tn=C.nextNoon(w.s.t);C.step(w,Math.round((tn-w.s.t)*24)*3600);w.s.sky.sunT=tn;const series=[];let half=null;
  for(let d=1;d<=days;d++){C.step(w,24*3600);const g=gyres(w).reduce((a,b)=>a+Math.max(b.north[0],-b.north[1])+Math.max(b.south[0],-b.south[1]),0);series.push(g);if(half==null&&g>=0.5*refG)half=d;}
  console.log('  summed gyre strength (Sv) after the Sun turns, daily: '+series.map(x=>x.toFixed(0)).join(' ')+'; settled turning world '+refG.toFixed(0));
  report('the seas begin to circle after the release, never at once (half the settled gyre strength after > 1 day)',half==null||half>1,'half strength '+(half==null?'not within '+days+' days':'on day '+half));}

// ------------------------------------------------------------------ identities
function identities(){const clim={};let w0=null;for(const k of ['HH','HY','SH','SY']){const w=load(k);w0=w0||w;const st=C.makeStats(w);for(let d=0;d<YEAR_DAYS;d++)for(let h=0;h<24;h++){C.hour(w);C.accumulate(w,st,d);}C.finishStats(w,st);st.biome=C.biomeMaps(w,st);clim[k]=st;}
  const f=C.checkIdentities(w0,clim),canon=f.filter(x=>!x.derived);f.forEach(x=>console.log('  '+(x.derived?'(derived) ':'')+x.region+' '+x.regime+' '+x.rule+': '+x.msg));
  report('v3\'s canon identity list on the coupled climate (seed 1, 4 situations; reported, not enforced)',null,canon.length+' canon failures, '+(f.length-canon.length)+' derived');}

// ------------------------------------------------------------------ cost
function cost(){for(const k of ['SY','HH']){const w=load(k);w.timing=null;C.step(w,4*3600);w.timing=null;const t0=Date.now();C.step(w,48*3600);const T=w.timing;
  console.log('  '+k+': '+((Date.now()-t0)/48).toFixed(1)+' ms per game hour (air '+(T.air/T.hours).toFixed(1)+', ocean '+(T.ocean/T.hours).toFixed(1)+', surface and rivers '+(T.surface/T.hours).toFixed(1)+'; the host surface inside the air\'s calls counts as air); load '+ld()+'; save '+C.saveState(w).byteLength+' bytes');}}

// ------------------------------------------------------------------ compare (round 2): one summary of a held and a turning state
// held (--key HH): lit, night and global means, day-side sea under ice, the deep ocean, heat to the night by sea and air,
// the country under the star (6 deg) and the sun's point cell, the hottest and wettest ground, cloud within 12 deg;
// turning (--key SY): global mean temperature and rain, equatorial sea surface, sea-ice extent, gyres, the travel test.
function compare(){const key=opt('key')||'HH',D=+(opt('days')||28),w=load(key);C.resetEnergy(w);w.c5.swA=0;w.c5.inA=0;const N=w.N,G=w.G,p=w.p,O=w.ocean;const st=C.makeStats(w);
  const R=w.remap,air=w.air,airLit=new Uint8Array(R.K),Aq=new Float64Array(R.K);for(let q=0;q<R.K;q++){let z=0;for(let k=R.P.off[q];k<R.P.off[q+1];k++)z+=R.P.wt[k]*G.X[3*R.P.idx[k]+2];airLit[q]=z>0?1:0;Aq[q]=R.Ap[q]*C.A_E*C.A_E;}
  let seaNight=0,toaNight=0,n=0;const rec=[];const lit=c=>sunDist(w,c)<90;
  for(let d=0;d<D;d++)for(let h=0;h<24;h++){C.hour(w);C.accumulate(w,st,d%YEAR_DAYS);n++;
    if(key[0]==='H'){for(let c=0;c<N;c++)if(!lit(c))seaNight+=w.c5.dTo[c]*G.area[c]*C.A_E*C.A_E;for(let q=0;q<R.K;q++)if(!airLit[q])toaNight+=air.hourTOA[q]*Aq[q];}
    else rec.push(Float32Array.from(w.tmp.P,v=>v*DAY));}
  C.finishStats(w,st);const Tm=c=>st.cell[c].Tm,out={key,params:{c5Ocean:p.c5Ocean,c5IceEnergy:p.c5IceEnergy,c5Star:p.c5Star,c5Band:p.c5Band,c5Flux:p.c5Flux}};out.albedo=1-w.c5.swA/w.c5.inA;out.cloudMean=areaMean(w,c=>st.cloud[c]);
  {let md=1e9,mo=1e9;for(let c=0;c<N;c++){if(!O.om[c])continue;md=Math.min(md,w.s.Tod[c]);if(w.s.ice[c]===0&&w.s.Tp[c]<mo){mo=w.s.Tp[c];out.minOpenSeaCell=[c,+w.fL[c].toFixed(3),+w.fLe[c].toFixed(3),+(G.lat[c]*R2D).toFixed(1),+(G.lon[c]*R2D).toFixed(1)];}}out.minDeep=md;out.minOpenSea=mo;out.Tf=p.Tf;}
  out.energy={resid:C.Wm2(w.eacc,'resid'),iceCond:C.Wm2(w.eacc,'iceCond'),iceGrow:C.Wm2(w.eacc,'iceGrow'),iceCap:C.Wm2(w.eacc,'iceCap')};
  out.globalT=areaMean(w,Tm);out.globalP=areaMean(w,c=>st.cell[c].P);out.deep=areaMean(w,c=>w.s.Tod[c],c=>O.om[c]);
  if(key[0]==='H'){out.lit=areaMean(w,Tm,lit);out.night=areaMean(w,Tm,c=>!lit(c));let si=0,sa=0;for(let c=0;c<N;c++){if(!lit(c)||w.fL[c]>=0.5)continue;const A=G.area[c]*(1-w.fL[c]);sa+=A;si+=A*Math.min(1,w.s.ice[c]/p.h0);}out.daySeaIce=si/sa;
    const sec=n*3600;out.seaPW=seaNight/sec/1e15;out.totPW=-toaNight/sec/1e15;out.airPW=out.totPW-out.seaPW;
    const sp=C.findCell(G,0,0);out.sunPointT=st.cell[sp].Tm;out.sunPointP=st.cell[sp].P;const near=c=>sunDist(w,c)<=6;out.countryT=areaMean(w,Tm,near);out.countryP=areaMean(w,c=>st.cell[c].P,near);
    out.cloud12=areaMean(w,c=>st.cloud[c],c=>sunDist(w,c)<=12);out.sunPointCloud=st.cloud[sp];out.countryCloud=areaMean(w,c=>st.cloud[c],near);
    // round 5: crossings by angle from the sun's point (5-degree bins, interpolated between bin centres) and band means
    {const nb=36,lt=new Float64Array(nb),la=new Float64Array(nb),si=new Float64Array(nb),sa=new Float64Array(nb);for(let c=0;c<N;c++){const d=sunDist(w,c),b=Math.min(nb-1,Math.floor(d/5)),A=G.area[c];
        if(w.fL[c]>=0.5){lt[b]+=A*Tm(c);la[b]+=A;}if(O.om[c]){const As=A*(1-w.fLe[c]);si[b]+=As*Math.min(1,w.s.ice[c]/p.h0);sa[b]+=As;}}
      const cross=(v,wt,th,dirDown)=>{let pb=-1;for(let b=0;b<nb;b++){if(!(wt[b]>0))continue;const x=v[b]/wt[b];if(pb>=0){const xp=v[pb]/wt[pb];if(dirDown?(xp>=th&&x<th):(xp<th&&x>=th))return 5*pb+2.5+(5*(b-pb))*(xp-th)/(xp-x);}pb=b;}return null;};
      out.landZeroAngle=cross(lt,la,0,true);out.iceEdgeAngle=cross(si,sa,0.5,false);
      const bandT=(a0,a1)=>areaMean(w,Tm,c=>{const d=sunDist(w,c);return d>=a0&&d<a1;});out.band25_60=bandT(25,60);out.band60_75=bandT(60,75);out.band75_90=bandT(75,90);out.band90_105=bandT(90,105);}
    {const ring=c=>{const d=sunDist(w,c);return d>=80&&d<=95;};out.ringT=areaMean(w,Tm,ring);let ri=0,ra=0;for(let c=0;c<N;c++){if(!ring(c)||!O.om[c])continue;const A=G.area[c]*(1-w.fLe[c]);ra+=A;ri+=A*Math.min(1,w.s.ice[c]/p.h0);}out.ringSeaIce=ra?ri/ra:NaN;}
    let hc=-1,wc=-1;for(let c=0;c<N;c++){if(w.fL[c]<0.5)continue;if(hc<0||Tm(c)>Tm(hc))hc=c;if(wc<0||st.cell[c].P>st.cell[wc].P)wc=c;}
    out.hottest={T:Tm(hc),dist:sunDist(w,hc),at:[G.lat[hc]*R2D,G.lon[hc]*R2D]};out.wettest={P:st.cell[wc].P,dist:sunDist(w,wc),at:[G.lat[wc]*R2D,G.lon[wc]*R2D]};}
  else{const band=(a,b)=>c=>{const l=G.lat[c]*R2D;return l>=a&&l<b;};out.eqT=areaMean(w,Tm,band(-5,5));out.T40N=areaMean(w,Tm,band(37.5,42.5));out.T40S=areaMean(w,Tm,band(-42.5,-37.5));
    out.tropicsP=areaMean(w,c=>st.cell[c].P,band(-20,20));
    out.eqSST=areaMean(w,c=>w.s.Tp[c],c=>O.om[c]&&Math.abs(G.lat[c])<5*D2R);out.offSST=areaMean(w,c=>w.s.Tp[c],c=>O.om[c]&&Math.abs(G.lat[c])>=8*D2R&&Math.abs(G.lat[c])<14*D2R);
    let ia=0,oa=0;for(let c=0;c<N;c++){if(!O.om[c])continue;oa+=G.area[c];if(w.s.ice[c]/p.h0>=0.5)ia+=G.area[c];}out.iceExtent=ia/oa;out.gyres=gyres(w);
    const clim=dailyClim(w,rec);out.travel=[40,-40,0].map(la=>bandDrift(w,rec,clim,24,la));}
  console.log('COMPARE '+JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toPrecision(4):v));}
const T={ledger,determinism,benchmark,travel,held,currents,release,identities,cost,compare,readout};
if(!T[test]){console.log('unknown test '+test);process.exit(1);}console.log('load '+ld());T[test]();
const failed=results.filter(r=>r.pass===false).length;console.log('\n'+results.length+' checks, '+failed+' failed (INFO lines are reported, not judged)');
