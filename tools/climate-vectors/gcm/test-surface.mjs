// Worked example of replacing the built-in surface. The independent host below
// repeats exactly the slab, bucket and snow equations. Run with Node, no compiler.
import assert from 'node:assert/strict';
import {create, step, save, load, grid, budget} from './weather.mjs';
import {spinSky} from './native.mjs';

const F=273.15, LF=334000, SOIL=8e5, SEA=1.67e7, ICE=2e6, LIMIT=600;
const clip=x=>Math.min(1,Math.max(0,x));
const stores=['LandH','SeaH','Bucket','SnowMass','SeaMass','RunoffStore'];
function slab(s){
  const {Land,K}=s;
  const copy=Object.fromEntries(stores.map(name=>[name,s[name].slice()]));
  const {LandH,SeaH,Bucket,SnowMass,SeaMass,RunoffStore}=copy;
  let elapsed=0,reads=0;
  function read(a,dt){
    // dt=0 is a display refresh after the last substep. Never advance in read.
    if(dt>0)reads++;
    for(let i=0;i<K;i++){
      a.LandT[i]=F+(LandH[i]+LF*SnowMass[i])/SOIL;
      const latent=LF*Math.min(SeaMass[i],LIMIT);
      a.SeaT[i]=F+Math.max(0,SeaH[i])/SEA+Math.min(0,SeaH[i]+latent)/ICE;
      a.SnowFraction[i]=clip(SnowMass[i]/20);
      a.IceFraction[i]=clip(-SeaH[i]/(LF*LIMIT));
      a.LandWet[i]=Math.max(a.SnowFraction[i],clip(Bucket[i]/75));
      a.LandAvailable[i]=SnowMass[i]+Bucket[i];
      a.SeaAvailable[i]=SeaMass[i];
    }
  }
  function apply(f,dt){
    elapsed+=dt;
    for(let i=0;i<K;i++){
      if(Land[i]>0){
        LandH[i]+=f.LandFlux[i];
        const sub=Math.min(SnowMass[i],f.LandEv[i]);
        SnowMass[i]+=f.Snowfall[i]-sub;
        Bucket[i]+=f.Rain[i]-(f.LandEv[i]-sub);
        const melt=Math.min(SnowMass[i],Math.max(0,SnowMass[i]+LandH[i]/LF));
        SnowMass[i]-=melt;
        Bucket[i]+=melt;
        const spill=Math.max(0,Bucket[i]-150);
        Bucket[i]-=spill;
        RunoffStore[i]+=spill;
      }
      if(Land[i]<1){
        SeaH[i]+=f.SeaFlux[i];
        SeaMass[i]+=f.Rain[i]+f.Snowfall[i]-f.SeaEv[i];
      }
    }
  }
  return {read,apply,...copy,get elapsed(){return elapsed;},get reads(){return reads;}};
}
function same(a,b,label){
  assert.equal(a.length,b.length);
  for(let i=0;i<a.length;i++){
    if(!Number.isFinite(a[i]) || !Object.is(a[i],b[i]))
      throw new Error(label+'['+i+'] '+a[i]+' vs '+b[i]);
  }
}
const settings={T:15,L:7};
// Synthetic mosaic, with no supplied map dependency.
const {N,K}=grid(create(settings));
settings.land=Float64Array.from({length:K},(_,i)=>[0,.25,1,.6][Math.floor((i%N)/12)]);
settings.height=Float64Array.from(settings.land,(f,i)=>f*(500+200*Math.cos(i*2*Math.PI/N)));
const s=create(settings);
let air=create({...settings,externalSurface:true});
assert.throws(()=>step(air,spinSky(-1)));
for(let i=0;i<K;i++) {
  s.Bucket[i]=air.Bucket[i]=i%3===0?0:150;
}
// A previously saved world with the internal surface can be handed to a host
// once. The stores are still present, so the host can transfer them verbatim.
const handed=load(save(s),{externalSurface:true});
assert.ok(handed.externalSurface);
same(save(handed),save(air),'handoff');
air=handed;
let host=slab(air);
const waterStart=budget(s).water;
const compare=['X','Prev','Q','Cloud','Ps','LandT','SeaT','IceFraction','SnowFraction','CloudCover','Optical',
    ...Object.keys(s.hourly).filter(k=>k!=='hourRunoff')];
for(let h=0;h<24;h++){
  const sky=spinSky(h-12,true);
  step(s,sky);
  step(air,{...sky,surface:host});
  for(const key of stores)same(s[key],host[key],key);
  for(const key of compare)same(s[key],air[key],key);
  if(h===11){
    assert.equal(host.elapsed,12*3600);
    assert.equal(host.reads,12*s.Steps);
    air=load(save(air));
    host=slab({...air,...host}); // the host checkpoint is independent
    assert.equal(air.externalSurface,true);
  }
}
assert.equal(host.elapsed,12*3600);
assert.ok(budget(air).water===null);
const drift=budget(s).water-waterStart;
assert.ok(Math.abs(drift)<1e-8);
console.log('PASS external surface, 24 h through spin, 12 h checkpoint, flux and atmosphere bit equality, drift',drift,'mm');
