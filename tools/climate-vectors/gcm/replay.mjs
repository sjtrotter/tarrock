// Node file adapter only. A game can pass the same four scalars from its sky clock.
import {readFileSync} from 'node:fs';
import {load} from './weather.mjs';
const cases=new URL('./cases/',import.meta.url);
const labels=['A','B','C','D1','D2'];
function doubles(file){
  const bytes=readFileSync(new URL(file,cases));
  if(bytes.length%8!==0)throw new Error('Truncated data file');
  const b=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const data=new Float64Array(bytes.length/8);
  for(let i=0;i<data.length;i++)data[i]=b.getFloat64(8*i,true);
  return data;
}
export function map(T,scenario='recorded'){
  if(![15,21,31].includes(T) || !['recorded','bays'].includes(scenario))
    throw new RangeError('Unknown map');
  const data=doubles('map-'+T+'-'+scenario+'.dat');
  return {land:data.slice(0,data.length/2),height:data.slice(data.length/2)};
}
export function sky(label){
  if(!labels.includes(label))throw new RangeError('Expected A, B, C, D1 or D2');
  const data=doubles(label+'.sky');
  const length=data.length/7;
  if(!Number.isInteger(length))throw new Error('Incomplete sky file');
  // A, C and D1 may be repeated. B and D2 are event tapes, starting with spin.
  function input(h){
    if(!Number.isSafeInteger(h) || h<0 || (h>=length && (label==='B'||label==='D2')))
      throw new RangeError('Hour is outside the sky tape');
    const a=7*(h%length);
    return {omega:data[a],sun:[data[a+1],data[a+2],data[a+3]],
            endpoint:[data[a+4],data[a+5],data[a+6]]};
  }
  return {length,input};
}
export function recording(name,options={}){
  const label=name==='A-bays'||name==='A15'?'A':name==='C15'?'C':name;
  const tape=sky(label);
  const s=load(readFileSync(new URL(name+'.gcm4',cases)),options);
  const start=s.hour;
  return {state:s, start, length:tape.length, input:h=>tape.input(h-start)};
}
