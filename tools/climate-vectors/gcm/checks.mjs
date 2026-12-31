// Shared reductions. Keep the order of reference.cpp.
import assert from 'node:assert/strict';
import {fields,grid} from './weather.mjs';
export function stats(s) {
  const {K,N,L,Land,LandT,SeaT,Ps,hourRain,hourSnow,hourEvap,CloudCover,Optical,hourTOA,
         Bucket,SnowMass,RunoffStore,SeaMass}=s;
  const {ds,weight}=grid(s),{U,V,Temp,Q,Cloud}=fields(s);
  let minT=1e10,maxT=-1e10,maxWind=0;
  const stats=new Float64Array(18);
  for(let i=0;i<K;i++){
    const j=Math.trunc(i/N),w=weight[j]/(2*N);
    stats[0]+=w*Ps[i];
    stats[1]+=w*(Land[i]*LandT[i]+(1-Land[i])*SeaT[i]);
    stats[2]+=w*hourRain[i];stats[3]+=w*hourSnow[i];
    stats[4]+=w*hourEvap[i];stats[5]+=w*CloudCover[i];
    stats[6]+=w*Optical[i];stats[7]+=w*hourTOA[i]/3600;
    stats[8]+=w*(Land[i]*(Bucket[i]+SnowMass[i]+RunoffStore[i])+(1-Land[i])*SeaMass[i]);
    for(let k=0;k<L;k++){
      const h=k*K+i, f=w*ds[k], v=U[h]*U[h]+V[h]*V[h];
      stats[9]+=f*v;stats[10]+=f*Temp[h];
      stats[11]+=f*Ps[i]/9.81*Q[h];
      stats[12]+=f*Ps[i]/9.81*Cloud[h];
      minT=Math.min(minT,Temp[h]);maxT=Math.max(maxT,Temp[h]);maxWind=Math.max(maxWind,v);
    }
  }
  stats[9]=Math.sqrt(stats[9]);stats[13]=Math.sqrt(maxWind);stats[14]=minT;stats[15]=maxT;
  stats[16]=Temp[(L-1)*K+K/2];stats[17]=Ps[K/2];
  return [s.hour,...stats];
}
export function replayCheck(a,b,label){
  if(a.length!==b.length)throw Error('save size changed');
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])
    throw Error(label+' replay differs at byte '+i);
}

export function compare(s,expected,stats,h){
  let off=0;
  function check(a,tag){
    for(let i=0;i<a.length;i++){
      const ref=expected.readDoubleLE(off);off+=8;
      const err=Math.abs(a[i]-ref)/Math.max(1,Math.abs(ref));
      if (!(err<=stats.limit))throw new Error(tag+'['+i+'] h'+h+' JS '+a[i]+' C++ '+ref+' scaled '+err);
      if(err>stats.worst){stats.worst=err;stats.loc=tag+'['+i+'] h'+h;}
    }
  }
  check(s._scalars(),'scalars');
  for(const v of s._persistent){
    const name=Object.keys(s).find(k=>s[k]===v);
    check(v,name||'pressureGradient');
  }
  const air=fields(s);
  for(const key of ['U','V','Temp','divg','vort'])check(air[key],key);
  assert.equal(off,expected.length); stats.total+=off/8;stats.checks++;
}
