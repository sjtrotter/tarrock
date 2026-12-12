// Tarrock climate model: a coarse, physically flavoured climate on a sphere grid.
// Energy balance (sunlight in, heat radiated out, heat carried between cells), winds toward
// warmth (bent by the spin), moisture carried and rained out, snow building ice, runoff and
// meltwater running downhill, and biomes classified from temperature and rainfall.
// Not a fluid simulation: tuned for a believable storybook world, not for accuracy.
(function(root){
const SIGMA=5.67e-8, EPS=0.61, S0=1361;

function hash(x,y,z){let px=x*0.3183099+0.1,py=y*0.3183099+0.1,pz=z*0.3183099+0.1;px-=Math.floor(px);py-=Math.floor(py);pz-=Math.floor(pz);
  px*=17;py*=17;pz*=17;const v=px*py*pz*(px+py+pz);return v-Math.floor(v);}
function noise(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let fx=x-ix,fy=y-iy,fz=z-iz;
  fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);const m=(a,b,t)=>a+(b-a)*t;
  return m(m(m(hash(ix,iy,iz),hash(ix+1,iy,iz),fx),m(hash(ix,iy+1,iz),hash(ix+1,iy+1,iz),fx),fy),
           m(m(hash(ix,iy,iz+1),hash(ix+1,iy,iz+1),fx),m(hash(ix,iy+1,iz+1),hash(ix+1,iy+1,iz+1),fx),fy),fz);}
function fbm(x,y,z){let v=0,a=0.5;for(let k=0;k<5;k++){v+=a*noise(x,y,z);x=x*2.03+1.7;y=y*2.03+1.7;z=z*2.03+1.7;a*=0.5;}return v;}

function makeGrid(N){
  const P=new Float32Array(N*3),ga=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<N;i++){const y=1-2*(i+0.5)/N,r=Math.sqrt(1-y*y),th=ga*i;P[3*i]=r*Math.sin(th);P[3*i+1]=y;P[3*i+2]=r*Math.cos(th);}
  const K=6,NB=new Int32Array(N*K);
  for(let i=0;i<N;i++){const best=[];const xi=P[3*i],yi=P[3*i+1],zi=P[3*i+2];
    for(let j=0;j<N;j++){if(j===i)continue;const dy=P[3*j+1]-yi;if(dy>0.12||dy<-0.12)continue;
      const d=xi*P[3*j]+yi*P[3*j+1]+zi*P[3*j+2];
      if(best.length<K){best.push([d,j]);best.sort((a,b)=>b[0]-a[0]);}else if(d>best[K-1][0]){best[K-1]=[d,j];best.sort((a,b)=>b[0]-a[0]);}}
    for(let k=0;k<K;k++)NB[i*K+k]=best[k]?best[k][1]:i;}
  return {N,K,P,NB};
}

// Land, elevation and coasts follow the same rule the globe shader draws:
// land grows within a noisy radius of each region or court.
function shapeLand(G,regDirs){
  const {N,K,P,NB}=G;const land=new Uint8Array(N),elev=new Float32Array(N),coast=new Uint8Array(N),h0=new Float32Array(N);
  for(let i=0;i<N;i++){const x=P[3*i],y=P[3*i+1],z=P[3*i+2];
    const h=fbm(x*2.4+3.1,y*2.4+1.2,z*2.4+0.4);h0[i]=h;let best=-2;
    for(const r of regDirs){const d=x*r[0]+y*r[1]+z*r[2];if(d>best)best=d;}
    const ang=Math.acos(Math.max(-1,Math.min(1,best))),shore=0.40+(h-0.5)*0.35;
    if(ang<shore){land[i]=1;const e=fbm(x*5+2,y*5+2,z*5+2);
      elev[i]=0.05+Math.max(0,(shore-ang))*0.6+Math.max(0,e-0.5)*2.2;}}
  for(let i=0;i<N;i++){if(!land[i])continue;for(let k=0;k<K;k++)if(!land[NB[i*K+k]]){coast[i]=1;break;}}
  G.land=land;G.elev=elev;G.coast=coast;return G;
}

// Daily-mean sunlight at latitude phi with the sun at declination delta (a spinning world).
function dailyMean(phi,delta){const t=-Math.tan(phi)*Math.tan(delta);
  const h=t>=1?0:(t<=-1?Math.PI:Math.acos(t));
  return S0/Math.PI*(h*Math.sin(phi)*Math.sin(delta)+Math.cos(phi)*Math.cos(delta)*Math.sin(h));}

// state: {spin:bool, sunDir:[x,y,z] (used when locked), decl: radians}
function solve(G,state){
  const {N,K,P,NB,land,elev}=G;
  const Q=new Float32Array(N),T=new Float32Array(N),ice=new Uint8Array(N);
  for(let i=0;i<N;i++){const x=P[3*i],y=P[3*i+1],z=P[3*i+2];
    if(state.spin){Q[i]=dailyMean(Math.asin(y),state.decl);}
    else{const c=x*state.sunDir[0]+y*state.sunDir[1]+z*state.sunDir[2];Q[i]=S0*Math.max(0,c);}
    T[i]=15;}
  // energy balance: absorbed sunlight = radiated heat - heat carried in from neighbours
  const LM=state.spin?1:(G.LM||10);const DL=(G.DL||50)*LM,DS=(G.DS||85)*LM;
  // solve on sea-level temperature (TH); altitude cooling is applied once, afterwards
  const TH=new Float32Array(N);
  for(let i=0;i<N;i++){const qa=Q[i]*0.8;TH[i]=Math.max(-40,Math.pow(Math.max(qa,30)/(EPS*SIGMA),0.25)-273.15);}
  for(let it=0;it<(G.iters||1500);it++){
    if(it%60===0&&it>0)for(let i=0;i<N;i++)ice[i]=(TH[i]-elev[i]*9<(land[i]?-5:-3))?1:0;
    for(let i=0;i<N;i++){const alb=ice[i]?0.62:(land[i]?0.26+elev[i]*0.05:0.10);
      const D=land[i]?DL:DS;let s=0;for(let k=0;k<K;k++)s+=TH[NB[i*K+k]];
      const qa=Q[i]*(1-alb);let tk=TH[i]+273.15;
      for(let n=0;n<4;n++){const f=EPS*SIGMA*tk*tk*tk*tk+D*K*(tk-273.15)-qa-D*s;const fp=4*EPS*SIGMA*tk*tk*tk+D*K;tk-=f/fp;tk=Math.max(150,Math.min(420,tk));}
      TH[i]=tk-273.15;}}
  for(let i=0;i<N;i++){T[i]=TH[i]-elev[i]*9;ice[i]=(T[i]<(land[i]?-5:-3))?1:0;}
  // surface wind toward warmer air, bent by the spin (Coriolis) once the world turns
  const W=new Float32Array(N*3);
  for(let i=0;i<N;i++){const x=P[3*i],y=P[3*i+1],z=P[3*i+2];let wx=0,wy=0,wz=0;
    for(let k=0;k<K;k++){const j=NB[i*K+k];let dx=P[3*j]-x,dy=P[3*j+1]-y,dz=P[3*j+2]-z;const dn=dx*x+dy*y+dz*z;dx-=dn*x;dy-=dn*y;dz-=dn*z;
      const l=Math.hypot(dx,dy,dz)||1;const dT=T[j]-T[i];wx+=dT*dx/l;wy+=dT*dy/l;wz+=dT*dz/l;}
    if(state.spin){const g=-1.15*y;const cx=y*wz-z*wy,cy=z*wx-x*wz,cz=x*wy-y*wx;const c=Math.cos(g),s=Math.sin(g);
      const nx=wx*c+cx*s,ny=wy*c+cy*s,nz=wz*c+cz*s;wx=nx;wy=ny;wz=nz;}
    W[3*i]=wx;W[3*i+1]=wy;W[3*i+2]=wz;}
  // moisture: evaporated from warm open water, carried toward colder air (the upper flow and
  // storm tracks), rained or snowed out where air cools or climbs; a spinning world adds
  // the rain belt where the trade winds meet.
  const E=new Float32Array(N),F=new Float32Array(N*K),R=new Float32Array(N);
  for(let i=0;i<N;i++){const t=T[i];E[i]=(!land[i]&&!ice[i])?Math.max(0,t+5)/35:(land[i]&&!ice[i]?Math.max(0,t)/35*0.25:0);
    const x=P[3*i],y=P[3*i+1],z=P[3*i+2];let tot=0;
    for(let k=0;k<K;k++){const j=NB[i*K+k];const v=Math.max(0,T[i]-T[j]);F[i*K+k]=v;tot+=v;}
    if(tot>0)for(let k=0;k<K;k++)F[i*K+k]/=tot;else for(let k=0;k<K;k++)F[i*K+k]=1/K;}
  for(let i=0;i<N;i++){let upE=0,upT=0,cnt=0;
    for(let k=0;k<K;k++){const j=NB[i*K+k];upE+=elev[j];upT+=T[j];cnt++;}
    upE/=cnt;upT/=cnt;let r=0.10+2.5*Math.max(0,elev[i]-upE)+0.025*Math.max(0,upT-T[i]);
    if(T[i]<0)r+=0.15;if(state.spin&&Math.abs(Math.asin(P[3*i+1])-state.decl)<0.17)r+=0.35;
    R[i]=Math.min(0.9,r);}
  let M=new Float32Array(N);const PR=new Float32Array(N);
  for(let it=0;it<80;it++){const NM=new Float32Array(N);
    for(let i=0;i<N;i++){const m=M[i]+E[i];const out=m*(1-R[i]);for(let k=0;k<K;k++)NM[NB[i*K+k]]+=out*F[i*K+k]*0.98;}
    M=NM;}
  for(let i=0;i<N;i++){PR[i]=(M[i]+E[i])*R[i];}
  // snow on frozen land builds ice; ice creeps toward warmer ground and melts into runoff;
  // runoff flows downhill and gathers into rivers, marshes and lakes
  const water=new Float32Array(N),down=new Int32Array(N).fill(-1);
  for(let i=0;i<N;i++){if(!land[i])continue;let best=-1,be=elev[i];
    for(let k=0;k<K;k++){const j=NB[i*K+k];const ej=land[j]?elev[j]:-1;if(ej<be){be=ej;best=j;}}
    down[i]=best;water[i]=ice[i]?0:Math.max(0,PR[i]-Math.max(0,T[i])/60*PR[i]);}
  for(let i=0;i<N;i++){if(!land[i]||!ice[i])continue;let mj=-1,mt=T[i];
    for(let k=0;k<K;k++){const j=NB[i*K+k];if(land[j]&&T[j]>mt){mt=T[j];mj=j;}}
    let c=mj,steps=0;while(c>=0&&ice[c]&&steps<60){let nx=-1,nt=T[c];for(let k=0;k<K;k++){const j=NB[c*K+k];if(land[j]&&T[j]>nt){nt=T[j];nx=j;}}c=nx;steps++;}
    if(c>=0&&!ice[c])water[c]+=PR[i]*0.8;}
  const order=[...Array(N).keys()].filter(i=>land[i]).sort((a,b)=>elev[b]-elev[a]);
  const flow=new Float32Array(N);for(const i of order){flow[i]+=water[i];if(down[i]>=0)flow[down[i]]+=flow[i];}
  return {Q,T,ice,W,E,PR,flow,down};
}

const BIOMES={
  sea:{name:'Open sea',c:[0.10,0.28,0.40]},seaice:{name:'Sea ice',c:[0.80,0.86,0.92]},
  icecap:{name:'Ice sheet',c:[0.92,0.94,0.97]},tundra:{name:'Tundra',c:[0.55,0.58,0.50]},
  peaks:{name:'High peaks',c:[0.56,0.53,0.50]},scorched:{name:'Scorched waste',c:[0.80,0.48,0.26]},
  desert:{name:'Desert',c:[0.86,0.74,0.48]},steppe:{name:'Dry steppe',c:[0.70,0.66,0.42]},
  plains:{name:'Grassland',c:[0.58,0.66,0.32]},savanna:{name:'Savanna',c:[0.72,0.64,0.30]},
  forest:{name:'Forest',c:[0.22,0.42,0.20]},taiga:{name:'Cold forest',c:[0.26,0.38,0.30]},
  jungle:{name:'Jungle',c:[0.12,0.38,0.16]},marsh:{name:'Marsh',c:[0.30,0.42,0.36]}};
const SUIT_OF={peaks:'swords',tundra:'swords',forest:'wands',taiga:'wands',jungle:'wands',marsh:'wands',plains:'coins',savanna:'coins',steppe:'coins'};

function classify(G,C){
  const {N,land,elev,coast}=G,{T,ice,PR,flow}=C;const pr=[...PR].filter((v,i)=>land[i]).sort((a,b)=>a-b);
  const q=f=>pr.length?pr[Math.floor(f*(pr.length-1))]:0;const p20=q(0.2),p45=q(0.45),p70=q(0.7);
  const fl=[...flow].filter((v,i)=>land[i]).sort((a,b)=>a-b);const f92=fl.length?fl[Math.floor(0.92*(fl.length-1))]:1e9;
  const biome=new Array(N),suit=new Array(N);
  for(let i=0;i<N;i++){let b;const t=T[i],p=PR[i];
    if(!land[i])b=ice[i]?'seaice':'sea';
    else if(ice[i]||t<-8)b='icecap';
    else if(elev[i]>0.62)b='peaks';
    else if(t>44)b='scorched';
    else if(t<1)b='tundra';
    else if(flow[i]>f92&&elev[i]<0.35)b='marsh';
    else if(p<p20)b=t>14?'desert':'steppe';
    else if(p<p45)b=t>22?'savanna':'plains';
    else if(p<p70)b=t>22?'savanna':(t<6?'taiga':'forest');
    else b=t>22?'jungle':(t<6?'taiga':'forest');
    biome[i]=b;suit[i]=land[i]?(coast[i]&&b!=='icecap'&&b!=='scorched'?'cups':(SUIT_OF[b]||null)):null;}
  return {biome,suit};
}

root.TarrockClimate={makeGrid,shapeLand,solve,classify,BIOMES,dailyMean};
})(typeof window!=='undefined'?window:globalThis);
