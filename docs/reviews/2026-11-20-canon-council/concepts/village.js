// Tarrock village lives: a deterministic prototype of "unbinding a region gives its people their lives back".
// PROTOTYPE FOR A DECISION, NOT CANON. Every number, rule, name and line in this file is a GUESS
// (the G table below); docs/design/npc-system.md, world.md and callings.md win wherever they disagree.
//
// The model, in one breath (see village.test.mjs for the numbers):
//  - Three modes on one village and seed. BOUND: each person walks the same 2-3 anchor round, a pure
//    function of the clock (the held routine). SCHEDULES: canon's current anchor schedules (home, work,
//    gathering place on a fixed time-of-day loop, npc-system.md §Daily life). UNBOUND: lives.
//  - A life is a PLAN, made at the day roll (03:00): bookings first, then the shift, then the free
//    time filled by utility over six needs (food, rest, company, hygiene, duty, leisure), traits,
//    household, ties, the hour and the weather. Within the day, position and needs are pure functions
//    of the plan and the clock, so a person watched and a person unwatched are the same person.
//  - Only LOD-independent causes replan mid-day: a booking, the rain starting or stopping, a mode
//    switch. Near the Fool, people act the plan out (they walk the paths, they stop to chat) and may
//    only fall behind it; the plan absorbs the lag (they hurry). The ledger never sees the Fool.
//  - Appointments (bookings) are person + place + window + priority. The planner gets the person there:
//    they leave work early, eat early, cut a trip short. A higher booking bumps a lower one.
//  - Life arcs run at the day roll and are gated by world flags (Sun, Death, Hierophant, Lovers,
//    Chariot, Emperor, plus a Births toggle). A cast lock keeps quest-named people out of every arc.
//  - Every generated event has a trace in the world and at least one line (EVT); the test checks it.
//
// Time: integer game minutes. One game day = 1440 game minutes = 24 real minutes (world.md §Time).
// Space: metres. People walk at 1.4 m per game minute, i.e. a real 1.4 m/s at the 24-minute day.
(function(root){
'use strict';
const DAY=1440,WEEK=7,YEAR_DAYS=28,BIN=10,NBIN=144;

// ------------------------------------------------------------------ guesses (all of them)
const G={
  walk:1.4,run:2.2,          // m per game minute (= m per real second at 1x)
  buffer:6,punct:8,          // minutes early a person aims to arrive, plus up to punct by diligence
  roadMin:90,                // off-map walk between the road's end and the next village, each way
  roll:180,                  // the day roll (plans are made) at 03:00 for village 0; other villages spread over 00:30-05:30
  dawn:360,dusk:1080,        // an equinox day: the year does not turn while Death is bound
  bellWake:360,bellSleep:1320,kidBell:1230, // Sun bound: people keep the day by bells under a held light
  showerBlock:180,showerP:0.17,showerMin:30,showerMax:150,
  marketDays:[2,5],restWd:6,festivalEvery:14,
  urgent:15,stuckH:4,dayOffP:0.03,
  illP:0.004,illWet:0.006,illTired:0.004,illBed:0.35,illDays:[1,4],
  courtAff:45,courtP:0.12,weddingAff:70,weddingDays:18,weddingP:0.3,
  conceiveP:0.012,gestation:20,tripP:0.035,kinShare:0.35,moveOutP:0.008,visitP:0.10,
  gompA:4e-5,gompB:0.095,    // Gompertz yearly hazard a*e^(b*age); a year is 28 days (GLOSSARY)
  socialPerHour:0.5,quarrelP:0.001,friendAff:45,fallAff:-30,mischiefP:0.3,
  chatR:2.2,chatAff:30,chatMin:3,chatMax:6,lagAbsorb:0.5,
  varietyBins:0.15,foolR:28,cooldown:7*1440,   // an incident (quarrel, mischief) repeats at one place at most once a game week
 habit:2.6,          // the dial between noisy and dead: yesterday-at-this-hour bonus
};
const NEEDS=['food','rest','company','hygiene','duty','leisure'];
const FO=0,RE=1,CO=2,HY=3,DU=4,LE=5;
const BASE=[-5.5,-4.2,-4,-2.2,-3,-3];   // per game hour, awake adult
const DUTYB={baby:0,child:-1.5,adult:-3,elder:-1.2};
const TW=p=>[1.3,1.1,0.6+0.8*p.tr.soc,0.55,0.6+0.8*p.tr.dil,0.6+0.8*p.tr.merry];

// ------------------------------------------------------------------ hashing (counter-based: decisions are pure functions of seed, person, time)
function mix(h){h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return (h^(h>>>16))>>>0;}
function hu(s,a,b,c){let h=mix((s|0)+0x9e3779b9|0);h=mix(h^(a|0));h=mix((h+Math.imul(b|0,0x27d4eb2d))|0);h=mix(h^((c|0)+0x165667b1|0));return h/4294967296;}
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const md=t=>((t%DAY)+DAY)%DAY, dayOf=t=>Math.floor(t/DAY), pday=t=>Math.floor((t-G.roll)/DAY);
const fmtT=t=>{const m=md(Math.floor(t));return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
const WDN=['Moonday','Tideday','Marketday','Wellday','Thornday','Marketday II','Restday']; // placeholder weekday names (guess, not canon)

// ------------------------------------------------------------------ the village template
// key, label, type, x, z, capacity, open, close, indoor, slot spread x, z
const PL=[
 ['square','the square','square',0,0,60,0,DAY,0,7,7],
 ['well','the well','well',7,-8,8,0,DAY,0,2.2,2.2],
 ['bakery','the bakery','bakery',-13,-13,6,360,840,1,2.2,1.5],
 ['smithy','the smithy','smithy',-15,14,6,0,DAY,1,2.2,1.5],
 ['inn','the inn','inn',16,-15,24,420,DAY,1,3.4,2.3],
 ['shrine','the shrine','shrine',-31,-38,30,0,DAY,1,3.4,2.4],
 ['mill','the mill','mill',27,-48,5,0,DAY,1,1.7,1.5],
 ['washing','the washing steps','washing',29,22,8,0,DAY,0,1.3,3.4],
 ['jetty','the jetty','jetty',30.5,50,8,0,DAY,0,1.4,3],
 ['bridge','the bridge','bridge',36,0,10,0,DAY,0,3.4,0.8],
 ['fields','the fields','fields',61,-26,24,0,DAY,0,9,7],
 ['pasture','the pasture','pasture',63,38,10,0,DAY,0,8,7],
 ['road','the road out','road',-84,0,40,0,DAY,0,1.4,1.4],
];
const HOMES=[[-24,-17],[-34,-4],[-37,12],[-25,25],[-6,29],[11,27],[21,12],[-4,-27],[12,-31],[-47,-22],[-51,19],[-15,45],[12,45],[-43,36]];
const ST=[
 [[-84,0],[-52,0],[-27,0],[0,0],[17,0],[26,0],[30,0],[42,0],[49,0]],
 [[26,-46],[26,-24],[26,0],[26,22],[26,48]],
 [[0,0],[0,-20],[-15,-30],[-31,-33]],
 [[0,0],[0,19],[0,37],[-20,39],[-42,32]],
 [[-27,0],[-32,-14],[-47,-15]],
 [[-27,0],[-33,16],[-51,14]],
 [[49,0],[49,-26]],
 [[49,0],[49,38]],
];
const riverX=z=>36+2.5*Math.sin(z/18);
function buildTemplate(){
  const places=PL.map(a=>({key:a[0],label:a[1],type:a[2],x:a[3],z:a[4],cap:a[5],open:a[6],close:a[7],indoor:!!a[8],sx:a[9],sz:a[10]}));
  HOMES.forEach((h,i)=>places.push({key:'home'+i,label:'a house',type:'home',x:h[0],z:h[1],cap:12,open:0,close:DAY,indoor:true,sx:1.9,sz:1.2}));
  const nodes=[],key=new Map(),adj=[];
  const node=(x,z)=>{const k=x+','+z;if(key.has(k))return key.get(k);nodes.push([x,z]);adj.push([]);key.set(k,nodes.length-1);return nodes.length-1;};
  const edge=(a,b)=>{const d=Math.hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1]);adj[a].push([b,d]);adj[b].push([a,d]);};
  for(const s of ST)for(let i=1;i<s.length;i++)edge(node(s[i-1][0],s[i-1][1]),node(s[i][0],s[i][1]));
  const nStreet=nodes.length;
  const side=x=>x<31?0:x>41?1:2, ok=(a,b)=>{const s=side(a),u=side(b);return s===u||s===2||u===2;};
  const placeNode=places.map(P=>{nodes.push([P.x,P.z]);adj.push([]);return nodes.length-1;});
  places.forEach((P,i)=>{const c=[];for(let n=0;n<nStreet;n++)if(ok(P.x,nodes[n][0]))c.push([Math.hypot(P.x-nodes[n][0],P.z-nodes[n][1]),n]);
    c.sort((a,b)=>a[0]-b[0]);edge(placeNode[i],c[0][1]);if(c[1]&&c[1][0]<c[0][0]*1.8+6)edge(placeNode[i],c[1][1]);});
  for(let i=0;i<places.length;i++)for(let j=i+1;j<places.length;j++){const A=places[i],B=places[j];
    if(!ok(A.x,B.x)||A.type==='bridge'||B.type==='bridge'||A.type==='fields'||B.type==='fields')continue;if(Math.hypot(A.x-B.x,A.z-B.z)<20)edge(placeNode[i],placeNode[j]);}
  const N=nodes.length,nP=places.length,dist=[],next=[];
  for(let b=0;b<nP;b++){const d=new Float64Array(N).fill(Infinity),nx=new Int32Array(N).fill(-1),done=new Uint8Array(N);const s=placeNode[b];d[s]=0;nx[s]=s;
    for(;;){let u=-1,best=Infinity;for(let i=0;i<N;i++)if(!done[i]&&d[i]<best){best=d[i];u=i;}if(u<0)break;done[u]=1;for(const e of adj[u])if(d[u]+e[1]<d[e[0]]){d[e[0]]=d[u]+e[1];nx[e[0]]=u;}}
    dist.push(d);next.push(nx);}
  const pdist=new Float64Array(nP*nP);for(let a=0;a<nP;a++)for(let b=0;b<nP;b++)pdist[a*nP+b]=dist[b][placeNode[a]];
  const isPlace=new Uint8Array(N);placeNode.forEach(n=>isPlace[n]=1);
  const byType={};places.forEach((P,i)=>(byType[P.type]=byType[P.type]||[]).push(i));
  return {places,nodes,adj,placeNode,dist,next,pdist,nP,nStreet,isPlace,byType};
}
const TPL=buildTemplate();

// ------------------------------------------------------------------ jobs and activities
// shift start/end in minutes of the day; rest = weekdays off (null: a weekday chosen per person)
const JOBS={
  baker:{pl:'bakery',s:240,e:720,rest:[G.restWd],jit:20,verb:'at the ovens'},
  bakehand:{pl:'bakery',s:300,e:720,rest:[0],jit:20,verb:'at the ovens'},
  smith:{pl:'smithy',s:420,e:960,rest:[G.restWd],jit:30,verb:'at the forge',dirty:1},
  miller:{pl:'mill',s:420,e:900,rest:[G.restWd],jit:30,verb:'at the mill'},
  farmhand:{pl:'fields',s:360,e:840,rest:null,jit:30,verb:'in the fields',dirty:1},
  fisher:{pl:'jetty',s:300,e:660,rest:[G.restWd],jit:25,rainStops:1,verb:'on the river'},
  innkeeper:{pl:'inn',s:540,e:1380,rest:[1],jit:15,verb:'behind the bar',meals:2},
  server:{pl:'inn',s:960,e:1410,rest:[3],jit:20,verb:'serving'},
  carter:{pl:'road',s:420,e:840,rest:[G.restWd],jit:30,verb:'on the road',offmap:330},
  washer:{pl:'washing',s:480,e:840,rest:[G.restWd],jit:30,rainStops:1,verb:'at the washing steps'},
  herder:{pl:'pasture',s:420,e:900,rest:[0],jit:30,verb:'with the flock',dirty:1},
};
const A=(r,o)=>Object.assign({r},o||{});const _=null;
const ACT={
  sleep:A([-1.2,13,0,-0.8,0,0],{lab:'asleep',home:1}),
  nap:A([-3,16,_,_,0,2],{lab:'napping',home:1}),
  eat_home:A([110,_,8,_,_,4],{lab:'eating at home',meal:1,home:1}),
  eat_inn:A([100,_,20,_,_,18],{lab:'eating at the inn',meal:1}),
  lunch:A([130,6,_,_,0,_],{lab:'a bite at work',meal:1}),
  buy_bread:A([_,_,12,_,30,_],{lab:'buying bread'}),
  market:A([_,_,20,_,25,15],{lab:'at the market',intr:1}),
  festival:A([20,_,40,_,_,45],{lab:'at the festival',intr:1}),
  work:A([-6.5,-5.5,4,-2.8,28,-1],{lab:'working'}),
  fetch_water:A([_,_,14,_,35,_],{lab:'fetching water'}),
  tidy:A([_,_,_,5,30,_],{lab:'keeping house',home:1}),
  help:A([_,_,10,_,25,10],{lab:'helping out'}),
  wash:A([_,_,12,110,_,_],{lab:'washing',intr:1}),
  wash_home:A([_,_,_,80,_,_],{lab:'washing at the basin',home:1}),
  inn_eve:A([-3,-3,30,_,_,30],{lab:'at the inn'}),
  chat:A([_,_,26,_,_,10],{lab:'passing the time',intr:1}),
  stroll:A([_,-2,6,_,_,24],{lab:'taking the air',intr:1}),
  shrine:A([_,4,6,_,_,12],{lab:'at the shrine'}),
  fishing:A([_,_,_,_,_,26],{lab:'fishing for fun',intr:1}),
  play:A([-7,-6,28,-5,_,40],{lab:'playing',intr:1}),
  sit_home:A([_,5,_,_,_,10],{lab:'resting at home',home:1}),
  shelter:A([_,3,8,_,_,_],{lab:'sheltering from the rain'}),
  appt:A([_,_,8,_,_,2],{lab:'keeping an appointment'}),
  wait:A([_,_,_,_,_,_],{lab:'waiting'}),
  wake:A([0,0,0,0,0,0],{lab:'waking'}),
  sick:A([-3,5,-1,_,0,-2],{lab:'ill in bed',home:1}),
  walk:A([_,_,_,-2.4,_,_],{lab:'walking'}),
  away:A([-4,-2,10,-2,0,8],{lab:'in the next village'}),
  baby:A([0,0,0,0,0,0],{lab:'a baby, minded at home',home:1}),
  held:A([0,0,0,0,0,0],{lab:'held in the round'}),
  sched:A([0,0,0,0,0,0],{lab:'on schedule'}),
};
const AKEYS=Object.keys(ACT),AIDX={};AKEYS.forEach((k,i)=>AIDX[k]=i);
const APPT_R={wedding:[20,_,40,_,_,40],funeral:[_,_,20,_,_,-6],court:[_,_,40,_,_,35],visit:[_,_,38,_,_,14],host:[_,_,34,_,_,12],quest:[_,_,8,_,_,2]};

// ------------------------------------------------------------------ the event vocabulary: every generated event has a trace and lines
// pub: in the village diary; drama: counts as a dramatic beat; trace: what the world shows; lines: what the people say
const EVT={
  woke:{trace:'a stretch and a blink where they stood (wake shimmer)',lines:['Was I asleep? Felt like a long time.','Strange. My feet remember the way.','I\'m starving. When did I last eat?','Same step, same step... no. A new step.','Oh! The light\'s moved.','Where was I going? Anywhere, I suppose.','My back. My poor back.'],text:a=>`${a.n} woke from the round.`},
  ill:{pub:0,trace:'a basin by the door; they keep close to home',lines:['This cough won\'t shift.','Bit under the weather, that\'s all.'],text:a=>`${a.n} took ill.`},
  ill_bed:{pub:1,drama:1,trace:'a basin by the door, curtains drawn; they stay in bed',lines:['Can\'t lift my head today.'],other:['{n} is laid up. I\'ll take round some broth.'],text:a=>`${a.n} took to bed with a fever.`},
  recover:{pub:0,trace:'the basin gone from the door; they are out again',lines:['Up and about again. Don\'t fuss.'],text:a=>`${a.n} is up and about again.`},
  court:{pub:1,drama:1,trace:'a ribbon worn by both; evening walks together',lines:['Walking out with {o}, if you must know.'],other:['{n} and {o}? About time.'],text:a=>`${a.n} began walking out with ${a.o}.`},
  date:{pub:0,trace:'two figures together at the meeting place, a lantern lit',lines:['Meeting {o} at {pl}. Do I look all right?'],text:a=>`${a.n} walked out with ${a.o} at ${a.pl}.`},
  stood_up:{pub:0,trace:'a wilted posy left at the meeting place',lines:['Waited at {pl}. {o} never came.'],text:a=>`${a.n} waited at ${a.pl}; ${a.o} never came.`},
  breakup:{pub:1,drama:1,trace:'the ribbons gone; they keep apart',lines:['{o} and I are done walking out.'],text:a=>`${a.n} and ${a.o} stopped walking out.`},
  engaged:{pub:1,trace:'a sprig of green over both doors',lines:['{o} asked. I said yes, before the question ended.'],text:a=>`${a.n} and ${a.o} are to be married.`},
  wedding:{pub:1,drama:1,trace:'a garland on the door for a week; a crowd at the shrine',lines:['Married! Still can\'t believe it.'],other:['Lovely wedding. Cried like a gutter.'],text:a=>`${a.n} and ${a.o} were married at the shrine.`},
  wedding_off:{pub:1,drama:1,trace:'the garland never hung; a wilted posy at the shrine',lines:['The wedding\'s put off. Leave it there.'],text:a=>`The wedding of ${a.n} and ${a.o} was put off.`},
  no_priest:{pub:0,trace:'a sprig of green that never turns to a garland',lines:['We\'d marry tomorrow, if anyone could marry us.'],text:a=>`${a.n} and ${a.o} would marry, but nobody can marry them.`},
  moved:{pub:1,drama:1,trace:'a handcart of belongings at the new door for a day; the old house shuttered if empty',lines:['New house. The door sticks. I love it.'],text:a=>`${a.n} moved into ${a.pl}.`},
  trip_out:{pub:1,trace:'a bundle on a stick; a lantern lit at the waymark while they are away',lines:['Off to my {kin}\'s in the next village.'],other:['{n}\'s gone to see family. Back soon.'],text:a=>`${a.n} set off to see their ${a.kin} in the next village.`},
  trip_back:{pub:0,trace:'the waymark lantern out; a gift on the doorstep',lines:['Back from the next village. Same old road.'],text:a=>`${a.n} came back from the next village.`},
  trip_cut:{pub:1,trace:'back early on the road, walking quick',lines:['Came back early. I was wanted.'],text:a=>`${a.n} came back early from the next village for ${a.why}.`},
  cart_out:{pub:0,trace:'the cart gone from the square',lines:['Road\'s long. The horse is patient.'],text:a=>`${a.n} took the cart to the next village.`},
  cart_back:{pub:0,trace:'the cart back by the square, unloading',lines:['Back with the cart. Mind your toes.'],text:a=>`${a.n} came back with the cart.`},
  no_cart:{pub:0,trace:'the cart idle by the square',lines:['Nowhere to take the cart. The road just stops.'],text:a=>`${a.n} has nowhere to take the cart.`},
  nobread:{pub:1,trace:'the bakery shutters closed, an empty basket on the sill',lines:['Bread\'s late. The oven\'s cold.'],text:a=>`No bread today: ${a.n} is not at the ovens.`},
  rain_noshift:{pub:0,trace:'work left under cover at the post (boats tied up, baskets in)',lines:['No {work} in this rain.'],text:a=>`${a.n}: no work in this rain.`},
  birth:{pub:1,drama:1,trace:'a cradle on the porch for a week; a new small figure at home',lines:['Not slept in days. Wouldn\'t change it.'],other:['A new baby at the {h} house!'],text:a=>`A baby, ${a.o}, was born to ${a.n}.`},
  death:{pub:1,drama:1,trace:'a wreath on the door; a new stone in the shrine yard',lines:[],other:['{n} is gone. The house is very quiet.'],text:a=>`${a.n} died in the night, aged ${a.age}.`},
  funeral:{pub:1,trace:'mourners at the shrine; flowers on the stone',lines:['We laid {o} to rest today.'],text:a=>`${a.o} was laid to rest; ${a.k} came.`},
  aged:{pub:0,trace:'taller, and dressed for work (or slower, and dressed for sitting)',lines:['Old enough for proper work now.','My knees have retired, even if I haven\'t.'],text:a=>`${a.n} is ${a.what} now.`},
  quarrel:{pub:0,trace:'a broken cup at the place; the two avoid each other for days',lines:['Not speaking to {o}. Don\'t ask.'],text:a=>`${a.n} had words with ${a.o} at ${a.pl}.`},
  fallout:{pub:1,drama:1,trace:'they cross the street to avoid each other',lines:['{o}? We don\'t talk about {o}.'],text:a=>`${a.n} and ${a.o} have fallen out.`},
  friends:{pub:1,trace:'they seek each other out: visits, a shared bench',lines:['{o} and I are thick as thieves these days.'],text:a=>`${a.n} and ${a.o} have become fast friends.`},
  mischief:{pub:1,trace:'an upset basket at the place for a day',lines:['Wasn\'t me. Whatever it was.'],other:['Someone {what}. I have my suspicions.'],text:a=>`Someone ${a.what}. (${a.n}, as it happens.)`},
  market:{pub:1,trace:'stalls and awnings in the square until afternoon',lines:['Market\'s in. Mind your purse.'],text:()=>`Market day: stalls up in the square.`},
  festival:{pub:1,trace:'bunting and lanterns over the square in the evening',lines:['Music tonight! Wear your good shoes.'],text:()=>`A festival in the square tonight.`},
  appt_ok:{pub:1,trace:'they stand at the booked place for the window',lines:['Wanted at {pl}. Mustn\'t be late.'],text:a=>`${a.n} kept an appointment at ${a.pl} (${a.lab}).`},
  appt_late:{pub:1,trace:'they arrive at the booked place, out of breath',lines:['Sorry, sorry. Came as quick as I could.'],text:a=>`${a.n} was ${a.m} min late to ${a.pl} (${a.lab}).`},
  appt_miss:{pub:1,trace:'the booked place empty of them',lines:['I couldn\'t come. {why}.'],text:a=>`${a.n} missed an appointment at ${a.pl}: ${a.why}.`},
  left_early:{pub:0,trace:'their post left early, a note on the door',lines:['Leaving early: I\'m wanted at {pl}.'],text:a=>`${a.n} left work early for ${a.pl}.`},
};

// ------------------------------------------------------------------ people
const FIRST={f:['Agnes','Dorcas','Fenna','Hester','Jessamy','Lettice','Mabel','Prudence','Tamsin','Wenna','Bess','Dilys','Ebba','Gwen','Isolde','Kerra','Lark','Merryn','Nell','Rosamund','Una','Ada','Cress','Elowen','Ginny','Maud','Orla','Sybil','Thea','Wren'],
  m:['Bram','Cuthbert','Edwin','Giles','Ivo','Kit','Ned','Osric','Rowan','Silas','Ulric','Alder','Corin','Fitch','Hob','Jory','Orrin','Pell','Sim','Tobias','Wat','Yestin','Barnaby','Dunstan','Fennick','Hal','Lew','Piers','Rafe','Tam']};
const SURN=['Ashby','Brook','Coombe','Dyer','Fenn','Hale','Marsh','Penn','Reeve','Thorne','Wick','Yarrow','Aldous','Blythe','Crane','Dunn'];
// households: [age, sex, job]; job 'keep' keeps house; null for children and elders
const HH_TPL=[
 [[45,'m','baker'],[42,'f','washer'],[12,'f',null],[8,'m',null]],
 [[50,'m','smith'],[48,'f','keep'],[17,'m','smith'],[74,'f',null],[13,'m',null],[21,'m','server']],
 [[55,'m','miller'],[52,'f','server'],[22,'f','farmhand'],[19,'m','farmhand']],
 [[38,'f','fisher'],[35,'m','fisher'],[12,'m',null],[9,'f',null],[5,'m',null],[3,'f',null]],
 [[29,'m','fisher'],[68,'f',null],[31,'f','washer']],
 [[47,'m','innkeeper'],[44,'f','keep'],[14,'f',null],[80,'m',null],[6,'m',null]],
 [[40,'m','farmhand'],[38,'f','farmhand'],[11,'m',null],[7,'f',null],[69,'m',null]],
 [[26,'f','farmhand']],
 [[33,'m','herder'],[31,'f','keep'],[5,'f',null],[3,'m',null],[72,'f',null]],
 [[36,'f','carter'],[37,'m','keep'],[10,'m',null],[71,'m',null],[6,'f',null]],
 [[77,'m',null],[75,'f',null],[16,'f','herder']],
 [[19,'f','bakehand'],[24,'m','farmhand']],
];
const roleOf=a=>a<2?'baby':a<15?'child':a<65?'adult':'elder';
const KIN=['sister','brother','cousin','aunt','old friend','daughter','son'];

function makeVillage(w,v){
  const side=Math.ceil(Math.sqrt(w.nV)),ox=(v%side)*260,oz=Math.floor(v/side)*260;
  const V={id:v,ox,oz,places:[],homes:[],byType:{},jobs:{},bread:null,inn:[],market:false,festival:false,rollT:30+((v*61+150)%300),   // day rolls spread over the night, 00:30-05:30 (village 0 at 03:00)
    people:[],hh:[]};w._mkV=V;
  TPL.places.forEach((tp,i)=>{const P=Object.assign({},tp,{id:w.P.length,v,tpl:i,x:tp.x+ox,z:tp.z+oz,hh:-1});w.P.push(P);V.places.push(P.id);(V.byType[P.type]=V.byType[P.type]||[]).push(P.id);});
  V.homes=V.byType.home.slice();
  const R=rng(w.seed*7919+v*104729+13);
  const sur=SURN.slice().sort(()=>R()-0.5);
  HH_TPL.forEach((mem,hi)=>{
    const H={id:w.H.length,v,home:V.homes[hi],name:sur[hi%SURN.length],members:[],purse:15,runs:0,runBy:[]};
    w.H.push(H);V.hh.push(H.id);w.P[H.home].hh=H.id;w.P[H.home].label='the '+H.name+' house';
    mem.forEach(([age,sex,job])=>{
      const p=newPerson(w,v,H.id,age,sex,job,R);
    });
  });
  // family ties and starting affinities
  const vp=V.people.map(i=>w.people[i]);
  for(const p of vp)for(const q of vp){if(p.id>=q.id)continue;let a;
    if(p.hh===q.hh){const both=p.role==='adult'&&q.role==='adult'&&Math.abs(p.age-q.age)<12&&p.sex!==q.sex&&p.spouse<0;a=both?70:50;
      if(both&&q.spouse<0&&p.spouse<0&&(w.H[p.hh].members.indexOf(p.id)===0)&&w.H[p.hh].members.indexOf(q.id)===1){p.spouse=q.id;q.spouse=p.id;a=72;}}
    else a=Math.round((R()-0.45)*30);
    if(a!==0){p.aff[q.id]=a;q.aff[p.id]=a;}}
  // a courting couple and an expected baby already in the village's history (guesses, so arcs show inside a week)
  const fh=vp.find(p=>p.job==='farmhand'&&p.age===26),fi=vp.find(p=>p.job==='fisher'&&p.age===29);
  if(fh&&fi){fh.court=fi.id;fi.court=fh.id;fh.courtDays=fi.courtDays=6;fh.aff[fi.id]=fi.aff[fh.id]=66;}
  const mum=vp.find(p=>p.job==='farmhand'&&p.age===38&&p.sex==='f');if(mum)mum.expecting=4;
  // the cast lock: four people a quest names (guess: the baker, the innkeeper, the fisher's mother, the bakehand)
  if(v===0)for(const p of vp)if((p.job==='baker')||(p.job==='innkeeper')||(p.age===68)||(p.job==='bakehand'))p.locked=true;
  for(const p of vp)if(p.job&&JOBS[p.job])(V.jobs[p.job]=V.jobs[p.job]||[]).push(p.id);
  return V;
}
function newPerson(w,v,hh,age,sex,job,R){
  const V=w.V[v]||w._mkV,H=w.H[hh];const id=w.people.length;
  const r=R||(()=>hu(w.seed,id,7,99));
  const used=new Set(w.people.filter(q=>q.v===v).map(q=>q.first));
  let first=FIRST[sex][Math.floor(r()*FIRST[sex].length)];for(let k=0;k<40&&used.has(first);k++)first=FIRST[sex][Math.floor(r()*FIRST[sex].length)];
  const tr={soc:r(),dil:r(),pious:r(),home:r(),hardy:r(),merry:r()};
  const role=roleOf(age);
  const favs=['inn','jetty','shrine','bridge','square','well'];
  const p={id,v,hh,first,name:first+' '+H.name,age,sex,job:job||null,role,tr,alive:true,locked:false,
    spouse:-1,court:-1,courtDays:0,expecting:-1,ill:null,kin:(role!=='child'&&role!=='baby'&&r()<G.kinShare)?KIN[Math.floor(r()*(role==='elder'?7:5))]:null,
    fav:role==='child'?'square':favs[Math.floor(r()*favs.length)],gather:null,innNights:(r()<0.45+0.4*tr.merry)?(1<<Math.floor(r()*7))|(1<<Math.floor(r()*7)):0,
    restWd:Math.floor(r()*6),dayShift:r()<0.5,wake:330+Math.floor(r()*70),bed:role==='child'?1170+Math.floor(r()*60):role==='elder'?1230+Math.floor(r()*40):1290+Math.floor(r()*80),
    aff:{},cold:{},diary:[],n:[55+r()*20,70+r()*20,55+r()*25,55+r()*25,60+r()*25,50+r()*25],plan:[],planV:0,bk:[],lag:null,fine:false,chatT:-1e9,
    marriedT:-1,movedT:-1,wetDay:-1,born:w.t};
  if(p.role==='child'&&p.age<6)p.fav='home';
  if(job==='baker'||job==='bakehand'||job==='fisher'){p.bed=1200+Math.floor(r()*40);p.wake=150+Math.floor(r()*40);}
  p.gather=p.role==='child'?'square':p.role==='elder'?(tr.pious>0.5?'shrine':'well'):(p.fav==='inn'||tr.merry>0.5?'inn':'square');
  w.people.push(p);H.members.push(id);(w.V[v]?w.V[v]:w._mkV).people.push(id);
  return p;
}

// ------------------------------------------------------------------ world
function createWorld(o){
  o=Object.assign({seed:1,villages:1,mode:'unbound',start:G.roll,foolR:G.foolR,logs:true,flags:{},absorb:true},o||{});
  const w={seed:o.seed|0,t:o.start,mode:o.mode,flags:Object.assign({sun:1,death:0,hierophant:1,lovers:1,chariot:1,emperor:1},o.flags),
    rain:'auto',cool:{},fool:{x:0,z:4,r:o.foolR,v:0},absorb:o.absorb,nV:o.villages,P:[],V:[],H:[],people:[],B:[],evq:new Map(),ledger:[],traces:[],seq:0,
    logs:o.logs,dayLog:new Map(),dayStats:new Map(),occ:new Map(),bound:null,modeT:o.start,prevMode:null,stat:{replans:0,chats:0,rolls:0,planMs:0},T:TPL};
  if(w.flags.births==null)w.flags.births=w.flags.death?1:0; // council consensus: no births, ageing or deaths while Death is bound
  for(let v=0;v<w.nV;v++){const V=makeVillage(w,v);w.V.push(V);}
  delete w._mkV;
  for(const p of w.people)p.bl=makeLoop(w,p);
  w.lastRain=rainAt(w,w.t);
  if(w.mode==='unbound'||w.mode==='schedules'){for(const V of w.V)villageRoll(w,V,w.t,true);}
  return w;
}

// ------------------------------------------------------------------ weather (a pure function of seed and time, plus the viewer's override)
function showerIn(w,b){const h=hu(w.seed,b,0,401);if(h>=G.showerP)return null;const s=b*G.showerBlock+Math.floor(hu(w.seed,b,1,402)*G.showerBlock);return [s,s+G.showerMin+Math.floor(hu(w.seed,b,2,403)*(G.showerMax-G.showerMin))];}
function rainAt(w,t){if(w.rain==='on')return true;if(w.rain==='off')return false;const b=Math.floor(t/G.showerBlock);for(let k=b-1;k<=b;k++){const s=showerIn(w,k);if(s&&t>=s[0]&&t<s[1])return true;}return false;}
function daylight(w,t){if(!w.flags.sun)return 0.8;const m=md(t);if(m<G.dawn-40||m>G.dusk+40)return 0;if(m<G.dawn+40)return (m-(G.dawn-40))/80;if(m>G.dusk-40)return 1-(m-(G.dusk-40))/80;return 1;}

// ------------------------------------------------------------------ space: slots, paths, positions
function slot(w,p,pl){const P=w.P[pl];const a=hu(w.seed,p.id,P.tpl,3)*Math.PI*2,r=Math.sqrt(hu(w.seed,p.id,P.tpl,4));
  if(P.type==='bridge')return [P.x+(hu(w.seed,p.id,1,5)-0.5)*2*P.sx,P.z+(hu(w.seed,p.id,2,5)-0.5)*2*P.sz];
  return [P.x+Math.cos(a)*r*P.sx,P.z+Math.sin(a)*r*P.sz];}
function nearestNode(V,x,z){let b=-1,bd=Infinity;const T=TPL;for(let n=0;n<T.nStreet;n++){const d=(T.nodes[n][0]+V.ox-x)**2+(T.nodes[n][1]+V.oz-z)**2;if(d<bd){bd=d;b=n;}}return b;}
function walkPts(w,p,a,b,fx,fz){
  const V=w.V[p.v],T=TPL,tb=w.P[b].tpl,goal=T.placeNode[tb],pts=[];let n;
  if(a>=0){pts.push(slot(w,p,a));n=T.placeNode[w.P[a].tpl];if(a===b){pts.push(slot(w,p,b));return pts;}}
  else{pts.push([fx,fz]);n=nearestNode(V,fx,fz);pts.push([T.nodes[n][0]+V.ox,T.nodes[n][1]+V.oz]);}
  let g=0;while(n!==goal&&g++<200){n=T.next[tb][n];if(n!==goal)pts.push([T.nodes[n][0]+V.ox,T.nodes[n][1]+V.oz]);}
  pts.push(slot(w,p,b));return pts;}
function polyLen(pts){let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return L;}
function along(pts,f){const L=polyLen(pts);let d=f*L;for(let i=1;i<pts.length;i++){const s=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(d<=s||i===pts.length-1){const u=s>0?clamp(d/s,0,1):1;return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*u,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u,Math.atan2(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])];}d-=s;}const l=pts[pts.length-1];return [l[0],l[1],0];}
function segPts(w,p,s){if(!s._pts)Object.defineProperty(s,'_pts',{value:walkPts(w,p,s.a,s.pl,s.fx,s.fz),enumerable:false,writable:true});return s._pts;}
const trav=(w,a,b)=>a===b?0:Math.ceil((w.T.pdist[w.P[a].tpl*w.T.nP+w.P[b].tpl]+3)/G.walk);
function segIdx(plan,t){let lo=0,hi=plan.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(plan[m].t0<=t){r=m;lo=m+1;}else hi=m-1;}return r;}
function segAt(p,t){const i=segIdx(p.plan,t);return i<0?null:p.plan[i];}
function planPos(w,p,t){const L=p.lag;p.lag=null;const q=posAt(w,p,t);p.lag=L;return q;}
function lagAt(p,t){const L=p.lag;if(!L)return 0;if(t<L.t0)return 0;if(t<L.t1)return t-L.t0;const v=(L.t1-L.t0)-G.lagAbsorb*(t-L.t1);return v>0?v:0;}
// where a person is at time t (fractional minutes allowed): {x,z,h(eading),pl(-1 walking),k,off,inside}
function posAt(w,p,t){
  if(!p.alive)return null;
  if(w.mode==='bound')return boundPos(w,p,t);
  const te=t-lagAt(p,t),s=segAt(p,te)||p.plan[0];if(!s){const h=w.H[p.hh].home,q=slot(w,p,h);return {x:q[0],z:q[1],h:0,pl:h,k:'sit_home',inside:true};}
  if(s.k==='walk'){const pts=segPts(w,p,s),f=clamp((te-s.t0)/Math.max(1e-9,s.t1-s.t0),0,1),q=along(pts,f);return {x:q[0],z:q[1],h:q[2],pl:-1,k:'walk',s};}
  const q=slot(w,p,s.pl),P=w.P[s.pl];return {x:q[0],z:q[1],h:0,pl:s.pl,k:s.k,s,off:s.k==='away',inside:P.indoor};}

// ------------------------------------------------------------------ BOUND: the held round (a pure function of the clock)
const PERIODS=[60,72,80,90,96,120,144,160,180,240,288,360,480,720,1440];
function makeLoop(w,p){
  const H=w.H[p.hh],V=w.V[p.v],an=[H.home],pick=t=>V.byType[t][0];
  if(p.role==='baby'){return {an,segs:[{k:'d',pl:H.home,dur:60}],P:60,ph:0,ret:null};}
  if(p.role==='adult'&&p.job&&JOBS[p.job]){an.push(pick(JOBS[p.job].pl==='road'?'square':JOBS[p.job].pl));}
  an.push(pick(p.gather==='inn'?'inn':p.gather));
  if(an[an.length-1]===an[an.length-2])an.pop();
  let walkT=0;const legs=[];for(let i=0;i<an.length;i++){const a=an[i],b=an[(i+1)%an.length];if(a===b){legs.push(null);continue;}const pts=walkPts(w,p,a,b);const d=Math.ceil(polyLen(pts)/G.walk);legs.push({pts,dur:d});walkT+=d;}
  let P=PERIODS.find(x=>x>=walkT+an.length*12)||1440;
  const fr=an.map((x,i)=>0.6+hu(w.seed,p.id,i,51));const fs=fr.reduce((a,b)=>a+b,0);const free=P-walkT;const segs=[];let used=0;
  an.forEach((pl,i)=>{const d=i===an.length-1?free-used:Math.max(4,Math.floor(free*fr[i]/fs));used+=d;segs.push({k:'d',pl,dur:d});if(legs[i])segs.push({k:'w',pts:legs[i].pts,dur:legs[i].dur,pl:an[(i+1)%an.length]});});
  return {an,segs,P,ph:Math.floor(hu(w.seed,p.id,0,52)*P),ret:null};}
function boundState(w,p,t){const L=p.bl;
  if(L.ret&&t<L.ret.t1){const f=clamp((t-L.ret.t0)/Math.max(1e-9,L.ret.t1-L.ret.t0),0,1);return {walk:true,pts:L.ret.pts,f,pl:L.an[0],t1:L.ret.t1};}
  let ph=((t-L.ph)%L.P+L.P)%L.P;for(const s of L.segs){if(ph<s.dur){if(s.k==='d')return {walk:false,pl:s.pl,t1:t-ph+s.dur};return {walk:true,pts:s.pts,f:ph/s.dur,pl:s.pl,t1:t-ph+s.dur};}ph-=s.dur;}
  return {walk:false,pl:L.an[0],t1:t+1};}
function boundPos(w,p,t){const b=boundState(w,p,t);if(b.walk){const q=along(b.pts,b.f);return {x:q[0],z:q[1],h:q[2],pl:-1,k:'held',walk:1};}const q=slot(w,p,b.pl);return {x:q[0],z:q[1],h:0,pl:b.pl,k:'held',inside:w.P[b.pl].indoor};}

// ------------------------------------------------------------------ commitments: shifts and bookings
function marketHand(w,V,day){const f=V.jobs.farmhand||[];const alive=f.filter(i=>w.people[i].alive&&w.people[i].role==='adult');return alive.length?alive[Math.floor(hu(w.seed,V.id,day,61)*alive.length)]:-1;}
function shiftFor(w,p,day,ignoreIll){
  if(p.role!=='adult'||!p.job||!JOBS[p.job]||!p.alive)return null;
  const J=JOBS[p.job],wd=day%WEEK;
  if(J.rest?J.rest.indexOf(wd)>=0:wd===p.restWd)return null;
  if(w.mode==='unbound'){if(hu(w.seed,p.id,day,11)<G.dayOffP)return null;if(!ignoreIll&&p.ill&&p.ill.t0<=day*DAY+J.s&&p.ill.t1>day*DAY+J.s)return null;}
  const V=w.V[p.v];let s=J.s,e=J.e,pl=J.pl;
  if(p.job==='farmhand'&&G.marketDays.indexOf(wd)>=0&&p.id===marketHand(w,V,day)){pl='square';s=480;e=780;}
  if(p.job==='server'&&p.dayShift){s=600;e=990;}
  if(p.job==='carter'&&!w.flags.chariot){pl='square';}
  const sch=w.mode!=='unbound';
  const j1=sch?0:Math.round((hu(w.seed,p.id,day,12)-0.5)*2*J.jit),j2=sch?0:Math.round((hu(w.seed,p.id,day,13)-0.5)*2*J.jit);
  return {kind:'work',start:day*DAY+s+j1,end:day*DAY+e+j2,pl:V.byType[pl][0],prio:1,day};}
function commits(w,p,t,cx){
  const out=[],d=dayOf(t);
  for(let k=d-1;k<=d+1;k++){if(cx&&cx.skip===k)continue;if(cx&&cx.done===k)continue;const s=shiftFor(w,p,k);if(s&&s.end>t&&s.start<t+2*DAY)out.push(s);}
  for(const id of p.bk){const B=w.B[id];if(B.state==='pending'&&B.end>t)out.push({kind:'book',start:B.start,end:B.end,pl:B.pl,ref:id,prio:B.prio,B});}
  out.sort((a,b)=>a.start-b.start||b.prio-a.prio);return out;}
const bufOf=p=>G.buffer+Math.round(G.punct*p.tr.dil);

// ------------------------------------------------------------------ rates and needs (closed form within a segment)
function baseRate(p,i){if(p.role==='baby')return 0;return i===DU?DUTYB[p.role]:BASE[i];}
function rates(w,p,s){
  if(w.mode!=='unbound'||s.k==='held'||s.k==='sched'||p.role==='baby')return [0,0,0,0,0,0];
  let r=ACT[s.k].r;if(s.k==='away'&&s.sub==='cart')r=ACT.work.r;if(s.k==='appt'&&s.ref>=0&&w.B[s.ref]&&APPT_R[w.B[s.ref].kind])r=APPT_R[w.B[s.ref].kind];
  const out=new Array(6);for(let i=0;i<6;i++)out[i]=r[i]==null?baseRate(p,i):r[i];
  if(s.k==='work'&&JOBS[p.job]&&!JOBS[p.job].dirty)out[HY]=-2.4;
  if(s.k==='shrine')out[LE]+=20*p.tr.pious;
  if(s.k==='eat_home'&&s.why==='supper')out[CO]+=12;
  if(s.k==='eat_home'&&s.wa==='thin')out[FO]*=0.5;
  if(p.role==='child'&&s.k==='work')out[DU]=10;
  return out;}
function advance(n,r,dt){const h=dt/60;for(let i=0;i<6;i++){const v=n[i]+r[i]*h;n[i]=v<0?0:v>100?100:v;}}
function needsAt(w,p,t){const s=segAt(p,t);if(!s||!s._n)return p.n.slice();const n=s._n.slice();advance(n,s._r||rates(w,p,s),Math.min(t,s.t1)-s.t0);return n;}
function cacheNeeds(w,p,from){ // fill s._n (needs at segment start) and s._r from p.n0 (needs at plan start)
  let n=from===0?p.n0.slice():null;
  for(let i=from;i<p.plan.length;i++){const s=p.plan[i];if(n===null){const q=p.plan[i-1];n=q._n.slice();advance(n,q._r,q.t1-q.t0);}
    def(s,'_n',n.slice());def(s,'_r',rates(w,p,s));advance(n,s._r,s.t1-s.t0);}}
function def(o,k,v){if(Object.prototype.hasOwnProperty.call(o,k))o[k]=v;else Object.defineProperty(o,k,{value:v,enumerable:false,writable:true,configurable:true});}

// ------------------------------------------------------------------ the planner
const wgt=l=>{const u=1-l/100;return u*u+0.03+(l<20?0.5*(20-l)/20:0);};
const REASON=['hungry','tired','wants company','wants a wash','has jobs to do','wants a change of scene'];
function staffed(w,V,t){for(const iv of V.inn)if(t>=iv[0]&&t<iv[1])return true;return false;}
function breadAt(w,V,t){return V.bread&&t>=V.bread[0]&&md(t)>=360&&md(t)<840;}
function occupancy(w,pl,t0,t1,except){const L=w.occ.get(pl);if(!L)return 0;let c=0;for(const o of L){if(o.pid===except)continue;const p=w.people[o.pid];if(o.v!==p.planV)continue;if(o.t0<t1&&o.t1>t0)c++;}return c;}
function hhAdultAt(w,p,t){const H=w.H[p.hh];const out=[];for(const id of H.members){const q=w.people[id];if(id===p.id||!q.alive||(q.role!=='adult'&&q.role!=='elder'))continue;const s=segAt(q,t);if(s&&s.k!=='walk'&&s.k!=='away'&&s.t1>t)out.push([s.pl,q]);}return out;}
const KID_OK={home:1,square:1,well:1,shrine:1,bridge:2,fields:2,jetty:2,washing:2,pasture:2,bakery:3,smithy:2,mill:2,inn:3,road:9};

// cursor c: {t, pl, n, prevK, prevPl, lunch, meals, skip, done, from:[x,z]}
function lifePick(w,p,c){
  const t=c.t,m=md(t),day=dayOf(t),H=w.H[p.hh],home=H.home,V=w.V[p.v],F=w.flags,n=c.n,rain=rainAt(w,t);
  if(p.role==='baby')return {k:'baby',pl:home,dur:600,why:'baby'};
  // ill in bed
  if(p.ill&&p.ill.bed&&t>=p.ill.t0&&t<p.ill.t1){
    if(c.pl!==home)return {k:'go',pl:home,why:'ill'};
    if(n[FO]<40)return {k:'eat_home',pl:home,dur:30,why:'ill',wa:'hungry'};
    return {k:'sick',pl:home,dur:Math.max(10,Math.min(120,p.ill.t1-t)),why:'ill'};}
  const cs=commits(w,p,t,c);
  let due=null;
  for(const x of cs){const lv=x.start-trav(w,c.pl,x.pl)-bufOf(p);const here=c.pl===x.pl&&t>=x.start-90;if((t>=lv||here)&&t<x.end&&(!due||x.prio>due.prio))due=x;}
  // the commitment after this one limits how long anything may run
  const limitAt=(pl,ex)=>{let lim=Infinity;for(const x of cs){if(x===ex||x.start<=t||(ex&&x.prio<=ex.prio&&x.kind===ex.kind)||(ex&&x.prio<ex.prio))continue;lim=Math.min(lim,x.start-bufOf(p)-trav(w,pl,x.pl));}return lim;};
  if(due&&due.kind==='book'&&due.B.kind==='trip'){const r=tripDeparture(w,p,c,due);if(r&&r.retry)return lifePick(w,p,c);if(r)return r;}
  if(due){
    if(c.pl!==due.pl&&due.kind==='work'){const lim=limitAt(due.pl,due)-t-trav(w,c.pl,due.pl);
      if(lim<15){const y=cs.filter(x=>x.prio>due.prio&&x.start>t).sort((a,b)=>a.start-b.start)[0];if(y){if(y.pl!==c.pl)return {k:'go',pl:y.pl,why:'booked',wa:y.B?y.B.lab:null,ref:y.ref};return {k:'wait',pl:c.pl,dur:Math.max(1,y.start-t),why:'booked',wa:y.B?y.B.lab:null,ref:y.ref};}}}
    if(c.pl!==due.pl){const late=t+trav(w,c.pl,due.pl)>due.start;
      if(due.kind==='book'&&c.prevK==='work'&&shiftFor(w,p,day)&&t<shiftFor(w,p,day).end)c.leftEarly={pl:due.pl};
      return {k:'go',pl:due.pl,why:due.kind==='work'?'shift':'booked',wa:due.kind==='book'?due.B.lab:null,run:late,ref:due.kind==='book'?due.ref:-1};}
    if(t<due.start)return {k:'wait',pl:c.pl,dur:Math.max(1,Math.min(due.start,limitAt(c.pl,due))-t),why:due.kind==='work'?'early':'booked',wa:due.kind==='book'?due.B.lab:null,ref:due.kind==='book'?due.ref:-1};
    if(due.kind==='book')return {k:'appt',pl:c.pl,dur:Math.min(due.end,limitAt(c.pl,due))-t,why:'booked',wa:due.B.lab,ref:due.ref};
    const J=JOBS[p.job];
    if(J.rainStops&&rain&&c.worked!==day){c.skip=day;c.ev={code:'rain_noshift',work:p.job==='fisher'?'fishing':'washing'};return lifePick(w,p,c);}
    if(p.job==='carter'&&F.chariot&&c.worked!==day){ // the run must be back in time for any booking that outranks it
      const dur=Math.min(J.offmap,limitAt(c.pl,due)-t);c.done=day;c.worked=day;
      if(dur>=2*G.roadMin+30){c.ev={code:'cart_out'};return {k:'away',pl:c.pl,dur,why:'cart',sub:'cart'};}
      return lifePick(w,p,c);}
    if(n[FO]<35&&(c.lunch|0)<(J.meals||1))return {k:'lunch',pl:c.pl,dur:Math.min(25,Math.max(5,limitAt(c.pl,due)-t)),why:'hungry',wa:'work'};
    c.worked=day;
    const d=Math.min(due.end-t,120,limitAt(c.pl,due)-t);
    if(d>=5)return {k:'work',pl:c.pl,dur:d,why:'shift'};}
  // free time: utility over needs
  const tw=TW(p),opts=[],night=F.sun?(m>=G.dusk+60||m<G.dawn):(m>=G.bellSleep||m<G.bellWake);
  const curfew=p.role==='child'&&(F.sun?(m>=p.bed-60||m<G.dawn):(m>=G.kidBell-60||m<G.bellWake))||(p.role!=='child'&&!F.sun&&m>=G.bellSleep-30);
  const kidLim=p.role==='child'?(p.age<6?0:p.age<9?1:p.age<12?2:3):9;
  const follow=p.role==='child'&&p.age<6?hhAdultAt(w,p,t):null;
  const nextLeave=(pl,lo)=>{const tt=trav(w,c.pl,pl);const lim=limitAt(pl,null)-t-tt;return lim>=lo?lim:-1;};
  const add=(k,pl,lo,hi,mod,why,wa,ref,fixed)=>{
    if(pl==null||pl<0)return;const P=w.P[pl];
    if(p.role==='child'){if(follow){if(pl!==home&&!follow.some(f=>f[0]===pl))return;}else if((KID_OK[P.type]||9)>kidLim&&pl!==home&&P.type!=='home')return;}
    if(curfew&&pl!==home)return;
    const avail=nextLeave(pl,lo);if(avail<0)return;
    let dur=fixed?hi:lo+Math.floor(hu(w.seed,p.id,t,AIDX[k]*31+pl)*(hi-lo+1));dur=Math.min(dur,avail);
    const s={k,pl,why,wa};const r=rates(w,p,s);let sc=0,bi=-1,bv=-1e9;
    for(let i=0;i<6;i++){const g=(r[i]-baseRate(p,i))*tw[i]*wgt(n[i]);sc+=g;if(g>bv){bv=g;bi=i;}}
    const tt=trav(w,c.pl,pl);sc*=dur/(dur+1.6*tt);
    if(pl===c.pl)sc*=1.25;                                   // staying put is easier than going
    if(p.habit&&p.habit[Math.floor(md(t+tt)/60)]===pl)sc*=G.habit; // yesterday at this hour: habits make regulars
    if(P.type!=='home'&&occupancy(w,pl,t+tt,t+tt+dur,p.id)>=P.cap)return; // full: capacity is hard for every free choice (commitments are exempt: a worker at their post, a booking)
    if(!P.indoor&&ACT[k].intr&&rain){sc*=0.15+0.5*p.tr.hardy;}
    if(night&&!P.indoor&&k!=='walk')sc*=0.2;
    if(p.fav===P.type)sc*=1.35;
    if(k===c.prevK)sc*=0.45;
    const done=c.cnt[k]||0;if(done&&k!=='sleep'&&k!=='eat_home'&&k!=='work')sc*=Math.pow(0.55,done);                       // people do not do the same thing twice running
    if(ACT[k].home&&k!=='sleep'&&k!=='eat_home')sc*=0.55+0.6*p.tr.home; // homebodies stay in; others go out

    for(const q in p.cold){if(p.cold[q]>day&&occupancy(w,pl,t+tt,t+tt+dur,p.id)>0){const L=w.occ.get(pl);if(L&&L.some(o=>o.pid==q&&o.t0<t+tt+dur&&o.t1>t+tt)){sc*=0.3;break;}}}
    sc*=mod*(0.9+0.2*hu(w.seed,p.id,t,AIDX[k]*7+pl*3+1));
    opts.push({k,pl,dur,sc,why:why||REASON[bi],wa,ref:ref==null?-1:ref});};
  const T=V.byType,adult=p.role==='adult'||p.role==='elder';
  // sleep: by the body and the light (Sun unbound) or by the bells (Sun bound)
  const bedT=F.sun?p.bed:(p.role==='child'?G.kidBell:G.bellSleep);
  if(m>=bedT-90||m<600||n[RE]<30){const wk=F.sun?(p.wake+Math.round((hu(w.seed,p.id,day,71)-0.5)*40)):G.bellWake;let wt=day*DAY+wk;if(wt<=t)wt=(t-wt<180)?t+20:wt+DAY;
    let dur=clamp(wt-t,30,660);const daytime=m>=wk+150&&m<bedT-90;if(daytime)dur=Math.min(dur,60+Math.floor(hu(w.seed,p.id,t,72)*60));
    const early=cs.find(x=>x.start>t);const earlyStart=early&&m>=1080&&early.start-t<9*60;
    let circ=(m>=bedT||m<wk)?3.2:(m>=bedT-90?1.3:(n[RE]<20?1:0.12));if(earlyStart)circ=Math.max(circ,3.2);
    if(F.sun||m>=bedT||m<wk||n[RE]<15)add(daytime?'nap':'sleep',home,Math.min(dur,60),dur,circ,earlyStart?'an early start':(m>=bedT||m<wk)?(F.sun?'bedtime':'the bell'):'tired',null,null,true);}
  if(p.role==='elder'&&n[RE]<55&&m>720&&m<1020&&!(c.cnt.nap))add('nap',home,40,75,1);
  const supper=1080+Math.floor(hu(w.seed,H.id,day,81)*60),inSup=m>=supper-30&&m<supper+45;
  if(n[FO]<62||(inSup&&n[FO]<88)){const thin=!H.runs&&!breadAt(w,V,t)&&m>720&&V.bread===null;add('eat_home',home,30,inSup?60:45,inSup?1.9:1,inSup?'supper':'hungry',thin?'thin':null);}
  if(adult&&n[FO]<70&&H.purse>=2&&m>=690&&m<1380&&staffed(w,V,t))add('eat_inn',T.inn[0],40,60,1);
  if(p.age>=10&&H.runs<Math.ceil(H.members.length/3)&&breadAt(w,V,t))add('buy_bread',T.bakery[0],10,15,1.6,'errand','bread');
  if(V.market&&m>=480&&m<840&&p.age>=8)add('market',T.square[0],25,45,1.4,'market day');
  if(V.festival&&F.hierophant&&m>=1080&&m<1290)add('festival',T.square[0],60,150,2.2,'festival');
  if(!due&&(p.role!=='adult'||!shiftFor(w,p,day)||p.job==='keep')){add('fetch_water',T.well[0],12,25,1);add('tidy',home,30,60,1);}
  if(p.role==='child'&&p.age>=9){for(const [pl,q] of hhAdultAt(w,p,t)){const sq=segAt(q,t);if(sq&&sq.k==='work')add('help',pl,45,90,1.2,'helps '+q.first);}}
  if(!rain&&m>=G.dawn+60&&m<G.dusk-60)add('wash',T.washing[0],30,45,1);
  add('wash_home',home,15,20,0.8);
  if(adult&&m>=1020&&m<1410&&staffed(w,V,t)&&H.purse>=1)add('inn_eve',T.inn[0],60,150,(p.innNights>>(day%WEEK))&1?1.6:1,(p.innNights>>(day%WEEK))&1?'regular night':null);
  if(p.role!=='child'){add('chat',T.square[0],30,90,1);add('chat',T.well[0],20,50,0.9);add('stroll',T.bridge[0],30,60,1);add('stroll',T.jetty[0],30,60,0.9);add('shrine',T.shrine[0],30,60,1);}
  if(adult&&p.job!=='fisher')add('fishing',T.jetty[0],60,120,1);
  if(p.role==='child'){for(const ty of ['square','bridge','well','fields','pasture'])add('play',T[ty][0],45,120,ty==='square'?1.2:1);add('shrine',T.shrine[0],20,40,0.6);}
  if(rain){const out=!w.P[c.pl].indoor;if(out){add('shelter',T.inn[0],20,40,2,'rain');add('shelter',T.shrine[0],20,40,1.6,'rain');add('shelter',T.smithy[0],15,30,1.2,'rain');}}
  add('sit_home',home,45,90,0.9);
  if(!opts.length){ // nothing fits before the next commitment: go now and wait there, or wait here
    const fut=cs.filter(x=>x.start>t);let nx=fut[0];for(const x of fut)if(nx&&x.prio>nx.prio&&x.start-bufOf(p)-trav(w,nx.pl,x.pl)<nx.end)nx=x; // a booking that the shift would make you miss goes first
    if(nx&&nx.pl!==c.pl)return {k:'go',pl:nx.pl,why:nx.kind==='work'?'shift':'booked',wa:nx.kind==='book'?nx.B.lab:null};
    let lv=Infinity;for(const x of cs)if(x.start>t)lv=Math.min(lv,x.start-bufOf(p)-trav(w,c.pl,x.pl));
    return {k:'wait',pl:c.pl,dur:nx?Math.max(1,Math.min(60,lv-t)):30,why:nx?(nx.kind==='work'?'early':'booked'):'nothing',wa:nx&&nx.kind==='book'?nx.B.lab:null};}
  let best=opts[0];for(const o of opts)if(o.sc>best.sc)best=o;
  return best;}
function tripDeparture(w,p,c,due){
  const B=due.B,t=c.t;if(c.pl!==B.pl||t<B.start)return null;
  let until=B.until;for(const x of commits(w,p,t,c)){if(x===due||x.start<=t||x.start>=until+trav(w,B.pl,x.pl)+bufOf(p))continue;until=Math.min(until,x.start-bufOf(p)-trav(w,B.pl,x.pl));}
  if(until-t<2*G.roadMin+60){B.state='cancelled';B.why='put off';return {retry:true};}
  c.ev={code:'trip_out',kin:p.kin||'family'};c.tripB=B.id;
  return {k:'away',pl:c.pl,dur:until-t,why:'trip',sub:'visit',ref:B.id};}

// SCHEDULES: canon's anchor schedules (home, work, gathering place on a fixed time-of-day loop), plus bookings
function schedPick(w,p,c){
  const t=c.t,m=md(t),day=dayOf(t),H=w.H[p.hh],home=H.home,V=w.V[p.v],T=V.byType;
  const cs=commits(w,p,t,c);
  for(const x of cs){if(x.kind!=='book')continue;const lv=x.start-trav(w,c.pl,x.pl)-bufOf(p);if(t>=lv&&t<x.end){if(c.pl!==x.pl)return {k:'go',pl:x.pl,why:'booked',wa:x.B.lab,ref:x.ref};
    return {k:'appt',pl:c.pl,dur:x.end-t,why:'booked',wa:x.B.lab,ref:x.ref};}}
  const gpl=(V.market&&m<840&&p.role!=='baby')?T.square[0]:T[p.gather][0];
  let bands;const sh=shiftFor(w,p,day);
  if(p.role==='baby')bands=[[0,DAY,home,'home']];
  else if(sh){const s=md(sh.start)-trav(w,home,sh.pl)-bufOf(p),e=md(sh.end);bands=[[0,s,home,'home'],[s,e,sh.pl,'work'],[e,Math.max(e+30,1260),gpl,'gathering'],[Math.max(e+30,1260),DAY,home,'home']];}
  else if(p.role==='child')bands=[[0,480,home,'home'],[480,720,gpl,'gathering'],[720,780,home,'home'],[780,1020,gpl,'gathering'],[1020,DAY,home,'home']];
  else if(p.role==='elder')bands=[[0,540,home,'home'],[540,660,gpl,'gathering'],[660,960,home,'home'],[960,1080,T.well[0],'gathering'],[1080,DAY,home,'home']];
  else bands=[[0,600,home,'home'],[600,660,T.well[0],'gathering'],[660,780,gpl,'gathering'],[780,1020,home,'home'],[1020,1200,gpl,'gathering'],[1200,DAY,home,'home']];
  let b=bands.find(x=>m>=x[0]&&m<x[1])||bands[0];
  const end=day*DAY+b[1];let lim=end;for(const x of cs)if(x.start>t)lim=Math.min(lim,x.start-bufOf(p)-trav(w,b[2],x.pl));
  if(c.pl!==b[2])return {k:'go',pl:b[2],why:'schedule',wa:b[3]};
  return {k:'sched',pl:b[2],dur:Math.max(1,lim-t),why:'schedule',wa:b[3]};}

// build a plan from cursor start state; returns segments; may push ledger events (tied to planV)
function buildPlan(w,p,start,tEnd,pickFn){
  const segs=[],c={t:start.t,pl:start.pl,n:start.n.slice(),prevK:start.prevK||null,lunch:0,worked:start.worked,skip:start.skip,done:start.done,cnt:Object.assign({},start.cnt||{}),cntDay:dayOf(start.t-G.roll)};
  const emit=(t,code,a)=>{segs._ev=segs._ev||[];segs._ev.push({t,code,a});};
  let from=start.from||null,g=0;
  if(from){ // finish the walk in hand before thinking again: a person mid-walk is not yet where they are going
    const s={t0:c.t,t1:0,k:'walk',pl:c.pl,a:-1,fx:from[0],fz:from[1],why:start.walkWhy||'on the way',wa:null,ref:-1};
    s.t1=c.t+Math.max(1,Math.ceil(polyLen(segPts(w,p,s))/G.walk));advance(c.n,rates(w,p,s),s.t1-s.t0);segs.push(s);c.t=s.t1;c.prevK='walk';from=null;}
  if(start.away){const s=start.away;segs.push({t0:c.t,t1:s.t1,k:'away',pl:s.pl,why:s.why,wa:s.wa,ref:s.ref,sub:s.sub});advance(c.n,rates(w,p,{k:'away'}),s.t1-c.t);
    emit(s.t1,s.sub==='cart'?'cart_back':(s.cut?'trip_cut':'trip_back'),{why:s.cutWhy});c.t=s.t1;c.prevK='away';}
  while(c.t<tEnd&&g++<300){
    c.ev=null;c.leftEarly=null;if(dayOf(c.t-G.roll)!==c.cntDay){c.cnt={};c.cntDay=dayOf(c.t-G.roll);}
    const d=pickFn(w,p,c);
    if(d.k==='go'&&d.pl===c.pl&&!from){d.k='wait';d.dur=5;}           // safety: never spin in place
    if(c.ev){emit(c.t,c.ev.code,c.ev);}
    if(c.leftEarly)emit(c.t,'left_early',{pl:w.P[c.leftEarly.pl].label});
    if(d.pl!==c.pl||from){
      const s={t0:c.t,t1:0,k:'walk',pl:d.pl,a:from?-1:c.pl,why:d.why,wa:d.wa,ref:d.ref==null?-1:d.ref};if(from){s.fx=from[0];s.fz=from[1];}
      const L=polyLen(segPts(w,p,s));s.t1=c.t+Math.max(1,Math.ceil(L/(d.run?G.run:G.walk)));
      advance(c.n,rates(w,p,s),s.t1-s.t0);segs.push(s);c.t=s.t1;c.pl=d.pl;from=null;c.prevK='walk';
      if(d.k==='go')continue;
      if(d.dur!=null&&(d.k==='sleep'||d.k==='sick'))d.dur=Math.max(5,d.dur-(c.t-s.t0));
      // re-check commitments on arrival: a capped activity must still end in time
      const cs=commits(w,p,c.t,c);for(const x of cs){if(x.start<=c.t||(d.ref>=0&&x.ref===d.ref))continue;const lim=x.start-bufOf(p)-trav(w,c.pl,x.pl)-c.t;if(lim<d.dur)d.dur=Math.max(1,lim);}
    }
    if(d.k==='go')continue;
    const s={t0:c.t,t1:c.t+Math.max(1,Math.round(d.dur)),k:d.k,pl:d.pl,why:d.why,wa:d.wa||null,ref:d.ref==null?-1:d.ref};if(d.sub)s.sub=d.sub;if(c.skip===dayOf(c.t)&&!c.skipMarked){s.skipDay=c.skip;c.skipMarked=1;}
    advance(c.n,rates(w,p,s),s.t1-s.t0);
    const last=segs[segs.length-1];
    if(last&&last.t1===s.t0&&last.k===s.k&&last.pl===s.pl&&last.why===s.why&&last.wa===s.wa&&last.ref===s.ref&&!s.skipDay&&s.k!=='away')last.t1=s.t1;else segs.push(s);
    if(d.k==='lunch')c.lunch=(c.lunch|0)+1;c.cnt[d.k]=(c.cnt[d.k]||0)+1;
    if(d.k==='away')emit(s.t1,d.sub==='cart'?'cart_back':'trip_back',{});
    c.t=s.t1;c.prevK=d.k;
  }
  if(c.t<tEnd&&g>=300)segs.push({t0:c.t,t1:tEnd,k:'wait',pl:c.pl,why:'nothing',wa:null,ref:-1}); // safety: a plan never runs dry
  return segs;}

// replace p's plan from time t with a fresh one (finishing any walk from where they stand)
function replan(w,p,t,reason){
  if(!p.alive||w.mode==='bound')return;
  w.stat.replans++;
  const i=segIdx(p.plan,t);let start;
  const n=p.plan.length?needsAt(w,p,t):p.n.slice();
  const cur=i>=0?p.plan[i]:null;
  const pick=w.mode==='schedules'?schedPick:lifePick;
  const cx={t,n,prevK:cur?cur.k:null};const day=dayOf(t);
  cx.cnt={};for(const s of p.plan){if(s.t0>=t)break;if(dayOf(s.t0-G.roll)===dayOf(t-G.roll))cx.cnt[s.k]=(cx.cnt[s.k]||0)+1;}
  for(const s of p.plan){if(s.t0>=t)break;if(dayOf(s.t0)!==day)continue;if(s.k==='work')cx.worked=day;if(s.sub==='cart'){cx.worked=day;cx.done=day;}if(s.skipDay===day)cx.skip=day;}
  if(cur&&cur.k==='away'&&cur.t1>t){
    // away: come back early if a booking needs it and the road allows
    let t1=cur.t1,cut=false,cutWhy=null;
    for(const id of p.bk){const B=w.B[id];if(B.state!=='pending'||B.start<t||B.kind==='trip')continue;const need=B.start-bufOf(p)-trav(w,cur.pl,B.pl);if(need<t1&&need>=t+G.roadMin){t1=need;cut=true;cutWhy=B.lab;}else if(need<t1&&need<t+G.roadMin){t1=Math.min(t1,t+G.roadMin);cut=true;cutWhy=B.lab;}}
    start=Object.assign(cx,{pl:cur.pl,away:{t1,pl:cur.pl,why:cur.why,wa:cur.wa,ref:cur.ref,sub:cur.sub,cut,cutWhy}});
  }else if(cur&&cur.k==='walk'&&cur.t1>t){ // finish the walk in hand, then think again (no doubling back)
    start=Object.assign(cx,{t:cur.t1,pl:cur.pl,n:(()=>{const q=cur._n.slice();advance(q,cur._r,cur.t1-cur.t0);return q;})(),prevK:'walk'});}
  else{start=Object.assign(cx,{pl:cur?cur.pl:w.H[p.hh].home});}
  // keep the realized part of the plan (a walk in hand is kept whole)
  const walking=cur&&cur.k==='walk'&&cur.t1>t;
  const keep=[];for(const s of p.plan){if(s.t0>=t&&!(walking&&s===cur))break;if(s.t1>t&&!(walking&&s===cur)){const c=Object.assign({},s);c.t1=t;if(s.k==='walk'){c.k='walk';c._cut=1;}keep.push(c);}else keep.push(s);}
  // walks cut mid-way keep their original geometry for positions before t
  for(let j=0;j<keep.length;j++){const s=keep[j],o=p.plan[j];if(s!==o&&s.k==='walk'){const pts=segPts(w,p,o),f=(t-o.t0)/(o.t1-o.t0);def(s,'_pts',cutPts(pts,f));}}
  unreserve(w,p,t);
  const segs=buildPlan(w,p,start,nextRoll(w,p,t),pick);
  p.plan=keep.concat(segs);p.planV++;if(!keep.length)p.n0=n.slice();
  cacheNeeds(w,p,Math.max(0,keep.length-1));
  afterPlan(w,p,segs,t);
}
function cutPts(pts,f){const L=polyLen(pts);let d=f*L;const out=[pts[0]];for(let i=1;i<pts.length;i++){const s=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(d<=s){const u=s>0?d/s:0;out.push([pts[i-1][0]+(pts[i][0]-pts[i-1][0])*u,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u]);return out;}out.push(pts[i]);d-=s;}return out;}
function nextRoll(w,p,t){const r=w.V[p.v].rollT;let x=dayOf(t)*DAY+r;if(x<=t)x+=DAY;return x;}
// register plan-derived ledger events, place occupancy, reservations, quarrels
function afterPlan(w,p,segs,from){
  const V=w.V[p.v];
  if(segs._ev)for(const e of segs._ev){if(e.t<from)continue;pushEv(w,e.t,{k:'plan',pid:p.id,v:p.planV,code:e.code,a:e.a});}
  for(const s of segs){
    if(s.k==='walk')continue;
    if(s.k==='buy_bread'){const H=w.H[p.hh];H.runs++;H.runBy.push([p.id,p.planV]);}
    const L=w.occ.get(s.pl)||[];L.push({pid:p.id,v:p.planV,t0:s.t0,t1:s.t1,k:s.k});w.occ.set(s.pl,L);
    if(s.ref>=0&&w.B[s.ref]){/* booking outcome is read from the plan at its end */}
    // a quarrel may be brewing where people who rub each other the wrong way share a leisure place
    const P=w.P[s.pl];
    if(w.mode==='unbound'&&P.type!=='home'&&(s.k==='inn_eve'||s.k==='chat'||s.k==='market'||s.k==='fishing'||s.k==='festival'||s.k==='eat_inn')&&s.t1-s.t0>=20){
      const cand=L.filter(o=>o.pid!==p.id&&o.v===w.people[o.pid].planV&&o.k!=='walk').sort((a,b)=>a.pid-b.pid||a.t0-b.t0);
      for(const o of cand){const ov0=Math.max(o.t0,s.t0),ov1=Math.min(o.t1,s.t1);if(ov1-ov0<20)continue;
        const q=w.people[o.pid];if(q.role==='child'||p.role==='child')continue;const a=(p.aff[q.id]||0);
        const grump=(1+(a<-10?2:0)+(p.tr.merry<0.3?1:0)+(q.tr.merry<0.3?1:0));const qk=Math.min(p.id,q.id)*100003+Math.max(p.id,q.id);
        if(hu(w.seed,qk,ov0,301)<G.quarrelP*grump*(ov1-ov0)/60){pushEv(w,ov0+10,{k:'quarrel',a:p.id,b:q.id,pl:s.pl});break;}}}}
}
function unreserve(w,p,t){const H=w.H[p.hh];H.runBy=H.runBy.filter(r=>{if(r[0]===p.id&&r[1]===p.planV){const s=p.plan.find(x=>x.k==='buy_bread'&&x.t0>=t);if(s){H.runs--;return false;}}return true;});}
function pushEv(w,t,e){e.seq=w.seq++;const L=w.evq.get(t);if(L)L.push(e);else w.evq.set(t,[e]);}

// ------------------------------------------------------------------ ledger
function note(w,code,pids,a,t,pl){
  const E=EVT[code];const e={t:t==null?w.t:t,code,p:pids,a:Object.assign({},a),pl:pl==null?-1:pl,id:w.ledger.length};
  for(const k of ['n','o'])if(typeof e.a[k]==='number')e.a[k]=w.people[e.a[k]].name;
  w.ledger.push(e);
  for(const id of pids){const p=w.people[id];if(!p)continue;p.diary.push(e.id);if(p.diary.length>14)p.diary.shift();}
  const tr=traceFor(w,e);if(tr){tr.ev=e.id;e.tr=tr.kind;w.traces.push(tr);if(w.traces.length>300)w.traces=w.traces.filter(x=>x.t1>e.t||x.grave);}
  return e;}
function traceFor(w,e){const t=e.t,p=e.p.length?w.people[e.p[0]]:null,home=p?w.H[p.hh].home:-1;
  const T=(kind,pl,dur,extra)=>Object.assign({kind,code:e.code,pl,t0:t,t1:t+dur,pid:p?p.id:-1},extra||{});
  switch(e.code){
    case 'woke':return T('shimmer',e.pl,8);
    case 'ill':case 'ill_bed':return T('basin',home,(e.a.days||2)*DAY);
    case 'recover':return T('sparkle',home,60);
    case 'court':return T('ribbon',home,7*DAY,{pid2:e.p[1]});
    case 'date':return T('lantern',e.pl,90);
    case 'stood_up':case 'wedding_off':case 'breakup':return T('posy',e.pl>=0?e.pl:home,DAY);
    case 'no_priest':case 'engaged':return T('sprig',home,3*DAY);
    case 'wedding':return T('garland',home,7*DAY);
    case 'moved':return T('handcart',e.pl,DAY);
    case 'trip_out':return T('lantern_way',w.V[p.v].byType.road[0],(e.a.days||1)*DAY);
    case 'trip_back':case 'trip_cut':case 'cart_back':return T('parcel',home,6*60);
    case 'cart_out':case 'no_cart':return T('cart',w.V[p.v].byType.square[0],6*60);
    case 'nobread':return T('shutters',w.V[p.v].byType.bakery[0],DAY);
    case 'rain_noshift':return T('covered',e.pl,6*60);
    case 'birth':return T('cradle',home,7*DAY);
    case 'death':return T('wreath',home,7*DAY,{grave:1});
    case 'funeral':return T('flowers',e.pl,2*DAY);
    case 'aged':return T('sparkle',home,60);
    case 'quarrel':return T('broken_cup',e.pl,DAY);
    case 'fallout':return T('broken_cup',e.pl>=0?e.pl:home,DAY);
    case 'friends':return T('two_cups',home,2*DAY);
    case 'mischief':return T('upset_basket',e.pl,DAY);
    case 'market':return T('stalls',e.pl,6*60);
    case 'festival':return T('bunting',e.pl,8*60);
    case 'appt_ok':case 'appt_late':return T('flag',e.pl,60);
    case 'appt_miss':return T('empty_flag',e.pl,60);
    case 'left_early':return T('note',e.pl,4*60);
  }
  return null;}
function diaryText(w,e){const E=EVT[e.code];return E?E.text(e.a):e.code;}

// ------------------------------------------------------------------ the day roll (per village)
function villageRoll(w,V,t,first){
  if(V.lastRoll===t)return;V.lastRoll=t;w.stat.rolls++;
  const ppl=V.people.map(i=>w.people[i]);
  if(!first)archiveDay(w,V,t);
  // clean the occupancy index of this village's places
  for(const pl of V.places){const L=w.occ.get(pl);if(L)w.occ.set(pl,L.filter(o=>o.t1>t&&o.v===w.people[o.pid].planV));}
  const day=dayOf(t);
  for(const hid of V.hh){const H=w.H[hid];H.runs=0;H.runBy=[];}
  if(w.mode==='unbound'&&!first)lifeArcs(w,V,t);
  // the village's day: bread, the inn, market, festival
  const bk=(V.jobs.baker||[]).concat(V.jobs.bakehand||[]).map(i=>w.people[i]).filter(q=>q.alive);
  const sh=bk.map(q=>shiftFor(w,q,day)).filter(Boolean);
  V.bread=sh.length?[Math.min(...sh.map(s=>s.start))+60,day*DAY+840]:null;
  if(w.mode==='unbound'&&!V.bread&&bk.length)pushEv(w,day*DAY+360,{k:'note',code:'nobread',pids:[bk[0].id],a:{n:bk[0].id},pl:V.byType.bakery[0]});
  V.inn=[];for(const i of (V.jobs.innkeeper||[]).concat(V.jobs.server||[])){const q=w.people[i];const s=q.alive&&shiftFor(w,q,day);if(s)V.inn.push([s.start+20,s.end]);}
  V.market=G.marketDays.indexOf(day%WEEK)>=0;
  V.festival=w.flags.hierophant&&day%G.festivalEvery===G.festivalEvery-1;
  if(w.mode==='unbound'){if(V.market)pushEv(w,day*DAY+470,{k:'note',code:'market',pids:[],a:{},pl:V.byType.square[0]});
    if(V.festival)pushEv(w,day*DAY+1070,{k:'note',code:'festival',pids:[],a:{},pl:V.byType.square[0]});}
  // plans: households in order, adults before children (little ones follow their grown-ups)
  const order=[];for(const hid of V.hh){const H=w.H[hid];const m=H.members.map(i=>w.people[i]).filter(q=>q.alive);m.sort((a,b)=>(a.role==='child'||a.role==='baby')-(b.role==='child'||b.role==='baby')||a.id-b.id);order.push(...m);}
  const t0=Date.now();
  for(const p of order)rollPerson(w,p,t);
  w.stat.planMs+=Date.now()-t0;
  if(w.mode==='unbound')mischief(w,V,t);
}
function rollPerson(w,p,t){
  if(w.mode==='bound'||!p.alive)return;
  const pick=w.mode==='schedules'?schedPick:lifePick;
  const i=segIdx(p.plan,t);const cur=i>=0?p.plan[i]:null;
  for(const id of p.bk){const B=w.B[id];if(B.state!=='pending')continue;const a=arrivalIn(w,p.plan,B,id);if(a!=null&&a<t&&(B.seen==null||a<B.seen))B.seen=a;
    for(const s of p.plan){if(s.t0<B.end&&s.t1>B.start&&s.t0<t){if(s.k==='sick')B.blocked='ill in bed';else if(s.k==='away')B.blocked='away in the next village';}}}
  if(p.plan.length&&w.mode==='unbound'){const h=new Array(24);for(let k=0;k<24;k++){const s=segAt(p,t-DAY+((k*60-G.roll+DAY)%DAY)+30);h[k]=s?(s.k==='walk'?-1:s.pl):-1;}p.habit=h;}
  const n=p.plan.length?needsAt(w,p,t):p.n.slice();
  let carry=null,start={t,n,pl:cur?cur.pl:w.H[p.hh].home,prevK:cur?cur.k:null};
  if(cur&&cur.t1>t&&cur.k!=='walk'&&cur.k!=='away'&&!(cur.k==='sick'&&!(p.ill&&p.ill.bed))){carry=Object.assign({},cur,{t0:t});start.t=cur.t1;advance(start.n,rates(w,p,carry),cur.t1-t);start.prevK=cur.k;}
  else if(cur&&cur.k==='away'&&cur.t1>t){start.away={t1:cur.t1,pl:cur.pl,why:cur.why,wa:cur.wa,ref:cur.ref,sub:cur.sub};}
  let pre=[];
  if(cur&&cur.k==='walk'&&cur.t1>t){const q=planPos(w,p,t);start.from=[q.x,q.z];start.pl=cur.pl;start.walkWhy=cur.why;
    if(p.lag){const c0=Object.assign({},cur);c0.t1=t;def(c0,'_pts',cutPts(segPts(w,p,cur),(t-cur.t0)/(cur.t1-cur.t0)));pre=[c0];}}
  const segs=buildPlan(w,p,start,t+DAY,pick);
  p.plan=pre.concat(carry?[carry]:[]).concat(segs);p.planV++;
  if(pre.length&&cur._n){p.n0=cur._n.slice();}else{p.n0=n.slice();pre=[];p.plan=(carry?[carry]:[]).concat(segs);}
  cacheNeeds(w,p,0);
  afterPlan(w,p,segs,t);
  if(carry){const L=w.occ.get(carry.pl)||[];L.push({pid:p.id,v:p.planV,t0:carry.t0,t1:carry.t1,k:carry.k});w.occ.set(carry.pl,L);}
}
function mischief(w,V,t){
  if(!w.flags.emperor)return;const day=dayOf(t);
  if(hu(w.seed,V.id,day,501)>=G.mischiefP)return;
  const cand=V.people.map(i=>w.people[i]).filter(q=>q.alive&&!q.locked&&q.age>=9&&q.age<45&&!(q.ill&&q.ill.bed)).sort((a,b)=>(a.tr.dil-a.tr.merry)-(b.tr.dil-b.tr.merry)||a.id-b.id).slice(0,6);
  if(!cand.length)return;const p=cand[Math.floor(hu(w.seed,V.id,day,502)*cand.length)];
  const WHAT={bakery:'pinched a loaf from the bakery',inn:'cheated at dice at the inn',square:'chalked a rude goat on the square',fields:'scrumped turnips from the fields',smithy:'hid the smith\'s hammer',mill:'stopped the mill wheel with a plank',pasture:'let the goats out of the pasture',well:'dropped a frog in the well bucket',jetty:'untied a boat at the jetty',washing:'swapped the washing about'};
  const opts=p.plan.filter(x=>x.t0>t&&x.k!=='walk'&&WHAT[w.P[x.pl].type]&&x.t1-x.t0>=10&&w.P[x.pl].type!==V.lastMischief&&cooled(w,'mischief',x.pl,x.t0));if(!opts.length)return;
  const s=opts[Math.floor(hu(w.seed,V.id,day,503)*opts.length)];
  const ty=w.P[s.pl].type;V.lastMischief=ty;const owner=(V.jobs[Object.keys(JOBS).find(j=>JOBS[j].pl===ty)]||[])[0];
  pushEv(w,s.t0+5,{k:'mischief',a:p.id,b:owner==null?-1:owner,pl:s.pl,what:WHAT[ty]});}

// life arcs at the roll, gated by world flags; the cast lock keeps quest-named people out of all of them
function lockedOrKin(w,p){if(p.locked)return true;for(const id of w.H[p.hh].members){const q=w.people[id];if(q.locked)return true;}if(p.spouse>=0&&w.people[p.spouse].locked)return true;return false;}
function lifeArcs(w,V,t){
  const F=w.flags,day=dayOf(t),ppl=V.people.map(i=>w.people[i]).filter(q=>q.alive);
  // illness and recovery
  for(const p of ppl){
    if(p.ill&&t>=p.ill.t1){note(w,'recover',[p.id],{n:p.id},t,w.H[p.hh].home);p.ill=null;}
    if(!p.ill&&p.role!=='baby'&&!isAway(p,t)){let pr=G.illP+(p.wetDay>=day-1?G.illWet:0)+(needsAt(w,p,t)[RE]<30?G.illTired:0);if(p.role==='elder')pr*=1.5;if(p.role==='child')pr*=1.3;
      for(const id of w.H[p.hh].members)if(id!==p.id&&w.people[id].ill)pr+=0.01;
      if(hu(w.seed,p.id,day,201)<pr){const days=G.illDays[0]+Math.floor(hu(w.seed,p.id,day,202)*(G.illDays[1]-G.illDays[0]+1));const bed=!p.locked&&hu(w.seed,p.id,day,203)<G.illBed;
        p.ill={t0:t,t1:t+days*DAY,bed};note(w,bed?'ill_bed':'ill',[p.id],{n:p.id,days},t,w.H[p.hh].home);}}}
  // Death: ageing, the year, deaths and funerals
  if(F.death){for(const p of ppl){const was=p.role;p.age+=1/YEAR_DAYS;const r=roleOf(Math.floor(p.age));
      if(r!==was){p.role=r;if(r==='adult'&&!p.job){p.job=w.H[p.hh].members.map(i=>w.people[i].job).find(j=>j&&JOBS[j]&&j!=='innkeeper'&&j!=='baker')||'farmhand';(V.jobs[p.job]=V.jobs[p.job]||[]).push(p.id);note(w,'aged',[p.id],{n:p.id,what:'grown and working'},t,w.H[p.hh].home);}
        else if(r==='elder'){note(w,'aged',[p.id],{n:p.id,what:'retired'},t,w.H[p.hh].home);}else if(r==='child')note(w,'aged',[p.id],{n:p.id,what:'walking and into everything'},t,w.H[p.hh].home);}
      if(lockedOrKin(w,p)||p.role==='child'||p.role==='baby')continue; // no generated death of a child, a locked person or their kin
      const hz=G.gompA*Math.exp(G.gompB*p.age)/YEAR_DAYS*(p.ill?3:1);
      if(hu(w.seed,p.id,day,211)<hz)die(w,p,t);}}
  // births
  if(F.births&&F.death){for(const p of ppl){if(p.expecting>=0&&day>=p.expecting&&p.alive){const sp=p.spouse>=0?w.people[p.spouse]:null;const sex=hu(w.seed,p.id,day,221)<0.5?'f':'m';
      const b=newPerson(w,V.id,p.hh,0,sex,null,null);b.bl=makeLoop(w,b);b.plan=[];b.n0=b.n.slice();p.expecting=-1;
      note(w,'birth',[p.id].concat(sp?[sp.id]:[]).concat([b.id]),{n:p.first+(sp?' and '+sp.first:''),o:b.first,h:w.H[p.hh].name},t,w.H[p.hh].home);}}
    for(const p of ppl){if(p.sex!=='f'||p.spouse<0||p.expecting>=0||p.age<18||p.age>42||p.locked)continue;const sp=w.people[p.spouse];if(!sp.alive||sp.sex!=='m'||w.H[p.hh].members.length>=8)continue;
      if(hu(w.seed,p.id,day,222)<G.conceiveP)p.expecting=day+G.gestation;}}
  // social: yesterday's shared hours grow ties (computed in archiveDay); quarrels harden into fallings-out there too
  // courtship (Lovers): a choice made between two people who like each other
  const single=ppl.filter(q=>q.role==='adult'&&q.spouse<0&&q.court<0&&q.age>=18&&!q.locked);
  if(F.lovers){let started=0;for(let i=0;i<single.length&&!started;i++)for(let j=i+1;j<single.length&&!started;j++){const a=single[i],b=single[j];
      if(a.hh===b.hh||Math.abs(a.age-b.age)>15||a.court>=0||b.court>=0)continue;const af=Math.min(a.aff[b.id]||0,b.aff[a.id]||0);if(af<G.courtAff)continue;
      if(hu(w.seed,Math.min(a.id,b.id)*7919+Math.max(a.id,b.id),0,231)<0.45)continue;
      if(hu(w.seed,a.id*131+b.id,day,232)<G.courtP){a.court=b.id;b.court=a.id;a.courtDays=b.courtDays=0;note(w,'court',[a.id,b.id],{n:a.id,o:b.id},t,w.H[a.hh].home);started=1;}}}
  for(const a of ppl){if(a.court<0||a.id>a.court)continue;const b=w.people[a.court];if(!b.alive){a.court=-1;continue;}
    a.courtDays++;b.courtDays++;const af=Math.min(a.aff[b.id]||0,b.aff[a.id]||0);
    if(af<15){a.court=b.court=-1;note(w,'breakup',[a.id,b.id],{n:a.id,o:b.id},t,-1);continue;}
    if(a.engaged)continue;
    if(a.courtDays>=G.weddingDays&&af>=G.weddingAff&&hu(w.seed,a.id*131+b.id,day,233)<G.weddingP){
      if(!F.hierophant){if(!a.noPriest){a.noPriest=1;note(w,'no_priest',[a.id,b.id],{n:a.id,o:b.id},t,-1);}}
      else{a.engaged=b.engaged=1;note(w,'engaged',[a.id,b.id],{n:a.id,o:b.id},t,-1);
        const ws=(day+7)*DAY+900,sh=V.byType.shrine[0];
        const guests=new Set([a.id,b.id]);for(const q of [a,b]){for(const id of w.H[q.hh].members)guests.add(id);for(const k in q.aff)if(q.aff[k]>=35&&w.people[k].v===V.id)guests.add(+k);}
        const ids=[];for(const g of [...guests].sort((x,y)=>x-y).slice(0,22)){const q=w.people[g];if(!q.alive||q.role==='baby')continue;const r=book(w,{pid:g,pl:sh,start:ws,dur:90,lab:g===a.id||g===b.id?'their wedding':'a wedding',kind:'wedding',prio:2,noReplan:1});if(r.ok)ids.push(r.id);}
        pushEv(w,ws+90,{k:'wedding',a:a.id,b:b.id,ids});}}
    else if(!a.dateDay||a.dateDay<day){ // an evening walk, booked for both
      const spots=['bridge','shrine','jetty'];const pl=V.byType[spots[Math.floor(hu(w.seed,a.id,day,234)*3)]][0],st=day*DAY+1110+Math.floor(hu(w.seed,a.id,day,235)*60);
      const r1=book(w,{pid:a.id,pl,start:st,dur:60,lab:'walking out with '+b.first,kind:'court',prio:0,noReplan:1});
      if(r1.ok){const r2=book(w,{pid:b.id,pl,start:st,dur:60,lab:'walking out with '+a.first,kind:'court',prio:0,noReplan:1});
        if(r2.ok){w.B[r1.id].pair=r2.id;w.B[r2.id].pair=r1.id;a.dateDay=day;pushEv(w,st+60,{k:'date',a:a.id,b:b.id,ba:r1.id,bb:r2.id,pl});}else w.B[r1.id].state='cancelled';}}}
  // visits between friends, arranged a day at a time (both sides booked)
  for(const a of ppl){if(a.role==='baby'||isAway(a,t))continue;let best=-1,bv=34;for(const k in a.aff){const q=w.people[k];if(!q.alive||q.v!==V.id||q.hh===a.hh||q.role==='baby'||(q.role==='child')!==(a.role==='child'))continue;if(a.aff[k]>bv){bv=a.aff[k];best=+k;}}
    if(best<0||a.id>best&&w.people[best].aff[a.id]>bv)continue;if(hu(w.seed,a.id,day,241)>=G.visitP*(0.5+a.tr.soc))continue;
    const b=w.people[best],host=hu(w.seed,a.id,day,242)<0.5?a:b,guest=host===a?b:a,pl=w.H[host.hh].home;
    const st=day*DAY+(a.role==='child'?900:1050)+Math.floor(hu(w.seed,a.id,day,243)*90);
    const r1=book(w,{pid:guest.id,pl,start:st,dur:60,lab:'calling on '+host.first,kind:'visit',prio:0,noReplan:1});
    if(r1.ok){const r2=book(w,{pid:host.id,pl,start:st,dur:60,lab:host.first+' has '+guest.first+' round',kind:'host',prio:0,noReplan:1});if(r2.ok){w.B[r1.id].pair=r2.id;w.B[r2.id].pair=r1.id;}else w.B[r1.id].state='cancelled';}}
  // trips to the next village (Chariot)
  if(F.chariot){for(const p of ppl){if(!p.kin||p.locked||p.ill||p.court>=0&&p.dateDay===day||p.role==='baby'||p.role==='child'||isAway(p,t))continue;
      const sh=shiftFor(w,p,day),sh2=shiftFor(w,p,day+1);if(sh&&p.job!=='keep')continue;
      if(hu(w.seed,p.id,day,251)>=G.tripP)continue;
      const leave=day*DAY+540+Math.floor(hu(w.seed,p.id,day,252)*90);const stay=sh2?(1020+Math.floor(hu(w.seed,p.id,day,253)*120)-540):(DAY+Math.floor(hu(w.seed,p.id,day,254)*DAY));
      const r=book(w,{pid:p.id,pl:V.byType.road[0],start:leave,dur:15,lab:'the road to the next village',kind:'trip',prio:0,noReplan:1});if(r.ok)w.B[r.id].until=leave+stay;}}
  // moving out of a crowded house into an empty one
  const empty=V.homes.filter(h=>w.P[h].hh<0||w.H[w.P[h].hh].members.every(i=>!w.people[i].alive));
  if(empty.length){for(const p of ppl){if(p.locked||p.role!=='adult'||p.spouse>=0||p.age>40||w.H[p.hh].members.filter(i=>w.people[i].alive).length<5||lockedOrKin(w,p))continue;
      if(hu(w.seed,p.id,day,261)<G.moveOutP){moveTo(w,[p],empty.shift(),t);break;}}}
}
function isAway(p,t){const s=segAt(p,t);return !!(s&&s.k==='away'&&s.t1>t);}
function die(w,p,t){
  p.alive=false;p.diedT=t;const V=w.V[p.v],H=w.H[p.hh];
  note(w,'death',[p.id],{n:p.id,age:Math.floor(p.age)},t,H.home);
  if(p.spouse>=0)w.people[p.spouse].spouse=-1;if(p.court>=0){w.people[p.court].court=-1;}
  for(const id of p.bk){const B=w.B[id];if(B.state==='pending'){B.state='missed';B.why='died';}}
  const sh=V.byType.shrine[0],ft=(dayOf(t)+1)*DAY+600;const ids=[];const mourners=new Set(H.members.filter(i=>i!==p.id));for(const k in p.aff)if(p.aff[k]>=30&&w.people[k].v===V.id)mourners.add(+k);
  for(const g of [...mourners].sort((a,b)=>a-b).slice(0,20)){const q=w.people[g];if(!q.alive||q.role==='baby')continue;const r=book(w,{pid:g,pl:sh,start:ft,dur:60,lab:'the funeral of '+p.first,kind:'funeral',prio:2,noReplan:1});if(r.ok)ids.push(r.id);}
  pushEv(w,ft+60,{k:'funeral',a:p.id,ids,pl:sh});}
function moveTo(w,list,homePl,t,wed){
  list=list.map(x=>typeof x==='number'?w.people[x]:x);const V=w.V[list[0].v];let H,fresh=false;
  if(w.P[homePl].hh>=0&&w.H[w.P[homePl].hh].members.some(i=>w.people[i].alive)){H=w.H[w.P[homePl].hh];}else{fresh=true;H={id:w.H.length,v:V.id,home:homePl,name:list[0].name.split(' ').slice(1).join(' '),members:[],purse:10,runs:0,runBy:[]};w.H.push(H);V.hh.push(H.id);w.P[homePl].hh=H.id;w.P[homePl].label='the '+H.name+' house';}
  for(const p0 of list){const p=typeof p0==='number'?w.people[p0]:p0;const old=w.H[p.hh];old.members=old.members.filter(i=>i!==p.id);p.hh=H.id;H.members.push(p.id);p.movedT=t;p.bl=makeLoop(w,p);
    note(w,'moved',[p.id],{n:p.id,pl:H.members.length===1||fresh?'a house of their own':w.P[homePl].label,wed:wed?1:0},t,homePl);}}

// ------------------------------------------------------------------ bookings (appointments)
// o: {pid, pl, start, dur, lab, kind ('quest' | 'wedding' | 'funeral' | 'court' | 'visit' | 'host' | 'trip'), prio (3 quest, 2 life beat, 0 arrangement)}
function book(w,o){
  const p=w.people[o.pid];const kind=o.kind||'quest',prio=o.prio==null?3:o.prio;
  const res=(ok,why,id)=>({ok,why,id});
  if(!p||!p.alive)return res(false,'not living');
  if(o.start<w.t)return res(false,'in the past');
  if(p.locked&&kind!=='quest'&&kind!=='funeral'&&kind!=='visit'&&kind!=='host')return res(false,'cast lock');
  const end=o.start+Math.max(5,o.dur|0);
  if(prio<1){for(let d=dayOf(o.start)-1;d<=dayOf(end)+1;d++){const sh=shiftFor(w,p,d);if(!sh)continue;const g=trav(w,sh.pl,o.pl)+bufOf(p);if(sh.start<end+g&&o.start<sh.end+g)return res(false,'at work then');}}
  for(const id of p.bk){const B=w.B[id];if(B.state!=='pending')continue;
    const gap=trav(w,B.pl,o.pl)+bufOf(p);if(B.start<end+gap&&o.start<B.end+gap){if(B.prio>=prio)return res(false,'double-booked with #'+id+' ('+B.lab+')');}}
  // a higher booking bumps lower ones (and their partners)
  const bumped=[];for(const id of p.bk){const B=w.B[id];if(B.state!=='pending')continue;const gap=trav(w,B.pl,o.pl)+bufOf(p);if(B.start<end+gap&&o.start<B.end+gap){B.state='bumped';B.why='bumped by a higher booking';bumped.push(B);if(B.pair!=null&&w.B[B.pair].state==='pending'){w.B[B.pair].state='cancelled';w.B[B.pair].why='the other side was bumped';bumped.push(w.B[B.pair]);}}}
  const cur=segAt(p,w.t);const from=cur?cur.pl:w.H[p.hh].home;const need=(cur&&cur.k==='walk'?trav(w,cur.a>=0?cur.a:cur.pl,cur.pl):0)+trav(w,from,o.pl);
  const B={id:w.B.length,pid:p.id,pl:o.pl,start:o.start,end,lab:o.lab||'an appointment',kind,prio,state:'pending',made:w.t,arrive:null,late:0,why:null,lead:o.start-w.t,need};
  w.B.push(B);p.bk.push(B.id);p.bk=p.bk.filter(i=>w.B[i].state==='pending'||w.B[i].end>w.t-DAY);
  pushEv(w,end,{k:'bookEnd',id:B.id});
  if(!o.noReplan&&(w.mode==='unbound'||w.mode==='schedules')){replan(w,p,w.t,'booking');for(const b of bumped)if(b.pid!==p.id)replan(w,w.people[b.pid],w.t,'bumped');}
  return res(true,null,B.id);}
function arrivalIn(w,plan,B,id){for(const s of plan){if(s.t1<=B.start-240||s.t0>=B.end)continue;if(s.pl===B.pl&&s.k!=='walk'&&(s.ref===id||s.k==='appt'||s.k==='wait'||s.k==='away'&&B.kind==='trip')&&s.t1>B.start-1)return s.t0;}return null;}
function resolveBooking(w,id,t){
  const B=w.B[id];if(B.state!=='pending')return;const p=w.people[B.pid];
  let arr=null;if(p.alive&&w.mode!=='bound'){arr=arrivalIn(w,p.plan,B,id);if(B.seen!=null&&(arr==null||B.seen<arr))arr=B.seen;}
  if(arr!=null&&arr<B.end){B.arrive=arr;B.late=Math.max(0,arr-B.start);B.state=B.late>0?'late':'ontime';if(B.late>0&&B.lead<B.need+5)B.why='booked too late to reach';}
  else{B.state='missed';
    if(!p.alive)B.why='died';else if(w.mode==='bound')B.why='held in the round (bound)';
    else if(p.ill&&p.ill.bed&&p.ill.t0<B.end&&p.ill.t1>B.start||p.plan.some(s=>s.k==='sick'&&s.t0<B.end&&s.t1>B.start))B.why='ill in bed';
    else if(B.blocked)B.why=B.blocked;
    else if(p.plan.some(s=>s.k==='away'&&s.t0<B.end&&s.t1>B.start))B.why='away in the next village';
    else if(B.lead<B.need+5)B.why='booked too late to reach';
    else B.why='did not come';}
  if(B.kind==='quest'){const code=B.state==='ontime'?'appt_ok':B.state==='late'?'appt_late':'appt_miss';note(w,code,[p.id],{n:p.id,pl:w.P[B.pl].label,lab:B.lab,m:B.late,why:B.why},t,B.pl);}
  if(B.kind==='trip'&&B.state==='missed')B.state='cancelled';
}

// ------------------------------------------------------------------ the clock
function processEvents(w,t){
  let guard=0;
  while(w.evq.has(t)&&guard++<50){const L=w.evq.get(t);w.evq.delete(t);L.sort((a,b)=>a.seq-b.seq);
    for(const e of L)fire(w,e,t);}}
function present(w,pid,pl,t){const p=w.people[pid];if(!p.alive)return false;const s=segAt(p,t);return !!(s&&s.pl===pl&&s.k!=='walk'&&s.t1>t);}
function fire(w,e,t){
  switch(e.k){
    case 'plan':{const p=w.people[e.pid];if(!p.alive||p.planV!==e.v)return;const s=segAt(p,t);
      const a=Object.assign({n:p.id},e.a);if(e.code==='trip_out'){a.days=Math.max(1,Math.round(((s&&s.k==='away'?s.t1:t)-t)/DAY));}
      if(e.code==='trip_cut'&&!a.why)a.why='an appointment';
      note(w,e.code,[p.id],a,t,s?s.pl:-1);break;}
    case 'note':note(w,e.code,e.pids,e.a,t,e.pl);break;
    case 'bookEnd':resolveBooking(w,e.id,t);break;
    case 'quarrel':{if(w.mode!=='unbound')return;const a=w.people[e.a],b=w.people[e.b];if(!present(w,a.id,e.pl,t)||!present(w,b.id,e.pl,t))return;
      if((a.qDay&&a.qDay[b.id]===dayOf(t)))return;if(!cooled(w,'quarrel',e.pl,t))return;w.cool['quarrel@'+e.pl]=t;a.qDay=a.qDay||{};b.qDay=b.qDay||{};a.qDay[b.id]=b.qDay[a.id]=dayOf(t);
      addAff(w,a,b,-10);a.cold[b.id]=dayOf(t)+3;b.cold[a.id]=dayOf(t)+3;note(w,'quarrel',[a.id,b.id],{n:a.id,o:b.id,pl:w.P[e.pl].label},t,e.pl);
      if((a.aff[b.id]||0)<=G.fallAff&&!(a.fell&&a.fell[b.id])){a.fell=a.fell||{};b.fell=b.fell||{};a.fell[b.id]=b.fell[a.id]=1;note(w,'fallout',[a.id,b.id],{n:a.id,o:b.id},t,e.pl);}break;}
    case 'mischief':{if(w.mode!=='unbound')return;const p=w.people[e.a];if(!present(w,p.id,e.pl,t)||!cooled(w,'mischief',e.pl,t))return;w.cool['mischief@'+e.pl]=t;if(e.b>=0&&w.people[e.b].alive)addAff(w,w.people[e.b],p,-6);note(w,'mischief',[p.id].concat(e.b>=0?[e.b]:[]),{n:p.id,what:e.what,pl:w.P[e.pl].label},t,e.pl);break;}
    case 'date':{const A=w.B[e.ba],Bb=w.B[e.bb];const a=w.people[e.a],b=w.people[e.b];
      const ok1=A.state==='ontime'||A.state==='late',ok2=Bb.state==='ontime'||Bb.state==='late';
      if(ok1&&ok2){addAff(w,a,b,6);note(w,'date',[a.id,b.id],{n:a.id,o:b.id,pl:w.P[e.pl].label},t,e.pl);}
      else if(ok1||ok2){const s=ok1?a:b,o=ok1?b:a;addAff(w,s,o,-5);note(w,'stood_up',[s.id,o.id],{n:s.id,o:o.id,pl:w.P[e.pl].label},t,e.pl);}break;}
    case 'wedding':{const a=w.people[e.a],b=w.people[e.b];const came=x=>e.ids.some(i=>w.B[i].pid===x.id&&(w.B[i].state==='ontime'||w.B[i].state==='late'));
      a.engaged=b.engaged=0;
      if(a.alive&&b.alive&&came(a)&&came(b)){a.spouse=b.id;b.spouse=a.id;a.court=b.court=-1;a.marriedT=b.marriedT=t;note(w,'wedding',[a.id,b.id],{n:a.id,o:b.id},t,w.H[a.hh].home);
        // the newlyweds set up house: an empty house if there is one, else the smaller household joins the larger's house
        const V=w.V[a.v];const empty=V.homes.filter(h=>w.P[h].hh<0||w.H[w.P[h].hh].members.every(i=>!w.people[i].alive));
        if(empty.length)moveTo(w,[a,b],empty[0],t,1);else{const ha=w.H[a.hh],hb=w.H[b.hh];const [mv,to]=ha.members.length<=hb.members.length?[a,hb]:[b,ha];moveTo(w,[mv],to.home,t,1);}}
      else if(a.alive&&b.alive){note(w,'wedding_off',[a.id,b.id],{n:a.id,o:b.id},t,w.V[a.v].byType.shrine[0]);}break;}
    case 'funeral':{const k=e.ids.filter(i=>w.B[i].state==='ontime'||w.B[i].state==='late').length;note(w,'funeral',e.ids.map(i=>w.B[i].pid).slice(0,6),{o:w.people[e.a].first,k:k+(k===1?' mourner':' mourners')},t,e.pl);break;}
  }}
// incidents cool down: the same type at the same place at most once per G.cooldown (routines are exempt: they repeat by design)
const cooled=(w,code,pl,t)=>{const k=code+'@'+pl;return w.cool[k]==null||t-w.cool[k]>=G.cooldown;};
function addAff(w,a,b,d){a.aff[b.id]=clamp((a.aff[b.id]||0)+d,-100,100);b.aff[a.id]=clamp((b.aff[a.id]||0)+d,-100,100);}

// one game minute
function stepMinute(w){
  const t=w.t;
  // rain: replan anyone the change touches (the same minute for everyone, watched or not)
  const r=rainAt(w,t);
  if(r!==w.lastRain){w.lastRain=r;if(w.mode==='unbound')rainReplan(w,t,r);}
  if(w.mode!=='bound'){for(const V of w.V)if(md(t)===V.rollT)villageRoll(w,V,t,false);}
  else if(md(t)===G.roll){for(const V of w.V)archiveDay(w,V,t);}
  processEvents(w,t);
  if(t%60===0)hourly(w,t);
  lodAndNear(w,t);
  w.t++;}
function rainReplan(w,t,raining){
  for(const p of w.people){if(!p.alive||p.role==='baby')continue;const s=segAt(p,t);if(!s)continue;
    let hit=false;
    if(raining){if(s.k==='walk'){const nx=p.plan[segIdx(p.plan,t)+1];hit=!!(nx&&nx.t0===s.t1&&!w.P[nx.pl].indoor&&ACT[nx.k].intr);}
      else hit=!w.P[s.pl].indoor&&!!ACT[s.k].intr;
      if(!hit){const i=segIdx(p.plan,t);for(let j=i+1;j<p.plan.length&&p.plan[j].t0<t+90;j++){const q=p.plan[j];if(q.k!=='walk'&&!w.P[q.pl].indoor&&ACT[q.k].intr){hit=true;break;}}}
      if(!w.P[s.pl>=0?s.pl:0].indoor&&s.k!=='away')p.wetDay=dayOf(t);}
    else hit=s.k==='shelter'||(s.k==='walk'&&s.why==='rain');
    if(hit)replan(w,p,t,raining?'rain':'dry');}}
function hourly(w,t){
  // far detail: evaluate each person's plan once an hour (a dot on the map); nothing is mutated
  for(const p of w.people){if(!p.alive){p.hourPl=-2;continue;}const s=w.mode==='bound'?null:segAt(p,t);p.hourPl=s?(s.k==='walk'?s.a:s.pl):-1;p.hourT=t;}}
// near detail: inside the Fool's radius people walk the paths and stop to talk to friends on the road
function lodAndNear(w,t){
  const F=w.fool,V=w.V[F.v],r2=F.r*F.r,walkers=[];
  for(const id of V.people){const p=w.people[id];if(!p.alive){p.fine=false;continue;}const q=posAt(w,p,t);const f=F.r>0&&((q.x-F.x)**2+(q.z-F.z)**2)<=r2;p.fine=f;
    if(f&&w.mode==='unbound'&&q.k==='walk'&&!p.lag&&t-p.chatT>120)walkers.push([p,q]);}
  for(let i=0;i<walkers.length;i++)for(let j=i+1;j<walkers.length;j++){const [a,qa]=walkers[i],[b,qb]=walkers[j];
    if(a.lag||b.lag)continue;if((qa.x-qb.x)**2+(qa.z-qb.z)**2>G.chatR*G.chatR)continue;if((a.aff[b.id]||0)<G.chatAff||(b.aff[a.id]||0)<G.chatAff)continue;
    if(!slack(w,a,t)||!slack(w,b,t))continue;
    const d=G.chatMin+Math.floor(hu(w.seed,a.id*131+b.id,t,601)*(G.chatMax-G.chatMin+1));
    for(const p of [a,b]){p.lag={t0:t,t1:t+d,with:p===a?b.id:a.id};p.chatT=t;}w.stat.chats++;}
  for(const id of V.people){const p=w.people[id];if(!p.lag)continue;
    // the ablation (absorb off): a person who fell behind does not hurry; they replan the rest of the day from where they stand
    if(!w.absorb){if(t>=p.lag.t1){p.lag=null;replan(w,p,t,'late');}continue;}
    if(t>p.lag.t1&&lagAt(p,t)<=0)p.lag=null;}
}
function slack(w,p,t){const s=segAt(p,t);if(!s)return false;const i=segIdx(p.plan,t);const nx=p.plan[i+1];if(nx&&(nx.k==='work'||nx.k==='appt'||nx.k==='wait'||nx.ref>=0)&&nx.t0-t<30)return false;return true;}
function tick(w,minutes){const t0=Date.now();for(let i=0;i<minutes;i++)stepMinute(w);return Date.now()-t0;}

// ------------------------------------------------------------------ the archive: day logs, plausibility, social ties
function sampleBin(w,p,t){ // [place code, activity index]
  if(!p.alive)return [-2,0];
  if(w.mode==='bound'||(p.plan.length&&t<p.plan[0].t0)||!p.plan.length){const b=boundState(w,p,t);return [b.walk?-1:b.pl,AIDX.held];}
  const s=segAt(p,t);if(!s)return [-3,0];if(s.k==='walk')return [-1,AIDX.walk];if(s.k==='away')return [-4,AIDX.away];return [s.pl,AIDX[s.k]];}
function archiveDay(w,V,t){
  const d=pday(t)-1,t0=t-DAY;if(d<0)return;
  if(w.logs){let L=w.dayLog.get(d);const cap=w.people.length+32;if(!L||L.cap<cap){const nl={cap,pl:new Int16Array(cap*NBIN).fill(-3),k:new Uint8Array(cap*NBIN)};if(L){nl.pl.set(L.pl);nl.k.set(L.k);}L=nl;w.dayLog.set(d,L);}
    for(const id of V.people){const p=w.people[id];for(let b=0;b<NBIN;b++){const r=sampleBin(w,p,t0+b*BIN);L.pl[id*NBIN+b]=r[0];L.k[id*NBIN+b]=r[1];}}
    for(const k of [...w.dayLog.keys()])if(k<d-9)w.dayLog.delete(k);}
  if(w.mode!=='unbound')return;
  // plausibility stats from the realized plan
  let S=w.dayStats.get(d);if(!S){S=new Map();w.dayStats.set(d,S);}
  for(const id of V.people){const p=w.people[id];if(!p.alive||p.role==='baby')continue;const st={sleep:0,meals:0,work:0,walk:0,away:0,stuck:0,sleptBy:-1};let run={pl:-9,t:0};
    for(const s of p.plan){const a=Math.max(s.t0,t0),b=Math.min(s.t1,t);if(b<=a)continue;const m=b-a;
      if((s.k==='sleep'||s.k==='nap')&&s.t0>t0)st.sleep+=s.t1-s.t0;if(s.k==='sick')st.sick=(st.sick||0)+m;if(s.k==='work')st.work+=m;if(s.k==='walk')st.walk+=m;if(s.k==='away')st.away+=m;if(ACT[s.k].meal&&s.t0>=t0)st.meals++;
      // stuck: same place, an urgent need, no activity that serves it
      if(s._n&&s.k!=='walk'&&s.k!=='away'&&s.k!=='sick'){const urg=s._n.some((v,i)=>v<G.urgent&&!(s._r[i]>0));if(urg){if(run.pl===s.pl)st.stuck=Math.max(st.stuck,b-run.t);else run={pl:s.pl,t:a};}else run={pl:-9,t:0};}}
    S.set(id,st);}
  for(const k of [...w.dayStats.keys()])if(k<d-30)w.dayStats.delete(k);
  // ties grow with shared hours (from yesterday's realized plans, so the same whether anyone watched)
  const byPl=new Map();for(const id of V.people){const p=w.people[id];if(!p.alive)continue;for(const s of p.plan){if(s.k==='walk'||s.k==='away'||s.k==='sleep'||s.k==='baby')continue;const a=Math.max(s.t0,t0),b=Math.min(s.t1,t);if(b-a<5)continue;const L=byPl.get(s.pl)||[];L.push([id,a,b]);byPl.set(s.pl,L);}}
  const acc=new Map();
  for(const [pl,L] of byPl){const home=w.P[pl].type==='home';L.sort((x,y)=>x[1]-y[1]||x[0]-y[0]);
    for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length&&L[j][1]<L[i][2];j++){const [a,a0,a1]=L[i],[b,b0,b1]=L[j];if(a===b)continue;const ov=Math.min(a1,b1)-Math.max(a0,b0);if(ov<=0)continue;
      const k=Math.min(a,b)*100003+Math.max(a,b);acc.set(k,(acc.get(k)||0)+ov*(home?0.3:1));}}
  for(const [k,m] of [...acc].sort((x,y)=>x[0]-y[0])){const a=w.people[Math.floor(k/100003)],b=w.people[k%100003];
    const comp=0.6+0.4*(1-Math.abs(a.tr.soc-b.tr.soc))+0.4*(hu(w.seed,Math.floor(k/100003),k%100003,311)-0.5);
    const before=Math.min(a.aff[b.id]||0,b.aff[a.id]||0);addAff(w,a,b,G.socialPerHour*m/60*comp*Math.max(0,1-Math.max(0,before)/100));const after=Math.min(a.aff[b.id],b.aff[a.id]);
    if(before<G.friendAff&&after>=G.friendAff&&a.hh!==b.hh&&a.role!=='baby'&&b.role!=='baby'&&!(a.fr&&a.fr[b.id])){a.fr=a.fr||{};a.fr[b.id]=1;note(w,'friends',[a.id,b.id],{n:a.id,o:b.id},t,w.H[a.hh].home);}}
  // ties fade a little without contact
  for(const id of V.people){const p=w.people[id];for(const k in p.aff){const q=w.people[k];if(q.hh===p.hh)continue;p.aff[k]*=0.98;if(Math.abs(p.aff[k])<0.5)delete p.aff[k];}}
  for(const hid of V.hh){const H=w.H[hid];let wage=0;for(const id of H.members){const st=S.get(id);if(st)wage+=Math.round(st.work/60*2);}H.purse=clamp(H.purse+wage-2*H.members.length/3|0,0,200);}
}

// ------------------------------------------------------------------ modes
function setMode(w,mode){
  const t=w.t,prev=w.mode;if(mode===prev)return;
  w.prevMode=prev;w.modeT=t;
  if(mode==='bound'){
    for(const p of w.people){if(!p.alive)continue;const q=posAt(w,p,t);p.n=needsAt(w,p,t);const pts=q.off?walkPts(w,p,w.V[p.v].byType.road[0],p.bl.an[0]):walkPts(w,p,-1,p.bl.an[0],q.x,q.z);
      const d=Math.ceil(polyLen(pts)/G.walk);p.bl.ret={pts,t0:t,t1:t+d};p.bl.ph=t+d;p.plan=[];p.planV++;p.lag=null;}
    w.mode='bound';return;}
  if(prev==='bound'){
    w.mode=mode;
    for(const p of w.people){if(!p.alive)continue;const b=boundState(w,p,t);p.bl.ret=null;
      let start;const n=p.n.slice();
      if(b.walk){const q=along(b.pts,b.f);start={t,n,pl:b.pl,from:[q[0],q[1]]};}
      else start={t,n,pl:b.pl};
      const pick=mode==='schedules'?schedPick:lifePick;let pre=[];
      if(mode==='unbound'&&!b.walk){const d=1+Math.floor(hu(w.seed,p.id,t,701)*14);pre=[{t0:t,t1:t+d,k:'wake',pl:b.pl,why:'woke',wa:null,ref:-1}];start.t=t+d;start.prevK='wake';}
      const segs=buildPlan(w,p,start,nextRoll(w,p,t),pick);
      p.plan=pre.concat(segs);p.planV++;p.n0=n;p.lag=null;cacheNeeds(w,p,0);afterPlan(w,p,segs,t);
      if(mode==='unbound'){pushEv(w,t,{k:'plan',pid:p.id,v:p.planV,code:'woke',a:{}});}}
    for(const V of w.V){villageDay(w,V,t);}
    return;}
  // schedules <-> unbound: everyone replans from where they stand (the A/B switch)
  w.mode=mode;for(const V of w.V)villageDay(w,V,t);
  for(const p of w.people){if(!p.alive)continue;if(mode==='unbound'){/* needs were frozen under schedules */}replan(w,p,t,'mode');}}
function villageDay(w,V,t){const day=dayOf(t);const bk=(V.jobs.baker||[]).concat(V.jobs.bakehand||[]).map(i=>w.people[i]).filter(q=>q.alive);
  const sh=bk.map(q=>shiftFor(w,q,day)).filter(Boolean);V.bread=sh.length?[Math.min(...sh.map(s=>s.start))+60,day*DAY+840]:null;
  V.inn=[];for(const i of (V.jobs.innkeeper||[]).concat(V.jobs.server||[])){const q=w.people[i];const s=q.alive&&shiftFor(w,q,day);if(s)V.inn.push([s.start+20,s.end]);}
  V.market=G.marketDays.indexOf(day%WEEK)>=0;V.festival=w.flags.hierophant&&day%G.festivalEvery===G.festivalEvery-1;}
function setFlag(w,k,v){w.flags[k]=v?1:0;if(k==='death')w.flags.births=v?1:0;} // births follow Death (and can then be switched off on their own)
function setRain(w,mode){w.rain=mode;}

// ------------------------------------------------------------------ reading a person: why, line, plan
const PLACE_PHRASE=(w,pl)=>pl>=0?w.P[pl].label:'the road';
function whyLine(w,p,t){
  if(!p.alive)return 'gone';
  if(w.mode==='bound'){const b=boundState(w,p,t);return (b.walk?'walking the round to '+PLACE_PHRASE(w,b.pl):'at '+PLACE_PHRASE(w,b.pl))+': held in the same round, over and over';}
  const s=segAt(p,t);if(!s)return 'between plans';
  const i=segIdx(p.plan,t),prev=p.plan[i-1],next=p.plan[i+1];
  const where=s.k==='walk'?'on the way to '+PLACE_PHRASE(w,s.pl):s.k==='away'?'in the next village':'at '+PLACE_PHRASE(w,s.pl);
  const after=prev&&prev.k==='work'&&prev.t1>t-90?' after '+(JOBS[p.job]?JOBS[p.job].verb.replace(/^(at|in|on|with|behind) /,'')+'':'work'):'';
  let r;
  switch(s.why){
    case 'shift':r='shift '+(JOBS[p.job]?JOBS[p.job].verb:'')+' until '+fmtT(shiftEnd(w,p,t));break;
    case 'early':r='early for the shift; it starts at '+fmtT(next?next.t0:t);break;
    case 'booked':r='booked: '+(s.wa||'an appointment')+(s.ref>=0&&w.B[s.ref]?' at '+fmtT(w.B[s.ref].start):'');break;
    case 'supper':r='supper with the household';break;
    case 'bedtime':r='bedtime';break;case 'the bell':r='the bell has rung for sleep';break;
    case 'ill':r='ill, keeping to bed';break;case 'trip':r='visiting their '+(p.kin||'family');break;case 'cart':r='the carter\'s run';break;
    case 'errand':r='the larder is low: bread';break;case 'market day':r='market day';break;case 'festival':r='the festival';break;
    case 'regular night':r='a regular night at the inn';break;case 'rain':r='out of the rain';break;case 'woke':r='waking from the round';break;
    case 'schedule':r='schedule: '+(s.wa||'')+' hours';break;case 'baby':r='a baby, minded at home';break;case 'nothing':r='nothing pressing; waiting it out';break;
    default:r=(s.why||'')+after;}
  return where+': '+r;}
function shiftEnd(w,p,t){const s=shiftFor(w,p,dayOf(t));return s?s.end:t;}
function fill(str,o){return str.replace(/\{(\w+)\}/g,(m,k)=>o[k]!=null?o[k]:'');}
function lineFor(w,p,t){
  if(!p.alive)return null;const h=k=>hu(w.seed,p.id,Math.floor(t/30),k);
  if(w.mode==='bound')return ['...','Same as ever.','Mm.','The usual.'][Math.floor(h(1)*4)];
  const s=segAt(p,t);if(!s)return null;
  if(w.mode==='schedules')return s.why==='booked'?'Wanted at '+PLACE_PHRASE(w,s.pl)+'.':['Morning.','Good day.','Evening.'][md(t)<720?0:md(t)<1080?1:2];
  const n=needsAt(w,p,t);
  if(s.k==='away')return null;
  if(s.k==='baby')return null;
  // recent events of one's own come first: the life bark
  for(let i=p.diary.length-1;i>=0;i--){const e=w.ledger[p.diary[i]];if(t-e.t>240)break;const E=EVT[e.code];if(!E)continue;
    const mine=e.p[0]===p.id;const pool=mine?E.lines:(E.other||E.lines);if(!pool||!pool.length)continue;
    const o=e.p.find(x=>x!==p.id);const oq=o!=null?w.people[o]:null;
    return fill(pool[Math.floor(h(2)*pool.length)],{n:e.a.n||'',o:oq?oq.first:(e.a.o||''),pl:e.a.pl||PLACE_PHRASE(w,e.pl),kin:p.kin||'family',work:e.a.work||'work',why:e.a.why||'',what:e.a.what||'',h:w.H[p.hh].name});}
  if(s.ref>=0&&w.B[s.ref]){const B=w.B[s.ref];if(B.kind==='wedding')return 'Lovely day for it.';if(B.kind==='funeral')return 'Quiet now. Hats off.';if(B.kind==='court')return 'Walking out with '+B.lab.replace('walking out with ','')+'. Don\'t stare.';
    if(B.kind==='visit')return 'Just '+B.lab+'.';if(B.kind==='host')return 'Company coming. Put the kettle on.';
    if(s.k!=='walk'&&s.pl===B.pl)return rainAt(w,t)&&!w.P[B.pl].indoor?'Standing in the rain for a promise.':(t<B.start?'Early. I was told '+fmtT(B.start)+'.':'Here, as promised. Now what?');
    return 'Wanted at '+PLACE_PHRASE(w,B.pl)+'. Mustn\'t be late.';}
  for(const id of p.bk){const B=w.B[id];if(B.state==='pending'&&B.kind==='quest'&&B.start-t<180&&B.start>t)return 'I\'m wanted at '+PLACE_PHRASE(w,B.pl)+' at '+fmtT(B.start)+'.';}
  if(p.ill)return p.ill.bed?'Can\'t lift my head today.':'This cough won\'t shift.';
  const V=w.V[p.v];
  if(s.k==='walk'&&s.pl===V.byType.road[0])return 'Off to my '+(p.kin||'cousin')+'\'s in the next village.';
  if(s.k==='buy_bread'||s.why==='errand')return V.bread?'Two loaves, and don\'t let her give me the burnt one.':'Bread\'s late. The oven\'s cold.';
  if(s.wa==='thin')return 'Thin supper tonight. Nothing in the larder.';
  if(rainAt(w,t)){if(s.k==='shelter'||s.why==='rain')return 'I\'ll wait it out. It never lasts.';if(s.k==='walk'||!w.P[s.pl].indoor)return 'Wet as a herring out here.';}
  if(p.court>=0)return 'Walking out with '+w.people[p.court].first+', if you must know.';
  if(p.marriedT>=0&&t-p.marriedT<7*DAY)return 'Married a week and still smiling.';
  if(p.lag&&t<p.lag.t1)return 'Stopped for a word with '+w.people[p.lag.with].first+'.';
  if(n[FO]<25)return 'Could eat a horse, saddle and all.';
  if(n[RE]<20)return 'On my feet since before the birds.';
  const JL={baker:['Up at four, and the loaves still rise slow.'],bakehand:['Flour in my ears again.'],smith:['Hot work at the forge today.'],miller:['Wheel\'s turning sweet today.'],farmhand:['Fields don\'t weed themselves.'],fisher:['River\'s giving, a little.'],
    innkeeper:['Mind the step. Mind the bill.'],server:['Two ales, one stew, no peace.'],carter:['Road\'s long. The horse is patient.'],washer:['Cold water, red hands, clean shirts.'],herder:['They wander. I follow. That\'s the job.']};
  if(s.k==='work'&&JL[p.job])return JL[p.job][0];
  const AL={inn_eve:'One more, then home.',fishing:'Not biting. Never mind.',shrine:'Quiet here. I like quiet.',play:'Can\'t catch me!',stroll:'Water\'s high today.',market:'Market\'s in. Mind your purse.',festival:'Music tonight! Wear your good shoes.',
    eat_home:'Sit down, it\'s getting cold.',eat_inn:'Stew\'s good today. Don\'t tell the cook.',chat:'Heard the latest? No? Sit down.',fetch_water:'Bucket\'s heavier every day.',tidy:'A house doesn\'t keep itself.',help:'I\'m helping. Mostly.',wash:'Cold, but you feel the better for it.',
    sleep:'Zzz.',nap:'Just resting my eyes.',sit_home:'Feet up, kettle on.',wait:'Early. Better than late.',lunch:'Bread and cheese. The good life.',walk:'Can\'t stop, sorry.',shelter:'I\'ll wait it out. It never lasts.',wake:'Was I asleep?',sched:'Good day.'};
  return AL[s.k]||(md(t)<720?'Morning.':md(t)<1080?'Good day.':'Evening.');}
function planFor(w,p,t,hours){ // the plan from now: firm items are bookings and shifts
  if(w.mode==='bound'){const out=[];let tt=t;for(let i=0;i<8&&tt<t+hours*60;i++){const b=boundState(w,p,tt);out.push({t:tt,lab:(b.walk?'walk to ':'at ')+PLACE_PHRASE(w,b.pl),firm:true});tt=b.t1;}return out;}
  const i=Math.max(0,segIdx(p.plan,t));const out=[];
  for(let j=i;j<p.plan.length&&p.plan[j].t0<t+hours*60;j++){const s=p.plan[j];if(s.k==='walk')continue;out.push({t:s.t0,t1:s.t1,lab:ACT[s.k].lab+' — '+PLACE_PHRASE(w,s.pl),why:s.why,firm:s.why==='shift'||s.why==='booked'||s.k==='away',k:s.k});}
  return out;}

// ------------------------------------------------------------------ comparisons and metrics helpers
function dayRow(w,pid,d){const L=w.dayLog.get(d);if(!L||pid>=L.cap)return null;return {pl:L.pl.subarray(pid*NBIN,(pid+1)*NBIN),k:L.k.subarray(pid*NBIN,(pid+1)*NBIN)};}
function dayDiff(a,b){if(!a||!b)return null;let d=0,n=0;for(let i=0;i<NBIN;i++){if(a.pl[i]===-3||b.pl[i]===-3)continue;n++;if(a.pl[i]!==b.pl[i])d++;}return n?d/n:null;}
function ledgerKey(w){return w.ledger.map(e=>e.t+':'+e.code+':'+e.p.join(',')).join('|');}

// ------------------------------------------------------------------ save and load
function save(w){
  const strip=(k,v)=>(k[0]==='_'?undefined:v);
  return JSON.stringify({v:1,seed:w.seed,t:w.t,mode:w.mode,flags:w.flags,rain:w.rain,fool:w.fool,absorb:w.absorb,nV:w.nV,seq:w.seq,lastRain:w.lastRain,prevMode:w.prevMode,modeT:w.modeT,
    P:w.P.map(P=>[P.hh,P.label]),V:w.V.map(V=>({bread:V.bread,inn:V.inn,market:V.market,festival:V.festival,hh:V.hh,jobs:V.jobs,lastMischief:V.lastMischief||null,lastRoll:V.lastRoll})),
    H:w.H,people:w.people.map(p=>Object.assign({},p,{bl:{ph:p.bl.ph,ret:p.bl.ret}})),B:w.B,evq:[...w.evq].sort((a,b)=>a[0]-b[0]),
    ledger:w.ledger,cool:w.cool},strip);}
function load(str,o){
  const S=JSON.parse(str);const w=createWorld({seed:S.seed,villages:S.nV,mode:'bound',start:S.t,logs:o&&o.logs!=null?o.logs:true});
  Object.assign(w,{t:S.t,mode:S.mode,flags:S.flags,rain:S.rain,fool:S.fool,absorb:S.absorb,seq:S.seq,lastRain:S.lastRain,prevMode:S.prevMode,modeT:S.modeT,H:S.H,B:S.B,ledger:S.ledger,cool:S.cool||{}});
  S.P.forEach((x,i)=>{w.P[i].hh=x[0];w.P[i].label=x[1];});
  S.V.forEach((x,i)=>Object.assign(w.V[i],x));
  w.people=S.people.map(p=>{const bl=p.bl;const q=Object.assign({},p);q.bl=null;return q;});
  w.V.forEach(V=>V.people=[]);w.people.forEach(p=>w.V[p.v].people.push(p.id));
  w.people.forEach((p,i)=>{const sb=S.people[i].bl;p.bl=makeLoop(w,p);p.bl.ph=sb.ph;p.bl.ret=sb.ret;cacheNeeds(w,p,0);});
  w.evq=new Map(S.evq);w.occ=new Map();
  for(const p of w.people){if(!p.alive)continue;for(const s of p.plan){if(s.k==='walk')continue;const L=w.occ.get(s.pl)||[];L.push({pid:p.id,v:p.planV,t0:s.t0,t1:s.t1,k:s.k});w.occ.set(s.pl,L);}}
  return w;}

const api={G,DAY,WEEK,YEAR_DAYS,BIN,NBIN,NEEDS,ACT,AKEYS,AIDX,JOBS,EVT,TPL,PL,HOMES,ST,riverX,hu,fmtT,md,dayOf,pday,WDN,
  createWorld,tick,stepMinute,setMode,setFlag,setRain,book,replan,rainAt,daylight,posAt,boundState,needsAt,segAt,segIdx,lagAt,whyLine,lineFor,planFor,diaryText,
  dayRow,dayDiff,ledgerKey,save,load,trav,shiftFor,walkPts,slot};
root.TarrockVillage=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
