// Pictures of the climate v4 reference model (climate4.js) for the director (reviewed on a phone). Copied from
// render.mjs (v3, which stays). Usage (repo root, node 22, ImageMagick 7 `magick` and `ffmpeg`, no installs):
//   node tools/climate-vectors/render4.mjs [outdir] [--maps-only | --films-only | --hov-only | --no-films] [--T31] [--params JSON]
// Writes into outdir (default /tmp/climate4-out):
//   sheet-HH.png, sheet-SY.png   one labelled sheet per regime: temperature, rain, cloud, surface wind, soil wetness,
//                                rivers and lakes, snow and ice, cloud and rain at one instant (as render.mjs)
//   rain-time-longitude-v3-v4.png  hourly rain along 45 N, the equator and 45 S over a settled turning month, the daily
//                                cycle removed, climate v3 (top) against v4 (bottom)
//   film-turning-month.mp4       a settled turning month, hour by hour, with the 800 hPa wind as moving streaks
//   film-sun-release.mp4         two held days, then the Sun's release and the twenty days after it
// Maps are equirectangular, longitude 0 (the Noonlands, under the held sun) in the middle, north up.
import {createRequire} from 'module';
import fs from 'fs';
import path from 'path';
import {spawnSync,spawn} from 'child_process';
import {fileURLToPath} from 'url';
const require=createRequire(import.meta.url);
const here=path.dirname(fileURLToPath(import.meta.url));
const C=require(path.join(here,'climate4.js'));const C3=require(path.join(here,'climate3.js'));
const args=process.argv.slice(2);const OUT=args.find((a,i)=>!a.startsWith('--')&&!['--params','--prefix','--films'].includes(args[i-1]))||'/tmp/climate4-out';
const only=['--maps-only','--films-only','--hov-only'].find(a=>args.includes(a));const MAPS=!only||only==='--maps-only',FILMS=(!only||only==='--films-only')&&!args.includes('--no-films'),HOV=!only||only==='--hov-only';
const PX_=args.indexOf('--prefix'),PREFIX=PX_>=0?args[PX_+1]:'',FL_=args.indexOf('--films'),FILMLIST=(FL_>=0?args[FL_+1]:'month,release').split(',');
const PI_=args.indexOf('--params'),PARAMS=Object.assign({},PI_>=0?JSON.parse(args[PI_+1]):{},args.includes('--T31')?{airT:31,airDt:900}:{});
fs.mkdirSync(OUT,{recursive:true});
const {D2R,R2D,DAY}=C;const FONT='DejaVu-Sans',FONTB='DejaVu-Sans-Bold';
const log=s=>console.log(s);
function magick(a){const r=spawnSync('magick',a,{stdio:['ignore','inherit','inherit']});if(r.status!==0)throw new Error('magick failed: '+a.slice(0,4).join(' '));}

function settle(key){const t0=Date.now();const w=C.createWorld({cells:3000,seed:1,params:PARAMS});const r=C.spinUp(w,key,{maxYears:6,minYears:2});log('  '+key+' settled in '+((Date.now()-t0)/1000).toFixed(0)+' s');return {w,st:r.stats};}

// ------------------------------------------------------------------ projection
function makeProj(w,W,H){const n=W*H,ic=new Int32Array(4*n),iw=new Float32Array(4*n),cell=new Int32Array(n),land=new Uint8Array(n),elev=new Float32Array(n),dir=new Float32Array(3*n);
  for(let y=0;y<H;y++){const lat=(0.5-(y+0.5)/H)*Math.PI;for(let x=0;x<W;x++){const lon=((x+0.5)/W-0.5)*2*Math.PI,i=y*W+x;
    const q=C.interpCells(w.G,lat,lon);for(let k=0;k<4;k++){ic[4*i+k]=q.c[k];iw[4*i+k]=q.w[k];}cell[i]=C.findCell(w.G,lat,lon);
    const v=C.dirv(lat,lon);dir[3*i]=v[0];dir[3*i+1]=v[1];dir[3*i+2]=v[2];const t=w.terr(v[0],v[1],v[2]);land[i]=t.land;elev[i]=t.elev;}}
  const coast=new Uint8Array(n);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,l=land[i];if((x+1<W&&land[i+1]!==l)||(y+1<H&&land[i+W]!==l))coast[i]=1;}
  // hillshade from the fine height (light from the north-west)
  const hs=new Float32Array(n);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!land[i]){hs[i]=1;continue;}const e=elev[y*W+Math.min(W-1,x+1)]-elev[y*W+Math.max(0,x-1)],s=elev[Math.min(H-1,y+1)*W+x]-elev[Math.max(0,y-1)*W+x];hs[i]=Math.max(0.8,Math.min(1.12,1+(-e+s)*0.0012));}
  return {W,H,n,ic,iw,cell,land,elev,dir,coast,hs,X:lon=>((lon*R2D+180)%360+360)%360/360*W,Y:lat=>(0.5-lat/Math.PI)*H};}
const blend=(P,f,i)=>{let s=0;for(let k=0;k<4;k++)s+=P.iw[4*i+k]*f[P.ic[4*i+k]];return s;};
const blendL=(P,w,f,i,g)=>{let s=0,n=0;for(let k=0;k<4;k++){const c=P.ic[4*i+k],q=P.iw[4*i+k]*w.fL[c];s+=q*(g?g(c):f[c]);n+=q;}return n>0?s/n:(g?g(P.cell[i]):f[P.cell[i]]);};

// ------------------------------------------------------------------ colours (light base, one ramp per quantity)
function ramp(stops){return v=>{if(v<=stops[0][0])return stops[0][1];for(let k=1;k<stops.length;k++)if(v<=stops[k][0]){const [a,ca]=stops[k-1],[b,cb]=stops[k],t=(v-a)/(b-a);return [ca[0]+(cb[0]-ca[0])*t,ca[1]+(cb[1]-ca[1])*t,ca[2]+(cb[2]-ca[2])*t];}return stops[stops.length-1][1];};}
const LAND=[214,204,170],SEA=[170,200,226];
const cTemp=ramp([[-40,[40,40,140]],[-20,[70,120,210]],[-5,[160,205,240]],[0,[245,245,245]],[10,[250,225,130]],[20,[245,165,70]],[30,[220,80,45]],[45,[130,20,40]]]);
const cRain=ramp([[0,[255,255,255]],[1,[205,225,245]],[3,[130,180,235]],[8,[50,110,215]],[16,[60,50,190]],[30,[130,40,180]],[60,[200,40,140]]]);
const cSoil=ramp([[0,[190,140,80]],[0.4,[225,205,120]],[0.7,[140,190,100]],[1,[40,130,70]]]);
const cIce=ramp([[0,[214,204,170]],[1,[230,235,240]],[2,[200,225,245]],[3,[120,170,230]],[3.7,[40,80,190]]]);   // log10 mm water
const cWind=ramp([[0,[60,120,200]],[5,[40,150,90]],[10,[220,60,40]]]);
const RIVER=[25,70,190];
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const hsd=(P,i,c)=>{const k=P.hs[i];return [c[0]*k,c[1]*k,c[2]*k];};
const base=(P,i)=>P.land[i]?hsd(P,i,LAND):SEA;

// ------------------------------------------------------------------ drawing into an RGB buffer
function img(W,H){return {W,H,d:new Uint8ClampedArray(3*W*H)};}
function put(I,x,y,c,a){x|=0;y|=0;if(x<0||y<0||x>=I.W||y>=I.H)return;const o=3*(y*I.W+x);if(a==null||a>=1){I.d[o]=c[0];I.d[o+1]=c[1];I.d[o+2]=c[2];}else{I.d[o]+=(c[0]-I.d[o])*a;I.d[o+1]+=(c[1]-I.d[o+1])*a;I.d[o+2]+=(c[2]-I.d[o+2])*a;}}
function disc(I,x,y,r,c,a){const R=Math.ceil(r);for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++)if(dx*dx+dy*dy<=r*r+0.25)put(I,x+dx,y+dy,c,a);}
function line(I,x0,y0,x1,y1,c,wd,a){const L=Math.max(Math.abs(x1-x0),Math.abs(y1-y0)),n=Math.max(1,Math.ceil(L));for(let k=0;k<=n;k++){const t=k/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;if(wd<=1.2)put(I,Math.round(x),Math.round(y),c,a);else disc(I,Math.round(x),Math.round(y),wd/2,c,a);}}
function wrapLine(I,x0,y0,x1,y1,c,wd,a){if(Math.abs(x1-x0)>I.W/2){if(x1<x0)x1+=I.W;else x1-=I.W;line(I,x0,y0,x1,y1,c,wd,a);line(I,x0+(x1>x0?-I.W:I.W),y0,x1+(x1>x0?-I.W:I.W),y1,c,wd,a);}else line(I,x0,y0,x1,y1,c,wd,a);}
function writePPM(I,file){fs.writeFileSync(file,Buffer.concat([Buffer.from('P6\n'+I.W+' '+I.H+'\n255\n'),Buffer.from(I.d.buffer)]));}
function colorbar(I,cm,lo,hi,x0,y0,w,h,fn){for(let y=y0-28;y<y0+h+6;y++)for(let x=x0-8;x<x0+w+8;x++)put(I,x,y,[255,255,255],0.8);
  for(let x=0;x<w;x++){const v=lo+(hi-lo)*x/(w-1),c=cm(fn?fn(v):v);for(let y=0;y<h;y++)put(I,x0+x,y0+y,c);}
  for(let x=-1;x<=w;x++){put(I,x0+x,y0-1,[40,40,40]);put(I,x0+x,y0+h,[40,40,40]);}for(let y=-1;y<=h;y++){put(I,x0-1,y0+y,[40,40,40]);put(I,x0+w,y0+y,[40,40,40]);}}
const coastOn=(I,P)=>{for(let i=0;i<P.n;i++)if(P.coast[i])put(I,i%P.W,(i/P.W)|0,[70,70,80],0.9);};

// ------------------------------------------------------------------ rivers
// fine discharge: each cell's local runoff spread over its fine land pixels and accumulated down the channels
function fineDischarge(w,Q){const F=w.fine,HY=w.hydro,N=w.N;const inflow=new Float64Array(N);
  for(let c=0;c<N;c++){const r=HY.recv[c];if(HY.land[c]&&r>=0)inflow[r]+=Q[c];}
  const landA=new Float64Array(N);for(let i=0;i<F.n;i++)if(F.land[i])landA[F.cell[i]]+=F.pa[i];
  const q=new Float64Array(F.n);for(let i=0;i<F.n;i++)if(F.land[i]){const c=F.cell[i];const loc=Math.max(0,Q[c]-inflow[c]);q[i]=landA[c]>0?loc*F.pa[i]/landA[c]:0;}
  for(let k=F.n-1;k>=0;k--){const i=F.order[k];if(!F.land[i])continue;const r=F.rcv[i];if(r>=0&&F.land[r])q[r]+=q[i];}
  return q;}
function drawFineRivers(I,w,P,q,minQ,scale,col){const F=w.fine,dl=F.res;const px=i=>{const x=i%F.W,y=(i-x)/F.W;return [P.X(((x+0.5)*dl)*D2R),P.Y((90-(y+0.5)*dl)*D2R)];};
  for(let i=0;i<F.n;i++){if(!F.land[i]||!(q[i]>minQ))continue;const r=F.rcv[i];if(r<0)continue;const a=px(i),b=px(r);const wd=Math.max(1,Math.min(7,0.8+scale*Math.log10(q[i]/minQ)));wrapLine(I,a[0],a[1],b[0],b[1],col||RIVER,wd);}}
function drawCoarseRivers(I,w,P,Q,minQ,scale){const HY=w.hydro,G=w.G;   // the old picture: straight segments between cell centres, lowest neighbour
  for(let c=0;c<w.N;c++){if(!HY.land[c])continue;const q=Q[c];if(!(q>minQ))continue;const tc=HY.nxt[c];
    const x0=P.X(G.lon[c]),y0=P.Y(G.lat[c]),x1=P.X(G.lon[tc]),y1=P.Y(G.lat[tc]);wrapLine(I,x0,y0,x1,y1,RIVER,Math.max(1.5,Math.min(9,1.5+scale*Math.log10(q/minQ))));}}
// a lake fills its basin's lowest land first: the share of its cells' land (by height) given by its open area
function drawLakes(I,w,P){const HY=w.hydro;if(!P.lakePix){P.lakePix=[];for(let k=0;k<HY.nLake;k++){const pix=[];for(let i=0;i<P.n;i++)if(P.land[i]&&HY.lakeOf[P.cell[i]]===k)pix.push(i);pix.sort((a,b)=>P.elev[a]-P.elev[b]);P.lakePix.push(pix);}}
  for(let k=0;k<HY.nLake;k++){const cap=HY.lkCap[k];if(!(cap>0))continue;const f=Math.pow(Math.min(1,w.s.lake[k]/cap),2/3);if(f<0.02)continue;
    const pix=P.lakePix[k],m=Math.round(f*pix.length);for(let j=0;j<m;j++){const i=pix[j];put(I,i%P.W,(i/P.W)|0,[70,130,210]);}}}

// ------------------------------------------------------------------ labels with magick
function labelArgs(w,P,pt){const a=[];for(const r of w.regs){if(r.court||r.noLand)continue;const x=Math.round(P.X(r.lon*D2R)),y=Math.max(46,Math.round(P.Y(r.lat*D2R)));const name=r.name.replace(/^The /,'');
    a.push('-fill','#202020','-draw','circle '+x+','+y+' '+(x+3)+','+y);
    a.push('-font',FONTB,'-pointsize',String(pt),'-stroke','#ffffff','-strokewidth','4','-fill','#202020','-annotate','+'+(x+5)+'+'+(y+5),name,'-stroke','none','-annotate','+'+(x+5)+'+'+(y+5),name);}
  return a;}
function finishPanel(ppm,png,w,P,title,legend){const a=[ppm,...labelArgs(w,P,18)];
  a.push('-font',FONTB,'-gravity','NorthWest','-pointsize','26','-stroke','#ffffff','-strokewidth','5','-fill','#101010','-annotate','+12+8',title,'-stroke','none','-annotate','+12+8',title);
  if(legend)a.push('-font',FONT,'-pointsize','17','-fill','#101010','-annotate','+14+'+(P.H-62),legend);
  a.push(png);magick(a);fs.unlinkSync(ppm);}

// ------------------------------------------------------------------ the eight panels of a regime
function panels(key,w,st){const W=1196,H=598,P=makeProj(w,W,H),m=st.mean,files=[];const p=w.p;
  const panel=(name,title,legend,fill)=>{const I=img(W,H);fill(I);coastOn(I,P);const f=path.join(OUT,PREFIX+'panel-'+key+'-'+name);writePPM(I,f+'.ppm');finishPanel(f+'.ppm',f+'.png',w,P,title,legend);files.push(f+'.png');};
  const lap=i=>P.land[i]?P.elev[i]*p.lapse:0;
  panel('temperature',key+': temperature, year mean (C)','-40         0         20          45',I=>{for(let i=0;i<P.n;i++){const c=cTemp(blend(P,m.T,i)-lap(i));put(I,i%W,(i/W)|0,P.land[i]?hsd(P,i,c):lerp(c,SEA,0.2));}colorbar(I,cTemp,-40,45,14,H-38,320,16);});
  panel('rain',key+': rain and snow, year mean (mm/day)','0     1    3     8    16   30  60',I=>{for(let i=0;i<P.n;i++){const r=blend(P,m.P,i);put(I,i%W,(i/W)|0,lerp(base(P,i),cRain(r),Math.min(1,0.15+r/3)));}colorbar(I,cRain,0,60,14,H-38,320,16,v=>v*v/60);});
  panel('cloud',key+': cloud cover, year mean','clear                          overcast',I=>{for(let i=0;i<P.n;i++){const cf=blend(P,m.cf,i);put(I,i%W,(i/W)|0,lerp(P.land[i]?hsd(P,i,[150,140,110]):[90,125,165],[255,255,255],cf));}colorbar(I,v=>lerp([120,135,155],[255,255,255],v),0,1,14,H-38,320,16);});
  panel('wind',key+': surface wind from the 800 hPa air, year mean (colour = speed)','0 m/s             5             10',I=>{for(let i=0;i<P.n;i++)put(I,i%W,(i/W)|0,base(P,i));
    for(let y=16;y<H;y+=30)for(let x=16;x<W;x+=30){const lat=(0.5-(y+0.5)/H)*Math.PI,lon=((x+0.5)/W-0.5)*2*Math.PI,i=y*W+x;
      let ux=0,uy=0,uz=0;for(let k=0;k<4;k++){const c=P.ic[4*i+k],g=P.iw[4*i+k];ux+=g*m.U[3*c];uy+=g*m.U[3*c+1];uz+=g*m.U[3*c+2];}
      const ue=ux*Math.cos(lon)-uz*Math.sin(lon),un=-ux*Math.sin(lat)*Math.sin(lon)+uy*Math.cos(lat)-uz*Math.sin(lat)*Math.cos(lon),sp=Math.hypot(ue,un);if(sp<0.05)continue;
      const L=Math.min(24,6+sp*2.2),dx=ue/sp*L,dy=-un/sp*L,col=cWind(sp);
      line(I,x-dx/2,y-dy/2,x+dx/2,y+dy/2,col,2.4);const hx=x+dx/2,hy=y+dy/2,a=Math.atan2(dy,dx);for(const s of [2.6,-2.6])line(I,hx,hy,hx+7*Math.cos(a+s),hy+7*Math.sin(a+s),col,2.4);}
    colorbar(I,cWind,0,10,14,H-38,320,16);});
  panel('soil',key+': soil wetness, year mean','dry                                  wet',I=>{for(let i=0;i<P.n;i++)put(I,i%W,(i/W)|0,P.land[i]?hsd(P,i,cSoil(blendL(P,w,m.soil,i)/p.soilCap)):SEA);colorbar(I,cSoil,0,1,14,H-38,320,16);});
  panel('rivers',key+': rivers (width by year-mean flow, over 2,000 m3/s) and lakes',null,I=>{for(let i=0;i<P.n;i++)put(I,i%W,(i/W)|0,base(P,i));drawLakes(I,w,P);drawFineRivers(I,w,P,fineDischarge(w,m.Q),2000,2.2);});
  panel('snow-ice',key+': snow and land ice, year mean (mm of water; sea ice pale)','1        10        100      1000  5000',I=>{for(let i=0;i<P.n;i++){let col;
      if(P.land[i]){const v=blendL(P,w,null,i,q=>m.snow[q]+m.lice[q]);col=v>1?hsd(P,i,cIce(Math.log10(v))):hsd(P,i,LAND);}
      else{let si=0,sw=0;for(let k=0;k<4;k++){const q=P.ic[4*i+k],g=P.iw[4*i+k]*(1-w.fL[q]);si+=g*w.s.ice[q];sw+=g;}si=sw>0?si/sw:0;col=lerp(SEA,[240,244,248],Math.min(1,si));}put(I,i%W,(i/W)|0,col);}
    colorbar(I,cIce,0,3.7,14,H-38,320,16);});
  panel('now',key+': one hour: cloud (white) and rain (mm/day)','0     1    3     8    16   30  60',I=>{frameInto(I,w,P,fineDischarge(w,w.tmp.Qr),false);colorbar(I,cRain,0,60,14,H-38,320,16,v=>v*v/60);});
  return files;}
function sheet(key,files,title){const out=path.join(OUT,PREFIX+'sheet-'+key+'.png');
  magick(['montage',...files,'-tile','2x4','-geometry','+2+2','-background','#ffffff',path.join(OUT,'tmp-montage.png')]);
  magick([path.join(OUT,'tmp-montage.png'),'-background','#ffffff','-gravity','North','-splice','0x56','-font',FONTB,'-fill','#101010','-pointsize','34','-annotate','+0+8',title,out]);fs.unlinkSync(path.join(OUT,'tmp-montage.png'));log('  wrote '+out);}

// ------------------------------------------------------------------ one instant: cloud, rain, snow, rivers, night
function frameInto(I,w,P,q,night){const d=I.d,s=w.s,p=w.p,sun=w.sun.at(s.sky,s.t,p).sun;
  for(let i=0;i<P.n;i++){let c=base(P,i);
    if(P.land[i]){const sn=blendL(P,w,null,i,k=>s.snow[k]+s.lice[k]);if(sn>1)c=lerp(c,[245,248,252],Math.min(1,Math.log10(sn)/2.3));}
    else{let si=0,sw=0;for(let k=0;k<4;k++){const g=P.iw[4*i+k]*(1-w.fL[P.ic[4*i+k]]);si+=g*s.ice[P.ic[4*i+k]];sw+=g;}if(sw>0&&si/sw>0.05)c=lerp(c,[235,240,246],Math.min(1,si/sw));}
    const cw=blend(P,s.Cw,i),pr=blend(P,w.tmp.P,i)*DAY,cf=1-Math.exp(-cw/p.cfW);
    if(pr>0.5)c=lerp(c,cRain(Math.min(60,pr)),Math.min(0.9,0.3+pr/12));
    c=lerp(c,[255,255,255],0.55*cf*(pr>0.5?0.5:1));
    if(night){const mu=P.dir[3*i]*sun[0]+P.dir[3*i+1]*sun[1]+P.dir[3*i+2]*sun[2];const lit=mu>0.05?1:(mu<-0.1?0.72:0.72+0.28*(mu+0.1)/0.15);c=[c[0]*lit,c[1]*lit,c[2]*lit];}
    d[3*i]=c[0];d[3*i+1]=c[1];d[3*i+2]=c[2];}
  drawLakes(I,w,P);drawFineRivers(I,w,P,q,3000,2.2);coastOn(I,P);}

// ------------------------------------------------------------------ before / after: the river network
function beforeAfter(w,st){const W=1196,H=598,P=makeProj(w,W,H),m=st.mean;const a=img(W,H),b=img(W,H);
  for(let i=0;i<P.n;i++){const c=base(P,i);put(a,i%W,(i/W)|0,c);put(b,i%W,(i/W)|0,c);}
  drawCoarseRivers(a,w,P,m.Q,2000,2.2);drawLakes(b,w,P);drawFineRivers(b,w,P,fineDischarge(w,m.Q),2000,2.2);coastOn(a,P);coastOn(b,P);
  const fa=path.join(OUT,'tmp-before'),fb=path.join(OUT,'tmp-after');writePPM(a,fa+'.ppm');writePPM(b,fb+'.ppm');
  finishPanel(fa+'.ppm',fa+'.png',w,P,'Before: each model cell (~400 km) to its lowest neighbour',null);finishPanel(fb+'.ppm',fb+'.png',w,P,'After: routed on a 0.25 deg raster (~28 km); the model tree read from it',null);
  const out=path.join(OUT,'rivers-before-after.png');magick(['montage',fa+'.png',fb+'.png','-tile','1x2','-geometry','+2+2','-background','#ffffff',path.join(OUT,'tmp-ba.png')]);
  magick([path.join(OUT,'tmp-ba.png'),'-background','#ffffff','-gravity','North','-splice','0x50','-font',FONTB,'-fill','#101010','-pointsize','30','-annotate','+0+8','Rivers of the turning world (SY), year-mean flow over 2,000 m3/s',out]);
  for(const f of [fa+'.png',fb+'.png',path.join(OUT,'tmp-ba.png')])fs.unlinkSync(f);log('  wrote '+out);}

// ------------------------------------------------------------------ films
function overlayPNG(w,P,file,legend){const n=P.n,buf=Buffer.alloc(4*n);
  const pam=file+'.pam';fs.writeFileSync(pam,Buffer.concat([Buffer.from('P7\nWIDTH '+P.W+'\nHEIGHT '+P.H+'\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n'),buf]));
  const a=[pam,...labelArgs(w,P,20)];
  const lx=14,ly=P.H-92;a.push('-fill','rgba(255,255,255,0.85)','-draw','rectangle '+(lx-8)+','+(ly-30)+' '+(lx+560)+','+(ly+82));
  for(let k=0;k<40;k++){const v=60*(k/39)*(k/39),c=cRain(v);a.push('-fill','rgb('+c.map(Math.round).join(',')+')','-draw','rectangle '+(lx+k*8)+','+ly+' '+(lx+k*8+8)+','+(ly+18));}
  a.push('-font',FONT,'-pointsize','17','-fill','#101010','-annotate','+'+lx+'+'+(ly-6),'rain (mm/day)  0     1     3     8   16  30  60');
  a.push('-fill','#ffffff','-stroke','#888888','-draw','rectangle '+lx+','+(ly+30)+' '+(lx+40)+','+(ly+48),'-stroke','none','-fill','#101010','-annotate','+'+(lx+50)+'+'+(ly+46),'cloud');
  a.push('-stroke','rgb(25,70,190)','-strokewidth','5','-draw','line '+(lx+140)+','+(ly+39)+' '+(lx+190)+','+(ly+39),'-stroke','none','-annotate','+'+(lx+200)+'+'+(ly+46),'river (width by flow)');
  a.push('-fill','rgb(70,130,210)','-draw','rectangle '+(lx+400)+','+(ly+30)+' '+(lx+440)+','+(ly+48),'-fill','#101010','-annotate','+'+(lx+450)+'+'+(ly+46),'lake');
  a.push('-annotate','+'+lx+'+'+(ly+74),'night side shaded; dark streaks: the 800 hPa wind; '+legend);
  a.push(file);magick(a);fs.unlinkSync(pam);}
// the 800 hPa wind as moving streaks: fixed-seed particles carried by the wind (an hour per frame, at display
// speed: 1 m/s moves 0.5 px), each drawing a fading trail; a particle is reborn at its seed point every 72 frames
function makeStreaks(P,n){const pts=[];for(let k=0;k<n;k++){const u=C.uni(5,k,0,0),v=C.uni(5,k,1,0);const lat=Math.asin(2*v-1)*0.97,lon=(2*u-1)*Math.PI;pts.push({lat0:lat,lon0:lon,lat,lon,age:Math.floor(72*C.uni(5,k,2,0))});}
  return {pts,trail:new Float32Array(P.n)};}
function streaksInto(I,w,P,S){const tr=S.trail;for(let i=0;i<tr.length;i++)tr[i]*=0.82;
  for(const q of S.pts){if(++q.age>72){q.age=0;q.lat=q.lat0;q.lon=q.lon0;}const a=C.airAt(w,q.lat,q.lon),ue=a.wind800[0],un=a.wind800[1];
    const k=P.W/(2*Math.PI);   // px per radian of longitude
    const dl=ue*0.5/(k*Math.max(0.2,Math.cos(q.lat))),dp=un*0.5/k;const x0=P.X(q.lon),y0=P.Y(q.lat);q.lon+=dl;q.lat=Math.max(-1.5,Math.min(1.5,q.lat+dp));if(q.lon>Math.PI)q.lon-=2*Math.PI;if(q.lon<-Math.PI)q.lon+=2*Math.PI;
    const x1=P.X(q.lon),y1=P.Y(q.lat);if(Math.abs(x1-x0)>P.W/2)continue;const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)));const sp=Math.hypot(ue,un),b=Math.min(1,0.35+sp/25);
    for(let s=0;s<=n;s++){const x=Math.round(x0+(x1-x0)*s/n),y=Math.round(y0+(y1-y0)*s/n);if(x>=0&&y>=0&&x<P.W&&y<P.H)tr[y*P.W+x]=Math.max(tr[y*P.W+x],b);}}
  for(let i=0;i<tr.length;i++){const t=tr[i];if(t>0.03){const o=3*i;I.d[o]+=(40-I.d[o])*0.7*t;I.d[o+1]+=(40-I.d[o+1])*0.7*t;I.d[o+2]+=(55-I.d[o+2])*0.7*t;}}}
function film(w,P,file,frames,fps,caption,legend,perFrame){return new Promise((resolve,reject)=>{const ov=file+'.overlay.png';overlayPNG(w,P,ov,legend);
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',P.W+'x'+P.H,'-r',String(fps),'-i','-','-i',ov,'-filter_complex','[0:v][1:v]overlay=0:0,'+caption,'-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','medium','-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']});
  ff.on('error',reject);ff.on('close',code=>{fs.unlinkSync(ov);code===0?resolve():reject(new Error('ffmpeg '+code));});
  (async()=>{for(let f=0;f<frames;f++){const I=perFrame(f);if(!ff.stdin.write(Buffer.from(I.d.buffer)))await new Promise(r=>ff.stdin.once('drain',r));}ff.stdin.end();})();});}
const esc=s=>s.replace(/:/g,'\\:').replace(/'/g,"\\'");
function dt(text,x,y,enable){return "drawtext=fontfile=/usr/share/fonts/dejavu-sans-fonts/DejaVuSans-Bold.ttf:fontsize=30:fontcolor=0x101010:borderw=3:bordercolor=white:x="+x+":y="+y+":box=1:boxcolor=white@0.75:boxborderw=6:text='"+text+"'"+(enable?":enable='"+enable+"'":'');}

// ------------------------------------------------------------------ time-longitude: v3 against v4
// Hourly rain (mm/day) along a latitude, interpolated at 480 longitudes, over 28 settled turning days; each longitude's
// mean at each hour of the day is removed (the daily cycle). Wetter than usual for that hour: blue; drier: brown.
function hovRecord(M,w,lats,H){const L=480,cells=lats.map(la=>Array.from({length:L},(_,i)=>M.interpCells(w.G,la*D2R,((i+0.5)/L*360-180)*D2R)));const rows=lats.map(()=>[]);
  for(let h=0;h<H;h++){M.step(w,3600);lats.forEach((la,k)=>{const r=new Float32Array(L);cells[k].forEach((q,i)=>{let s=0;for(let j=0;j<4;j++)s+=q.w[j]*w.tmp.P[q.c[j]];r[i]=s*DAY;});rows[k].push(r);});}
  return rows.map(R=>{const clim=Array.from({length:24},()=>new Float64Array(L)),n=new Int32Array(24);R.forEach((r,h)=>{n[h%24]++;for(let i=0;i<L;i++)clim[h%24][i]+=r[i];});clim.forEach((c,k)=>{for(let i=0;i<L;i++)c[i]/=n[k];});
    return R.map((r,h)=>Float32Array.from(r,(v,i)=>v-clim[h%24][i]));});}
function hovImage(recs,labels,lats,file){const L=480,H=recs[0][0].length,rh=Math.ceil(H/2),gap=16,W=3*L+2*gap,top=112,mid=46,I=img(W,top+recs.length*(rh+mid)+24);I.d.fill(255);
  const col=(a,s)=>{const v=Math.max(-1,Math.min(1,a/s));return v>=0?lerp([255,255,255],[30,70,200],Math.sqrt(v)):lerp([255,255,255],[150,95,40],Math.sqrt(-v));};
  lats.forEach((la,k)=>{const all=[];for(const R of recs.map(r=>r[k]))for(const r of R)for(let i=0;i<L;i+=7)all.push(Math.abs(r[i]));all.sort((a,b)=>a-b);const s=Math.max(0.5,all[Math.floor(0.97*all.length)]);
    recs.forEach((rec,m)=>{const R=rec[k],y0=top+m*(rh+mid);for(let y=0;y<rh;y++){const r1=R[2*y],r2=R[Math.min(H-1,2*y+1)];for(let x=0;x<L;x++)put(I,k*(L+gap)+x,y0+y,col((r1[x]+r2[x])/2,s));}});});
  const ppm=file+'.ppm';writePPM(I,ppm);const a=[ppm,'-font',FONTB,'-pointsize','24','-fill','#101010','-annotate','+10+30','Rain over a settled turning month, the daily cycle removed','-font',FONT,'-pointsize','18','-annotate','+10+58','Time runs down. A band sloping down to the right is rain moving east. Blue: wetter than that place usually is at that hour; brown: drier. One colour scale per latitude.'];
  lats.forEach((la,k)=>{a.push('-annotate','+'+(k*(L+gap)+8)+'+'+(top-8),(la>0?la+' N':la<0?(-la)+' S':'equator')+'  (longitude -180 ... 0 ... 180)');});
  a.push('-font',FONTB);labels.forEach((lb,m)=>a.push('-annotate','+10+'+(top+m*(rh+mid)-(m?16:34)),lb));
  a.push(file);magick(a);fs.unlinkSync(ppm);log('  wrote '+file);}

async function main(){const t0=Date.now();log('settling the held world (HH) and the turning world (SY)...');
  const HH=settle('HH'),SY=settle('SY');
  if(MAPS){for(const [key,X,name] of [['HH',HH,'The held world (HH): the Sun holds the spin, Death the year'],['SY',SY,'The turning world (SY): days and seasons turn']]){const files=panels(key,X.w,X.st);sheet(key,files,name+' - climate v4'+(PARAMS.airT===31?' (air T31)':'')+', settled, seed 1');}}
  if(HOV){const lats=[45,0,-45];log('time-longitude: v3 and v4, 28 settled turning days each...');const w3=C3.createWorld({cells:3000,seed:1});C3.spinUp(w3,'SY',{maxYears:6,minYears:2});
    const r3=hovRecord(C3,w3,lats,28*24),r4=hovRecord(C,C.cloneWorld(SY.w),lats,28*24),recs=[r3,r4],labels=['climate v3 (seeded storms)','climate v4'+(PARAMS.preset?', '+PARAMS.preset:', stage c')+(PARAMS.airT===31?' (air T31)':'')];
    if(args.includes('--hov-stage-c')){const wc=C.createWorld({cells:3000,seed:1,params:PARAMS.airT===31?{airT:31,airDt:900}:{}});C.spinUp(wc,'SY',{maxYears:6,minYears:2});recs.push(hovRecord(C,wc,lats,28*24));labels.push('climate v4, stage c'+(PARAMS.airT===31?' (air T31)':''));}
    hovImage(recs,labels,lats,path.join(OUT,PREFIX+'rain-time-longitude-v3-v4.png'));}
  if(FILMS){const W=1280,H=640;
    if(FILMLIST.includes('month')){const w=SY.w,P=makeProj(w,W,H),N=28*24,S=makeStreaks(P,1800);
      const cap=dt(esc('The turning world: one month, hour by hour'),16,12)+','+dt("day %{eif\\:1+floor(n/24)\\:d} of 28   hour %{eif\\:mod(n\\,24)\\:d\\:2}",16,50);
      log('film: a turning month ('+N+' frames)...');await film(w,P,path.join(OUT,PREFIX+'film-turning-month'+(PARAMS.airT===31?'-T31':'')+'.mp4'),N,24,cap,'24 frames = one day',f=>{C.step(w,3600);const I=img(W,H);frameInto(I,w,P,fineDischarge(w,w.tmp.Qr),true);streaksInto(I,w,P,S);return I;});}
    if(FILMLIST.includes('held')){const w=C.cloneWorld(HH.w),P=makeProj(w,W,H),N=10*24,S=makeStreaks(P,1800);
      const cap=dt(esc('The Sun held: ten days under the standing storm'),16,12)+','+dt("day %{eif\\:1+floor(n/24)\\:d} of 10   hour %{eif\\:mod(n\\,24)\\:d\\:2}",16,50);
      log('film: the held world ('+N+' frames)...');await film(w,P,path.join(OUT,PREFIX+'film-held'+(PARAMS.airT===31?'-T31':'')+'.mp4'),N,24,cap,'24 frames = one day',f=>{C.step(w,3600);const I=img(W,H);frameInto(I,w,P,fineDischarge(w,w.tmp.Qr),true);streaksInto(I,w,P,S);return I;});}
    if(FILMLIST.includes('release')){const w=HH.w,P=makeProj(w,W,H),S=makeStreaks(P,1800);const hold=2*24,N=hold+20*24;
      const tr=C.nextNoon(w.s.t+2);C.run(w,tr-2-w.s.t,3600);   // start two days before a clock noon; the Sun turns at that noon
      const cap=dt(esc('The Sun held: the standing storm'),16,12,'lt(n,'+hold+')')+','+dt("held, hour %{eif\\:n\\:d}",16,50,'lt(n,'+hold+')')+','+
        dt(esc('The Sun turns: the first twenty days'),16,12,'gte(n,'+hold+')')+','+dt("day %{eif\\:floor((n-"+hold+")/24)\\:d}  hour %{eif\\:mod(n-"+hold+"\\,24)\\:d\\:2} after the release",16,50,'gte(n,'+hold+')');
      log('film: the Sun\'s release ('+N+' frames)...');await film(w,P,path.join(OUT,PREFIX+'film-sun-release'+(PARAMS.airT===31?'-T31':'')+'.mp4'),N,21,cap,'21 frames = one day',f=>{if(f===hold)w.s.sky.sunT=tr;C.step(w,3600);const I=img(W,H);frameInto(I,w,P,fineDischarge(w,w.tmp.Qr),true);streaksInto(I,w,P,S);return I;});}}
  log('done in '+((Date.now()-t0)/1000).toFixed(0)+' s; files in '+OUT);}
main().catch(e=>{console.error(e);process.exit(1);});
