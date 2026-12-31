// Pictures of climate v5 (the ten-level air on v3's surface) for the director, reviewed on a phone.
// Usage: node tools/climate-vectors/render5.mjs <outdir> [--states DIR] [--only turning,held,release] [--days 28]
// Needs ImageMagick 7 `magick` and `ffmpeg`. Reads the settled states the spin-up saved (climate5 saves).
// Writes, per settled run (one pass of the model drives both films and the stills):
//   currents-turning.mp4 / currents-held.mp4  sea surface temperature in colour, the surface current as moving streaks
//                                             (particles carried by the current at a stated display speed), land plain
//   cloud-turning.mp4 / cloud-held.mp4        cloud cover from above with rain, night shaded
//   stills-turning.png / stills-held.png      means over the run: temperature, rain, cloud, surface wind, surface current
//   rain-time-longitude.png                   hourly rain at 40 N and the equator over the turning month, daily cycle removed
//   release.mp4                               currents and SST from the held state through the Sun's release, time compressed
// One second of film is one game day unless the caption says otherwise.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {spawn,spawnSync} from 'child_process';import {fileURLToPath} from 'url';
const require=createRequire(import.meta.url);const here=path.dirname(fileURLToPath(import.meta.url));
const C=require(path.join(here,'climate5.js'));const {D2R,R2D,DAY}=C;
const args=process.argv.slice(2),OUT=args[0]||'/tmp/climate5-out',opt=k=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:null;};
const STATES=opt('states')||path.join(here,'tapes','climate5-states6'),PARAMS=JSON.parse(opt('params')||'{}'),ONLY=(opt('only')||'turning,held,release').split(','),DAYS=+(opt('days')||28);
fs.mkdirSync(OUT,{recursive:true});const log=s=>console.log(s);const FONT='DejaVu-Sans',FONTB='DejaVu-Sans-Bold';
const load=k=>{const w=C.createWorld({seed:1,params:PARAMS});C.loadState(w,new Uint8Array(fs.readFileSync(path.join(STATES,k+'.bin'))));return w;};
function magick(a){const r=spawnSync('magick',a,{stdio:['ignore','inherit','inherit']});if(r.status!==0)throw new Error('magick failed');}

// ------------------------------------------------------------------ projection and colours
const W=1280,H=640;
function makeProj(w){const n=W*H,ic=new Int32Array(4*n),iw=new Float32Array(4*n),land=new Uint8Array(n),elev=new Float32Array(n),dir=new Float32Array(3*n);
  for(let y=0;y<H;y++){const lat=(0.5-(y+0.5)/H)*Math.PI;for(let x=0;x<W;x++){const lon=((x+0.5)/W-0.5)*2*Math.PI,i=y*W+x;const q=C.interpCells(w.G,lat,lon);for(let k=0;k<4;k++){ic[4*i+k]=q.c[k];iw[4*i+k]=q.w[k];}
    const v=C.dirv(lat,lon);dir[3*i]=v[0];dir[3*i+1]=v[1];dir[3*i+2]=v[2];const t=w.terr(v[0],v[1],v[2]);land[i]=t.land;elev[i]=t.elev;}}
  const coast=new Uint8Array(n),hs=new Float32Array(n);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,l=land[i];if((x+1<W&&land[i+1]!==l)||(y+1<H&&land[i+W]!==l))coast[i]=1;
    if(l){const e=elev[y*W+Math.min(W-1,x+1)]-elev[y*W+Math.max(0,x-1)],s=elev[Math.min(H-1,y+1)*W+x]-elev[Math.max(0,y-1)*W+x];hs[i]=Math.max(0.8,Math.min(1.12,1+(-e+s)*0.0012));}else hs[i]=1;}
  return {n,ic,iw,land,elev,dir,coast,hs,X:lon=>((lon*R2D+180)%360+360)%360/360*W,Y:lat=>(0.5-lat/Math.PI)*H};}
const blend=(P,f,i)=>{let s=0;for(let k=0;k<4;k++)s+=P.iw[4*i+k]*f[P.ic[4*i+k]];return s;};
function ramp(st){return v=>{if(v<=st[0][0])return st[0][1];for(let k=1;k<st.length;k++)if(v<=st[k][0]){const [a,ca]=st[k-1],[b,cb]=st[k],t=(v-a)/(b-a);return [ca[0]+(cb[0]-ca[0])*t,ca[1]+(cb[1]-ca[1])*t,ca[2]+(cb[2]-ca[2])*t];}return st[st.length-1][1];};}
const cTemp=ramp([[-40,[40,40,140]],[-20,[70,120,210]],[-5,[160,205,240]],[0,[245,245,245]],[10,[250,225,130]],[20,[245,165,70]],[30,[220,80,45]],[45,[130,20,40]]]);
const cSST=ramp([[-2,[60,70,150]],[4,[70,130,210]],[10,[90,190,200]],[16,[150,215,150]],[22,[245,215,110]],[27,[240,140,60]],[32,[190,40,40]],[37,[150,30,110]],[42,[90,20,120]]]);
const cRain=ramp([[0,[255,255,255]],[1,[205,225,245]],[3,[130,180,235]],[8,[50,110,215]],[16,[60,50,190]],[30,[130,40,180]],[60,[200,40,140]]]);
const cWind=ramp([[0,[60,120,200]],[5,[40,150,90]],[10,[220,60,40]]]);
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const LANDC=[214,204,170];
function img(){return {d:new Uint8ClampedArray(3*W*H)};}
function put(I,x,y,c,a){x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return;const o=3*(y*W+x);if(a==null||a>=1){I.d[o]=c[0];I.d[o+1]=c[1];I.d[o+2]=c[2];}else{I.d[o]+=(c[0]-I.d[o])*a;I.d[o+1]+=(c[1]-I.d[o+1])*a;I.d[o+2]+=(c[2]-I.d[o+2])*a;}}
function line(I,x0,y0,x1,y1,c,a){const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let k=0;k<=n;k++)put(I,Math.round(x0+(x1-x0)*k/n),Math.round(y0+(y1-y0)*k/n),c,a);}
const coastOn=(I,P)=>{for(let i=0;i<P.n;i++)if(P.coast[i])put(I,i%W,(i/W)|0,[60,60,70],0.85);};
function writePPM(I,f){fs.writeFileSync(f,Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),Buffer.from(I.d.buffer)]));}
function labels(w,P,a){for(const r of w.regs){if(r.court||r.noLand)continue;const x=Math.round(P.X(r.lon*D2R)),y=Math.max(46,Math.round(P.Y(r.lat*D2R)));
  a.push('-fill','#202020','-draw','circle '+x+','+y+' '+(x+3)+','+y,'-font',FONTB,'-pointsize','16','-stroke','#ffffff','-strokewidth','4','-fill','#202020','-annotate','+'+(x+5)+'+'+(y+5),r.name.replace(/^The /,''),'-stroke','none','-annotate','+'+(x+5)+'+'+(y+5),r.name.replace(/^The /,''));}}

// per-cell east/north components of the surface current and the wind
function cellCurrent(w,out){for(let c=0;c<w.N;c++){const u=C.currentAt(w,c);out[2*c]=u[0];out[2*c+1]=u[1];}}
function cellWind(w,out){const U=w.s.U,G=w.G;for(let c=0;c<w.N;c++){const l=G.lon[c],la=G.lat[c];out[2*c]=U[3*c]*Math.cos(l)-U[3*c+2]*Math.sin(l);out[2*c+1]=-U[3*c]*Math.sin(la)*Math.sin(l)+U[3*c+1]*Math.cos(la)-U[3*c+2]*Math.sin(la)*Math.cos(l);}}

// ------------------------------------------------------------------ frames
// SST and sea ice in colour, land plain; currents as streaks: fixed-seed particles on the sea, moved KPX pixels per
// hour per m/s (about 4,000 times their real speed: a gyre current of 0.2 m/s crosses a sea in a few film seconds)
let KPX=12;   // set per film (see settledRun, releaseRun)
function makeStreaks(P,n){const pts=[];let k=0;while(pts.length<n&&k<20*n){const u=C.uni(9,k,0,0),v=C.uni(9,k,1,0);k++;const x=u*W,y=(0.04+0.92*v)*H,i=(y|0)*W+(x|0);if(P.land[i])continue;pts.push({x0:x,y0:y,x,y,age:Math.floor(96*C.uni(9,k,2,0))});}return {pts,trail:new Float32Array(P.n)};}
function streaksInto(I,w,P,S,uv){const tr=S.trail;for(let i=0;i<tr.length;i++)tr[i]*=0.88;
  for(const q of S.pts){if(++q.age>96){q.age=0;q.x=q.x0;q.y=q.y0;}const i=(q.y|0)*W+(q.x|0);if(P.land[i]){q.age=999;continue;}
    let ue=0,un=0,ice=0;for(let k=0;k<4;k++){const c=P.ic[4*i+k],g=P.iw[4*i+k];ue+=g*uv[2*c];un+=g*uv[2*c+1];ice+=g*Math.min(1,w.s.ice[c]/w.p.h0);}
    if(ice>=0.95){q.age=999;continue;}   // no current streak across sea fully under ice
    const lat=(0.5-q.y/H)*Math.PI,dx=ue*KPX/Math.max(0.25,Math.cos(lat)),dy=-un*KPX,x1=q.x+dx,y1=Math.max(1,Math.min(H-2,q.y+dy));
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy))),b=Math.min(1,0.45+Math.hypot(ue,un)*3);for(let s=0;s<=n;s++){const x=Math.round(q.x+dx*s/n),y=Math.round(q.y+(y1-q.y)*s/n);if(x>=0&&x<W&&y>=0&&y<H)tr[y*W+x]=Math.max(tr[y*W+x],b);}
    q.x=(x1+W)%W;q.y=y1;}
  for(let i=0;i<tr.length;i++){const t=tr[i];if(t>0.04&&!P.land[i]){const o=3*i;I.d[o]+=(20-I.d[o])*0.8*t;I.d[o+1]+=(25-I.d[o+1])*0.8*t;I.d[o+2]+=(40-I.d[o+2])*0.8*t;}}}
function sstFrame(I,w,P){const s=w.s,p=w.p;for(let i=0;i<P.n;i++){let c;if(P.land[i])c=[LANDC[0]*P.hs[i],LANDC[1]*P.hs[i],LANDC[2]*P.hs[i]];else{let t=0,ic=0,ww=0;for(let k=0;k<4;k++){const q=P.ic[4*i+k],g=P.iw[4*i+k]*(1-w.fL[q]);t+=g*s.Tp[q];ic+=g*Math.min(1,s.ice[q]/p.h0);ww+=g;}
      if(ww>0){t/=ww;ic/=ww;}c=cSST(t);if(ic>0.05)c=lerp(c,[238,242,248],Math.min(1,ic));}const o=3*i;I.d[o]=c[0];I.d[o+1]=c[1];I.d[o+2]=c[2];}coastOn(I,P);}
// cloud cover and rain per pixel, smoothed for display: three passes of a separable 21-px box blur (a near-Gaussian of
// about 3 degrees standard deviation), because the air's cloud and rain are on its 5.6-degree grid and show as blocks
const CF=new Float32Array(W*H),PF=new Float32Array(W*H),CF2=new Float32Array(W*H);
function blurInto(CF){const R=10;
  for(let pass=0;pass<3;pass++){for(let y=0;y<H;y++){let s=0;for(let x=-R;x<=R;x++)s+=CF[y*W+((x+W)%W)];for(let x=0;x<W;x++){CF2[y*W+x]=s/(2*R+1);s+=CF[y*W+((x+R+1)%W)]-CF[y*W+((x-R+W)%W)];}}
    for(let x=0;x<W;x++){for(let y=0;y<H;y++){let s=0,n=0;for(let d=-R;d<=R;d++){const yy=y+d;if(yy<0||yy>=H)continue;s+=CF2[yy*W+x];n++;}CF[y*W+x]=s/n;}}}}
function smoothCloud(w,P){for(let i=0;i<P.n;i++){CF[i]=blend(P,w.c5.cloud,i);PF[i]=blend(P,w.tmp.P,i)*DAY;}blurInto(CF);blurInto(PF);}
function cloudFrame(I,w,P){const s=w.s,sk=w.sun.at(s.sky,s.t,w.p),sun=sk.sun;smoothCloud(w,P);for(let i=0;i<P.n;i++){let c=P.land[i]?[120*P.hs[i],112*P.hs[i],90*P.hs[i]]:[35,60,95];
    let sn=0;if(P.land[i]){for(let k=0;k<4;k++)sn+=P.iw[4*i+k]*(s.snow[P.ic[4*i+k]]+s.lice[P.ic[4*i+k]]);if(sn>1)c=lerp(c,[225,230,238],Math.min(1,Math.log10(sn)/2.3));}
    else{let ic=0;for(let k=0;k<4;k++)ic+=P.iw[4*i+k]*Math.min(1,s.ice[P.ic[4*i+k]]/w.p.h0);if(ic>0.05)c=lerp(c,[215,222,232],Math.min(1,ic));}
    const pr=PF[i],cf=CF[i];if(pr>0.5)c=lerp(c,cRain(Math.min(60,pr)),Math.min(0.8,0.25+pr/15));c=lerp(c,[250,250,252],0.9*cf);
    const mu=P.dir[3*i]*sun[0]+P.dir[3*i+1]*sun[1]+P.dir[3*i+2]*sun[2],lit=mu>0.05?1:(mu<-0.1?0.45:0.45+0.55*(mu+0.1)/0.15);const o=3*i;I.d[o]=c[0]*lit;I.d[o+1]=c[1]*lit;I.d[o+2]=c[2]*lit;}coastOn(I,P);}

// ------------------------------------------------------------------ films
const esc=s=>s.replace(/:/g,'\\:').replace(/'/g,"\\'");
const dt=(t,x,y,en)=>"drawtext=fontfile=/usr/share/fonts/dejavu-sans-fonts/DejaVuSans-Bold.ttf:fontsize=28:fontcolor=0x101010:box=1:boxcolor=white@0.8:boxborderw=6:x="+x+":y="+y+":text='"+t+"'"+(en?":enable='"+en+"'":'');
function overlay(w,P,file,legend){const pam=file+'.pam';fs.writeFileSync(pam,Buffer.concat([Buffer.from('P7\nWIDTH '+W+'\nHEIGHT '+H+'\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n'),Buffer.alloc(4*P.n)]));
  const a=[pam];labels(w,P,a);const n=Math.max(2,legend.length);a.push('-fill','rgba(255,255,255,0.85)','-draw','rectangle 6,'+(H-12-22*n)+' '+(W-6)+','+(H-6),'-font',FONT,'-pointsize','17','-fill','#101010');for(let i=0;i<n;i++)a.push('-annotate','+14+'+(H-14-22*(n-1-i)),legend[i]||'');a.push(file);magick(a);fs.unlinkSync(pam);}
function openFilm(w,P,file,fps,cap,legend){const ov=file+'.overlay.png';overlay(w,P,ov,legend);
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',W+'x'+H,'-r',String(fps),'-i','-','-i',ov,'-filter_complex','[0:v][1:v]overlay=0:0,'+cap,'-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','medium','-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']});
  const done=new Promise((res,rej)=>{ff.on('error',rej);ff.on('close',c=>{fs.unlinkSync(ov);c===0?res():rej(new Error('ffmpeg '+c));});});
  return {async frame(I){if(!ff.stdin.write(Buffer.from(I.d.buffer)))await new Promise(r=>ff.stdin.once('drain',r));},end(){ff.stdin.end();return done;}};}

// ------------------------------------------------------------------ stills
function stillsPanel(name,title,legend,fill,P,w,files){const I=img();fill(I);coastOn(I,P);const f=path.join(OUT,'tmp-'+name);writePPM(I,f+'.ppm');const a=[f+'.ppm'];labels(w,P,a);
  a.push('-font',FONTB,'-pointsize','26','-stroke','#ffffff','-strokewidth','5','-fill','#101010','-annotate','+12+8',title,'-stroke','none','-annotate','+12+8',title);if(legend)a.push('-font',FONT,'-pointsize','17','-annotate','+14+'+(H-14),legend);a.push(f+'.png');magick(a);fs.unlinkSync(f+'.ppm');files.push(f+'.png');}
function arrows(I,P,uv,scaleL,col){for(let y=16;y<H;y+=28)for(let x=16;x<W;x+=28){const i=y*W+x;let ue=0,un=0;for(let k=0;k<4;k++){const c=P.ic[4*i+k],g=P.iw[4*i+k];ue+=g*uv[2*c];un+=g*uv[2*c+1];}const sp=Math.hypot(ue,un);if(sp<1e-3)continue;
  const L=Math.min(22,5+sp*scaleL),dx=ue/sp*L,dy=-un/sp*L,c=col(sp);line(I,x-dx/2,y-dy/2,x+dx/2,y+dy/2,c);line(I,x-dx/2+1,y-dy/2,x+dx/2+1,y+dy/2,c);const hx=x+dx/2,hy=y+dy/2,a=Math.atan2(dy,dx);for(const s of [2.6,-2.6])line(I,hx,hy,hx+6*Math.cos(a+s),hy+6*Math.sin(a+s),c);}}
function stills(tag,w,P,M){const files=[],p=w.p,n=M.n;const T=M.T.map(v=>v/n),Pr=M.P.map(v=>v/n),Cl=M.cl.map(v=>v/n),uvW=M.wind.map(v=>v/n),uvC=M.cur.map(v=>v/n);
  stillsPanel(tag+'-temperature',tag+': surface temperature, mean (C)','-40 ... 0 ... 20 ... 45',I=>{for(let i=0;i<P.n;i++){let t=blend(P,T,i);if(P.land[i])t-=P.elev[i]*p.lapse;const c=cTemp(t);put(I,i%W,(i/W)|0,P.land[i]?[c[0]*P.hs[i],c[1]*P.hs[i],c[2]*P.hs[i]]:c);}},P,w,files);
  stillsPanel(tag+'-rain',tag+': rain and snow, mean (mm/day)','white 0, blue 3-8, violet 16-30, pink 60',I=>{for(let i=0;i<P.n;i++){const r=blend(P,Pr,i);put(I,i%W,(i/W)|0,lerp(P.land[i]?LANDC:[170,200,226],cRain(r),Math.min(1,0.15+r/3)));}},P,w,files);
  stillsPanel(tag+'-cloud',tag+': cloud cover, mean','grey clear ... white overcast',I=>{for(let i=0;i<P.n;i++){const cf=blend(P,Cl,i);put(I,i%W,(i/W)|0,lerp(P.land[i]?[150,140,110]:[90,125,165],[255,255,255],cf));}},P,w,files);
  stillsPanel(tag+'-wind',tag+': surface wind (from the air\'s stress), mean','arrows coloured by speed: blue 0, green 5, red 10 m/s',I=>{for(let i=0;i<P.n;i++)put(I,i%W,(i/W)|0,P.land[i]?LANDC:[170,200,226]);arrows(I,P,uvW,2.2,cWind);},P,w,files);
  stillsPanel(tag+'-current',tag+': surface ocean current, mean, on the sea temperature','arrows: blue slow ... red 0.3 m/s and over',I=>{sstFrameMean(I,w,P,T);arrows(I,P,uvC,60,v=>cWind(v*33));},P,w,files);
  const out=path.join(OUT,'stills-'+tag+'.png');magick(['montage',...files,'-tile','2x3','-geometry','+2+2','-background','#ffffff',out]);files.forEach(f=>fs.unlinkSync(f));log('  wrote '+out);}
function sstFrameMean(I,w,P,T){for(let i=0;i<P.n;i++){let c;if(P.land[i])c=[LANDC[0]*P.hs[i],LANDC[1]*P.hs[i],LANDC[2]*P.hs[i]];else{let t=0,ww=0;for(let k=0;k<4;k++){const q=P.ic[4*i+k],g=P.iw[4*i+k]*(1-w.fL[q]);t+=g*T[q];ww+=g;}c=cSST(ww>0?t/ww:0);}put(I,i%W,(i/W)|0,c);}}

// ------------------------------------------------------------------ a settled run: two films, stills, time-longitude
async function settledRun(key,tag){const w=load(key),P=makeProj(w),N=w.N,frames=DAYS*24;KPX=tag==='turning'?150:12;log(tag+': '+frames+' hours from the settled '+key+' state');
  const S1=makeStreaks(P,2600),uv=new Float64Array(2*N),uw=new Float64Array(2*N);
  const capC=dt(esc('Ocean currents, the '+tag+' world'),16,12)+','+dt("day %{eif\\:1+floor(n/24)\\:d}  hour %{eif\\:mod(n\\,24)\\:d\\:2}",16,52);
  const capK=dt(esc('Cloud from above, the '+tag+' world'),16,12)+','+dt("day %{eif\\:1+floor(n/24)\\:d}  hour %{eif\\:mod(n\\,24)\\:d\\:2}",16,52);
  const fa=openFilm(w,P,path.join(OUT,'currents-'+tag+'.mp4'),24,capC,['sea surface temperature: blue -2, teal 10, yellow 22, red 32, purple 37, violet 42 C; sea ice white; land plain','dark streaks: the surface current, drawn '+KPX+' px per hour per m/s (about '+Math.round(KPX*31.3/3.6/10)*10+' x real speed); none over sea fully under ice; 24 frames = one day']);
  const fb=openFilm(w,P,path.join(OUT,'cloud-'+tag+'.mp4'),24,capK,['cloud white, rain blue to violet (mm/day), snow and ice pale; night shaded','the coupled model (ten-level air on v3\'s surface); cloud and rain smoothed for display (about 3 deg); 24 frames = one day']);
  const M={n:0,T:new Float64Array(N),P:new Float64Array(N),cl:new Float64Array(N),wind:new Float64Array(2*N),cur:new Float64Array(2*N)};const hov={n40:[],eq:[]};const L=480;
  const lineCells=lat=>Array.from({length:L},(_,i)=>C.interpCells(w.G,lat*D2R,((i+0.5)/L*360-180)*D2R));const c40=lineCells(40),c0=lineCells(0);
  const row=cells=>Float32Array.from(cells,q=>{let s=0;for(let k=0;k<4;k++)s+=q.w[k]*w.tmp.P[q.c[k]];return s*DAY;});
  for(let f=0;f<frames;f++){C.hour(w);cellCurrent(w,uv);cellWind(w,uw);M.n++;for(let c=0;c<N;c++){M.T[c]+=w.s.Tp[c];M.P[c]+=w.tmp.P[c]*DAY;M.cl[c]+=w.c5.cloud[c];}for(let i=0;i<2*N;i++){M.wind[i]+=uw[i];M.cur[i]+=uv[i];}
    hov.n40.push(row(c40));hov.eq.push(row(c0));
    const I=img();sstFrame(I,w,P);streaksInto(I,w,P,S1,uv);await fa.frame(I);const J=img();cloudFrame(J,w,P);await fb.frame(J);}
  await fa.end();await fb.end();log('  wrote currents-'+tag+'.mp4, cloud-'+tag+'.mp4');stills(tag,w,P,M);return hov;}
function hovImage(hov){const H2=hov.n40.length,L=480,gap=16,top=90,Wd=2*L+gap,I={d:new Uint8ClampedArray(3*Wd*(top+Math.ceil(H2/2)+40))};I.d.fill(255);const Hh=top+Math.ceil(H2/2)+40;
  const anom=rows=>{const clim=Array.from({length:24},()=>new Float64Array(L)),n=new Int32Array(24);rows.forEach((r,h)=>{n[h%24]++;for(let i=0;i<L;i++)clim[h%24][i]+=r[i];});clim.forEach((c,k)=>{for(let i=0;i<L;i++)c[i]/=n[k];});return rows.map((r,h)=>Float32Array.from(r,(v,i)=>v-clim[h%24][i]));};
  [anom(hov.n40),anom(hov.eq)].forEach((R,k)=>{const all=[];for(const r of R)for(let i=0;i<L;i+=7)all.push(Math.abs(r[i]));all.sort((a,b)=>a-b);const s=Math.max(0.5,all[Math.floor(0.97*all.length)]);
    for(let y=0;y<Math.ceil(H2/2);y++){const r1=R[2*y],r2=R[Math.min(H2-1,2*y+1)];for(let x=0;x<L;x++){const v=Math.max(-1,Math.min(1,(r1[x]+r2[x])/2/s)),c=v>=0?lerp([255,255,255],[30,70,200],Math.sqrt(v)):lerp([255,255,255],[150,95,40],Math.sqrt(-v));const o=3*((top+y)*Wd+k*(L+gap)+x);I.d[o]=c[0];I.d[o+1]=c[1];I.d[o+2]=c[2];}}});
  const f=path.join(OUT,'tmp-hov.ppm');fs.writeFileSync(f,Buffer.concat([Buffer.from('P6\n'+Wd+' '+Hh+'\n255\n'),Buffer.from(I.d.buffer)]));
  magick([f,'-font',FONTB,'-pointsize','22','-fill','#101010','-annotate','+10+28','Rain over a settled turning month, climate5, daily cycle removed','-font',FONT,'-pointsize','16','-annotate','+10+52','Time runs down; a band sloping down to the right moves east. Blue wetter than usual for the hour, brown drier. One row = two hours.',
    '-annotate','+8+'+(top-8),'40 N (longitude -180 ... 0 ... 180)','-annotate','+'+(L+gap+8)+'+'+(top-8),'equator',path.join(OUT,'rain-time-longitude.png')]);fs.unlinkSync(f);log('  wrote rain-time-longitude.png');}

// ------------------------------------------------------------------ the release
async function releaseRun(){KPX=60;const w=load('HH'),P=makeProj(w),N=w.N,before=2*24,after=+(opt('after')||40)*24,every=+(opt('every')||3);const tn=C.nextNoon(w.s.t+2);C.step(w,Math.round((tn-2-w.s.t)*24)*3600);
  const S1=makeStreaks(P,2600),uv=new Float64Array(2*N);const total=before+after,fps=8;
  const cap=dt(esc('The Sun released: the seas begin to circle'),16,12)+','+dt("%{eif\\:(n*"+every+"-"+before+")/24\\:d} days after the release, time compressed to "+every+" game hours a frame",16,52);
  const fa=openFilm(w,P,path.join(OUT,'release.mp4'),fps,cap,['sea surface temperature: blue -2, teal 10, yellow 22, red 32, purple 37, violet 42 C; sea ice white','streaks: the surface current, '+KPX+' px per hour per m/s (about '+Math.round(KPX*31.3/3.6/10)*10+' x real speed), none under full ice','the held state, then the spin begins at a clock noon (frame '+(before/every)+'); one second = '+(fps*every/24).toFixed(0)+' game day'+(fps*every/24>1?'s':'')]);
  for(let h=0;h<total;h++){if(h===before)w.s.sky.sunT=tn;C.hour(w);if(h%every!==0)continue;cellCurrent(w,uv);const I=img();sstFrame(I,w,P);streaksInto(I,w,P,S1,uv.map(v=>v*every));await fa.frame(I);}
  await fa.end();log('  wrote release.mp4');}

async function main(){const t0=Date.now();
  if(ONLY.includes('turning')){const hov=await settledRun('SY','turning');hovImage(hov);}
  if(ONLY.includes('held'))await settledRun('HH','held');
  if(ONLY.includes('release'))await releaseRun();
  log('done in '+((Date.now()-t0)/1000).toFixed(0)+' s');}
main().catch(e=>{console.error(e);process.exit(1);});
