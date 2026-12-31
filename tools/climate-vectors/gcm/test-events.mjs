// Forecast on a copy before a planned event. Advance the live copy with frequent
// readouts. Check the 8-hour rest straddling the event and the full 72-hour future.
import assert from 'node:assert/strict';
import {recording,sky} from './replay.mjs';
import {fields,step,save,load,budget} from './weather.mjs';
import {replayCheck} from './checks.mjs';

for(const [source,event] of [['A','B'],['D1','D2']]){
  const {state:live,input}=recording(source);
  const after=sky(event);
  // These are new event histories from the supplied locked states. The study's
  // B and D2 use their own later snapshots after 56 additional evaluation days.
  const when=live.hour+12;
  const forcing=h=>h<when ? input(h) : after.input(h-when);
  for(let i=0;i<8;i++)step(live,forcing(live.hour));
  const checkpoint=save(live),start=budget(live);
  const predicted=load(checkpoint);
  for(let i=0;i<72;i++)step(predicted,forcing(predicted.hour));
  replayCheck(checkpoint,save(live),source+' forecast isolation');
  const rested=load(checkpoint);
  for(let i=0;i<8;i++)step(rested,forcing(rested.hour));
  for(let i=0;i<72;i++){
    step(live,forcing(live.hour));
    const a=fields(live);
    assert.ok(Number.isFinite(a.U[0]+a.Temp[0]));
    if(i===7)replayCheck(save(rested),save(live),source+' rest through '+event);
  }
  replayCheck(save(predicted),save(live),source+' forecast through '+event);
  const delta=budget(live).water-start.water;
  assert.ok(Math.abs(delta)<1e-8);
  console.log('PASS',source,'to',event,'spin after 4 h, 8 h rest and 72 h forecast exact, water change (mm)',delta);
}
