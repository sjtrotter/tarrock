// Test helpers only. Each C++ process works on public save arrays in the same order.
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {endianness} from 'node:os';
import {save} from './weather.mjs';

const dir=fileURLToPath(new URL('.',import.meta.url));
const tempRoot=fileURLToPath(new URL('../scratch4/port/',import.meta.url));
const hourly=2*Math.PI/86400;
export const drySky={omega:hourly,sun:[0,0,1]};
export function seaSky(h){
  const a=-(h+.5)*2*Math.PI/24;
  return {omega:hourly,sun:[Math.sin(a),0,Math.cos(a)]};
}
export function spinSky(h,year=false){
  const t=h+.5, solar=-Math.max(t,0)*2*Math.PI/24;
  const dec=year?8*Math.PI/180*Math.sin(t*2*Math.PI/(28*24)):0;
  return {omega:hourly*((h>=0?1:0)+(year?1/28:0)),
    sun:[Math.cos(dec)*Math.sin(solar),Math.sin(dec),Math.cos(dec)*Math.cos(solar)]};
}
function raw(a){return Buffer.from(a.buffer,a.byteOffset,a.byteLength);}
export const seed=20170817;
export const columns='h ps ground rain snow evaporation cloud depth toa reservoir rmsWind tMean vapour condensate maxWind minT maxT localT localP';
export function native(T,L) {
  if(endianness()!=='LE')throw new Error('This C++ comparator needs a little endian host');
  mkdirSync(tempRoot,{recursive:true});
  const tmp=mkdtempSync(tempRoot+'native-');
  const exe=tmp+'/reference';
  const cleanup=()=>rmSync(tmp,{recursive:true,force:true});
  const compile=spawnSync('g++',['-O3','-march=native','-std=c++17','-ffp-contract=off',
    '-DTRUNC='+T,'-DLEVELS='+L,dir+'reference.cpp','-o',exe],
    {stdio:'inherit',env:{...process.env,TMPDIR:tmp}});
  if(compile.status!==0){cleanup();throw compile.error??new Error('C++ comparison build failed');}
  function solve(s,inputs,restore=true,compact=false){
    const forcing=new Float64Array(inputs.length*4);
    for(const [h,f] of inputs.entries()){
      forcing[h*4]=f.omega;forcing.set(f.sun,h*4+1);
    }
    const start=restore?[raw(save(s)).subarray(32)]:[raw(s.Land),raw(s.Height)];
    const run=spawnSync(exe,[inputs.length,+s.dry,seed,+restore,+compact].map(String),
      {input:Buffer.concat([...start,raw(forcing)]),maxBuffer:12*1024*1024});
    if(run.status!==0)throw run.error??new Error('C++ exited '+run.status+' '+run.stderr);
    return compact?run.stdout.toString('utf8'):run.stdout;
  }
  return {solve,cleanup};
}
