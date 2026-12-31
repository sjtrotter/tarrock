// Checkpoints on the mapped worlds. Node-only path reads C++ fixtures. --native
// additionally checks the full one-hour state by compiling the C++ reference.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {recording} from './replay.mjs';
import {native,columns} from './native.mjs';
import {step,save,load,budget,grid} from './weather.mjs';
import {stats,replayCheck,compare} from './checks.mjs';

const refresh=process.argv.includes('--refresh'), check=refresh||process.argv.includes('--native');
const options=process.argv.slice(2).filter(k=>!k.startsWith('--'));
const labels=options.length?options:['C','A','B','D1','D2','A-bays','C15','A15'];
const clients=new Map();
function kernel(s){
  const k=s.T+'x'+s.L;
  if(!clients.has(k))clients.set(k,native(s.T,s.L));
  return clients.get(k);
}
function inspect(label){
  const {state:s,input,start}=recording(label);
  const forcings=Array.from({length:72},(_,i)=>input(start+i));
  const file=new URL('reference/'+label+'.csv',import.meta.url);
  if(refresh){
    const reference=kernel(s).solve(s,forcings,true,true);
    writeFileSync(file,columns.replaceAll(' ',',')+'\n'+reference);
  }
  const table=readFileSync(file,'utf8').trim().split('\n');
  assert.equal(table.shift(),columns.replaceAll(' ',','));
  const rows=table.map(v=>v.split(',').map(Number));
  const names=columns.split(' ');
  const initial=budget(s), {weight}=grid(s);
  const referenceBytes=save(s);
  replayCheck(referenceBytes,readFileSync(new URL('cases/'+label+'.gcm4',import.meta.url)),
              label+' C++ start');
  const track={limit:1e-7,worst:0,loc:'exact',total:0,checks:0};
  let worst=0,spot='exact',miss=null,seen=0,heat=0,checkpoint;
  for(let h=0;h<=72;h++){
    if(h>0){
      const forcing=forcings[h-1];
      const result=check && [1,2,24,48,72].includes(h)?kernel(s).solve(s,[forcing]):null;
      step(s,forcing);
      if(result)compare(s,result,track,h);
      const {N,J}=s;
      let hour=0;
      for(let i=0;i<N*J;i++)hour+=s.hourTOA[i]*(weight[Math.trunc(i/N)]/(2*N));
      heat+=hour;
    }
    if(h===8)checkpoint=save(s);
    if(rows[seen]?.[0]!==h)continue;
    const observed=stats(s),expected=rows[seen++];
    for(let k=1;k<expected.length;k++){
      const scaled=Math.abs(observed[k]-expected[k])/Math.max(1,Math.abs(expected[k]));
      assert.ok(Number.isFinite(scaled));
      if(scaled>worst){worst=scaled;spot=names[k]+' h'+h;}
      if(scaled>1e-7 && !miss)miss=names[k]+' h'+h+' '+scaled.toExponential(3);
    }
  }
  assert.equal(seen,rows.length);
  const expected=save(s),finish=budget(s);
  const drift=finish.water-initial.water;
  const residual=(finish.energy-initial.energy-heat)/(72*3600);
  assert.ok(Math.abs(drift)<1e-8,'water drift '+drift);
  const other=load(referenceBytes);
  for(let h=0;h<72;h++){
    step(other,input(other.hour));
    if(h===7)replayCheck(checkpoint,save(other),label+' rest');
  }
  replayCheck(expected,save(other),label+' forecast');
  console.log(miss?'DIVERGED':'PASS',label,'T'+s.T+'L'+s.L,'C++ 72h trajectory max scaled',
    worst.toExponential(3),spot,'first >1e-7',miss||'none','8h and 72h exact',
    'water drift (mm)',drift.toExponential(2),'energy residual (W/m²)',residual.toFixed(3));
  if(check)console.log('PASS',label,'C++ independent one-hour',track.checks,'packets',track.total,
              'values max scaled',track.worst.toExponential(3),track.loc);
  if(miss)process.exitCode=1;
}
try {
  for(const label of labels)inspect(label);
} finally {
  for(const c of clients.values())c.cleanup();
}
