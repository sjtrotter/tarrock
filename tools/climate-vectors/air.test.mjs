// Node 22, no packages. Run "node tools/climate-vectors/air.test.mjs" (copied from the consult's port/test.mjs;
// it checks that air.mjs at T21 is still the consult's core). Golden file produced by
// experiment/waves.cpp (g++ -O3 -march=native -ffp-contract=off -std=c++17)
// with arguments: 100 1800 70 38 10 1.5 0.2 1 0 /dev/null /dev/null 1
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { create, step, save, load, fields, grid, diagnostics, N, J } from './air.mjs';

function close(label,got,want,eps) {
  assert.ok(Math.abs(got-want)<=eps, label+' got '+got+' expected '+want+' ± '+eps);
}

const ref=readFileSync(new URL('air-ideal-rk3.txt',import.meta.url),'utf8').trim()
          .split(/\r?\n/).slice(1).map(line=>line.split(/\s+/).map(Number));
assert.equal(ref.length,801);
const belt=grid().latitude.findIndex(x=>Math.abs(x*180/Math.PI-41.532)<0.01);
assert.ok(belt>=0);
const state=create();
const W0=diagnostics(state).water;
const keys=['eddy','heat','peak','tail','divergence'];
const maxError = new Float64Array(5);
const avg = new Float64Array(3);
const timings=[];
const totals=new Float64Array(N);
let sampleCount=0, globalRain=0, ringRain=0, ringSeries=[];
let maxDrift=0, peak=0;
for (let hour=0; hour<=2400; hour++) {
  if (hour>0) {
    const start=performance.now();
    step(state);
    const elapsed=performance.now()-start;
    if (hour>24) timings.push(elapsed);
    for (let i=0; i<N; i++) totals[i]+=state.rain[belt*N+i];
  }
  if (hour%3!==0) {
    if (hour>720) globalRain+=diagnostics(state).rain;
    continue;
  }
  const d=diagnostics(state);
  maxDrift=Math.max(maxDrift,Math.abs(d.water-W0));
  const r=ref[hour/3];
  assert.equal(r[0],hour/24);
  for (let i=0;i<keys.length;i++){
    const key=keys[i], want=r[i+1], got=d[key];
    const tol=(hour<=720?1e-8:1e-6)*Math.max(1,Math.abs(want));
    close('hour '+hour+' '+key,got,want,tol);
    maxError[i]=Math.max(maxError[i],Math.abs(got-want));
  }
  if (hour>=720 && hour<2400) {
    sampleCount++;
    avg[0]+=d.eddy;
    avg[1]+=d.heat;
    avg[2]+=d.tail;
    peak=Math.max(peak,d.peak);
  }
  if (hour>720) {
    globalRain+=d.rain;
    ringSeries.push(totals.slice());
    for(let i=0;i<N;i++)ringRain+=totals[i];
  }
  totals.fill(0);
}
for (let i=0;i<3;i++)avg[i]/=sampleCount;
globalRain/=70;
ringRain/=70*N;
close('eddy m/s',avg[0],13.483199,1e-5);
close('heat K m/s',avg[1],7.1591,1e-5);
close('tail fraction',avg[2],0.009518,1e-6);
close('peak m/s',peak,76.67,0.005);
close('rain mm/day',globalRain,1.458,0.0005);
close('ring mm/day',ringRain,2.157,0.0005);
assert.ok(maxDrift<1e-8 && state.limited===0);
console.log('PASS 801 C++ checkpoints over 100 days. Max absolute errors in '+keys.join(', ')+' order');
console.log([...maxError].map(n=>n.toExponential(3)).join(' '));
console.log('Days 30–100 eddy, heat, tail, peak',...avg,peak);
console.log('Global and ring rain mm/day',globalRain,ringRain,'max water drift mm',maxDrift);

function median(a) {
  a.sort((x,y)=>x-y);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2;
}
for (const [cut,p,wet,dry] of [[0.3,0.2221,42,120],[1.5,0.0556,24,240],[3,0.0079,18,655.5]]) {
  const runs=[[],[]];
  let count=0;
  for (let i=0;i<N;i++) {
    let entered=-1, prev=-1;
    for(let t=0;t<ringSeries.length;t++) {
      const high=Number(ringSeries[t][i]>=cut);
      count+=high;
      if(t>0 && high!==prev) {
        if(entered>=0)runs[prev].push((t-entered)*3);
        entered=t;
      }
      prev=high;
    }
  }
  const fraction=count/(N*ringSeries.length);
  close('wet fraction',fraction,p,0.00005);
  assert.equal(median(runs[1]),wet);
  assert.equal(median(runs[0]),dry);
  console.log(cut+' mm/3h fraction, median wet and dry h',fraction,wet,dry);
}

// Exact save/load, independent copies, irregular catch-up and a forecast crossing
// a discontinuous change in omega. Additional queries must have no effect.
const base=create({locked:true});
for(let h=0;h<37;h++)step(base);
const checkpoint=save(base);
const future=load(checkpoint);
const live=load(checkpoint);
const slow={omega:2*Math.PI/(28*86400)}, fast={omega:2*Math.PI/86400*(1+1/28)};
function force(h) {return h<13?slow:fast;}
for(let h=0;h<72;h++)step(future,force(h));
let rested=load(checkpoint);
let start=0;
for(const n of [1,8,3,13,7,40]){
  for(let k=0;k<n;k++){
    step(rested,force(start));
    step(live,force(start));
    fields(live);
    diagnostics(live);
    start++;
  }
  assert.deepEqual(save(live),save(rested));
  rested=load(save(rested));
}
assert.deepEqual(save(rested),save(future));
assert.deepEqual(save(base),checkpoint);
assert.throws(()=>load(checkpoint.subarray(0,checkpoint.length-1)));
console.log('PASS play, forecast, rest, save/load, sky step and independent copies. Save size',checkpoint.length,'bytes');
console.log('Node',process.version,'ideal ms/game hour, median, mean, p95, excluding diagnostics and first 24 h',
            median(timings).toFixed(3),(timings.reduce((a,b)=>a+b,0)/timings.length).toFixed(3),
            timings[Math.floor(0.95*timings.length)].toFixed(3));
