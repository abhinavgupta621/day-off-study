// The pane between you and it: fog, fingers, drops, the reflection, and the carriage around it.
'use strict';
const Glass=(()=>{
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c};
  let W,win,mirror,half,ax,quarter,bx,mask,mx,fog,fx,tiny,tx,frame,drops=[],runners=[],breath=0,acc=0;const Q=.5;
  function resize(w,scale,fullH){
    W=w;const narrow=W<760,mX=narrow?16:Math.min(120,W*.065);win={x:mX,y:narrow?18:34,w:W-2*mX,h:H-(narrow?18:34)-12,r:narrow?24:36};
    const old=mask;mask=mk(W*Q,H*Q);mx=mask.getContext('2d');
    if(old)mx.drawImage(old,0,0,mask.width,mask.height);else{mx.fillStyle='#fff';mx.fillRect(0,0,mask.width,mask.height)}
    fog=mk(W*Q,H*Q);fx=fog.getContext('2d');tiny=mk(W/22,H/22);tx=tiny.getContext('2d');quarter=mk(W/9,H/9);bx=quarter.getContext('2d');half=mk(W/4,H/4);ax=half.getContext('2d');
    for(const k of[fx,tx,bx,ax]){k.imageSmoothingEnabled=true;k.imageSmoothingQuality='high'}
    drops=[];runners=[];paintMirror();
    frame=mk(W*scale,fullH*scale);const c=frame.getContext('2d');c.scale(scale,scale);paintFrame(c,fullH);
  }
  function paintMirror(){ // drawn tiny and scaled up, so it stays as soft as a real reflection
    mirror=mk(W*.075,H*.075);const c=mirror.getContext('2d');c.scale(.075,.075);
    const px=W*.3,lx=W*.76;
    c.fillStyle='#2c1a15';c.beginPath();c.roundRect(px-210,300,420,600,60);c.fill();
    c.fillStyle='#33201a';c.beginPath();c.roundRect(lx-190,360,380,600,60);c.fill();
    c.fillStyle='#3d4a4a';c.beginPath();c.moveTo(px-170,H);c.quadraticCurveTo(px-165,570,px-50,535);c.lineTo(px+50,535);c.quadraticCurveTo(px+165,570,px+170,H);c.fill();
    c.fillStyle='#1c110d';c.beginPath();c.ellipse(px,405,76,86,0,0,7);c.fill();
    c.fillStyle='#7d523b';c.fillRect(px-24,470,48,75);c.beginPath();c.ellipse(px,428,54,70,0,0,7);c.fill();
    c.fillStyle='#a87552';c.beginPath();c.ellipse(px+16,432,34,56,0,0,7);c.fill();
    c.fillStyle='#1c110d';c.beginPath();c.ellipse(px-10,366,62,32,-.15,0,7);c.fill();
    glow(c,lx,215,420,'#ffb869',.4);poly(c,'#b98f5e',lx-52,240,lx-30,180,lx+30,180,lx+52,240);
    for(const f of[.16,.34]){const m=mk(W*f,H*f),q=m.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(mirror,0,0,m.width,m.height);mirror=m}
  }
  const pane=c=>{c.beginPath();c.roundRect(win.x,win.y,win.w,win.h,win.r)};
  function paintFrame(c,F){
    const g=c.createLinearGradient(0,0,0,F);g.addColorStop(0,'#1c2b26');g.addColorStop(.75,'#22332c');g.addColorStop(1,'#141d1a');c.fillStyle=g;c.fillRect(0,0,W,F);
    c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=2;for(let x=win.x/2;x<W;x+=W-win.x)for(let d=-24;d<=24;d+=24){c.beginPath();c.moveTo(x+d,0);c.lineTo(x+d,H);c.stroke()}
    const ring=(o,f)=>{c.fillStyle=f;c.beginPath();c.roundRect(win.x-o,win.y-o,win.w+2*o,win.h+2*o,win.r+o);c.fill()};
    const b=c.createLinearGradient(0,win.y,0,win.y+win.h);b.addColorStop(0,'#6b532e');b.addColorStop(.5,'#a37f46');b.addColorStop(1,'#d3a95f');
    ring(13,'#101714');ring(10,b);ring(6,'#0a0f0d');
    // sill
    const s=c.createLinearGradient(0,H-2,0,F);s.addColorStop(0,'#5b4329');s.addColorStop(.04,'#3a2b1d');s.addColorStop(.09,'#1a231f');s.addColorStop(1,'#141b18');c.fillStyle=s;c.fillRect(0,H-2,W,F-H+4);
    c.globalCompositeOperation='destination-out';pane(c);c.fill();c.globalCompositeOperation='source-over';
    if(W>1000){[[0,1],[W,-1]].forEach(([ex,d])=>{const cw=win.x+52;for(let i=0;i<7;i++){const a=i/7*cw,w=cw/7,x=ex+d*a,k=c.createLinearGradient(x,0,x+d*w,0);k.addColorStop(0,'#4a211f');k.addColorStop(.45,'#83403a');k.addColorStop(1,'#3a1918');c.fillStyle=k;c.beginPath();c.moveTo(x,0);c.lineTo(x+d*(w+1),0);c.quadraticCurveTo(x+d*(w+1-i*1.5),H*.6,x+d*(w+1+i*1.8),H-14+Math.sin(i*2)*4);c.lineTo(x+d*i*1.6,H-14);c.quadraticCurveTo(x-d*i*1.5,H*.6,x,0);c.fill()}});
      c.fillStyle='#2a1f16';c.fillRect(0,0,W,9);c.fillStyle='#a37f46';c.fillRect(0,9,W,3)}
  }
  function wipe(x0,y0,x1,y1,w=46){
    mx.save();mx.scale(Q,Q);mx.globalCompositeOperation='destination-out';mx.lineCap='round';mx.lineJoin='round';
    for(const[k,a]of[[1,.35],[.8,.6],[.6,1]]){mx.strokeStyle=`rgba(0,0,0,${a})`;mx.lineWidth=w*k;mx.beginPath();mx.moveTo(x0,y0);mx.lineTo(x1+.01,y1);mx.stroke()}
    mx.restore();
    if(w>30&&Math.random()<.06)runners.push({x:x1+(Math.random()-.5)*14,y:y1+w*.45,r:2.6,s:12+Math.random()*26,life:3+Math.random()*4});
  }
  function step(dt,env){
    breath*=Math.exp(-dt/26);acc+=dt;
    if(acc>.3){mx.globalCompositeOperation='source-over';mx.fillStyle=`rgba(255,255,255,.009)`;mx.fillRect(0,0,mask.width,mask.height);acc=0}
    const wet=env.snow>.5?env.rain*.25:env.rain, wind=env.M.v/V;
    if(env.cover<.5&&Math.random()<wet*dt*26&&drops.length<210)drops.push({x:win.x+Math.random()*win.w,y:win.y+Math.random()*win.h,r:1.3+Math.random()**2*3.8,life:7+Math.random()*16});
    for(const d of drops){d.life-=dt;if(d.r>3.9&&Math.random()<dt*.35&&runners.length<16){runners.push({x:d.x,y:d.y,r:d.r*.85,s:60+Math.random()*110,life:9,wind:1});d.life=0}}
    drops=drops.filter(d=>d.life>0);
    for(const r of runners){const ox=r.x,oy=r.y,j=.55+.75*noise(r.y*.03+r.life,300);r.y+=r.s*dt*j;r.x-=(r.wind?wind*r.s*1.5:wind*3)*dt*j;r.life-=dt;wipe(ox,oy,r.x,r.y,r.r*2.1);
      for(const d of drops)if(Math.hypot(d.x-r.x,d.y-r.y)<d.r+r.r){d.life=0;r.r=Math.min(5.4,r.r+d.r*.12)}}
    runners=runners.filter(r=>r.life>0&&r.y<H&&r.x>0);
  }
  function drop(c,x,y,r,L){c.fillStyle=css(mix(L.near,L.mid,.25),.62);c.beginPath();c.ellipse(x,y,r*.92,r*1.12,0,0,7);c.fill();c.fillStyle=css(mix(L.hor,[255,240,215],.45),.8);c.beginPath();c.ellipse(x,y+r*.42,r*.6,r*.42,0,0,7);c.fill();if(r>2){c.fillStyle='rgba(255,250,235,.85)';c.fillRect(x-r*.4,y-r*.6,r*.36,r*.36)}}
  function draw(c,src,sc,env,t){
    const L=env.L;
    // step down, then back up, so the blur is soft and not blocky
    ax.drawImage(src,0,0,W*sc,H*sc,0,0,half.width,half.height);bx.drawImage(half,0,0,quarter.width,quarter.height);tx.drawImage(quarter,0,0,tiny.width,tiny.height);
    bx.drawImage(tiny,0,0,quarter.width,quarter.height);ax.drawImage(quarter,0,0,half.width,half.height);
    fx.globalCompositeOperation='copy';fx.drawImage(half,0,0,fog.width,fog.height);
    fx.globalCompositeOperation='source-over';fx.fillStyle=css(mix(mix(L.hor,[196,206,212],.45),L.near,.25*L.dark),.38);fx.fillRect(0,0,fog.width,fog.height);
    fx.globalCompositeOperation='destination-in';fx.drawImage(mask,0,0);
    const cx=fog.width/2,cy=fog.height*.46,mid=Math.max(.1+.3*env.rain,breath*.97),edge=Math.max(.93,mid);
    fx.save();fx.translate(cx,cy);fx.scale(1,fog.height/fog.width*1.12);const g=fx.createRadialGradient(0,0,cx*.45,0,0,cx*1.12);g.addColorStop(0,`rgba(0,0,0,${mid})`);g.addColorStop(.5,`rgba(0,0,0,${lerp(mid,edge,.35)})`);g.addColorStop(1,`rgba(0,0,0,${edge})`);fx.fillStyle=g;fx.fillRect(-cx,-cx*4,cx*2,cx*8);fx.restore();
    // the carriage, seen in the glass
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=lerp(.13*smooth((L.dark-.5)*2),1,env.cover);c.drawImage(mirror,0,0,W,H);c.restore();
    c.drawImage(fog,0,0,W,H);
    for(const d of drops)drop(c,d.x,d.y,d.r*Math.min(1,d.life),L);for(const r of runners)drop(c,r.x,r.y,r.r,L);
  }
  function drawFrame(c,fullH,t,env){
    c.drawImage(frame,0,0,W,fullH);
    if(W>900)tea(c,W-win.x-150,H+8,t,env);
  }
  function tea(c,x,y,t,env){
    const sh=reduced?0:Math.sin(t*31)*.7*env.M.v/V;
    c.save();c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(x+6,y,46,6,0,0,7);c.fill();
    for(let i=0;i<5;i++){const q=(t*.13+i/5)%1;const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(235,235,225,${.13*Math.sin(q*3.14)})`);g.addColorStop(1,'rgba(235,235,225,0)');c.save();c.translate(x+Math.sin(t*.7+i*2+q*4)*12*q,y-112-q*88);c.scale(13+q*20,24+q*14);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()}
    c.fillStyle='rgba(205,220,220,.16)';c.fillRect(x-27,y-106,54,100);
    const g=c.createLinearGradient(x-26,0,x+26,0);g.addColorStop(0,'#6b2a10');g.addColorStop(.35,'#c4641f');g.addColorStop(1,'#7a3212');c.fillStyle=g;c.beginPath();c.moveTo(x-25,y-84+sh);c.lineTo(x+25,y-84-sh);c.lineTo(x+25,y-8);c.lineTo(x-25,y-8);c.fill();
    c.strokeStyle='rgba(245,250,245,.5)';c.lineWidth=1.6;c.strokeRect(x-27,y-106,54,100);c.fillStyle='rgba(255,255,255,.28)';c.fillRect(x-20,y-102,5,50);
    const m=c.createLinearGradient(x-31,0,x+31,0);m.addColorStop(0,'#6d6a60');m.addColorStop(.3,'#d8d2c0');m.addColorStop(.6,'#8f897a');m.addColorStop(1,'#55524a');
    c.fillStyle=m;c.fillRect(x-31,y-54,62,7);c.fillRect(x-31,y-10,62,10);for(let i=0;i<6;i++)c.fillRect(x-31+i*11.4,y-50,5,44);
    c.strokeStyle='#aaa492';c.lineWidth=6;c.beginPath();c.moveTo(x+31,y-50);c.bezierCurveTo(x+62,y-54,x+60,y-12,x+31,y-16);c.stroke();
    c.strokeStyle='#cfc9b6';c.lineWidth=3;c.beginPath();c.moveTo(x-6,y-84);c.lineTo(x-20+sh,y-134);c.stroke();c.restore();
  }
  return{resize,wipe,step,draw,drawFrame,pane,breathe(){breath=1;mx.globalCompositeOperation='source-over';mx.fillStyle='#fff';mx.fillRect(0,0,mask.width,mask.height)},get win(){return win},get mirror(){return mirror}};
})();
