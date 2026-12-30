// Things you might see. draw(c, x, y, e): x,y is the ground point; e has {t, dark, col, L}.
'use strict';
const glowCache={};
function glow(c,x,y,r,col,a){
  if(a<=.01)return;
  let s=glowCache[col];
  if(!s){s=glowCache[col]=document.createElement('canvas');s.width=s.height=128;const g=s.getContext('2d');
    const h=hex(col),k=g.createRadialGradient(64,64,0,64,64,64);
    k.addColorStop(0,css(h,1));k.addColorStop(.18,css(h,.42));k.addColorStop(.5,css(h,.1));k.addColorStop(1,css(h,0));
    g.fillStyle=k;g.fillRect(0,0,128,128)}
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,a);c.drawImage(s,x-r,y-r,2*r,2*r);c.restore();
}
const box=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
const poly=(c,f,...p)=>{c.fillStyle=f;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()};
const dot=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const line=(c,s,w,...p)=>{c.strokeStyle=s;c.lineWidth=w;c.lineCap='round';c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()};
function person(c,x,y,h,col,o={}){ // feet at y
  const u=h/10,lean=(o.lean||0)*u;
  c.fillStyle=col;c.beginPath();
  if(o.sit){c.moveTo(x-1.5*u,y);c.quadraticCurveTo(x-1.8*u,y-4*u,x+lean,y-4.4*u);c.quadraticCurveTo(x+1.7*u,y-4*u,x+1.5*u,y-1.6*u);c.lineTo(x+(o.sit>0?3.2:-3.2)*u,y-1.6*u);c.lineTo(x+(o.sit>0?3.2:-3.2)*u,y);c.fill();dot(c,x+lean*1.3,y-5.5*u,1.15*u,o.skin||col);return}
  c.moveTo(x-1.1*u,y);c.lineTo(x-1.5*u+lean*.5,y-5*u);c.quadraticCurveTo(x-1.5*u+lean,y-7.9*u,x+lean,y-7.9*u);
  c.quadraticCurveTo(x+1.5*u+lean,y-7.9*u,x+1.5*u+lean*.5,y-5*u);c.lineTo(x+1.1*u,y);c.lineTo(x+.15*u,y);c.lineTo(x,y-3*u);c.lineTo(x-.15*u,y);c.fill();
  dot(c,x+lean*1.1,y-9*u,1.05*u,o.skin||col);
  if(o.hat){box(c,x+lean*1.1-1.5*u,y-9.6*u,3*u,.5*u,col);box(c,x+lean*1.1-.9*u,y-10.6*u,1.8*u,1.2*u,col)}
}
const WARM='#ffc56e';
const SIGHTS={
 laundry:{land:'fields',layer:4,r:190,text:'Washing left out all night. Four shirts and a very small one.',
  draw(c,x,y,e){line(c,e.col,4,x-120,y+4,x-120,y-84);line(c,e.col,4,x+120,y+4,x+120,y-84);
   c.strokeStyle=e.col;c.lineWidth=1.5;c.beginPath();c.moveTo(x-120,y-82);c.quadraticCurveTo(x,y-64,x+120,y-82);c.stroke();
   const cloth=mix([226,222,212],e.L.near,.25+.35*e.dark);
   [-92,-52,-10,32,76].forEach((dx,i)=>{const s=i===4?.5:1,sw=Math.sin(e.t*2.1+i)*7,yy=y-82+16*(1-(dx/120)**2)*.95;
    poly(c,css(mix(cloth,[[120,150,180],[190,90,80],[230,225,210],[150,165,130],[235,200,120]][i],.35)),x+dx-15*s,yy,x+dx+15*s,yy,x+dx+25*s+sw*.4,yy+14*s,x+dx+16*s+sw*.4,yy+17*s,x+dx+15*s+sw,yy+46*s,x+dx-13*s+sw,yy+46*s,x+dx-15*s+sw*.4,yy+17*s,x+dx-25*s+sw*.4,yy+14*s)})}},
 phonebox:{land:'fields',layer:4,r:170,text:'A telephone box in the middle of a field, lit, with nobody near it.',
  draw(c,x,y,e){glow(c,x,y-45,170,'#ffd9a0',.55);box(c,x-24,y-100,48,106,'#6d1f1c');box(c,x-27,y-105,54,8,'#7d2521');
   box(c,x-18,y-88,36,80,'#ffe2ab');for(let i=1;i<5;i++)box(c,x-18,y-88+i*16,36,2.5,'#6d1f1c');box(c,x-7,y-88,2.5,80,'#6d1f1c');box(c,x+5,y-88,2.5,80,'#6d1f1c');
   box(c,x-3,y-66,9,18,'#2b2422');line(c,'#2b2422',1.5,x+2,y-50,x+8,y-34,x+3,y-28)}},
 crossing:{land:'fields',layer:4,r:230,text:'One car at the crossing. The red lights take turns.',
  draw(c,x,y,e){const f=Math.floor(e.t*1.6)%2;poly(c,css(mix(e.L.near,[90,90,100],.25)),x-30,y-2,x+34,y-2,x+150,y+80,x-120,y+80);
   line(c,'#d8d2c6',5,x-96,y-34,x+66,y-34);for(let i=0;i<4;i++)line(c,'#a3322b',5,x-86+i*40,y-34,x-68+i*40,y-34);
   line(c,e.col,6,x+74,y+6,x+74,y-96);[[-9,f],[9,1-f]].forEach(([d,on])=>{dot(c,x+74+d,y-88,7,on?'#ff4a35':'#3c1412');if(on)glow(c,x+74+d,y-88,70,'#ff4a35',.9)});
   c.fillStyle='#10151d';c.beginPath();c.moveTo(x-46,y-6);c.lineTo(x-46,y-24);c.lineTo(x-32,y-28);c.lineTo(x-24,y-46);c.lineTo(x+14,y-46);c.lineTo(x+24,y-28);c.lineTo(x+36,y-24);c.lineTo(x+36,y-6);c.fill();
   dot(c,x-36,y-18,5,'#fff3cf');dot(c,x+27,y-18,5,'#fff3cf');glow(c,x-36,y-18,90,'#ffe6b0',.8);glow(c,x+27,y-18,90,'#ffe6b0',.8)}},
 door:{land:'fields',layer:4,r:210,text:'A door standing in a field, no house. Light coming from under it.',
  draw(c,x,y,e){glow(c,x,y,130,'#ffcf7d',.75);box(c,x-27,y-112,54,114,css(mix(e.L.near,[70,60,60],.3)));box(c,x-21,y-106,42,102,'#31504f');
   box(c,x-14,y-98,11,38,'#28423f');box(c,x+3,y-98,11,38,'#28423f');box(c,x-14,y-52,11,38,'#28423f');box(c,x+3,y-52,11,38,'#28423f');
   dot(c,x+15,y-52,2.6,'#e5b45e');box(c,x-21,y-5,42,4,'#fff0c4');poly(c,'rgba(255,214,140,.3)',x-21,y-1,x+21,y-1,x+62,y+26,x-62,y+26)}},
 cinema:{land:'fields',layer:4,r:300,text:'An outdoor cinema, still running its film. One car left.',
  draw(c,x,y,e){const fl=.7+.3*noise(e.t*5,900),s=Math.floor(e.t/2.3)%4;line(c,e.col,8,x-95,y+5,x-95,y-150);line(c,e.col,8,x+95,y+5,x+95,y-150);
   glow(c,x,y-125,300,'#b9d2ff',.55*fl);box(c,x-134,y-196,268,146,'#0a0d14');
   box(c,x-127,y-189,254,132,css(mix([90,100,120],[196,212,236],fl)));
   c.save();c.beginPath();c.rect(x-127,y-189,254,132);c.clip();const k='#2a3140';
   if(s===0){dot(c,x-34,y-88,34,k);dot(c,x-34,y-136,24,k);dot(c,x+48,y-84,36,k);dot(c,x+40,y-134,24,k)}
   else if(s===1){dot(c,x+52,y-140,20,'#eef3ff');poly(c,k,x-130,y-50,x-130,y-92,x-30,y-112,x+130,y-80,x+130,y-50);person(c,x-40,y-104,42,k,{hat:1})}
   else if(s===2){dot(c,x,y-96,62,k);dot(c,x-22,y-116,6,'#dce6fa');dot(c,x+22,y-116,6,'#dce6fa')}
   else{for(let i=0;i<7;i++)box(c,x-120+i*36,y-90-rnd(i,4)*70,30,120,k)}
   c.restore();c.fillStyle='#080b12';c.beginPath();c.ellipse(x+20,y+2,36,14,0,Math.PI,0);c.fill();c.beginPath();c.ellipse(x+18,y-8,20,13,0,Math.PI,0);c.fill()}},

 deer:{land:'forest',layer:4,r:300,text:'Three deer where the trees stop. None of them ran.',
  draw(c,x,y,e){const col=css(mix(e.L.near,[176,140,108],.42));[[-85,.9,1],[0,1.1,1],[82,.72,-1]].forEach(([dx,s,d],i)=>{
   c.save();c.translate(x+dx,y+7);c.scale(s*d*1.25,s*1.25);[-15,-9,12,18].forEach(q=>line(c,col,2.8,q,-24,q+(q%2),0));
   c.fillStyle=col;c.beginPath();c.ellipse(2,-30,23,10,0,0,7);c.fill();poly(c,col,-12,-28,-20,-36,-31,-56,-24,-58,-10,-38);
   c.beginPath();c.ellipse(-31,-58,9,4.5,.35,0,7);c.fill();line(c,col,2.4,-25,-60,-18,-67);
   if(i===1){line(c,col,1.6,-28,-61,-32,-77,-39,-84);line(c,col,1.6,-32,-75,-26,-84);line(c,col,1.6,-25,-61,-17,-75,-19,-86);line(c,col,1.6,-18,-74,-9,-80)}
   dot(c,-33,-59,1.1,'#ffe9b8');c.restore()})}},
 campfire:{land:'forest',layer:4,r:280,text:'A fire and two people. One is telling the other something long.',
  draw(c,x,y,e){const f=.75+.25*noise(e.t*7,31);glow(c,x,y-16,330*f,'#ff8a3a',.75);
   person(c,x-66,y+3,92,'#2c1a18',{sit:1,skin:'#a35f3c'});person(c,x+68,y+3,96,'#241820',{sit:-1,lean:-.5+.2*Math.sin(e.t*2),skin:'#b0683f'});
   for(let i=0;i<5;i++){const h=(26+22*noise(e.t*6+i*9,40))*(1-Math.abs(i-2)*.24);poly(c,['#ff6b2c','#ff9a3d','#ffd56e','#ff9a3d','#ff6b2c'][i],x-20+i*8,y+2,x-14+i*8+Math.sin(e.t*5+i)*3,y-h,x-6+i*8,y+2)}
   for(let i=0;i<7;i++){const q=(e.t*.5+i/7)%1;dot(c,x+Math.sin(i*9+e.t*2)*13*q,y-30-q*110,1.6,`rgba(255,170,80,${1-q})`)}line(c,'#1c100d',7,x-26,y+3,x+26,y-1)}},
 cabin:{land:'forest',layer:4,r:260,text:'One lit window in the whole forest. Someone reading.',
  draw(c,x,y,e){const w=css(mix(e.L.near,[70,52,44],.3));box(c,x-85,y-80,170,90,w);poly(c,e.col,x-102,y-78,x,y-138,x+102,y-78);box(c,x+42,y-146,18,40,e.col);
   for(let i=0;i<4;i++){const q=(e.t*.12+i/4)%1;dot(c,x+51-q*46,y-150-q*66,7+q*15,`rgba(150,160,185,${.13*(1-q)})`)}
   glow(c,x-20,y-40,190,WARM,.7);box(c,x-52,y-66,64,46,'#ffcd7c');person(c,x-24,y-20,58,'#4a2b20',{sit:1});box(c,x-4,y-46,12,9,'#f8efd8');box(c,x-21,y-66,3,46,w);box(c,x+36,y-58,28,68,e.col)}},
 treehouse:{land:'forest',layer:4,r:240,text:'A treehouse with a torch on inside. Somebody is supposed to be asleep.',
  draw(c,x,y,e){box(c,x-13,y-215,26,222,e.col);[[-45,-228,54],[40,-240,60],[0,-278,58]].forEach(a=>dot(c,x+a[0],y+a[1],a[2],e.col));
   const w=css(mix(e.L.near,[96,70,52],.45));box(c,x-58,y-172,116,62,w);poly(c,e.col,x-70,y-170,x-4,y-206,x+70,y-170);box(c,x-68,y-112,136,7,e.col);
   const j=Math.sin(e.t*1.3)*8;glow(c,x+j,y-142,110,'#ffe39a',.75);box(c,x-24,y-158,46,32,'#f6cd76');dot(c,x+j*.6,y-133,9,'#4e3424');
   line(c,e.col,2.5,x+28,y-106,x+34,y+5);line(c,e.col,2.5,x+42,y-106,x+48,y+5);for(let i=0;i<8;i++)line(c,e.col,2,x+29+i*.8,y-94+i*13,x+43+i*.8,y-94+i*13)}},

 observatory:{land:'mountain',layer:3,r:150,text:'The observatory has its roof open.',
  draw(c,x,y,e){const w=css(mix(e.L.near,[190,200,220],.42));box(c,x-44,y-48,88,60,w);c.fillStyle=css(mix(e.L.near,[205,215,235],.55));c.beginPath();c.arc(x,y-48,44,Math.PI,0);c.fill();
   c.save();c.beginPath();c.arc(x,y-48,44,Math.PI,0);c.clip();poly(c,'#141a28',x+4,y-46,x+20,y-46,x+44,y-100,x+18,y-100);c.restore();line(c,'#9aa6bd',7,x+12,y-58,x+30,y-94);
   glow(c,x+12,y-58,60,'#ff7a5a',.5);box(c,x-30,y-26,13,15,'#ffb06a');box(c,x-72,y-20,30,32,w)}},
 snowman:{land:'mountain',layer:4,r:220,text:'A snowman, facing the tracks. It has been given a good scarf.',
  draw(c,x,y,e){const s=css(mix([228,236,248],e.L.near,.18+.3*e.dark));dot(c,x,y-22,36,s);dot(c,x,y-72,26,s);dot(c,x,y-108,18,s);
   poly(c,'#b0392f',x-18,y-97,x+18,y-97,x+19,y-87,x-18,y-87);poly(c,'#b0392f',x+6,y-90,x+17,y-90,x+24+Math.sin(e.t*2)*5,y-52,x+11+Math.sin(e.t*2)*5,y-50);
   dot(c,x-6,y-112,2.2,'#161a22');dot(c,x+6,y-112,2.2,'#161a22');poly(c,'#d8803a',x-1,y-108,x-1,y-103,x-16,y-104);line(c,e.col,3,x-23,y-78,x-56,y-102);line(c,e.col,3,x+23,y-78,x+54,y-92)}},
 cablecar:{land:'mountain',layer:3,r:60,text:'A cable car going up with its light on and no one in it.',
  draw(c,x,y,e){const Y=y-190;line(c,css(e.L.near,.9),2,x-620,Y+190,x+620,Y-190);const q=((e.t*.018)%1-.5)*160,cx=x+q,cy=Y-q*.306;
   line(c,'#0b111c',3,cx,cy,cx,cy+24);c.fillStyle='#8d2f2a';c.beginPath();c.roundRect(cx-29,cy+22,58,42,7);c.fill();glow(c,cx,cy+40,100,'#ffdf9c',.65);box(c,cx-23,cy+29,20,17,'#ffe5ad');box(c,cx+3,cy+29,20,17,'#ffe5ad')}},
 tunnel:{land:'mountain',layer:5,r:0,len:2300,text:'Tunnel. For a moment the window is only the carriage, and you.',draw(){}},

 boat:{land:'lake',layer:2,sea:585,text:'A rowing boat with a lamp. The line goes straight down.',
  draw(c,x,y,e){y+=Math.sin(e.t*.9)*2;glow(c,x+26,y-32,150,WARM,.8);for(let i=0;i<8;i++)box(c,x+26-(12-i)/1.3+Math.sin(e.t*2+i*2)*4,y+8+i*8,(12-i)*1.5,2.5,`rgba(255,205,125,${.55-i*.06})`);
   person(c,x-10,y+2,56,'#141822',{sit:1,hat:1});c.fillStyle='#0c1018';c.beginPath();c.moveTo(x-52,y-9);c.quadraticCurveTo(x,y+3,x+52,y-11);c.quadraticCurveTo(x+36,y+11,x,y+11);c.quadraticCurveTo(x-36,y+11,x-52,y-9);c.fill();
   line(c,'#1a202b',2,x+4,y-16,x-62,y-42);line(c,'rgba(200,210,225,.5)',.8,x-62,y-42,x-62,y+8);line(c,'#141822',2,x+26,y-6,x+26,y-30);dot(c,x+26,y-32,4,'#fff0c0')}},
 heron:{land:'lake',layer:4,r:260,text:'A heron on one leg in the shallows, as if the hour had not been mentioned to it.',
  draw(c,x,y,e){const k=css(mix(e.L.near,[178,192,208],.55));y+=6;c.fillStyle=css(mix(e.L.near,e.L.hor,.45));c.beginPath();c.ellipse(x,y,110,9,0,0,7);c.fill();
   line(c,k,2.4,x,y,x+1,y-52);line(c,k,2.4,x+5,y-50,x+17,y-36,x+4,y-31);c.fillStyle=k;c.beginPath();c.ellipse(x+4,y-64,29,12.5,.32,0,7);c.fill();
   c.strokeStyle=k;c.lineWidth=5.5;c.beginPath();c.moveTo(x-18,y-70);c.bezierCurveTo(x-42,y-86,x-6,y-101,x-21,y-120);c.stroke();dot(c,x-22,y-121,5.5,k);poly(c,'#d1a254',x-25,y-124,x-53,y-117,x-25,y-118);line(c,'#131924',2.2,x-19,y-125,x-3,y-119)}},
 jetty:{land:'lake',layer:3,sea:640,text:'Two people dancing at the end of a jetty. No music that reaches here.',
  draw(c,x,y,e){box(c,x-70,y-6,330,7,'#0b0f17');for(let i=0;i<6;i++)box(c,x-62+i*60,y,5,24,'#0b0f17');
   line(c,'#0b0f17',3,x-64,y-4,x-64,y-96);for(let i=0;i<7;i++){const lx=x-64+i*44,ly=y-94+Math.abs(Math.sin(i*1.5))*10;dot(c,lx,ly,2.8,'#ffdf9a');glow(c,lx,ly,44,WARM,.7)}line(c,'#0b0f17',3,x+200,y-4,x+200,y-96);
   const a=Math.sin(e.t*1.1),p=x+20+a*16;person(c,p-7,y-5,66,'#7c3340',{lean:.5+a*.3,skin:'#c08a66'});person(c,p+8,y-5,71,'#20283a',{lean:-.5+a*.3,skin:'#a87352'})}},
 steeple:{land:'lake',layer:2,sea:572,text:'A steeple standing up out of the lake. They flooded the valley and left it there.',
  draw(c,x,y,e){const k=css(mix(e.L.near,e.L.mid,.34));box(c,x-22,y-74,44,76,k);poly(c,k,x-27,y-73,x,y-150,x+27,y-73);line(c,k,2.5,x,y-148,x,y-166);line(c,k,2.5,x-6,y-159,x+6,y-159);
   c.fillStyle=css(e.L.near);c.beginPath();c.arc(x,y-48,8,Math.PI,0);c.rect(x-8,y-48,16,18);c.fill();for(let i=0;i<9;i++)box(c,x-24+Math.sin(e.t*1.5+i)*4,y+3+i*6,48-i*4,2.5,css(e.L.near,.4-i*.04));box(c,x-40,y,80,1.5,css(e.L.hor,.5))}},

 lighthouse:{land:'coast',layer:2,sea:560,text:'The lighthouse. Nine seconds between the beams, every time you count.',
  draw(c,x,y,e){const k=css(mix(e.L.near,e.L.hor,.18));poly(c,k,x-110,y+4,x-60,y-22,x+44,y-26,x+120,y+4);poly(c,css(mix(e.L.near,[226,222,214],.5)),x-13,y-24,x-9,y-124,x+9,y-124,x+13,y-24);
   poly(c,'#96413a',x-11.7,y-60,x-10.6,y-86,x+10.6,y-86,x+11.7,y-60);box(c,x-12,y-128,24,5,k);box(c,x-7,y-142,14,14,'#ffe9b0');poly(c,k,x-10,y-142,x,y-153,x+10,y-142);
   const a=e.t/9*Math.PI*2,s=Math.sin(a),f=Math.max(0,Math.cos(a)),d=.25+.75*e.dark;
   c.save();c.globalCompositeOperation='lighter';const len=760*s,g=c.createLinearGradient(x,0,x+len+.1,0);g.addColorStop(0,`rgba(255,240,200,${.42*d})`);g.addColorStop(1,'rgba(255,240,200,0)');
   poly(c,g,x,y-137,x+len,y-137-46-20*f,x+len,y-137+46+20*f,x,y-133);c.restore();glow(c,x,y-135,60+260*f**14,'#fff0c4',.5+.5*f**6)}},
 whale:{land:'coast',layer:1,sea:534,text:'Far out, a breath of spray, and then a back going under. You tell no one.',
  draw(c,x,y,e){const q=(e.t%7)/7,k=css(mix(e.L.near,e.L.mid,.22));if(q<.4){const a=1-q/.4;for(let i=0;i<11;i++){const w=(i-5)/5;dot(c,x-14+w*18*(q*2+.2),y-10-(1-w*w)*34*Math.sin(Math.min(1,q*4)*1.57)-i%3*4,3+q*8,`rgba(250,244,238,${.55*a})`)}}
   const up=Math.sin(clamp(q/.75)*Math.PI);c.save();c.beginPath();c.rect(x-90,y-60,180,60);c.clip();c.fillStyle=k;c.beginPath();c.ellipse(x+8,y+12-14*up,52,17,0,0,7);c.fill();if(q>.45){const f=Math.sin(clamp((q-.45)/.5)*Math.PI);poly(c,k,x+58,y+4,x+62,y-28*f,x+42,y-36*f,x+65,y-31*f,x+88,y-37*f,x+68,y-27*f,x+69,y+4)}c.restore();
   box(c,x-70,y-1,150,1.6,css(e.L.hor,.55))}},
 swimmer:{land:'coast',layer:4,r:230,text:'A swimmer, this early. A towel and two shoes on the sand.',
  draw(c,x,y,e){poly(c,css(mix(e.L.near,[222,190,146],.5)),x-260,y+16,x-120,y+3,x+130,y+3,x+270,y+16,x+250,y+45,x-250,y+45);
   const sx=x-20+Math.sin(e.t*.3)*25,sy=y-52;dot(c,sx,sy,7,'#3b2a2a');dot(c,sx,sy-3,7,'#c9483e');const a=e.t*2.4;line(c,'#a9775b',4.5,sx+8,sy+2,sx+20+Math.cos(a)*6,sy-9-Math.sin(a)*9,sx+31+Math.cos(a)*11,sy+1);line(c,'rgba(255,248,232,.65)',2,sx-24,sy+5,sx+58,sy+5);line(c,'rgba(255,248,232,.35)',1.5,sx-6,sy+11,sx+88,sy+11);
   poly(c,'#ece3cd',x+30,y+10,x+88,y+7,x+98,y+21,x+36,y+24);line(c,'#5b84a8',3,x+42,y+10,x+49,y+23);line(c,'#5b84a8',3,x+76,y+8,x+85,y+21);box(c,x+8,y+15,14,5,'#40312a');box(c,x+3,y+23,14,5,'#40312a')}},
 kite:{land:'coast',layer:4,r:100,text:'A red kite already up. You never see who is holding it.',
  draw(c,x,y,e){const kx=x+20+Math.sin(e.t*.8)*28,ky=y-420+Math.sin(e.t*1.3)*18;c.strokeStyle='rgba(60,50,56,.55)';c.lineWidth=1.2;c.beginPath();c.moveTo(kx,ky+20);c.quadraticCurveTo(x+80,y-140,x+230,y+20);c.stroke();
   c.save();c.translate(kx,ky);c.rotate(.35+Math.sin(e.t*1.3)*.12);poly(c,'#d13b30',0,-42,26,-6,0,40,-26,-6);poly(c,'#ee6a4c',0,-42,0,40,-26,-6);c.strokeStyle='#d13b30';c.lineWidth=2.5;c.beginPath();c.moveTo(0,40);for(let i=1;i<9;i++)c.lineTo(Math.sin(e.t*4-i*.8)*8,40+i*11);c.stroke();c.restore()}}
};

const PLATFORM_TEXT={cello:'A man on the platform with his arm around a cello.',hug:'Two people saying goodbye, or not managing to.',cat:'The station cat is on duty.',
 suitcase:'A child asleep on a suitcase. Someone is standing guard over both.',guard:'The guard raises his lamp to the driver, then, for some reason, to you.',umbrella:'A woman waits under an umbrella, inside, under the roof.',nobody:'End of the line. You can smell the sea.'};
function drawWaiting(c,who,x,y,t){
  const skin='#c99470';
  if(who==='cello'){c.fillStyle='#4a2a20';c.beginPath();c.ellipse(x+34,y-28,23,29,0,0,7);c.fill();c.beginPath();c.ellipse(x+34,y-64,16,20,0,0,7);c.fill();box(c,x+29,y-118,10,48,'#4a2a20');person(c,x,y,108,'#2c3950',{skin});line(c,'#2c3950',9,x+8,y-78,x+34,y-72)}
  if(who==='hug'){person(c,x-9,y,104,'#833c3a',{lean:.6,skin});person(c,x+12,y,112,'#26304a',{lean:-.6,skin:'#a87150'});line(c,'#26304a',8,x+16,y-78,x-14,y-70);box(c,x+42,y-34,40,34,'#6a4a2c')}
  if(who==='cat'){box(c,x-60,y-30,120,7,'#5a4430');box(c,x-52,y-24,6,24,'#2a2220');box(c,x+46,y-24,6,24,'#2a2220');const k='#16141a';c.fillStyle=k;c.beginPath();c.ellipse(x,y-46,13,18,0,0,7);c.fill();dot(c,x-1,y-68,9.5,k);poly(c,k,x-10,y-70,x-9,y-84,x-2,y-76);poly(c,k,x+8,y-70,x+8,y-84,x+1,y-76);c.strokeStyle=k;c.lineWidth=5;c.beginPath();c.moveTo(x+9,y-33);c.quadraticCurveTo(x+34,y-30,x+28+Math.sin(t*1.7)*7,y-10);c.stroke();dot(c,x-5,y-69,1.6,'#e8d060');dot(c,x+3,y-69,1.6,'#e8d060')}
  if(who==='suitcase'){box(c,x-34,y-36,76,36,'#7b4d2e');box(c,x-22,y-36,5,36,'#c79a55');box(c,x+25,y-36,5,36,'#c79a55');c.fillStyle='#4f7a78';c.beginPath();c.ellipse(x+8,y-45,31,12,0,0,7);c.fill();dot(c,x-27,y-48,10,skin);person(c,x+76,y,112,'#3a3350',{skin,hat:1})}
  if(who==='guard'){person(c,x,y,110,'#1d2740',{skin,hat:1});const a=Math.sin(clamp((t%6)/3)*Math.PI),lx=x-32-4*a,ly=y-52-52*a;line(c,'#1d2740',8,x-11,y-78,lx,ly);dot(c,lx,ly+9,7,'#d8ffd0');glow(c,lx,ly+9,95,'#a8f0a0',.8)}
  if(who==='umbrella'){person(c,x,y,102,'#38524c',{skin});line(c,'#d8c9a8',3,x+13,y-60,x+13,y-126);c.fillStyle='#c8553d';c.beginPath();c.arc(x+13,y-112,54,Math.PI,0);for(let i=0;i<4;i++)c.quadraticCurveTo(x+53.5-i*27,y-122,x+40-i*27,y-112);c.fill()}
}
