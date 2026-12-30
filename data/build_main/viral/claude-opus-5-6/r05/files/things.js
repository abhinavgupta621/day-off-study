// Light, and everything small enough to have an outline.
const cv=document.getElementById('view'), c=cv.getContext('2d',{alpha:false});
let W=1100; const H=600;

const SKY=[
  [0,'#0a1030','#142048','#26386a','#22325c',[.17,.21,.36]],
  [4.3,'#131a44','#2b3566','#5a5a86','#454a78',[.24,.27,.42]],
  [6,'#3c4f8a','#c78b9a','#f6c08a','#d9a08f',[.62,.52,.58]],
  [7.6,'#5f9bc8','#a9cfdc','#f8e6c0','#c9d8d6',[.96,.91,.84]],
  [12,'#3f8fcc','#86c0e0','#d6ecee','#b4d3de',[1,1,.98]],
  [16.6,'#4a8cc0','#a4c6cf','#f3dfae','#d3cdb0',[1,.93,.79]],
  [18.8,'#3b4a86','#d07a7c','#ffb35e','#d98a6e',[.76,.52,.5]],
  [20.2,'#1f2658','#5a4580','#c9687a','#7a527c',[.38,.31,.47]],
  [21.6,'#0d1436','#1c2753','#3a4478','#2e3a68',[.2,.23,.38]],
  [24,'#0a1030','#142048','#26386a','#22325c',[.17,.21,.36]]];
const L={};
function setLight(){
  const h=T.hour; let i=0; while(h>=SKY[i+1][0])i++;
  const a=SKY[i],b=SKY[i+1],t=(h-a[0])/(b[0]-a[0]);
  const m=k=>mix(rgb(a[k]),rgb(b[k]),t);
  L.top=m(1);L.mid=m(2);L.hor=m(3);L.haze=m(4);L.tint=mix(a[5],b[5],t);
  L.night=smooth((.62-(L.tint[0]+L.tint[1]+L.tint[2])/3)/.3);
  const s=T.s;
  L.cloud=P(s,'cloud');L.rain=P(s,'rain');L.fog=P(s,'fog');L.snow=P(s,'snowing');
  const o=Math.max(smooth((L.cloud-.55)/.4)*.85,L.fog*.6,L.snow*.5);
  if(o>0){
    const g=x=>{const l=x[0]*.3+x[1]*.5+x[2]*.2;return mix(x,[l*.86,l*.92,l*.98],o)};
    L.top=mix(g(L.top),g(L.haze),o*.45);L.mid=g(L.mid);L.hor=g(L.hor);L.haze=g(L.haze);
    L.tint=L.tint.map((x,k)=>lerp(x,(L.tint[0]+L.tint[1]+L.tint[2])/3*[.86,.9,.95][k],o*.8));
  }
  L.over=o;
}
const lit=(col,k=0)=>{const f=k+(1-k)*L.fog*Math.min(.75,k*2+.1);
  return mix([col[0]*L.tint[0],col[1]*L.tint[1],col[2]*L.tint[2]],L.haze,f)};
const C=(hex,k=.1)=>css(lit(rgb(hex),k));
const WINDOW='#ffd27a';

const poly=(f,...p)=>{c.fillStyle=f;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.fill()};
const rect=(f,x,y,w,h)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
const rr=(f,x,y,w,h,r)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const disc=(f,x,y,r,ry=r)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,r,ry,0,0,7);c.fill()};
const line=(f,w,...p)=>{c.strokeStyle=f;c.lineWidth=w;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()};
function glow(x,y,r,col,a){
  if(a<=.01)return; const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,css(col,a));g.addColorStop(1,css(col,0));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}

// Trees stand at (x,y), h tall, k = distance haze, r = a stable random number.
function tree(kind,x,y,h,k,r){
  if(kind==='pine'||kind==='snowpine'){
    const w=h*.36, a=C(r<.5?'#2f5a45':'#28503f',k), b=C('#3c6b50',k);
    rect(C('#4c3a30',k),x-h*.03,y-h*.14,h*.06,h*.16);
    for(let i=0;i<3;i++){const yy=y-h*.1-i*h*.25,ww=w*(1-i*.25);
      poly(a,x-ww,yy,x,yy-h*.42,x+ww,yy);
      if(kind==='snowpine')poly(C('#eef4f7',k),x-ww*.62,yy-h*.12,x,yy-h*.42,x+ww*.62,yy-h*.12,x+ww*.2,yy-h*.17,x-ww*.15,yy-h*.09);
      else poly(b,x,yy-h*.42,x+ww,yy,x+ww*.25,yy);}
  } else if(kind==='poplar'){
    rect(C('#56453a',k),x-h*.02,y-h*.12,h*.04,h*.14);
    disc(C(r<.5?'#5f7f45':'#6b8a4a',k),x,y-h*.55,h*.13,h*.47);
    disc(C('#87a25a',k),x+h*.035,y-h*.6,h*.065,h*.34);
  } else {
    const bl=kind==='blossom', a=C(bl?(r<.5?'#e2a3b4':'#eab9c2'):(r<.5?'#4d7a45':'#5a8449'),k), b=C(bl?'#f8dbe0':'#7da35a',k);
    rect(C('#54433a',k),x-h*.035,y-h*.36,h*.07,h*.38);
    c.fillStyle=a;c.beginPath();
    for(const [dx,dy,s] of [[-.2,.5,.24],[.21,.52,.22],[0,.7,.29]]){c.moveTo(x+dx*h+s*h,y-dy*h);c.arc(x+dx*h,y-dy*h,s*h,0,7)}
    c.fill(); disc(b,x+h*.07,y-h*.76,h*.15,h*.12); disc(b,x+h*.24,y-h*.56,h*.09,h*.07);
  }
}
const ROOFS=['#a5503d','#8c4a42','#5d6471','#b06a45','#6f5a58'], WALLS=['#eadfca','#dccbb0','#c9d2cf','#e6c9b0','#b98d72'];
const awake=r=>{const h=T.hour;return h>16&&h<24?r<.8-smooth((h-21.5)/2.4)*.7:h<5?r<.08:r<.45};
function house(x,y,w,h,k,r,town){
  const wall=C(WALLS[r*97%5|0],k), roof=C(ROOFS[r*531%5|0],k), rh=w*.42;
  rect(wall,x,y-h,w,h+14); rect(css([0,0,0],.1),x+w*.62,y-h,w*.38,h+14);
  if(r*77%1<.6)rect(C('#7d5145',k),x+w*.7,y-h-rh*1.05,w*.13,rh*.8);
  poly(roof,x-w*.08,y-h,x+w*.5,y-h-rh,x+w*1.08,y-h);
  const rows=Math.max(1,h/15|0), dark=C('#53616d',k);
  for(let i=0;i<rows;i++)for(let j=0;j<2;j++){
    const on=L.night>.15&&awake((r*(37+i*13+j*29))%1);
    rect(on?css(rgb(WINDOW),clamp(L.night*1.4)):dark,x+w*(.17+j*.42),y-h+5+i*15,w*.2,7);
  }
  if(town&&r*313%1<.12){ // a church among the roofs
    const X=x+w*1.1; rect(wall,X,y-h*1.5,w*.5,h*1.5+14);poly(C('#5d6471',k),X-2,y-h*1.5,X+w*.25,y-h*1.5-w*1.5,X+w*.5+2,y-h*1.5);
    disc(L.night>.2?css(rgb(WINDOW)):dark,X+w*.25,y-h*1.28,w*.1);
  }
}
const COATS=['#b8483a','#2f5d7c','#d9a441','#45674c','#6b4a72','#3b3f4a','#c97b63'], SKINS=['#e8bf9d','#8d5a3c','#c68f68','#5f3b28','#f0d0b4'];
function person(x,y,h,r,o={}){
  const k=o.k??.03, coat=C(o.coat||COATS[r*71%7|0],k), skin=C(SKINS[r*173%5|0],k), dk=C('#272a35',k);
  rect(dk,x-h*.085,y-h*.3,h*.07,h*.3);rect(dk,x+h*.015,y-h*.3,h*.07,h*.3);
  c.fillStyle=coat;c.beginPath();c.moveTo(x-h*.1,y-h*.8);c.quadraticCurveTo(x,y-h*.87,x+h*.1,y-h*.8);c.lineTo(x+h*.15,y-h*.22);c.lineTo(x-h*.15,y-h*.22);c.fill();
  c.lineCap='round';
  if(o.wave){const a=Math.sin(T.clock*7+r*9)*.35;
    line(coat,h*.055,x+h*.09,y-h*.76,x+h*.2,y-h*.86,x+h*(.24+a*.25),y-h*1.02);disc(skin,x+h*(.24+a*.25),y-h*1.03,h*.035)}
  else line(coat,h*.055,x+h*.1,y-h*.75,x+h*.15,y-h*.46);
  line(coat,h*.055,x-h*.1,y-h*.75,x-h*.15,y-h*.46);c.lineCap='butt';
  disc(skin,x,y-h*.91,h*.07,h*.08);
  if(r*41%1<.5){disc(dk,x,y-h*.95,h*.08,h*.045)} else {rect(dk,x-h*.075,y-h*1.01,h*.15,h*.05);rect(dk,x-h*.11,y-h*.965,h*.22,h*.018)}
  if(o.bag){rr(C('#8a5a35',k),x-h*.3,y-h*.2,h*.19,h*.18,2);line(dk,1.5,x-h*.24,y-h*.2,x-h*.24,y-h*.24,x-h*.17,y-h*.24,x-h*.17,y-h*.2)}
}

// Things worth writing down. p = parallax layer; draw at the origin, feet on y=0.
const day=h=>h>7&&h<18.8, light=h=>h>5.8&&h<19.8, dark=h=>h>20||h<4.8, any=()=>true;
const LAND=['wheat','meadow','orchard','moor','mountain','forest','snow'];
const SIGHTS={
  fox:{p:.28,box:[52,34],when:any,in:['wheat','meadow','orchard','snow','moor'],draw(){
    const a=C('#d0692f',0),w=C('#f6ead8',0),d=C('#3a2420',0);
    disc(a,-15,-5,13,5);disc(w,-26,-5,5,3.4);
    poly(a,-8,0,-7,-14,2,-25,9,-24,9,0);poly(w,4,-20,10,-20,9,-6);
    poly(a,-1,-33,2,-39,5,-34,8,-39,11,-32,17,-26,8,-23,0,-25);poly(w,17,-26,8,-23,6,-26);disc(d,17,-26,1.5);disc(d,8,-30,1.1);rect(d,5,-4,4,4)}},
  heron:{p:.2,box:[36,66],when:light,in:['lake','coast'],water:478,draw(){
    const a=C('#8fa0ad',0),d=C('#35404b',0);line(d,1.6,-2,-28,-2,2);line(d,1.6,3,-28,3,2);
    c.fillStyle=a;c.beginPath();c.moveTo(-17,-24);c.quadraticCurveTo(-6,-44,8,-36);c.quadraticCurveTo(8,-26,-17,-24);c.fill();
    c.strokeStyle=C('#dfe5e6',0);c.lineWidth=4;c.beginPath();c.moveTo(6,-35);c.bezierCurveTo(18,-42,2,-50,9,-59);c.stroke();
    disc(C('#dfe5e6',0),10,-60,4.4,3.2);poly(C('#d9a441',0),13,-62,27,-58,13,-58.5);line(d,2,11,-62,2,-61)}},
  balloon:{p:.05,box:[80,120],when:day,in:['wheat','meadow','orchard','mountain','moor'],sky:215,draw(){
    const y=Math.sin(T.clock*.5)*5;c.translate(0,y);
    const cs=['#d8433a','#f2c14e','#2f6f8f','#f2c14e','#d8433a'];
    for(let i=0;i<3;i++)disc(C(cs[i],.12),0,-78,[36,25,10][i],36);
    poly(C('#d8433a',.12),-28,-55,-8,-28,8,-28,28,-55);poly(C('#f2c14e',.12),-15,-50,-4,-28,4,-28,15,-50);
    line(C('#5a4638',.1),1,-7,-28,-5,-14);line(C('#5a4638',.1),1,7,-28,5,-14);rr(C('#8a5a35',.1),-7,-14,14,11,2)}},
  waver:{p:.28,box:[50,56],when:light,in:['meadow','wheat','orchard','town','snow'],draw(){
    person(0,-8,42,.31,{wave:1,coat:'#e0b03c'});
    const w=C('#7a6149',0);for(const x of [-30,-10,10,30])rect(w,x-1.5,-22,3,24);rect(w,-34,-19,68,3);rect(w,-34,-10,68,3)}},
  horse:{p:.28,box:[70,52],when:light,in:['meadow','moor','orchard'],draw(){
    const a=C('#f4f1ea',0),b=C('#cfcac2',0);
    for(const x of [-19,-14,10,15])rect(x%2?a:b,x,-20,4,20);
    disc(a,-1,-25,22,9.5);c.strokeStyle=b;c.lineWidth=4;c.beginPath();c.moveTo(-21,-29);c.quadraticCurveTo(-30,-22,-27,-9);c.stroke();
    poly(a,10,-30,24,-48,31,-45,22,-20);poly(a,23,-50,40,-39,37,-34,26,-39);poly(a,24,-48,25,-54,28,-49);line(b,4,22,-48,13,-31);disc(C('#33302e',0),30,-44,1.2)}},
  stag:{p:.28,box:[56,70],when:any,in:['forest','moor','mountain'],draw(){
    const a=C('#8a5a3a',0),d=C('#4e3425',0),b=C('#d9c4a5',0);
    for(const x of [-15,-11,9,13])rect(d,x,-22,2.8,22);disc(a,-1,-26,17,7.5);disc(b,-17,-27,3,4);
    poly(a,7,-29,14,-45,21,-43,16,-22);poly(a,13,-48,28,-42,26,-38,15,-40);
    for(const s of [-1,1]){const x=16+s*2;line(d,1.7,x,-47,x+s*8,-55,x+s*7,-68);line(d,1.5,x+s*8,-56,x+s*14,-63);line(d,1.5,x+s*4,-51,x+s*1,-60)}}},
  sail:{p:.1,box:[46,60],when:light,in:['coast','lake'],water:412,draw(){
    c.rotate(.07+Math.sin(T.clock*1.1)*.05);poly(C('#c93f33',.12),1,-52,1,-10,24,-10);poly(C('#e9e2d2',.12),-2,-45,-2,-10,-17,-10);
    line(C('#4a3a30',.1),1.6,0,-54,0,-4);poly(C('#2f4357',.1),-20,-7,25,-7,17,2,-13,2)}},
  lighthouse:{p:.09,box:[60,120],when:any,in:['coast'],water:402,draw(){
    poly(C('#5c6163',.2),-42,4,-28,-8,-6,-13,18,-11,38,4);
    poly(C('#f0ece2',.14),-10,-12,-7,-86,7,-86,10,-12);
    poly(C('#c5402f',.14),-9.2,-30,-8.4,-48,8.4,-48,9.2,-30);poly(C('#c5402f',.14),-7.7,-66,-7,-84,7,-84,7.7,-66);
    rect(C('#38424a',.1),-10,-89,20,3);rect(L.night>.1?'#fff0b8':C('#cfe2e6',.1),-5,-100,10,11);poly(C('#c5402f',.14),-8,-100,0,-108,8,-100);
    if(L.night>.1){const a=T.clock*.9,q=Math.cos(a),n=L.night*(.25+.3*Math.abs(q));
      for(const s of [1,-1]){const x=s*q*420,g=c.createLinearGradient(0,-94,x,-94);g.addColorStop(0,`rgba(255,240,190,${n})`);g.addColorStop(1,'rgba(255,240,190,0)');poly(g,0,-95,x,-118,x,-72,0,-93)}
      glow(0,-94,34,[255,236,170],.7*L.night)}}},
  whale:{p:.1,box:[70,60],when:light,in:['coast'],water:424,draw(){
    const t=(T.clock%7)/7,u=Math.sin(Math.min(1,t*1.25)*Math.PI),y=(1-u)*52;
    c.save();c.beginPath();c.rect(-60,-90,120,90);c.clip();c.translate(0,y);
    c.fillStyle=C('#34495a',.08);c.beginPath();c.moveTo(-8,6);c.quadraticCurveTo(-3,-22,-3,-32);c.bezierCurveTo(-12,-46,-28,-46,-35,-41);c.bezierCurveTo(-24,-60,-6,-52,0,-42);
    c.bezierCurveTo(6,-52,24,-60,35,-41);c.bezierCurveTo(28,-46,12,-46,3,-32);c.quadraticCurveTo(3,-22,8,6);c.fill();c.restore();
    c.strokeStyle=css(L.hor,.7);c.lineWidth=1.6;for(const r of [16,28]){c.beginPath();c.ellipse(0,1,r+u*6,2.6,0,0,7);c.stroke()}}},
  kite:{p:.28,box:[110,170],when:day,in:['moor','meadow','mountain'],draw(){
    person(-34,0,38,.62);const x=38+Math.sin(T.clock*1.3)*9,y=-150+Math.sin(T.clock*1.9)*7;
    c.strokeStyle=C('#f4efe4',0);c.lineWidth=.9;c.beginPath();c.moveTo(-29,-20);c.quadraticCurveTo(15,-55,x,y);c.stroke();
    poly(C('#e4573d',0),x,y-20,x+13,y,x,y+22,x-13,y);poly(C('#f2c14e',0),x,y-20,x+13,y,x,y);
    c.strokeStyle=C('#2f6f8f',0);c.lineWidth=2;c.beginPath();c.moveTo(x,y+22);for(let i=1;i<6;i++)c.lineTo(x-i*3+Math.sin(T.clock*5+i)*4,y+22+i*7);c.stroke()}},
  bonfire:{p:.28,box:[120,60],when:dark,in:['wheat','meadow','orchard','moor','snow'],draw(){
    glow(0,-14,120,[255,140,50],.5);const f=n=>Math.sin(T.clock*n)*3;
    for(const [x,r] of [[-46,.2],[-30,.55],[36,.81],[52,.13]])person(x,2,36,r,{coat:'#8a4b34',k:0});
    poly('#e8622c',-13,0,-9,-18+f(9),-4,-13,1+f(5),-36+f(11),6,-15,10,-22+f(8),14,0);poly('#ffd166',-7,0,-3,-12+f(10),1,-21+f(7),5,-10,8,0);
    line('#3a221a',4,-15,1,15,-3);line('#3a221a',4,-15,-3,15,1)}},
  scarecrow:{p:.28,box:[60,66],when:light,in:['wheat','orchard'],draw(){
    line(C('#6b5138',0),3,0,2,0,-50);line(C('#6b5138',0),3,-27,-39,27,-39);
    poly(C('#3f5f8a',0),-26,-43,26,-43,25,-35,11,-33,13,-12,-13,-12,-11,-33,-25,-35);
    disc(C('#e3c890',0),0,-51,6.5,7.5);poly(C('#54402f',0),-13,-55,13,-55,7,-57,5,-66,-5,-66,-7,-57);
    for(const s of [-1,1])for(let i=0;i<3;i++)line(C('#e0c06a',0),1.2,s*26,-39,s*(32+i),-43+i*4);
    disc(C('#20232b',0),19,-47,5,3.4);disc(C('#20232b',0),24,-50,2.6);poly(C('#20232b',0),15,-47,8,-44,16,-44)}},
  phonebox:{p:.28,box:[30,60],when:any,in:['moor','snow','meadow','mountain'],draw(){
    const r=C('#cf3328',0);if(L.night>.1)glow(0,-26,70,[255,214,140],.5*L.night);
    rr(r,-12,-52,24,54,[5,5,0,0]);rect(C('#f1ead9',0),-9,-47,18,4);
    c.fillStyle=L.night>.1?css(mix(lit(rgb('#bcd3d8')),[255,226,160],L.night)):C('#bcd3d8',0);c.fillRect(-9,-41,18,35);
    for(let i=1;i<6;i++)rect(r,-9,-41+i*6,18,1.3);rect(r,-4,-41,1.3,35);rect(r,3,-41,1.3,35);rect(C('#2b2f36',0),-2,-30,5,8)}},
  piano:{p:.28,box:[60,46],when:any,in:LAND,draw(){
    const a=C('#4a2b22',0),b=C('#6e4232',0);rect(a,-24,-36,48,34);rect(b,-26,-39,52,4);rect(b,-20,-32,40,11);
    rect(b,-27,-19,54,4);rect(C('#f5f1e6',0),-25,-21,50,2.6);for(let i=0;i<12;i++)if(i%7!==2&&i%7!==6)rect(C('#1c1a1e',0),-23+i*4,-21,1.6,1.7);
    rect(a,-25,-15,4,16);rect(a,21,-15,4,16);rect(C('#f5f1e6',0),-7,-31,14,9);rect(C('#2c2523',0),-9,-10,18,3);rect(C('#2c2523',0),-7,-8,2,9);rect(C('#2c2523',0),5,-8,2,9)}},
  laundry:{p:.28,box:[130,56],when:day,in:['town','orchard','meadow','wheat'],draw(){
    const w=C('#6b5138',0);rect(w,-62,-46,3,48);rect(w,60,-46,3,48);
    c.strokeStyle=C('#e8e2d5',0);c.lineWidth=1;c.beginPath();c.moveTo(-60,-44);c.quadraticCurveTo(0,-36,61,-44);c.stroke();
    ['#f2efe6','#5f8fb0','#f2efe6','#d8685a'].forEach((h,i)=>{const x=-52+i*17,s=Math.sin(T.clock*4+i)*4;poly(C(h,0),x,-41,x+12,-40,x+13+s,-19,x+1+s,-20);poly(C(h,0),x-3,-41,x+15,-40,x+15,-34,x-3,-34)});
    const s=Math.sin(T.clock*3.4)*5,j=C('#39507a',0);poly(j,17,-40,37,-41,39+s,-8,30+s,-8,27,-30,23+s,-8,14+s,-8);
    poly(C('#e8b33f',0),43,-42,57,-43,60+s,-26,45+s,-25);disc(C('#d8433a',0),51+s*.6,-34,4)}},
  windmill:{p:.11,box:[70,96],when:any,in:['wheat','meadow'],draw(){
    poly(C('#efe6d3',.2),-13,3,-8,-50,8,-50,13,3);c.fillStyle=C('#7d4236',.2);c.beginPath();c.arc(0,-50,9,Math.PI,0);c.fill();
    rect(C('#5a4a40',.2),-3,-10,6,13);if(L.night>.2)rect(css(rgb(WINDOW),L.night),-2.5,-34,5,6);
    c.translate(0,-51);c.rotate(T.clock*.55);for(let i=0;i<4;i++){c.rotate(Math.PI/2);line(C('#5a4a40',.15),1.6,0,0,0,-40);rect(C('#f7f1e2',.15),.5,-39,8,29)}}},
  snowman:{p:.28,box:[40,58],when:any,in:['snow'],draw(){
    const w=C('#ffffff',0),s=C('#c3d3e2',0),d=C('#23262e',0);disc(s,1,-12,17,15);disc(w,-1,-13,15.5,14);disc(s,1,-31,12,11);disc(w,-.6,-32,11,10);disc(w,0,-46,8.4);
    rect(C('#c93f33',0),-9,-41,18,4);rect(C('#c93f33',0),3,-41,4,14);disc(d,-3,-48,1.2);disc(d,3,-48,1.2);poly(C('#e88a35',0),0,-46,9,-44.6,0,-43.6);
    rect(d,-10,-53,20,2.5);rect(d,-6.5,-63,13,11);line(C('#5a4436',0),1.7,-11,-32,-24,-40);line(C('#5a4436',0),1.7,11,-32,23,-38)}},
  tent:{p:.28,box:[64,40],when:dark,in:['mountain','forest','lake','moor'],draw(){
    glow(0,-12,90,[255,180,80],.4);const g=c.createLinearGradient(0,-32,0,2);g.addColorStop(0,'#c9682e');g.addColorStop(1,'#ffcf73');
    poly(g,-32,2,0,-32,32,2);poly('#7c3d22',-6,2,0,-32,5,2);line('#7c3d22',1.4,0,-32,0,-37)}},
  cyclist:{p:.28,box:[56,56],when:light,in:['meadow','wheat','orchard','town','coast'],speed:.55,draw(){
    const d=C('#2a2f38',0),a=T.clock*9;c.strokeStyle=d;c.lineWidth=1.6;
    for(const x of [-14,15]){c.beginPath();c.arc(x,-9,9,0,7);c.stroke();line(d,.8,x-8*Math.cos(a),-9-8*Math.sin(a),x+8*Math.cos(a),-9+8*Math.sin(a))}
    line(C('#c93f33',0),2,-14,-9,-3,-9,9,-23,-7,-23,-14,-9);line(C('#c93f33',0),2,-3,-9,-7,-23);line(d,2,15,-9,9,-23,14,-27);
    for(const s of [0,Math.PI]){const px=-3+Math.cos(a*.5+s)*4,py=-9+Math.sin(a*.5+s)*4;line(C('#3f4f66',0),3.4,-6,-27,2,-18+Math.sin(a*.5+s)*2,px,py)}
    line(C('#e0b03c',0),8,-5,-29,5,-40);line(C('#e0b03c',0),3,4,-38,13,-28);disc(C('#c68f68',0),9,-46,5);c.fillStyle=C('#5a2f22',0);c.beginPath();c.arc(8,-47,5.6,2.6,6.1);c.fill();
    const s=Math.sin(T.clock*11)*2;line(C('#c93f33',0),3,5,-41,-6,-43+s,-16,-41-s)}}
};
