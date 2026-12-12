// Headless harness for village.js. Prototype checks, not canon. Every pass line is a GUESS at a target.
// Usage: node village.test.mjs <test> [--seeds N]
//   tests: determinism | bookings | lives | watched | lod | perf | years | lock | trace | flags | all
// Prints PASS/FAIL lines and a metrics table. Each test stays under a minute on one desktop core.
import {createRequire} from 'module';
import os from 'os';
import zlib from 'zlib';
const require=createRequire(import.meta.url);
const V=require('./village.js');
const {DAY,NBIN}=V;
const args=process.argv.slice(2);const test=args[0]||'all';const opt=(k,d)=>{const i=args.indexOf('--'+k);return i>=0?Number(args[i+1]):d;};
if(os.loadavg()[0]>6){console.log('Machine load is '+os.loadavg()[0].toFixed(1)+' (> 6). Not starting; try later.');process.exit(2);}
const results=[],metrics=[];
const report=(name,pass,detail)=>{results.push({name,pass});console.log((pass?'PASS':'FAIL')+'  '+name+(detail?'  '+detail:''));};
const metric=(k,v,target)=>{metrics.push([k,v,target||'']);};
const pct=x=>(100*x).toFixed(1)+'%';
const q=(arr,f)=>{if(!arr.length)return NaN;const a=arr.slice().sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(f*(a.length-1)+0.5))];};
const dist=(arr,d=1)=>`min ${q(arr,0).toFixed(d)} · p10 ${q(arr,0.1).toFixed(d)} · median ${q(arr,0.5).toFixed(d)} · p90 ${q(arr,0.9).toFixed(d)} · max ${q(arr,1).toFixed(d)}`;
const now=()=>process.hrtime.bigint(),ms=t0=>Number(process.hrtime.bigint()-t0)/1e6;
const alivePeople=w=>w.people.filter(p=>p.alive);

// ------------------------------------------------------------------ determinism and save/load
function determinism(){
  const a=V.createWorld({seed:7}),b=V.createWorld({seed:7});V.tick(a,DAY*7);V.tick(b,DAY*7);
  report('determinism: same seed, same 7-day history (ledger and full save)',V.ledgerKey(a)===V.ledgerKey(b)&&V.save(a)===V.save(b),a.ledger.length+' ledger entries');
  const c=V.createWorld({seed:7});V.tick(c,Math.floor(DAY*3.5)+17);const s=V.save(c);const d=V.load(s);V.tick(d,DAY*7-(Math.floor(DAY*3.5)+17));
  const same=V.save(d)===V.save(a);
  report('save -> load -> continue equals an unbroken run (7 days, saved mid-afternoon of day 3)',same,same?'identical':'first ledger difference at '+firstDiff(a,d));
  // a booking and a rain toggle in the middle, across a save
  const e=V.createWorld({seed:9}),f=V.createWorld({seed:9});for(const w of [e,f]){V.tick(w,DAY+600);V.book(w,{pid:3,pl:w.V[0].byType.bridge[0],start:w.t+120,dur:45,lab:'test'});V.setRain(w,'on');V.tick(w,200);}
  const g=V.load(V.save(f));V.setRain(e,'auto');V.setRain(g,'auto');V.tick(e,DAY*2);V.tick(g,DAY*2);
  report('determinism holds across a booking, forced rain and a save',V.save(e)===V.save(g));}
function firstDiff(a,b){const n=Math.min(a.ledger.length,b.ledger.length);for(let i=0;i<n;i++)if(a.ledger[i].t!==b.ledger[i].t||a.ledger[i].code!==b.ledger[i].code)return V.fmtT(a.ledger[i].t)+' day '+V.dayOf(a.ledger[i].t);return 'length '+a.ledger.length+' vs '+b.ledger.length;}

// ------------------------------------------------------------------ appointments
function bookings(){
  const seeds=opt('seeds',30),days=7;const out={ontime:0,late:0,missed:0,refused:0,lateMin:[],why:{},refusedWhy:{},n:0,tight:0,leftEarly:0,tripCut:0};
  const t0=now();
  for(let s=1;s<=seeds;s++){
    const w=V.createWorld({seed:1000+s});w.fool.r=40;// near detail on around the square: chats may happen
    const R=(k,i)=>V.hu(w.seed,i,k,9001);const pub=['square','well','bakery','smithy','inn','shrine','mill','washing','jetty','bridge','fields','pasture'];
    let i=0;
    for(let m=0;m<days*DAY;m+=60){
      V.tick(w,60);
      // interference: rain forced for an hour now and then; the Fool walks a loop through the village
      if(R(1,m)<0.05)V.setRain(w,'on');else if(w.rain==='on'&&R(2,m)<0.5)V.setRain(w,'auto');
      const a=(m/60)*0.4;w.fool.x=Math.cos(a)*30;w.fool.z=Math.sin(a)*25;
      // about four random bookings a game hour: random person, public place, 20 min to 48 h ahead, 15-120 min long
      const nb=R(3,m)<0.5?4:3;
      for(let k=0;k<nb;k++,i++){const alive=alivePeople(w).filter(p=>p.role!=='baby');const p=alive[Math.floor(R(4,i)*alive.length)];
        const pl=w.V[0].byType[pub[Math.floor(R(5,i)*pub.length)]][0];const lead=20+Math.floor(R(6,i)*R(6,i)*48*60);
        const r=V.book(w,{pid:p.id,pl,start:w.t+lead,dur:15+Math.floor(R(7,i)*105),lab:'test booking '+i,kind:'quest',prio:3});
        out.n++;if(!r.ok){out.refused++;const k2=r.why.replace(/#\d+.*$/,'#').trim();out.refusedWhy[k2]=(out.refusedWhy[k2]||0)+1;}}}
    V.tick(w,3*DAY);
    for(const B of w.B){if(B.kind!=='quest')continue;if(B.state==='ontime')out.ontime++;else if(B.state==='late'){out.late++;out.lateMin.push(B.late);if(B.why)out.lateTight=(out.lateTight||0)+1;}else if(B.state==='missed'){out.missed++;out.why[B.why]=(out.why[B.why]||0)+1;}
      else if(B.state==='bumped'){out.why['bumped']=(out.why['bumped']||0)+1;}}
    out.leftEarly+=w.ledger.filter(e=>e.code==='left_early').length;out.tripCut+=w.ledger.filter(e=>e.code==='trip_cut').length;}
  const made=out.ontime+out.late+out.missed;
  const unavoidable=(out.why['ill in bed']||0)+(out.why['away in the next village']||0)+(out.why['booked too late to reach']||0)+(out.why['died']||0);
  console.log(`  ${seeds} seeds x ${days} days, ${out.n} bookings tried in ${(ms(t0)/1000).toFixed(1)} s`);
  console.log('  refused at booking time:',JSON.stringify(out.refusedWhy));
  console.log('  missed reasons:',JSON.stringify(out.why));
  console.log('  late by (min):',out.lateMin.length?dist(out.lateMin,0):'none','; of the late, booked too late to reach:',out.lateTight||0);
  const feas=made-(out.lateTight||0)-unavoidable;
  console.log('  people who left work early for a booking: '+out.leftEarly+'; trips cut short: '+out.tripCut);
  metric('Bookings accepted / refused (double-booked)',made+' / '+out.refused,'refusal is the authoring-time conflict check');
  metric('Bookings on time',pct(out.ontime/made)+' of all accepted; '+pct(out.ontime/feas)+' of those reachable and not ill-in-bed or away','>= 97% (guess)');
  metric('Bookings late',pct(out.late/made)+(out.lateMin.length?' (median '+q(out.lateMin,0.5)+' min)':''),'');
  metric('Bookings missed',pct(out.missed/made)+' '+JSON.stringify(out.why),'only for a stated reason');
  report('bookings: on time >= 97% of reachable bookings (guess)',out.ontime/feas>=0.97,pct(out.ontime/feas));
  report('bookings: no miss without a stated cause ("did not come" = 0)',!(out.why['did not come']),'did not come: '+(out.why['did not come']||0));
  report('bookings: every miss is ill-in-bed, away, booked-too-late or died',out.missed===unavoidable,out.missed+' missed, '+unavoidable+' explained');}

// ------------------------------------------------------------------ lives: variety, predictability, plausibility, stuck, beats, doors, reasons
function dayRows(w,d){const rows=[];for(const p of w.people){const r=V.dayRow(w,p.id,d);if(r)rows.push([p,r]);}return rows;}
function varietyOf(w,d0,d1){const shares=[],pred=[];
  for(let d=d0;d<=d1;d++){let diff=0,n=0;for(const p of w.people){if(!p.alive||p.role==='baby')continue;const a=V.dayRow(w,p.id,d),b=V.dayRow(w,p.id,d-1);const x=V.dayDiff(a,b);if(x==null)continue;n++;if(x>V.G.varietyBins)diff++;pred.push(1-x);}
    if(n)shares.push(diff/n);}
  return {share:shares.reduce((a,b)=>a+b,0)/Math.max(1,shares.length),pred:pred.reduce((a,b)=>a+b,0)/Math.max(1,pred.length),predArr:pred};}
function lives(){
  const w=V.createWorld({seed:3});const t0=now();
  // sample reasons and lines every game half hour; doorway crowding every minute
  let capFree=0,capSoft=0;const COMMIT=new Set(['work','appt','wait','lunch','sched','away']);
  let gaps=0,whyBad=0,whySamples=0,lineBad=0,lineSamples=0,idleNoReason=0;const door={max:0,minutes4:0,minutes:0};const capOver=[];
  const indoor=w.V[0].places.filter(i=>w.P[i].indoor);
  for(let m=0;m<28*DAY;m++){V.stepMinute(w);
    if(m%30===0){for(const p of w.people){if(!p.alive)continue;const sg=V.segAt(p,w.t);if(!sg||sg.t1<=w.t)gaps++;const y=V.whyLine(w,p,w.t);whySamples++;if(!y||/undefined|null|NaN/.test(y)||/: $/.test(y))whyBad++;if(/nothing pressing/.test(y))idleNoReason++;
        const s=V.segAt(p,w.t);if(s&&s.k!=='away'&&s.k!=='baby'&&p.role!=='baby'){lineSamples++;const l=V.lineFor(w,p,w.t);if(!l||/undefined|\{|NaN/.test(l))lineBad++;}}}
    if(m<7*DAY){door.minutes++;const cnt=new Map();const occ=new Map(),occFree=new Map();
      for(const p of w.people){const q=V.posAt(w,p,w.t);if(!q)continue;if(q.k==='walk'){for(const pl of indoor){const P=w.P[pl];if((q.x-P.x)**2+(q.z-P.z)**2<9)cnt.set(pl,(cnt.get(pl)||0)+1);}}else if(q.pl>=0){occ.set(q.pl,(occ.get(q.pl)||0)+1);if(!COMMIT.has(q.k))occFree.set(q.pl,(occFree.get(q.pl)||0)+1);}}
      let mx=0;for(const v of cnt.values())mx=Math.max(mx,v);door.max=Math.max(door.max,mx);if(mx>=4)door.minutes4++;
      for(const [pl,c] of occ)if(c>w.P[pl].cap&&w.P[pl].type!=='home'){capOver.push(w.P[pl].key+' '+c+'/'+w.P[pl].cap);const free=occFree.get(pl)||0;if(free<c&&free<=w.P[pl].cap)capSoft++;else capFree++;}}}
  console.log('  28 days for '+w.people.length+' people in '+(ms(t0)/1000).toFixed(1)+' s');
  const v=varietyOf(w,20,26);
  // bound and schedules on the same village and seed
  const b=V.createWorld({seed:3,mode:'bound'});V.tick(b,9*DAY);const vb=varietyOf(b,2,7);
  const sc=V.createWorld({seed:3,mode:'schedules'});V.tick(sc,9*DAY);const vs=varietyOf(sc,2,7);
  metric('Day variety: share of people whose day differs from yesterday by > 15% of the time',`UNBOUND ${pct(v.share)} · SCHEDULES ${pct(vs.share)} · BOUND ${pct(vb.share)}`,'UNBOUND most; BOUND 0%');
  metric('Predictability: share of the time a person is where they were yesterday at that hour',`UNBOUND ${pct(v.pred)} (p10 ${pct(q(v.predArr,0.1))}, p90 ${pct(q(v.predArr,0.9))}) · SCHEDULES ${pct(vs.pred)} · BOUND ${pct(vb.pred)}`,'70-90% for UNBOUND (council judgement)');
  report('BOUND loops identically (0% day variety)',vb.share===0&&vb.pred===1,pct(vb.share));
  report('UNBOUND days differ (>= 50% of people differ from yesterday, guess)',v.share>=0.5,pct(v.share));
  report('UNBOUND stays predictable: 70-90% of the time where they were yesterday (council)',v.pred>=0.7&&v.pred<=0.9,pct(v.pred));
  // plausibility from the realized plans
  const sl=[],me=[],wk=[],wa=[],st=[];let stuck=0;
  let slBad=0,slN=0;
  for(let d=20;d<=26;d++){const S=w.dayStats.get(d);if(!S)continue;for(const [id,x] of S){const p=w.people[id];if(x.away>0||x.sick)continue;sl.push(x.sleep/60);slN++;const h=x.sleep/60;if(p.role==='child'?(h<8||h>13):(h<5||h>11.5))slBad++;me.push(x.meals);if(x.work>0)wk.push(x.work/60);wa.push(x.walk/60);st.push(x.stuck/60);if(x.stuck>V.G.stuckH*60)stuck++;}}
  console.log('  sleep h/day: '+dist(sl));console.log('  meals/day:   '+dist(me,0));console.log('  work h on work days: '+dist(wk));console.log('  walking h/day: '+dist(wa));
  metric('Sleep, hours a day',dist(sl),'6-10 h for nearly all (guess)');
  metric('Meals a day',dist(me,0),'2-4');
  metric('Work, hours on a work day',dist(wk),'4-11 h');
  metric('Walking, hours a day (1.4 m per game minute)',dist(wa),'reported: the 24-minute day makes walks long');
  metric('Longest stretch in one place with an unmet urgent need',(q(st,1)).toFixed(1)+' h; person-days over '+V.G.stuckH+' h: '+stuck,'0 over 4 h (guess)');
  const okSleep=slBad/slN,okMeal=me.filter(x=>x<1||x>5).length/me.length;
  report('plausible: sleep 5-11.5 h (children 8-13 h) for >= 95% of person-days, ill days aside (guess)',okSleep<=0.05,pct(1-okSleep));
  report('plausible: 1-5 meals for >= 95% of person-days (guess)',okMeal<=0.05,pct(1-okMeal));
  report('no stuck people: nobody > '+V.G.stuckH+' h in one place with an unmet urgent need',stuck===0,stuck+' person-days');
  // reasons and lines
  metric('Every person has a one-line reason at every sample',pct(1-whyBad/whySamples)+' of '+whySamples+' samples; "nothing pressing" '+pct(idleNoReason/whySamples),'100%');
  metric('Every visible person has a line',pct(1-lineBad/lineSamples)+' of '+lineSamples,'100%');
  report('a reason for every person at every sample (100%)',whyBad===0,whyBad+' bad');
  report('no plan gaps: every living person has a plan segment at every sample',gaps===0,gaps+' gaps');
  report('a line for every visible person (100%)',lineBad===0,lineBad+' bad');
  // dramatic beats per person per game month (28 days)
  const beats=new Map();for(const e of w.ledger){if(!V.EVT[e.code]||!V.EVT[e.code].drama||e.a.wed)continue;for(const id of e.p.slice(0,2))beats.set(id,(beats.get(id)||0)+1);}
  const bv=w.people.map(p=>beats.get(p.id)||0);const over=bv.filter(x=>x>1).length;
  metric('Dramatic beats per person per game month',`mean ${(bv.reduce((a,b)=>a+b,0)/bv.length).toFixed(2)} · max ${Math.max(...bv)} · people over 1: ${over}`,'<= 1 each (council)');
  report('dramatic beats <= 1 per person per game month',over===0,over+' people over');
  const codes={};for(const e of w.ledger)codes[e.code]=(codes[e.code]||0)+1;console.log('  ledger over 28 days:',JSON.stringify(codes));
  metric('Doorway crowding (walkers within 3 m of a door, per minute)',`max ${door.max} · minutes with >= 4 at one door ${pct(door.minutes4/door.minutes)} · over capacity: ${capOver.length?[...new Set(capOver)].slice(0,4).join(', '):'never'}`,'max <= 4, rare (guess)');
  report('doorways: never more than 5 walkers at one door, >= 4 in < 1% of minutes (guess)',door.max<=5&&door.minutes4/door.minutes<0.01,'max '+door.max);
  metric('Capacity (first 7 days, per minute)',`over capacity by free choice: ${capFree} place-minutes · over only because of commitments (a worker at their post, a booking): ${capSoft} place-minutes`,'0 by free choice; commitments are soft');
  report('capacity: no place is over capacity by free choice',capFree===0,capFree+' place-minutes');
  const pk={};for(const e of w.ledger){const k=e.code+'@'+(e.pl>=0?w.P[e.pl].key:'-');(pk[k]=pk[k]||[]).push(e.t);}
  let worstInc=['-',0],worstAll=['-',0];for(const [k,ts] of Object.entries(pk)){let mx=0;for(let i=0;i<ts.length;i++){let j=i;while(j<ts.length&&ts[j]-ts[i]<7*DAY)j++;mx=Math.max(mx,j-i);}
    if(mx>worstAll[1])worstAll=[k,mx];if(/^(quarrel|mischief|fallout)@/.test(k)&&mx>worstInc[1])worstInc=[k,mx];}
  const cc={};for(const e of w.ledger)cc[e.code]=(cc[e.code]||0)+1;const byType=Object.entries(cc).sort((a,b)=>b[1]-a[1])[0];
  metric('Repetition over 28 days',`most frequent type: ${byType[0]} x${byType[1]} · most repeats of one type at one place within 7 days: ${worstAll[0]} x${worstAll[1]} (a routine) · incidents: ${worstInc[0]} x${worstInc[1]}`,'incidents <= 1 per place per week');
  report('incidents (quarrel, mischief, fallout) repeat at one place at most once a game week',worstInc[1]<=1,worstInc[0]+' x'+worstInc[1]);
  // one-sentence stories for three people after 28 days
  for(const id of [4,13,20]){const p=w.people[id];console.log('  '+p.name+' ('+(p.job||p.role)+'): '+p.diary.slice(-5).map(i=>V.diaryText(w,w.ledger[i])).join(' / '));}
}

// ------------------------------------------------------------------ watched equals unwatched
function hourlyTrace(w,days,each){const pl=[],nd=[];for(let h=0;h<days*24;h++){V.tick(w,60);if(each)each(w,h);const row=[],nr=[];for(const p of w.people){const s=V.segAt(p,w.t);row.push(!p.alive?-2:s?(s.k==='walk'?-1:s.pl):-3);nr.push(p.alive&&p.plan.length?V.needsAt(w,p,w.t):null);}pl.push(row);nd.push(nr);}return {pl,nd};}
function compare(A,B){let same=0,n=0,nd=0,nn=0;for(let h=0;h<A.pl.length;h++){const a=A.pl[h],b=B.pl[h];for(let i=0;i<Math.min(a.length,b.length);i++){n++;if(a[i]===b[i])same++;const x=A.nd[h][i],y=B.nd[h][i];if(x&&y){for(let k=0;k<6;k++){nd+=Math.abs(x[k]-y[k]);nn++;}}}}return {place:same/n,needs:nd/Math.max(1,nn)};}
function watched(){
  const days=7,walkFool=(w,h)=>{const a=h*0.35;w.fool.x=Math.cos(a)*32;w.fool.z=Math.sin(a*1.3)*30;};
  const far=V.createWorld({seed:11,foolR:0});const Af=hourlyTrace(far,days);
  const near=V.createWorld({seed:11,foolR:1e6});const An=hourlyTrace(near,days);
  const mixed=V.createWorld({seed:11,foolR:35});const Am=hourlyTrace(mixed,days,walkFool);
  const c1=compare(Af,An),c2=compare(Af,Am);
  const l1=V.ledgerKey(far)===V.ledgerKey(near),l2=V.ledgerKey(far)===V.ledgerKey(mixed);
  // position divergence minute by minute (lag from chats near the Fool)
  const pa=V.createWorld({seed:11,foolR:0}),pb=V.createWorld({seed:11,foolR:1e6});let dmax=0,dsum=0,dn=0,lagged=0;
  for(let m=0;m<2*DAY;m++){V.stepMinute(pa);V.stepMinute(pb);for(let i=0;i<pa.people.length;i++){const x=V.posAt(pa,pa.people[i],pa.t),y=V.posAt(pb,pb.people[i],pb.t);if(!x||!y)continue;const d=Math.hypot(x.x-y.x,x.z-y.z);dsum+=d;dn++;if(d>dmax)dmax=d;if(d>0.01)lagged++;}}
  metric('Watched = unwatched: ledger (all-far vs all-near / vs a walking Fool)',`${l1?'identical':'DIFFERENT'} / ${l2?'identical':'DIFFERENT'} (${far.ledger.length} entries, ${near.stat.chats} near chats)`,'identical (council)');
  metric('Watched = unwatched: same place at each game hour',`${pct(c1.place)} / ${pct(c2.place)}`,'100%');
  metric('Watched = unwatched: mean need difference (0-100 scale)',`${c1.needs.toFixed(3)} / ${c2.needs.toFixed(3)}`,'0');
  metric('Position divergence from near-only chat lag (2 days, all-near vs all-far)',`mean ${(dsum/dn).toFixed(3)} m · max ${dmax.toFixed(1)} m · ${pct(lagged/dn)} of person-minutes`,'transient; absorbed within minutes');
  report('watched equals unwatched: identical ledger (far vs near, far vs walking Fool)',l1&&l2);
  report('watched equals unwatched: same place at every game hour',c1.place===1&&c2.place===1,pct(Math.min(c1.place,c2.place)));
  // the ablation: a free sim where falling behind is not absorbed (replan from where you stand)
  const fa=V.createWorld({seed:11,foolR:0}),fb=V.createWorld({seed:11,foolR:1e6,absorb:false});const Bf=hourlyTrace(fa,days),Bn=hourlyTrace(fb,days);const c3=compare(Bf,Bn);
  const ca={},cb={};for(const e of fa.ledger)ca[e.code]=(ca[e.code]||0)+1;for(const e of fb.ledger)cb[e.code]=(cb[e.code]||0)+1;
  metric('Ablation, lag NOT absorbed (a free sim): same place at each hour / ledger',`${pct(c3.place)} / ${V.ledgerKey(fa)===V.ledgerKey(fb)?'identical':'differs: '+fa.ledger.length+' vs '+fb.ledger.length+' entries'}`,'shows what the plan buys');
  console.log('  ablation event counts far:',JSON.stringify(ca));console.log('  ablation event counts near:',JSON.stringify(cb));}

// ------------------------------------------------------------------ no pop across the radius
function lod(){
  const w=V.createWorld({seed:5,foolR:25});let maxAll=0,maxSwitch=0,switches=0,worst='';const prev=new Map(),prevFine=new Map();
  const vmax=V.G.run*(1+V.G.lagAbsorb)+0.05;
  for(let m=0;m<3*DAY;m++){const a=m*0.02;w.fool.x=Math.cos(a)*35;w.fool.z=Math.sin(a*0.7)*30;V.stepMinute(w);
    for(const p of w.people){const q=V.posAt(w,p,w.t);if(!q){prev.delete(p.id);continue;}const o=prev.get(p.id);
      if(o&&!q.off&&!o.off){const d=Math.hypot(q.x-o.x,q.z-o.z);if(d>maxAll){maxAll=d;worst=p.name+' at '+V.fmtT(w.t)+' '+q.k;}if(prevFine.get(p.id)!==p.fine){switches++;maxSwitch=Math.max(maxSwitch,d);}}
      prev.set(p.id,q);prevFine.set(p.id,p.fine);}}
  metric('Radius crossings (3 days, Fool walking) / largest jump at a crossing / largest per-minute move anywhere',`${switches} / ${maxSwitch.toFixed(2)} m / ${maxAll.toFixed(2)} m`,'<= '+vmax.toFixed(2)+' m (a hurried step)');
  report('no pop: largest move in one game minute <= a hurried step, at a crossing and anywhere',maxSwitch<=vmax&&maxAll<=vmax,`${maxAll.toFixed(2)} m (${worst})`);
  // mode switches must not pop either
  const b=V.createWorld({seed:5,mode:'bound',start:8*60});V.tick(b,30);const before=b.people.map(p=>V.posAt(b,p,b.t));V.setMode(b,'unbound');const after=b.people.map(p=>V.posAt(b,p,b.t));
  let mj=0;for(let i=0;i<before.length;i++)if(before[i]&&after[i])mj=Math.max(mj,Math.hypot(before[i].x-after[i].x,before[i].z-after[i].z));
  V.setMode(b,'schedules');const s2=b.people.map(p=>V.posAt(b,p,b.t));let mk=0;for(let i=0;i<after.length;i++)if(s2[i]&&after[i])mk=Math.max(mk,Math.hypot(s2[i].x-after[i].x,s2[i].z-after[i].z));
  V.tick(b,90);const s3=b.people.map(p=>V.posAt(b,p,b.t));V.setMode(b,'bound');const s4=b.people.map(p=>V.posAt(b,p,b.t));let mb=0;for(let i=0;i<s3.length;i++)if(s3[i]&&s4[i])mb=Math.max(mb,Math.hypot(s3[i].x-s4[i].x,s3[i].z-s4[i].z));
  report('no pop at mode switches (BOUND->UNBOUND, UNBOUND->SCHEDULES, ->BOUND)',mj<0.01&&mk<0.01&&mb<0.01,`${mj.toFixed(3)} / ${mk.toFixed(3)} / ${mb.toFixed(3)} m`);}

// ------------------------------------------------------------------ performance and save size
function perf(){
  const sizes=[50,500,5000,20000];console.log('  N        villages  ms/game-hour (mean, worst hour)  roll ms/day  save JSON   gzip');
  for(const N of sizes){const nv=Math.max(1,Math.round(N/49));const t0=now();const w=V.createWorld({seed:2,villages:nv,foolR:0,logs:false});const tc=ms(t0);
    V.tick(w,DAY);// settle one day
    const hours=[];w.stat.planMs=0;for(let h=0;h<24;h++){const t1=now();V.tick(w,60);hours.push(ms(t1));}
    const mean=hours.reduce((a,b)=>a+b,0)/24,worst=Math.max(...hours);const s=V.save(w);const gz=zlib.gzipSync(s).length;
    console.log(`  ${String(w.people.length).padEnd(8)} ${String(nv).padEnd(9)} ${mean.toFixed(1).padStart(8)} ${worst.toFixed(1).padStart(10)}            ${String(w.stat.planMs).padStart(6)}     ${(s.length/1e6).toFixed(2)} MB  ${(gz/1e6).toFixed(2)} MB  (create ${tc.toFixed(0)} ms)`);
    metric(`Perf ${w.people.length} people (all far)`,`${mean.toFixed(1)} ms per game hour (worst ${worst.toFixed(0)}); plans ${w.stat.planMs} ms/day; save ${(s.length/1e6).toFixed(2)} MB JSON, ${(gz/1e6).toFixed(2)} MB gzip (${(s.length/w.people.length).toFixed(0)} B/person)`,'a game hour is one real minute');}}

// ------------------------------------------------------------------ years: Death unbound, ageing and the cast lock
function years(){
  const w=V.createWorld({seed:21,flags:{death:1}});const lock=w.people.filter(p=>p.locked).map(p=>({id:p.id,hh:p.hh,spouse:p.spouse,kin:w.H[p.hh].members.slice()}));
  const t0=now();const y=opt('years',10);let awayLocked=0,courtLocked=0;
  for(let d=0;d<y*V.YEAR_DAYS;d++){V.tick(w,DAY);for(const L of lock){const p=w.people[L.id];if(p.court>=0)courtLocked++;if(p.plan.some(s=>s.k==='away'))awayLocked++;}}
  const c={};for(const e of w.ledger)c[e.code]=(c[e.code]||0)+1;
  console.log(`  ${y} years (${y*V.YEAR_DAYS} days) in ${(ms(t0)/1000).toFixed(1)} s; population ${w.people.filter(p=>p.alive).length} alive of ${w.people.length} ever`);
  console.log('  ',JSON.stringify({births:c.birth||0,deaths:c.death||0,funerals:c.funeral||0,weddings:c.wedding||0,courtships:c.court||0,moves:c.moved||0,aged:c.aged||0,trips:c.trip_out||0,quarrels:c.quarrel||0,mischief:c.mischief||0}));
  metric(`${y} years with Death unbound (accelerated, all far)`,`alive ${w.people.filter(p=>p.alive).length}/${w.people.length}; births ${c.birth||0}, deaths ${c.death||0}, weddings ${c.wedding||0}, moves ${c.moved||0}`,'a stable village');
  let broken=[];for(const L of lock){const p=w.people[L.id];if(!p.alive)broken.push(p.name+' died');if(p.hh!==L.hh)broken.push(p.name+' moved');if(p.spouse!==L.spouse)broken.push(p.name+' married/widowed');for(const k of L.kin)if(!w.people[k].alive)broken.push(p.name+' bereaved of '+w.people[k].name);}
  if(awayLocked)broken.push('a locked person left on a trip');if(courtLocked)broken.push('a locked person courted');
  report('cast lock: no generated arc moved, married, bereaved or removed a locked person ('+lock.length+' locked)',broken.length===0,broken.slice(0,4).join('; ')||'untouched');
  return w;}

// ------------------------------------------------------------------ the no-trace rule
function trace(w){
  w=w||(()=>{const x=V.createWorld({seed:21,flags:{death:1}});V.tick(x,56*DAY);return x;})();
  const seen=new Map();for(const e of w.ledger){const s=seen.get(e.code)||{n:0,tr:0};s.n++;if(w.traces.some(t=>t.ev===e.id))s.tr++;seen.set(e.code,s);}
  // traces are a ring of 400; check the type declares one and the last instance left one
  const lacking=[];for(const code of Object.keys(V.EVT)){const E=V.EVT[code];const lines=(E.lines||[]).length+(E.other||[]).length;if(!E.trace)lacking.push(code+': no trace');if(!lines)lacking.push(code+': no line');}
  const lastNoTrace=[];for(const [code] of seen){if(w.ledger.some(e=>e.code===code&&!e.tr))lastNoTrace.push(code);}
  console.log('  event types seen:',[...seen].map(([k,v])=>k+' '+v.n).join(', '));
  metric('No-trace rule: event types lacking a trace or a line',lacking.length?lacking.join('; '):'none ('+Object.keys(V.EVT).length+' types declared, '+seen.size+' seen)','none');
  report('no-trace: every event type declares a trace and at least one line',lacking.length===0,lacking.join('; '));
  report('no-trace: every generated event instance left a trace in the world',lastNoTrace.length===0,lastNoTrace.join(', '));}

// ------------------------------------------------------------------ flags: any unbinding order, no invalid state
function flags(){
  const orders=[['sun','death','hierophant','lovers','chariot','emperor'],['emperor','chariot','lovers','hierophant','death','sun']];const keys=[];let bad=0;
  for(const ord of orders){const w=V.createWorld({seed:31,flags:{sun:0,death:0,hierophant:0,lovers:0,chariot:0,emperor:0,births:0}});
    for(const f of ord){V.tick(w,2*DAY);V.setFlag(w,f,1);}V.tick(w,4*DAY);
    for(const p of w.people){if(!p.alive)continue;for(const s of p.plan){if(!(s.t1>s.t0)||!Number.isFinite(s.t0))bad++;}const n=p.plan.length?V.needsAt(w,p,w.t):p.n;if(n.some(x=>!(x>=0&&x<=100)))bad++;if(!V.segAt(p,w.t))bad++;}
    keys.push(w.ledger.length);}
  // before the Sun: everyone sleeps by the bells
  const s=V.createWorld({seed:31,flags:{sun:0}});V.tick(s,3*DAY);const S=s.dayStats.get(1);const beds=[];for(const p of s.people){const seg=p.plan.find(x=>x.k==='sleep'&&x.t0>=s.t-2*DAY);if(seg)beds.push(V.md(seg.t0));}
  report('two unbinding orders give no invalid state',bad===0,bad+' invalid; ledgers '+keys.join(' and '));
  // gated verbs never run with their flag off
  const off=V.createWorld({seed:31,flags:{hierophant:0,lovers:0,chariot:0,emperor:0,death:0,births:1}});V.tick(off,21*DAY);const c={};for(const e of off.ledger)c[e.code]=(c[e.code]||0)+1;
  const leaked=['court','wedding','engaged','trip_out','cart_out','mischief','death','festival','aged','birth'].filter(k=>c[k]);
  const babies=off.people.filter(p=>p.alive&&p.role==='baby').length;if(babies)leaked.push(babies+' babies');
  report('a verb only runs when its flag is on (21 days with Hierophant, Lovers, Chariot, Emperor, Death off; Births on but needs Death)',leaked.length===0,leaked.join(',')||'none leaked');}

const T={determinism,bookings,lives,watched,lod,perf,years:()=>{const w=years();trace(w);},lock:years,trace:()=>trace(),flags};
const list=test==='all'?['determinism','lod','flags','watched','lives','bookings','years','perf']:[test];
for(const k of list){console.log('\n== '+k);T[k]();}
console.log('\n== metrics (targets are guesses)');for(const [k,v,t] of metrics)console.log('  '+k+': '+v+(t?'   [target '+t+']':''));
const f=results.filter(r=>!r.pass).length;console.log(`\n${results.length-f}/${results.length} PASS`);
