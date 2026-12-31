// Portable check. C++ and JS each initialize from the seed, then integrate independently.
// Test the same-runtime checkpoint guarantee separately, by comparing every byte.
import {stats,replayCheck} from './checks.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {create,step,save,load,budget,memory} from './weather.mjs';
import {seed,seaSky,drySky,spinSky,columns} from './native.mjs';

const options=process.argv.slice(2);
const grids=options.length?options:['15x7','15x10','21x10','31x10'];
const limit=1e-7;
const labels=columns.split(' ');
function run(code,label){
  const [T,L]=code.split('x').map(Number);
  const table=readFileSync(new URL('reference/'+code+'-'+label+'.csv',import.meta.url),'utf8').trim().split('\n');
  assert.equal(table.shift(),labels.join(','));
  const rows=table.map(row=>row.split(',').map(Number));
  const s=create({T,L,dry:label==='dry',seed});
  const sky=Array.from({length:72},(_,h)=>label==='dry'?drySky:label==='sea'?seaSky(h):spinSky(h-18,true));
  let worst=0,seen=0,spot='exact',miss=null,checkpoint=null;
  const initial=budget(s).water;
  for(let h=0;h<=72;h++){
    if(h>0) step(s,sky[h-1]);
    if(h===12) checkpoint=save(s);
    if(rows[seen]?.[0]!==h)continue;
    const expected=rows[seen++],observed=stats(s);
    for(let k=0;k<expected.length;k++){
      const scaled=Math.abs(observed[k]-expected[k])/Math.max(1,Math.abs(expected[k]));
      assert.ok(Number.isFinite(scaled));
      if(scaled>worst){worst=scaled;spot=labels[k]+' h'+h;}
      if(scaled>limit && !miss)miss=labels[k]+' h'+h+' '+scaled.toExponential(3);
    }
  }
  assert.equal(seen,rows.length);
  const expected=save(s);
  assert.equal(expected.length,memory(s).saveBytes);
  const drift=budget(s).water-initial;
  if(!s.dry)assert.ok(Math.abs(drift)<1e-8,'water drift '+drift);
  // Restart partway through the trajectory. The original called fields and budget,
  // the forecast below omits both. Neither readout may change the future.
  const replay=load(checkpoint);
  for(let h=12;h<72;h++)step(replay,sky[h]);
  replayCheck(expected,save(replay),code+' '+label);
  console.log(miss?'DIVERGED':'PASS',code,label,'72h',seen,'checkpoints, max scaled',
    worst.toExponential(3),spot,'first >'+limit,miss||'none','60h replay exact',
    'water drift (mm)',s.dry?'--':drift.toExponential(2));
  if(miss)process.exitCode=1;
}
for(const code of grids)for(const label of ['dry','sea','yearFirst'])run(code,label);
