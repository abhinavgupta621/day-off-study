// The route: an endless, seeded list of legs, and the train that runs along it.
const opt = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const SEED = opt.seed ? +opt.seed : Math.floor(Math.random()*1e6);
const CRUISE = 620, ACC = 62, DWELL = 11, MIN_PER_SEC = 2, BLEND = 4500;

function hash(i, salt=0){
  let x = Math.imul((i|0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + SEED*31 + 17, 0xc2b2ae35);
  x = Math.imul(x ^ x>>>15, 0x2c1b3c6d); x = Math.imul(x ^ x>>>12, 0x297a2d39);
  return ((x ^ x>>>15)>>>0)/4294967296;
}
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
function noise(x,salt=0){const i=Math.floor(x);return lerp(hash(i,salt),hash(i+1,salt),smooth(x-i))}
const fbm=(x,s)=>noise(x,s)*.58+noise(x*2.1,s+1)*.28+noise(x*4.7,s+2)*.14;

const RGB={};
const rgb=h=>RGB[h]||(RGB[h]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;

const legs=[], stations=[{s:0,name:'Morrow Junction'}], used={};
const forced=opt.biomes?opt.biomes.split(','):['wheat','coast'];
function addLeg(){
  const i=legs.length, start=i?legs[i-1].end:0, keys=Object.keys(BIOMES);
  let b=forced[i];
  if(!b){
    const recent=legs.slice(-4).map(l=>l.biome), pool=keys.filter(k=>!recent.includes(k));
    b=pool[Math.floor(hash(i,900)*pool.length)];
  }
  const len=i?36000+hash(i,901)*15000:33000, d=BIOMES[b], r=hash(i,902);
  let rain=0,fog=0,snowing=0,cloud=hash(i,903)*.35;
  if(b==='snow'){snowing=r<.7?1:0;cloud=.45}
  else if(i>1){ if(r<.24){rain=1;cloud=.95} else if(r<.36){fog=1;cloud=.5} else if(r<.55)cloud=.6 }
  if(opt.wx){rain=+(opt.wx==='rain');fog=+(opt.wx==='fog');cloud=rain?.95:cloud}
  const leg={i,biome:b,start,end:start+len,land:d.land.map(rgb),
    p:{m:d.m,h:d.h,w:d.w,tree:d.tree,house:d.house,fence:d.fence,rain,fog,snowing,cloud}};
  const mid=start+len*(.35+hash(i,904)*.25);
  if(d.w) leg.bridge=[mid,mid+3600];
  else if(b==='mountain'||(b==='snow'&&hash(i,905)<.5)) leg.tunnel=[mid,mid+4600];
  else if(hash(i,906)<.45||i===0) leg.passing=start+len*.62;
  legs.push(leg);
  const n=used[b]=(used[b]??Math.floor(hash(keys.indexOf(b),907)*5))+1;
  stations.push({s:leg.end,name:d.stations[n%5]});
}
const ensure=n=>{while(legs.length<=n)addLeg()};
ensure(8);

let lastLeg=0;
function legAt(s){
  let i=lastLeg;
  while(i>0&&s<legs[i].start)i--;
  while(s>=legs[i].end){i++;ensure(i+1)}
  return legs[lastLeg=i];
}
const B={a:null,b:null,t:0};
function blendAt(s){
  const l=legAt(s); B.a=B.b=l;B.t=0;
  if(s>l.end-BLEND){ensure(l.i+1);B.b=legs[l.i+1];B.t=smooth((s-l.end+BLEND)/(2*BLEND))}
  else if(l.i&&s<l.start+BLEND){B.a=legs[l.i-1];B.t=smooth(.5+(s-l.start)/(2*BLEND))}
  return B;
}
function P(s,k){const b=blendAt(s);return b.t?lerp(b.a.p[k],b.b.p[k],b.t):b.a.p[k]}
function landAt(s,k){const b=blendAt(s);return b.t?mix(b.a.land[k],b.b.land[k],b.t):b.a.land[k]}
function biomeNear(s,h){const b=blendAt(s);return BIOMES[(h<b.t?b.b:b.a).biome]}
function bridgeAt(s){const b=legAt(s).bridge;return b?smooth((s-b[0]+700)/900)*smooth((b[1]+700-s)/900):0}

const T={s:0,v:0,a:0,hour:16.8,cur:0,dwell:5,passing:null,passed:-1,clock:0};
function inTunnel(){const t=legAt(T.s).tunnel;return !!t&&T.s>t[0]-300&&T.s<t[1]+300}

function step(dt,on={}){
  T.clock+=dt; T.hour=(T.hour+dt*MIN_PER_SEC/60)%24; ensure(T.cur+6);
  const v0=T.v, leg=legs[T.cur];
  if(T.dwell>0){
    T.dwell-=dt;T.v=0;
    if(T.dwell<=0){ if(T.s>=leg.end-1)T.cur++; on.depart?.() }
  } else {
    const d=leg.end-T.s;
    T.v=Math.max(6,Math.min(T.v+ACC*dt,CRUISE,Math.sqrt(2*ACC*d)));
    T.s+=T.v*dt;
    if(leg.end-T.s<1.2){T.s=leg.end;T.v=0;T.dwell=DWELL;on.arrive?.(stations[T.cur+1])}
  }
  T.a=lerp(T.a,(T.v-v0)/dt,.2);
  if(leg.passing&&T.passed<leg.i&&T.s>leg.passing){T.passed=leg.i;T.passing=2600;on.passing?.()}
  if(T.passing!==null){T.passing-=(T.v+850)*dt;if(T.passing<-4600)T.passing=null}
}
// Seconds until the train stands at the end of the current leg.
function secondsToStop(){
  const d=legs[T.cur].end-T.s;
  if(d<=1)return 0;
  if(T.v>5&&d<=T.v*T.v/(2*ACC)+2)return Math.sqrt(2*d/ACC);
  return Math.max(0,T.dwell)+d/CRUISE+CRUISE/(2*ACC)+(CRUISE-T.v)**2/(2*ACC*CRUISE);
}
const legSeconds=i=>(legs[i].end-legs[i].start)/CRUISE+CRUISE/ACC+DWELL;
const hhmm=h=>{const m=Math.floor(((h%24+24)%24)*60+1e-6);return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
