// Border exploration for borders-report.md: node climate2-borders.mjs sweep | hard [iters]
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const C=require('./climate2.js');
const mode=process.argv[2]||'sweep';const D2R=Math.PI/180;
const base=JSON.parse(JSON.stringify(C.PLACEMENT));
function evalPl(pl,label,o){const regs=C.applyPlacement(C.cloneRegions(),pl);const sc=C.scorePlacement(regs,pl.shape,Object.assign({M:24},o||{}));
  const gi=regs.findIndex(r=>r.id==='gallowwood');const g=sc.pc.HH.region[gi],gs=sc.pc.SH.region[gi];const adj=sc.adj.filter(a=>!a.ok);
  const gw=regs.find(r=>r.id==='gallowwood'),mm=regs.find(r=>r.id==='mirrormarsh');
  console.log(label.padEnd(34),'MM-GW',C.angDeg(gw,mm).toFixed(0).padStart(4),'deg | GW held',g.Tm.toFixed(1),sc.pc.HH.biome.regions[gi],'P',g.P.toFixed(1),'| turning',gs.Tm.toFixed(1),sc.pc.SH.biome.regions[gi],
    '| fails:',sc.fails.filter(f=>f.region!=='noonlands').map(f=>f.region+':'+f.rule).join(',')||'none','| broken borders:',adj.map(a=>a.a+'-'+a.b+'('+a.deg.toFixed(0)+')').join(',')||'none');return sc;}
// great-circle route between two places: fraction that is land (v1 land rule), longest sea gap
function route(pl,a,b){const regs=C.applyPlacement(C.cloneRegions(),pl);const terr=C.makeTerrain(regs,pl.shape);const A=regs.find(r=>r.id===a),B=regs.find(r=>r.id===b);
  const u=C.dirv(A.lat*D2R,A.lon*D2R),v=C.dirv(B.lat*D2R,B.lon*D2R);const om=Math.acos(u[0]*v[0]+u[1]*v[1]+u[2]*v[2]);let land=0,gap=0,maxGap=0,n=200;
  for(let i=0;i<=n;i++){const t=i/n,s1=Math.sin((1-t)*om)/Math.sin(om),s2=Math.sin(t*om)/Math.sin(om);const p=[u[0]*s1+v[0]*s2,u[1]*s1+v[1]*s2,u[2]*s1+v[2]*s2];const L=terr(p[0],p[1],p[2]).land;if(L){land++;gap=0;}else{gap++;maxGap=Math.max(maxGap,gap);}}
  return {deg:om/D2R,landFrac:land/(n+1),maxSeaGapDeg:maxGap/n*om/D2R};}
if(mode==='sweep'){
  evalPl(base,'searched placement');console.log('  route MM-GW:',JSON.stringify(route(base,'mirrormarsh','gallowwood'),(k,v)=>typeof v==='number'?+v.toFixed(2):v));
  for(const lon of [-100,-115,-130,-145]){const pl=JSON.parse(JSON.stringify(base));pl.regions.gallowwood=[8,lon];evalPl(pl,'Gallowwood moved to 8N,'+lon);}
  const pl=JSON.parse(JSON.stringify(base));pl.regions.undervault=[12,-140];evalPl(pl,'Undervault midway (12N,-140)');
  const regs=C.applyPlacement(C.cloneRegions(),pl);const u=regs.find(r=>r.id==='undervault');['mirrormarsh','gallowwood','dim'].forEach(id=>console.log('   Undervault to',id,C.angDeg(u,regs.find(r=>r.id===id)).toFixed(0),'deg'));
  const vl=regs.find(r=>r.id==='veil');console.log('   Veil (on the Longroad) to Mirrormarsh',C.angDeg(vl,regs.find(r=>r.id==='mirrormarsh')).toFixed(0),'Gallowwood',C.angDeg(vl,regs.find(r=>r.id==='gallowwood')).toFixed(0));
  const pl2=JSON.parse(JSON.stringify(base));pl2.shape={seas:base.shape.seas,lands:[{lat:6,lon:-120,rad:18},{lat:4,lon:-150,rad:18}]};evalPl(pl2,'land bridge along the route');console.log('  route with bridge:',JSON.stringify(route(pl2,'mirrormarsh','gallowwood'),(k,v)=>typeof v==='number'?+v.toFixed(2):v));}
if(mode==='hard'){const t0=Date.now();const res=C.searchPlacement({iters:+(process.argv[3]||90),seed:21,start:base,hard:['mirrormarsh-gallowwood'],M:24,onIter:l=>{if(l.it%15===0)console.log(' it',l.it,'best',l.best.toFixed(2),((Date.now()-t0)/1000).toFixed(0)+'s');}});
  console.log('hard-border best score',res.best.score.toFixed(2));res.best.fails.forEach(f=>console.log('  fail',f.region,f.regime,f.rule,f.msg));res.best.adj.filter(a=>!a.ok).forEach(a=>console.log('  border',a.a+'-'+a.b,a.deg.toFixed(0)));
  console.log('  gallowwood at',JSON.stringify(res.placement.regions.gallowwood),'dim',JSON.stringify(res.placement.regions.dim));}
