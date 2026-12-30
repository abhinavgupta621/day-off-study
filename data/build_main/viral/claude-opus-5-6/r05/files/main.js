const $=id=>document.getElementById(id);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let paused=calm&&!opt.freeze, asleep=false, sip=0, tilt=0, tiltV=0;
const glass=$('glass');

function resize(){
  const r=glass.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.75);
  cv.width=Math.max(2,r.width*d);cv.height=Math.max(2,r.height*d);W=H*cv.width/cv.height;
}
new ResizeObserver(()=>{resize();draw(0)}).observe(glass);

/* ---- the notebook ---- */
const seen={},said=new Set();
function write(text){
  const ol=$('entries');ol.querySelector('.empty')?.remove();
  const li=document.createElement('li'),t=document.createElement('time'),p=document.createElement('p');
  li.className='new';t.textContent=hhmm(T.hour);p.textContent=text;li.append(t,p);ol.prepend(li);ol.scrollTop=0;
}
function noteThing(e){e.noted=true;const n=seen[e.t]=(seen[e.t]||0)+1;
  const count=['three','four','five','six','seven','eight','nine','ten'][n-3]||'more than I can keep track of';
  write(n<3?SIGHT_LINES[e.t][n-1]:`${SIGHT_NAMES[e.t]} again. That makes ${count}.`)}
function fresh(list){
  const left=list.filter(x=>!said.has(x)); if(!left.length)return null;
  const x=left[Math.floor(Math.random()*left.length)];said.add(x);return x;
}
const visible=e=>e.x>20&&e.x<W-20&&!inTunnel();
function noteView(){
  const e=things.find(e=>!e.noted&&visible(e)&&!(seen[e.t]>1)); if(e)return noteThing(e);
  if(inTunnel())return write(fresh(['A tunnel. For a moment the only view is me, looking at the view.','Tunnel. Everyone checks their reflection and pretends not to.'])||'Another tunnel.');
  if(T.dwell>0&&T.v===0){const n=stations[T.s<1?0:T.cur+1].name,x=fresh([`${n}. Somebody got off with a cello and nobody helped.`,`Stopped at ${n}. A minute of standing still, which feels like going backwards.`,`${n}. I will probably never see it again, and it looked perfectly nice.`]);if(x)return write(x)}
  const b=BIOMES[legAt(T.s).biome],wx=L.rain>.5?'rain':L.snow>.5?'snowing':L.fog>.5?'fog':null;
  const hour=()=>fresh(HOUR_LINES.find(q=>T.hour>=q[0]&&T.hour<q[1])[2]),land=()=>L.night>.7?null:fresh(b.lines),sky=()=>wx&&fresh(WEATHER_LINES[wx]);
  const order=Math.random()<.6?[land,sky,hour]:[sky,hour,land];
  for(const f of order){const x=f();if(x)return write(x)}
  const a=stations[T.cur].name,z=stations[T.cur+1].name;
  write(`Somewhere between ${a} and ${z}. Nothing to report, and I would not change it.`);
}
$('note').onclick=noteView;

const at=ev=>{const r=cv.getBoundingClientRect(),k=H/r.height,x=(ev.clientX-r.left)*k,y=(ev.clientY-r.top)*k;
  return things.find(e=>{const b=SIGHTS[e.t].box;return !e.noted&&visible(e)&&Math.abs(x-e.x)<b[0]/2+18&&y>e.y-b[1]-16&&y<e.y+22})};
cv.onclick=ev=>{const e=at(ev);if(e)noteThing(e)};
cv.onpointermove=ev=>{cv.style.cursor=at(ev)?'pointer':'default'};

/* ---- something appears beyond the edge of the window ---- */
let nextThing=2300;
function spawn(){
  if(T.s<nextThing)return; nextThing=T.s+4300+Math.random()*4200;
  const leg=legAt(T.s),into=T.s-leg.start,left=leg.end-T.s;
  if((leg.i&&into<4000)||left<5200||leg.tunnel&&T.s>leg.tunnel[0]-3800&&T.s<leg.tunnel[1]||T.v<300)return;
  const wet=BIOMES[leg.biome].w,br=leg.bridge&&T.s>leg.bridge[0]-2500&&T.s<leg.bridge[1];
  let pool=Object.keys(SIGHTS).filter(k=>{const d=SIGHTS[k];return d.in.includes(leg.biome)&&d.when(T.hour)&&!things.some(e=>e.t===k)&&!(wet&&br)&&!(d.sky&&(L.rain>.3||L.snow>.3))});
  if(!pool.length)return;
  const least=Math.min(...pool.map(k=>spawned[k]||0));pool=pool.filter(k=>(spawned[k]||0)===least);
  put(pool[Math.floor(Math.random()*pool.length)],W+100);
}
const spawned={};
function put(t,x){spawned[t]=(spawned[t]||0)+1;things.push({t,X:T.s*SIGHTS[t].p+x,x:-999,y:0})}

/* ---- the strip above the window ---- */
let stripKey='';
function strip(){
  const at0=T.dwell>0,first=T.s<1?0:at0&&T.s>=legs[T.cur].end-2?T.cur+1:T.cur, key=first+'|'+at0;
  if(key!==stripKey){stripKey=key;$('route').innerHTML='';
    for(let n=0;n<5;n++){const li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('small');b.textContent=b.title=stations[first+n].name;
      if(!n){const i=document.createElement('i');li.append(i);s.textContent=at0?'Now stopped':'Departed'}li.append(b,s);$('route').append(li)}}
  const lis=$('route').children,leg=legs[first];
  const mark=lis[0].querySelector('i');mark.style.left=clamp((T.s-leg.start)/(leg.end-leg.start))*100+'%';
  let t=first===T.cur?secondsToStop():T.dwell+legSeconds(first)-DWELL;
  for(let n=1;n<5;n++){lis[n].lastChild.textContent=hhmm(T.hour+t*MIN_PER_SEC/60);t+=legSeconds(first+n)}
  $('clock').textContent=hhmm(T.hour);
}
function room(){
  const l=inTunnel()?.12:(L.tint[0]*.35+L.tint[1]*.45+L.tint[2]*.2),v=clamp((lampOn?.42:.2)+l*.85,0,1.05),w=lampOn?(1-l)*.25:0;
  const f=h=>{const q=rgb(h);return css([Math.min(255,q[0]*v*(1+w)),q[1]*v,q[2]*v*(1-w*.6)])},s=document.documentElement.style;
  s.setProperty('--wall',f('#4d7a6d'));s.setProperty('--wall2',f('#365a50'));s.setProperty('--table',f('#8a4636'));
}

/* ---- tea ---- */
function tea(dt){
  if(!calm){tiltV+=(-T.a*.13-tilt)*26*dt-tiltV*2.2*dt;tilt+=tiltV*dt}
  const y=42+sip*76,j=calm?0:Math.sin(T.clock*21)*T.v/CRUISE*.5;
  $('tealevel').setAttribute('d',`M0 ${y-tilt+j}L90 ${y+tilt-j}V130H0z`);
}
$('tea').onclick=()=>{if(sip>=.99)return;sip=Math.min(1,sip+.26);tea(0);if(sip>=.99){$('tea').classList.add('cold');$('tea').setAttribute('aria-label','Empty tea glass, refilled at the next station');write('Finished the tea. They come round again at the next station.')}};
const refill=()=>{sip=0;$('tea').classList.remove('cold');$('tea').setAttribute('aria-label','Drink some tea')};

/* ---- controls ---- */
const press=(id,v)=>$(id).setAttribute('aria-pressed',v);
const setLamp=v=>{lampOn=v;press('lamp',v);room()};
$('lamp').onclick=()=>{setLamp(!lampOn);if(paused)draw(0)};
$('sound').onclick=()=>press('sound',Snd.toggle());
const setPause=v=>{paused=v;press('pause',v);Snd.level()};
$('pause').onclick=()=>setPause(!paused);
let blind=0;
const setBlind=v=>{blind=clamp(v,0,.9);$('blind').style.height=blind*100+'%';$('pull').setAttribute('aria-valuenow',Math.round(blind*100))};
$('pull').onpointerdown=e=>{e.target.closest('button').setPointerCapture(e.pointerId);const y0=e.clientY,b0=blind,h=glass.clientHeight;
  $('pull').onpointermove=m=>setBlind(b0+(m.clientY-y0)/h)};
$('pull').onpointerup=$('pull').onpointercancel=()=>{$('pull').onpointermove=null};
$('pull').onkeydown=e=>{const d={ArrowDown:.08,ArrowUp:-.08,Home:-1,End:1}[e.key];if(d){e.preventDefault();setBlind(blind+d)}};

$('doze').onclick=()=>{
  if(asleep)return; asleep=true;document.body.classList.add('asleep');
  setTimeout(()=>{
    const missed=[],from=T.hour;let secs=0,goal=95+Math.random()*50;
    while(secs<goal||(secs<goal+60&&(T.v<CRUISE*.95||inTunnel()||legs[T.cur].end-T.s<9000))){step(.05,{arrive:s=>missed.push(s.name)});secs+=.05}
    T.passing=null;T.a=0;things.length=0;nextThing=T.s+900;if(missed.length)refill();
    const hrs=Math.round(secs*MIN_PER_SEC/60),n=['','an hour','two hours','three hours','four hours','five hours','six hours','seven hours'][hrs]||hrs+' hours';
    write(`Slept for about ${n}${missed.length?', straight through '+missed.join(' and '):''}. ${fresh(WAKING)||'Woke up slowly.'}`);
    strip();draw(0);room();asleep=false;document.body.classList.remove('asleep');
  },calm?50:1500);
};

/* ---- go ---- */
const events={arrive(){Snd.chime();refill()},depart(){Snd.horn()}};
if(opt.leg){ensure(+opt.leg+6);const l=legs[+opt.leg];T.cur=l.i;T.s=l.start+(l.end-l.start)*(+opt.f||.3);if(l.bridge&&opt.br)T.s=l.bridge[0]+1500;if(l.tunnel&&opt.tun)T.s=l.tunnel[0]+ +opt.tun;T.v=CRUISE;T.dwell=0}
if(opt.t)T.hour=+opt.t;
resize();
if(opt.e)opt.e.split(',').forEach((t,i,a)=>put(t,W*(i+.6)/(a.length+.2)));
setLight();if(opt.lamp)setLamp(true);if(opt.blind)setBlind(+opt.blind);if(opt.lamp)reflect=.8;
if(opt.pass)T.passing=+opt.pass;
if(L.rain>.3)for(let i=0;i<110;i++)drops.push({x:Math.random()*W,y:Math.random()*H,r:1+Math.random()*2.6,g:.4});
press('pause',paused);
let last=performance.now(),slow=0;
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!paused&&!asleep&&!opt.freeze){step(dt,events);spawn();
    for(let i=things.length;i--;){const d=SIGHTS[things[i].t];if(d.speed)things[i].X+=T.v*d.p*d.speed*dt;if(things[i].x<-200&&things[i].x>-900)things.splice(i,1)}
    draw(dt);tea(dt);Snd.tick();
    if(now-slow>200){slow=now;strip();room()}
  }
  requestAnimationFrame(frame);
}
draw(0);strip();room();tea(0);
requestAnimationFrame(frame);
