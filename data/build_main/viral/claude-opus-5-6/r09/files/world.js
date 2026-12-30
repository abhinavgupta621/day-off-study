// The country, the timetable and the light. Everything is a pure function of time and seed.
'use strict';
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const hashParts=location.hash.slice(1).split('@');
let SEED=parseInt(hashParts[0])||1000+Math.floor(Math.random()*9000);
const START_AT=parseFloat(hashParts[1])||0;

function rnd(a,b=0,c=0){ // 0..1 from integers
  let h=(SEED*374761393+a*668265263+b*2147483647+c*1274126177)|0;
  h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,2246822519);
  return ((h^h>>>16)>>>0)/4294967296;
}
function noise(x,s){const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return lerp(rnd(i,s),rnd(i+1,s),u)}
const fbm=(x,s)=>noise(x,s)*.58+noise(x*2.1,s+1)*.28+noise(x*4.7,s+2)*.14;
function shuffle(a,salt){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(i,salt,77)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const pick=(a,x,y=0)=>a[Math.floor(rnd(x,y,55)*a.length)];

// ---- route ----
const LEGS=5, V=520, ACC=40, D=50000, DWELL=13, TA=V/ACC, DA=V*V/(2*ACC);
const TLEG=2*TA+(D-2*DA)/V, FIRST_WAIT=7;
const T_END=FIRST_WAIT+LEGS*TLEG+(LEGS-1)*DWELL;
const stationPos=k=>k*D;
const arriveT=k=>k===0?0:FIRST_WAIT+k*TLEG+(k-1)*DWELL;
const departT=k=>k===0?FIRST_WAIT:arriveT(k)+DWELL;
let kinds,stations,sights;
const NAMES=[['Little Orrin','Marrowby','Saint Ebb','Hollin Road'],['Upper Quill','Low Wick','Vessel Halt','Ninefields'],
 ['Candle Cross','Thorn Junction','Owlsey','Lantern Hill'],['Tarn End','Coldwater','Stillmere','Far Pell'],
 ['Gannet Bridge','Saltley','Harrow Marsh','Eastering'],['Morrow Sands']];
const WAITING=['cello','hug','cat','suitcase','guard','umbrella'];

function motion(t){ // -> position, speed, leg index, stopped station or -1
  t=clamp(t,0,T_END);
  for(let k=0;k<LEGS;k++){
    const d=departT(k), a=arriveT(k+1);
    if(t<d)return{pos:k*D,v:0,leg:k,at:k};
    if(t<a){
      const u=t-d,r=a-t;
      if(u<TA)return{pos:k*D+ACC*u*u/2,v:ACC*u,leg:k,at:-1};
      if(r<TA)return{pos:(k+1)*D-ACC*r*r/2,v:ACC*r,leg:k,at:-1};
      return{pos:k*D+DA+(u-TA)*V,v:V,leg:k,at:-1};
    }
  }
  return{pos:LEGS*D,v:0,leg:LEGS-1,at:LEGS};
}
const minutesAt=t=>530*clamp(t/T_END);
function clockAt(t){const m=(21*60+20+Math.floor(minutesAt(t)))%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}

// ---- land ----         mtn hill drop sea tree conif house snow
const LAND={ fields:  [ 45, 1,  0, 0, .26,.15,.22, 0],
             forest:  [ 90,1.2, 0, 0, .92,.75,.04, 0],
             mountain:[270,1.5, 0, 0, .46, 1 ,.05, 1],
             lake:    [150,.6,  1, 0, .30,.5, .08, 0],
             coast:   [  0,.35, 1, 1, .07,.2, .08, 0]};
const LAYERS=[{p:.015,f:.0042},{p:.05,f:.0045,base:517,amp:44,drop:0},{p:.12,f:.004,base:512,amp:40,drop:190},
 {p:.28,f:.0034,base:592,amp:48,drop:104},{p:.55,f:.0026,base:668,amp:38,drop:24},{p:1,f:.004,base:737,amp:10,drop:0}];

function land(t){
  t=clamp(t,0,LEGS*D-1);
  const k=Math.floor(t/D), into=t-k*D, left=D-into, R=7000;
  let o=LAND[kinds[k]], b=null, f=0;
  if(into<R&&k>0){b=LAND[kinds[k-1]];f=.5*smooth(1-into/R)}
  else if(left<R&&k<LEGS-1){b=LAND[kinds[k+1]];f=.5*smooth(1-left/R)}
  const P=o.slice(); if(b)for(let i=0;i<8;i++)P[i]=lerp(o[i],b[i],f);
  let tn=smooth(1-Math.min(into,left)/R); if(k===LEGS-1&&left<into)tn*=.3;
  P[1]=lerp(P[1],.5,tn);P[2]*=1-.8*tn;P[4]=lerp(P[4],.16,tn);P[6]=lerp(P[6],.92,tn);
  return P;
}
function groundY(i,lx,P){
  const L=LAYERS[i]; P=P||land(lx/L.p);
  const n=fbm(lx*L.f+i*91,i*10);
  if(i===0){const r=1-Math.abs(2*n-1);return 522-P[0]*(.25+.85*r*r+.12*noise(lx*.05,5))+(P[3]>.5?20:0)}
  return L.base-L.amp*P[1]*n+L.drop*P[2]+(i===1?46*P[3]:0);
}

// ---- light ----
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
//  minute, sky top, sky middle, horizon, near land, darkness
const LIGHT=[[0,'#2b3a69','#8d6288','#f0a274','#1d1b30',.45],[45,'#17214a','#4d416f','#b56d6d','#12142a',.8],
 [95,'#0a1129','#172547','#34486e','#070c1a',1],[365,'#0a1230','#182a50','#3a5078','#070d1b',1],
 [418,'#182a56','#4c6594','#b9929a','#101a2b',.75],[462,'#3b629c','#c79aa2','#ffc184','#1f2b3a',.3],
 [530,'#69a3d2','#b9d7e2','#ffe9c4','#38544a',0]].map(r=>[r[0],hex(r[1]),hex(r[2]),hex(r[3]),hex(r[4]),r[5]]);
function lightAt(m){
  let i=0;while(i<LIGHT.length-2&&m>LIGHT[i+1][0])i++;
  const a=LIGHT[i],b=LIGHT[i+1],f=clamp((m-a[0])/(b[0]-a[0]));
  return{top:mix(a[1],b[1],f),mid:mix(a[2],b[2],f),hor:mix(a[3],b[3],f),near:mix(a[4],b[4],f),dark:lerp(a[5],b[5],f),
    awake:m<200?lerp(.75,.13,m/200):m<360?.13:m<470?lerp(.13,.4,(m-360)/110):.12};
}

function buildJourney(){
  kinds=['fields',...shuffle(['forest','mountain','lake'],3),'coast'];
  const w=shuffle(WAITING,9);
  stations=NAMES.map((n,k)=>({name:pick(n,k,8),pos:k*D,who:k===LEGS?'nobody':w[k]}));
  sights=[];
  kinds.forEach((kind,k)=>{
    let list=Object.keys(SIGHTS).filter(id=>SIGHTS[id].land===kind);
    if(kind==='fields')list=[...shuffle(list.filter(x=>x!=='cinema'),k+20),'cinema'];
    else if(kind!=='coast')list=shuffle(list,k+20);
    const a=8500,b=D-7500;
    list.forEach((id,j)=>{
      const s=SIGHTS[id], L=s.layer;
      let pos=k*D+lerp(a,b,(j+.5+(rnd(j,k,31)-.5)*.35)/list.length);
      pos=(Math.floor(pos/640)+.5)*640; // between two telegraph poles
      sights.push({id,pos,layer:L,lx:pos*LAYERS[L].p,r:s.r||0,seen:false,missed:false,len:s.len||0});
    });
  });
}
