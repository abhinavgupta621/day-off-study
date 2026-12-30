// Draws the outside. Logical space: W wide, 770 tall (the glass ends at 770).
'use strict';
const H=770;
const lampPhase=(c,i)=>rnd(c,i,12);
function conifer(p,x,y,h){const w=h*.23;p.moveTo(x,y-h);
  p.lineTo(x+w*.5,y-h*.62);p.lineTo(x+w*.26,y-h*.62);p.lineTo(x+w*.8,y-h*.34);p.lineTo(x+w*.42,y-h*.34);p.lineTo(x+w,y-h*.07);p.lineTo(x+w*.13,y-h*.07);p.lineTo(x+w*.13,y+6);
  p.lineTo(x-w*.13,y+6);p.lineTo(x-w*.13,y-h*.07);p.lineTo(x-w,y-h*.07);p.lineTo(x-w*.42,y-h*.34);p.lineTo(x-w*.8,y-h*.34);p.lineTo(x-w*.26,y-h*.62);p.lineTo(x-w*.5,y-h*.62);p.closePath()}
function blob(p,x,y,rx,ry){p.moveTo(x+rx,y);p.ellipse(x,y,rx,ry,0,0,Math.PI*2)}
function broadleaf(p,x,y,h,r){
  if(r>.82){blob(p,x,y-h*.55,h*.1,h*.48);p.rect(x-h*.015,y-h*.2,h*.03,h*.2+6);return}
  const k=h*.72;p.rect(x-k*.035,y-k*.45,k*.07,k*.45+6);
  blob(p,x,y-k*.7,k*.3,k*.29);blob(p,x-k*.23,y-k*.54,k*.21,k*.18);blob(p,x+k*.24,y-k*.56,k*.2,k*.19);blob(p,x+k*.05*(r-.4)*8,y-k*.42,k*.26,k*.15)}

function drawSky(c,W,t,pos,L,m){
  const g=c.createLinearGradient(0,0,0,530);g.addColorStop(0,css(L.top));g.addColorStop(.58,css(L.mid));g.addColorStop(1,css(L.hor));
  c.fillStyle=g;c.fillRect(0,-10,W,560);
  const st=clamp((L.dark-.55)/.45);
  if(st>0)for(let i=0;i<260;i++){
    const x=(((rnd(i,1)*2400-pos*.0012)%2400)+2400)%2400-300,y=rnd(i,2)*480,b=rnd(i,3);
    if(x>W)continue;c.globalAlpha=st*(1-y/540)*(.3+.7*b)*(.8+.2*Math.sin(t*(1+b*2)+i));
    c.fillStyle=b>.9?'#ffe2bd':'#dfe9ff';const r=b>.95?2.2:b>.6?1.5:1;c.fillRect(x,y,r,r)}
  c.globalAlpha=1;
  const sh=t%47;if(st>.9&&sh<.8){const n=Math.floor(t/47),x=W*(.25+.6*rnd(n,6)),y=60+rnd(n,7)*130,q=sh/.8;
    line(c,`rgba(230,240,255,${.8*Math.sin(q*3.14)})`,1.6,x-q*190,y+q*66,x-q*190+46,y+q*66-16)}
  const sky={};
  const mq=(m-50)/385;
  if(mq>0&&mq<1){const x=W*(.88-.72*mq),y=440-Math.sin(mq*Math.PI)*335,a=clamp((L.dark-.35)*2);
    glow(c,x,y,230,'#a9c2f0',.42*a);c.globalAlpha=a;dot(c,x,y,25,'#eee9da');dot(c,x-7,y-5,5.5,'#d9d4c6');dot(c,x+8,y+7,7,'#dcd7c9');dot(c,x+4,y-11,3.4,'#dcd7c9');c.globalAlpha=1;
    sky.moon={x,a}}
  if(m>452){const x=W*.6,y=548-(m-452)*2.3;sky.sun={x,a:clamp((m-452)/22)};
    const up=clamp((m-462)/60);glow(c,x,y,480,'#ff9d5c',lerp(.6,.22,up));glow(c,x,y,130,'#ffc878',lerp(.5,.3,up));if(y<550){c.save();c.beginPath();c.rect(0,0,W,516);c.clip();dot(c,x,y,31,css(mix([255,240,196],[255,253,244],up)));c.restore()}}
  // clouds
  for(let i=0;i<13;i++){
    const span=W+1000,x=(((rnd(i,14)*span-pos*.004-t*1.2)%span)+span)%span-500,y=130+rnd(i,15)*330,w=190+rnd(i,16)*330,h=8+rnd(i,17)*17;
    const col=mix(L.hor,L.mid,.25+.5*rnd(i,18));
    for(let j=0;j<3;j++){const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,css(col,.4*(1-L.dark*.35)));g.addColorStop(1,css(col,0));
      c.save();c.translate(x+(j-1)*w*.38,y+(rnd(i*3+j,19)-.5)*h*2);c.scale(w*(.45+.3*rnd(i*3+j,20)),h*(1+j%2*.6));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()}}
  return sky;
}
function drawWater(c,W,t,pos,L,sky){
  const g=c.createLinearGradient(0,514,0,H);g.addColorStop(0,css(mix(L.hor,L.mid,.3)));g.addColorStop(.35,css(mix(L.mid,L.near,.2)));g.addColorStop(1,css(mix(L.top,L.near,.45)));
  c.fillStyle=g;c.fillRect(0,515,W,H-515);
  for(let i=0;i<120;i++){const q=rnd(i,24)**1.7,y=518+q*200,p=.05+q*.42,s=W+240,x=(((rnd(i,25)*s*3-pos*p)%s)+s)%s-120,w=(14+q*90)*(.5+.5*Math.sin(t*.9+i*2.4));
    if(w>2){c.fillStyle=css(i%3?L.hor:L.near,.2+.12*q);c.fillRect(x-w/2,y,w,1+q*2)}}
  const shine=(o,col,wide)=>{for(let i=0;i<46;i++){const q=i/46,y=517+q*q*190+q*14,w=(wide*.3+q*wide)*(.35+.65*Math.abs(Math.sin(t*1.7+i*1.9)));c.fillStyle=css(col,o.a*(.75-.5*q));c.fillRect(o.x-w/2+Math.sin(t*1.3+i*2.7)*(4+q*16),y,w,1.3+q*2.6)}};
  if(sky.moon)shine(sky.moon,[214,226,248],78);
  if(sky.sun)shine(sky.sun,[255,224,166],150);
}

const HAZE=[.66,.52,.36,.2,.07,0];
const ROOFS=[[86,48,42],[58,62,76],[74,58,48]];
function house(c,i,x,y,s,r,L,col,town,cell){
  const w=s*(.75+r*.55),floors=town>.6&&rnd(cell,i,4)>.45?2+Math.floor(rnd(cell,i,5)*2):1,h=s*(.42+.36*(floors-1)+.1*r),roof=s*.36;
  const wall=mix(col,[190,170,150],.09+.1*(1-L.dark)+.05*rnd(cell,i,6)),rf=mix(col,ROOFS[Math.floor(r*3)],.3);
  box(c,x-w/2,y-h,w,h+14,css(wall));
  if(town>.6&&rnd(cell,i,7)>.95&&i>2){poly(c,css(rf),x-w*.62,y-h+1,x-w*.3,y-h-s*1.7,x+w*.02,y-h+1);box(c,x-w*.5,y-h-s*.6,w*.4,s*.62,css(wall));}
  poly(c,css(rf),x-w*.57,y-h+1,x-w*.34,y-h-roof,x+w*.34,y-h-roof,x+w*.57,y-h+1);
  if(i>2)box(c,x+w*.17,y-h-roof*1.45,s*.09,roof*.8,css(rf));
  const cols=i>2?3:2,ws=s*.12;
  for(let f=0;f<floors;f++)for(let k=0;k<cols;k++){
    const q=rnd(cell*7+k+f*3,i,8),wx=x-w*.32+k*(w*.64/(cols-1))-ws/2,wy=y-h+s*(.12+f*.34),on=q<L.awake;
    box(c,wx,wy,ws,ws*1.35,on?(q*50%1>.75?'#ffe9bd':'#ffc873'):css(mix(wall,L.near,.55)));
    if(on&&i>2)glow(c,wx+ws/2,wy+ws*.7,s*.42,WARM,.42*L.dark+.05)}
}

function drawLayer(c,i,W,t,pos,L,env){
  const Ly=LAYERS[i],p=Ly.p,off=pos*p-W/2,M=land(pos),snow=M[7];
  let col=mix(L.near,mix(L.hor,L.mid,.35),HAZE[i]);
  if(snow>0&&i<5)col=mix(col,mix([206,220,242],L.near,.45+.25*L.dark),snow*(i===0?.42:.3));
  const step=i===0?5:9,x0=Math.floor(off/step)*step;
  c.beginPath();c.moveTo(-10,H+10);
  for(let lx=x0-step;lx<=off+W+step*2;lx+=step)c.lineTo(lx-off,groundY(i,lx));
  c.lineTo(W+20,H+10);c.closePath();
  if(i<4){const g=c.createLinearGradient(0,i===0?300:500,0,i===0?540:H);g.addColorStop(0,css(col));g.addColorStop(1,css(mix(col,i===0?L.hor:L.near,i===0?.4:.35)));c.fillStyle=g}else c.fillStyle=css(col);
  c.fill();
  if(i===0)return;
  // trees and houses share one grid
  if(i<5){
    const sp=[0,9,15,32,54][i],size=[0,11,25,62,165][i],trees=new Path2D(),back=new Path2D(),homes=[];
    const near=sights.filter(s=>s.layer<=i&&!s.len&&Math.abs(s.pos*p-pos*p)<W+700).map(s=>({lx:s.pos*p,r:s.layer===i?s.r:i===4?170:60}));
    for(let k=Math.floor((off-220)/sp);k<=(off+W+220)/sp;k++){
      const lx=(k+rnd(k,i,1)*.8)*sp;let clear=false;for(const s of near)if(Math.abs(s.lx-lx)<s.r+size*.2)clear=true;
      if(clear)continue;
      const P=land(lx/p),r=rnd(k,i,2),y=groundY(i,lx,P);
      if(P[2]>.35&&i<4&&y>[0,515,560,672][i])continue;
      const dens=P[4]*(.35+1.1*noise(lx/(sp*13),i+60));
      if(i>1&&k%3===0&&rnd(k,i,9)<P[6]*.92){homes.push([lx-off,y,size*(i===4?.72:.8)*(.8+.4*r),r,P[6],k]);continue}
      if(r<dens){const h=size*(.62+.75*rnd(k,i,3))*(i===4&&P[4]>.7?1.18:1);(rnd(k,i,10)<P[5]?conifer:broadleaf)(k&1?back:trees,lx-off,y+2,h,rnd(k,i,11))}
    }
    c.fillStyle=css(mix(col,mix(L.hor,L.mid,.5),.08));c.fill(back);
    homes.forEach(a=>house(c,i,a[0],a[1],a[2],a[3],L,col,a[4],a[5]));
    c.fillStyle=css(mix(col,L.near,.4));c.fill(trees);
  }
  for(const s of sights)if(s.layer===i&&i<5){const x=s.lx-off;if(x>-700&&x<W+700){const S=SIGHTS[s.id];c.save();
    S.draw(c,x,S.sea||groundY(i,s.lx),{t,dark:L.dark,L,col:css(mix(col,L.near,.6))});c.restore();s.y=S.sea||groundY(i,s.lx)}}
}

function drawTrackside(c,W,t,pos,v,L){
  const off=pos-W/2,GAP=640;
  // poles and the long wires
  const has=k=>{const d=((k*GAP)%D+D)%D;return Math.min(d,D-d)>1250&&!sights.some(s=>s.len&&k*GAP>s.pos-s.len/2-80&&k*GAP<s.pos+s.len/2+80)};
  const wood=css(mix(L.near,L.hor,.04));
  for(let k=Math.floor(off/GAP)-1;k<=(off+W)/GAP+1;k++)if(has(k)){
    const x=k*GAP-off;box(c,x-5,318,10,430,wood);box(c,x-48,340,96,7,wood);box(c,x-34,366,68,6,wood);
    [-44,-20,20,44].forEach(d=>box(c,x+d-2.5,330,5,11,wood));
    if(has(k+1)){c.strokeStyle=css(L.near,.85);c.lineWidth=1.7;[[-44,331,64],[-20,331,56],[20,331,66],[44,331,58]].forEach(a=>{c.beginPath();c.moveTo(x+a[0],a[1]);c.quadraticCurveTo(x+GAP/2+a[0],a[1]+a[2]*2,x+GAP+a[0],a[1]);c.stroke()})}}
  drawLayer(c,5,W,t,pos,L);
  // grass, stretched by speed
  c.strokeStyle=css(mix(L.near,L.hor,.13));c.lineWidth=2;c.beginPath();const sl=2+v*.05;
  for(let k=Math.floor(off/23);k<=(off+W)/23+2;k++){const x=k*23+rnd(k,70)*18-off,y=groundY(5,x+off,LAND.fields);const h=8+rnd(k,71)*16;c.moveTo(x,y+4);c.quadraticCurveTo(x+2,y-h*.7,x+sl*.6,y-h)}c.stroke();
  // our own windows on the ground
  const lit=.12+.5*L.dark;c.save();c.globalCompositeOperation='lighter';
  for(let x=W/2-1080;x<W+200;x+=540){const g=c.createLinearGradient(0,722,0,H);g.addColorStop(0,'rgba(255,190,105,0)');g.addColorStop(1,`rgba(255,190,105,${.42*lit})`);c.fillStyle=g;c.beginPath();c.moveTo(x-150,H);c.lineTo(x-120,724);c.lineTo(x+120,724);c.lineTo(x+150,H);c.fill()}
  c.restore();
}

function drawStation(c,W,t,pos,L){
  const k=Math.round(pos/D),S=stations[k];if(!S)return;const X=S.pos-pos+W/2;if(Math.abs(X)>W/2+1300)return;
  const nk=mix(L.near,[70,74,84],.35),iron='#0d1418';
  // building
  const bx=X-1010,brick=css(mix(L.near,[142,92,74],.42));box(c,bx,440,560,260,brick);poly(c,css(mix(L.near,[60,66,80],.5)),bx-34,444,bx+44,350,bx+516,350,bx+594,444);box(c,bx+90,306,34,60,brick);box(c,bx+430,306,34,60,brick);
  for(let i=0;i<4;i++){const wx=bx+46+i*130;if(i===2)box(c,wx,540,74,160,'#24413c');else{box(c,wx-4,516,86,112,'#d9cfb8');box(c,wx,520,78,104,i===3&&L.dark>.8?css(mix(L.near,[80,90,100],.2)):'#ffd38a');box(c,wx+37,520,4,104,'#d9cfb8');box(c,wx,568,78,4,'#d9cfb8');if(i!==3)glow(c,wx+39,575,170,WARM,.05+.35*L.dark)}}
  // platform
  const g=c.createLinearGradient(0,694,0,H);g.addColorStop(0,css(mix(nk,[205,180,140],.36)));g.addColorStop(.22,css(mix(nk,[160,140,110],.18)));g.addColorStop(.23,css(mix(L.near,[40,40,44],.3)));g.addColorStop(1,css(L.near));
  c.fillStyle=g;c.fillRect(X-1150,694,2300,H-690);box(c,X-1150,709,2300,3,'#d8cfae');
  // sign
  const name=S.name;c.font='600 38px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';const tw=Math.max(230,c.measureText(name).width+56),sx=X-(W>760?190:0),lift=W>760?0:74;
  box(c,sx-tw/2+20,520-lift,9,176+lift,iron);box(c,sx+tw/2-29,520-lift,9,176+lift,iron);c.save();c.translate(0,-lift);box(c,sx-tw/2-5,503,tw+10,76,iron);box(c,sx-tw/2,508,tw,66,'#efe6cd');box(c,sx-tw/2+5,513,tw-10,56,'#1f4a45');
  c.fillStyle='#f6eed8';c.textAlign='center';c.textBaseline='middle';c.fillText(name,sx,542);c.restore();
  drawWaiting(c,S.who,X+(W>760?170:96),702,t);
  for(let i=-2;i<=2;i++){const x=X+i*430+(W>760?0:-150);box(c,x-4,372,8,324,iron);box(c,x-9,664,18,32,iron);poly(c,iron,x-27,378,x-13,352,x+13,352,x+27,378);box(c,x-16,378,32,8,'#fff1c8');glow(c,x,386,250,'#ffd894',.06+.72*L.dark);
    c.save();c.globalCompositeOperation='lighter';const q=c.createLinearGradient(0,386,0,696);q.addColorStop(0,`rgba(255,216,148,${.2*L.dark+.02})`);q.addColorStop(1,'rgba(255,216,148,0.02)');poly(c,q,x-16,386,x+16,386,x+150,696,x-150,696);c.restore()}
}

function tunnelCover(W,pos){let a=0;for(const s of sights)if(s.len){const x1=s.pos-s.len/2-pos+W/2,x2=x1+s.len;a=Math.max(a,(Math.min(W,x2)-Math.max(0,x1))/W)}return clamp(a)}
function drawTunnel(c,W,pos){for(const s of sights)if(s.len){
  const x1=s.pos-s.len/2-pos+W/2,x2=x1+s.len;if(x1>W+60||x2<-60)continue;
  box(c,x1-46,-10,46,H+20,'#1b2029');box(c,x2,-10,46,H+20,'#1b2029');for(let y=0;y<H;y+=52){box(c,x1-46,y,46,2,'#0b0e14');box(c,x2,y,46,2,'#0b0e14')}
  box(c,x1,-10,x2-x1,H+20,'#05070a');c.save();c.beginPath();c.rect(x1,-10,x2-x1,H+20);c.clip();
  for(let k=0;k<=s.len/420;k++){const x=x1+140+k*420;box(c,x-22,262,44,8,'#ffc77a');glow(c,x,266,240,'#ffb055',.45)}
  line(c,'#14181f',7,x1,470,x2,470);line(c,'#14181f',5,x1,492,x2,492);c.restore()}}

function drawRain(c,W,t,v,amt,snow,L){
  if(amt<.02)return;const n=Math.floor(170*amt),fast=v/V;
  if(snow>.5){c.fillStyle='#e6eefc';for(let i=0;i<n;i++){const d=.35+rnd(i,81)*.9,x=(((rnd(i,82)*(W+200)-t*(30+fast*560)*d+Math.sin(t+i)*14)%(W+200))+W+200)%(W+200)-100,y=(rnd(i,83)*800+t*95*d)%800;c.globalAlpha=.28+.45*d*.6;c.beginPath();c.ellipse(x,y,(1.5+fast*5)*d+.6,1.7*d,0,0,7);c.fill()}c.globalAlpha=1;return}
  c.strokeStyle=css(mix(L.hor,[220,230,245],.5),.3);c.lineWidth=1.2;c.beginPath();
  for(let i=0;i<n;i++){const d=.5+rnd(i,84),dx=-(16+fast*70)*d,dy=34*d,x=(((rnd(i,85)*(W+300)-t*(260+fast*1050)*d)%(W+300))+W+300)%(W+300)-100,y=(rnd(i,86)*840+t*820*d)%840-40;c.moveTo(x,y);c.lineTo(x+dx*.6,y+dy*.6)}c.stroke();
}
function weather(pos){ // rain amount
  const k=clamp(Math.floor(pos/D),0,LEGS-1),q=pos/D-k,kind=kinds[k];if(kind==='coast')return smooth((.12-q)/.1)*.35;
  const peak=kind==='mountain'?1:kind==='fields'?.0:k===rainLeg()?1:.0;return peak*smooth((q-.06)/.18)*smooth((.98-q)/.15)}
const rainLeg=()=>[1,2,3].filter(k=>kinds[k]!=='mountain')[rnd(5,5)>.5?1:0];

function drawScene(c,W,t,now){
  const M=motion(t),m=minutesAt(t),L=lightAt(m),pos=M.pos;
  const cover=tunnelCover(W,pos);
  if(cover<1){const sky=drawSky(c,W,t,pos,L,m);
    drawLayer(c,0,W,t,pos,L);
    drawLayerPair(c,W,t,pos,L,sky);
    drawTrackside(c,W,t,pos,M.v,L);drawStation(c,W,t,pos,L);drawRain(c,W,t,M.v,weather(pos),land(pos)[7],L)}
  if(cover>0)drawTunnel(c,W,pos);
  return{M,L,m,cover,rain:weather(pos),snow:land(pos)[7]};
}
function drawLayerPair(c,W,t,pos,L,sky){
  const far=sights.filter(s=>s.layer===1);const keep=sights;
  sights=keep.filter(s=>s.layer!==1);drawLayer(c,1,W,t,pos,L);
  drawWater(c,W,t,pos,L,sky);
  for(const s of far){const x=s.lx-pos*LAYERS[1].p+W/2;s.y=SIGHTS[s.id].sea;if(x>-200&&x<W+200)SIGHTS[s.id].draw(c,x,s.y,{t,dark:L.dark,L,col:css(L.near)})}
  sights=keep;drawLayer(c,2,W,t,pos,L);drawLayer(c,3,W,t,pos,L);drawLayer(c,4,W,t,pos,L);
}
