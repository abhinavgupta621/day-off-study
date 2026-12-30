'use strict';
const $=id=>document.getElementById(id), cv=$('view'), cx=cv.getContext('2d');
let reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W=1000,FULL=900,px=1,scale=1,t=0,last=0,paused=false,asleep=false,ended=false,jolt=0,entries=[],seenStations=new Set(),capTimer=0,lastClock='';

function resize(){
  const w=innerWidth,h=innerHeight,sill=w<=1000?(w<560?240:182):Math.max(118,Math.min(150,h*.16));
  document.documentElement.style.setProperty('--sill',(sill-8)+'px');
  scale=(h-sill)/H;W=w/scale;FULL=h/scale;
  const dpr=Math.min(devicePixelRatio||1,1.6);px=scale*dpr;cv.width=w*dpr;cv.height=h*dpr;Glass.resize(W,px,FULL);
}
function say(text,hold=7.5){const c=$('caption');c.textContent=text;c.classList.remove('off');capTimer=hold}

function buildRoute(){
  const r=$('route');r.textContent='';
  stations.forEach((s,k)=>{const i=document.createElement('i'),n=document.createElement('span');i.style.left=n.style.left=k/LEGS*100+'%';n.textContent=s.name;if(!k)n.className='first';if(k===LEGS)n.className='last';r.append(i,n)});
  r.append(document.createElement('b'));
}
function note(text,time){const e={text,time,pic:null};entries.push(e);return e}
function snap(e,x,y,wide=450,you=false){ // take a picture of the window, before the fog goes on
  const k=document.createElement('canvas');k.width=480;k.height=320;const w=Math.min(wide,Glass.win.w-8),h=w*2/3,a=Glass.win;
  x=clamp(x-w/2,a.x+4,a.x+a.w-w-4);y=clamp(y-h*.72,a.y+4,a.y+a.h-h-4);
  const c=k.getContext('2d');c.drawImage(cv,x*px,y*px,w*px,h*px,0,0,480,320);
  if(you){const m=Glass.mirror,f=m.width/W;c.globalCompositeOperation='lighter';c.drawImage(m,x*f,y*f,w*f,h*f,0,0,480,320)}
  e.pic=k;
}
function watch(env){
  const pos=env.M.pos;
  for(const s of sights){
    if(s.missed)continue;
    const p=LAYERS[s.layer].p,x=s.lx-pos*p+W/2,trigger=s.len?W/2+s.len*.25:Math.min(W*.76,W/2+pos*0+430);
    if(!s.seen&&x<trigger&&x>0&&env.M.v>0){s.seen=true;s.entry=note(SIGHTS[s.id].text,clockAt(t));say(s.entry.text)}
    if(s.seen&&!s.entry.pic&&x<=W/2+4)s.len?snap(s.entry,W*.36,620,640,true):snap(s.entry,x,s.id==='kite'?s.y-260:s.y);
  }
  const k=env.M.at;
  if(k>0&&!seenStations.has(k)){seenStations.add(k);const S=stations[k];const e=note(`${S.name}. ${PLATFORM_TEXT[S.who]}`,clockAt(t));say(e.text,11);snap(e,W/2-(W>760?25:0),670,640)}
}

function frame(ms){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(document.hidden)return;
  const run=!paused&&!asleep&&!$('book').open;
  if(run)t=Math.min(T_END,t+dt);
  cx.setTransform(px,0,0,px,0,0);
  jolt*=Math.exp(-dt*13);
  cx.save();Glass.pane(cx);cx.clip();cx.translate(0,reduced?0:jolt);
  const env=drawScene(cx,W,t);cx.restore();
  if(run){if(Sound.step(env))jolt=1.5*env.M.v/V;watch(env)}
  Glass.step(paused?0:dt,env);
  cx.save();Glass.pane(cx);cx.clip();Glass.draw(cx,cv,px,env,t);cx.restore();
  Glass.drawFrame(cx,FULL,t,env);
  const day=1-env.L.dark;if(day>.4){cx.fillStyle=`rgba(255,226,180,${(day-.4)*.09})`;cx.fillRect(0,0,W,FULL)}
  if(run&&capTimer>0&&(capTimer-=dt)<=0)$('caption').classList.add('off');
  const ck=clockAt(t);if(ck!==lastClock){lastClock=ck;$('clock').textContent=ck;const q=env.M.pos/(LEGS*D);document.querySelector('#route b').style.left=q*100+'%';document.querySelectorAll('#route i').forEach((e,k)=>e.classList.toggle('past',k/LEGS<=q+.001))}
  $('bSleep').disabled=asleep||env.M.at===LEGS;
  if(t>=T_END&&!ended){ended=true;setTimeout(()=>{if(ended&&!$('book').open)openBook()},reduced?9000:7000)}
}

function sleep(){
  if(asleep||t>=T_END)return;
  const M=motion(t);let k=M.leg+1,wake=arriveT(k)-(k===LEGS?20:15);
  if(M.at<0&&t>wake-2){k++;if(k>LEGS)return;wake=arriveT(k)-(k===LEGS?20:15)}
  asleep=true;$('lids').classList.add('shut');Sound.hush(true);
  setTimeout(()=>{
    t=wake;const pos=motion(t).pos;let n=0;
    for(const s of sights)if(!s.seen&&s.pos<pos){s.missed=true;n++}
    for(let j=1;j<k;j++)seenStations.add(j);
    $('lids').classList.remove('shut');asleep=false;Sound.hush(false);
    const words=['Nothing','One thing','Two things','Three things','Four things','Five things','Six things'];
    say(n?`You slept. ${words[n]||'A good deal'} went by without you.`:'You slept, and missed nothing.');
  },reduced?300:1900);
}

function openBook(){
  const end=motion(t).at===LEGS,ol=$('entries');ol.textContent='';
  $('bookTitle').textContent=end?stations[LEGS].name:'Seen from the window';
  $('bookSub').textContent=`Night train ${SEED}, ${stations[0].name} to ${stations[LEGS].name}`+(end?', arrived '+clockAt(t)+'.':'.');
  for(const e of entries){const li=document.createElement('li'),h=document.createElement('time'),p=document.createElement('p');if(e.pic)li.append(e.pic);h.textContent=e.time;p.textContent=e.text;li.append(h,p);ol.append(li)}
  const miss=sights.filter(s=>s.missed).length;
  $('bookEnd').textContent=!entries.length?'Nothing written down yet. Keep looking out.':
    !end?(miss?`You have slept through ${miss} ${miss===1?'thing':'things'} so far.`:'The rest of the page is empty.'):
    miss?`You slept through ${miss} ${miss===1?'thing':'things'}. ${miss===1?'It':'They'} happened anyway.`:'You stayed awake for all of it.';
  $('bClose').textContent=end?'Back to the window':'Keep looking out';
  $('book').showModal();$('book').scrollTop=0;Sound.hush(true);
}
function begin(newSeed){
  if(newSeed)SEED=newSeed;history.replaceState(null,'','#'+SEED);
  buildJourney();buildRoute();entries=[];seenStations=new Set();ended=false;lastClock='';
  document.title=`The night train to ${stations[LEGS].name}`;
  say(`${stations[0].name}. The night train to ${stations[LEGS].name}. If the glass fogs up, wipe it.`,10);
}

let finger=null;
const at=e=>[e.clientX/scale,e.clientY/scale];
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);finger=at(e);Glass.wipe(...finger,...finger)});
cv.addEventListener('pointermove',e=>{if(!finger)return;for(const q of(e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])){const p=at(q);Glass.wipe(...finger,...p);finger=p}});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>finger=null);
const setPause=()=>{paused=!paused;$('bPause').setAttribute('aria-pressed',paused);Sound.hush(paused)};
$('bSleep').onclick=sleep;$('bBreath').onclick=()=>Glass.breathe();$('bPause').onclick=setPause;$('bBook').onclick=openBook;
$('bSound').onclick=()=>$('bSound').setAttribute('aria-pressed',Sound.toggle());
$('bClose').onclick=()=>$('book').close();
$('book').addEventListener('close',()=>Sound.hush(paused));
$('bAgain').onclick=()=>{$('book').close();t=0;begin(1000+Math.floor(Math.random()*9000))};
addEventListener('keydown',e=>{if(e.key===' '&&e.target===document.body){e.preventDefault();setPause()}});
addEventListener('resize',resize);
resize();begin();t=clamp(START_AT,0,T_END);
if(START_AT){$('caption').textContent='';const p=motion(t).pos;sights.forEach(s=>{if(s.pos<p)s.missed=true});for(let k=1;k<=LEGS;k++)if(arriveT(k)<t)seenStations.add(k)}
requestAnimationFrame(frame);
