// Paints the view, back to front.
const MIDX=550;
const eq=(X,p)=>Math.max(0,(X-MIDX)/p);         // where on the line a layer's point belongs
const sink=(X,s,by)=>P(s,'w')*by*smooth((noise(X*.0032,60)-.2)/.18);
const g1=X=>{const s=eq(X,.015),r=1-Math.abs(2*noise(X*.0075,1)-1),q=1-Math.abs(2*noise(X*.021,2)-1);
  return 362-P(s,'m')*(r*105+q*38+noise(X*.07,3)*13+8)};
const g2=X=>372-P(eq(X,.045),'h')*(fbm(X*.0058,10)*82+6);
const g3=X=>{const s=eq(X,.11);return 420-P(s,'h')*fbm(X*.0046,20)*72+sink(X,s,100)};
const g4=X=>{const s=eq(X,.28);return 484-P(s,'h')*fbm(X*.0034,30)*52+P(s,'w')*72*smooth((noise(X*.002,61)-.1)/.2)};
const g5=X=>{const s=eq(X,.62);return 548-fbm(X*.004,40)*17+bridgeAt(s)*130};

function landGrad(p,k,haze,shade=1){
  const g=c.createLinearGradient(0,0,W,0);
  for(let i=0;i<=6;i++){const q=landAt(eq(T.s*p+W*i/6,p),k);g.addColorStop(i/6,css(lit(shade===1?q:q.map(v=>v*shade),haze)))}
  return g;
}
function ridge(fn,p,fill,st=9,dy=null){
  const X0=T.s*p, a=Math.floor(X0/st)*st; // sample at fixed world points so slopes do not shimmer
  c.fillStyle=fill;c.beginPath();c.moveTo(-st,H+80);
  for(let X=a-st;X<=X0+W+st;X+=st)c.lineTo(X-X0,fn(X)+(dy?dy(X):0));
  c.lineTo(W+st,H+80);c.fill();
}
function cells(p,size,margin,f){
  const X0=T.s*p;
  for(let i=Math.floor((X0-margin)/size);i*size<X0+W+margin;i++)f(i,i*size,X0);
}

function sky(){
  const g=c.createLinearGradient(0,0,0,380);
  g.addColorStop(0,css(L.top));g.addColorStop(.55,css(L.mid));g.addColorStop(1,css(L.hor));
  rect(g,0,-5,W,H+10);
  const clear=1-L.over, n=L.night*clear*(lampOn?.45:1);
  if(n>.02)for(let i=0;i<190;i++){
    const y=hash(i,71)**1.3*330,b=hash(i,72);
    c.globalAlpha=n*(.25+.75*b*b)*(1-y/420)*(.8+.2*Math.sin(T.clock*(1+b*2)+i));
    disc(b>.9?'#ffe2bd':'#e8efff',hash(i,70)*W,y,b>.93?1.7:b>.6?1.05:.7);
  }
  c.globalAlpha=1;
  const f=(T.hour-5.8)/13.6;
  if(f>-.03&&f<1.03){
    const x=W*(.16+.66*f),y=372-Math.sin(clamp(f)*Math.PI)*335+(f<0||f>1?30:0),low=smooth((y-160)/170);
    const col=mix([255,250,226],[255,176,84],low);
    glow(x,y,130+low*230,col,(.5+.2*low)*clear);c.globalAlpha=.25+.75*clear;disc(css(mix([255,253,240],[255,214,140],low)),x,y,21+low*13);c.globalAlpha=1;
    L.sx=x;L.sa=low*clear;
  } else L.sa=0;
  const m=((T.hour-19.6+24)%24)/10.2;
  if(m<1){
    const x=W*(.2+.6*m),y=360-Math.sin(m*Math.PI)*265;
    glow(x,y,120,[190,205,255],.24*clear);c.globalAlpha=clear*.95+.05;disc('#f2efdf',x,y,17);
    c.globalAlpha=clear*.25;disc('#a9a996',x-5,y-3,4);disc('#a9a996',x+5,y+5,3);c.globalAlpha=1;L.mx=x;L.ma=L.night*clear;
  } else L.ma=0;
}
function clouds(){
  const p=.006,drift=T.clock*2.2,X0=T.s*p+drift,amount=clamp(L.cloud*1.15);
  const base=mix(mix(L.hor,[255,255,255],.45*(1-L.night)),L.mid,.12+L.over*.35);
  for(let i=Math.floor((X0-300)/190);i*190<X0+W+300;i++){
    const r=hash(i,80); if(r>amount)continue;
    const y=70+hash(i,81)*190,w=90+hash(i,82)*150,x=i*190-X0+hash(i,83)*90,t=w*.1+6;
    c.globalAlpha=.8*smooth((amount-r)*5);
    rr(css(mix(base,L.mid,.35)),x-w*.42,y+t*.75,w*.95,t*.8,t);
    rr(css(base),x-w*.6,y,w*1.2,t,t);rr(css(base),x-w*.34,y-t*.8,w*.74,t*1.1,t);rr(css(base),x-w*.1,y-t*1.45,w*.32,t,t);
  }
  c.globalAlpha=1;
}
function mountains(){
  const p=.015,X0=T.s*p,st=5;
  ridge(g1,p,landGrad(p,0,.68),st);
  const g=c.createLinearGradient(0,170,0,340);g.addColorStop(0,css(lit([246,249,253],.36),1));g.addColorStop(1,css(lit([246,249,253],.6),.9));
  c.fillStyle=g;c.beginPath();const pts=[];
  for(let X=Math.floor(X0/st)*st;X<=X0+W+st;X+=st)pts.push([X-X0,g1(X),X]);
  pts.forEach(q=>c.lineTo(q[0],q[1]));
  for(let i=pts.length;i--;){const q=pts[i],s=P(eq(q[2],.015),'m');c.lineTo(q[0],Math.max(q[1],(s>.98&&s<1.2?312:270)+noise(q[2]*.11,5)*26-10))}
  c.fill();
  ridge(g2,.045,landGrad(.045,0,.46));
}
function water(){
  const w=P(T.s,'w')+P(T.s+4000,'w')+P(Math.max(0,T.s-4000),'w'); if(w<.02)return;
  const g=c.createLinearGradient(0,372,0,H);
  g.addColorStop(0,css(mix(L.hor,L.haze,.3)));g.addColorStop(.25,css(mix(L.mid,lit([70,120,140]),.45)));g.addColorStop(1,css(mix(L.top,lit([38,84,104]),.6)));
  rect(g,0,372,W,H);
  for(let i=0;i<110;i++){
    const q=hash(i,90),y=376+q*q*200,p=.05+(y-372)/200*.45,span=W+240;
    const x=((hash(i,91)*span*3-T.s*p-T.clock*4)%span+span)%span-120,a=.16+.2*Math.sin(T.clock*1.3+i*2);
    if(a>0)rect(css(mix(L.hor,[255,255,255],.3),a*(1-.35*L.night)),x,y,18+(y-372)*.35*(1+hash(i,92)),1+(y-372)*.009);
  }
  const path=(x,a,col)=>{if(a>.02)for(let i=0;i<44;i++){
    const y=375+i*4.6,j=Math.sin(T.clock*2.1+i*1.7),ww=(10+i*1.7)*(.55+.45*j);
    rect(css(col,a*(.85-i*.014)),x-ww+Math.sin(i*3.1+T.clock)*5,y,ww*2,2.2)}};
  path(L.sx,L.sa,[255,205,130]);path(L.mx,L.ma*.7,[225,230,250]);
}
function mist(y,h,a){const g=c.createLinearGradient(0,y-h,0,y+h*.5);
  g.addColorStop(0,css(L.haze,0));g.addColorStop(1,css(L.haze,clamp(a+L.fog*.55)));rect(g,0,y-h,W,H-y+h+20)}

// Woods, houses and small things scattered over one hillside.
function scatter(p,size,fn,k,scale,rows,salt){
  for(let row=0;row<rows;row++)cells(p,size,70*scale+60,(i,X0c,X0)=>{
    const r=hash(i*7+row,salt),X=X0c+hash(i*7+row,salt+1)*size*.7,s=eq(X,p),x=X-X0,y=fn(X)+row*17*scale+4;
    const wet=P(s,'w')*(rows>1?row:0); if(wet>.3)return;
    const clump=noise(X*.006/scale,salt+5), hs=P(s,'house'), sel=hash(i*7+row,salt+2);
    if(r<hs*(hs>.5?1:clump>.55?2.4:.2)){
      const town=hs>.5,h=(town?26+sel*34:15+sel*6)*scale*.8,w=(town?22:27)*scale*.9;
      house(x,y+2,w,h,k,sel,town);return;
    }
    const td=P(s,'tree');
    if(sel<td*(.45+clump)){
      const b=biomeNear(s,hash(i,salt+3)),kind=b.kinds[r*83%b.kinds.length|0];
      const base=kind==='blossom'?36:kind==='round'?40:58;
      tree(kind,x,y+3,base*scale*(.72+r*.55),k,r);return;
    }
    if(r>.86&&p>.2){
      const b=biomeNear(s,.5).prop,yy=y+14;
      if(b==='sheep')for(let n=0;n<2;n++){const sx=x+n*21,sy=yy+n*6;disc(C('#f3efe4',.05),sx,sy-7,8,5.5);disc(C('#3a3436',.05),sx+(r<.93?8:-8),sy-8,2.8,2.4);rect(C('#3a3436',.05),sx-4,sy-3,1.5,4);rect(C('#3a3436',.05),sx+3,sy-3,1.5,4)}
      else if(b==='bale'){disc(C('#b98a34',.05),x+3,yy-10,12);disc(C('#ecc869',.05),x,yy-10,12);c.strokeStyle=C('#b98a34',.05);c.lineWidth=1.2;for(const q of [4,8]){c.beginPath();c.arc(x,yy-10,q,0,7);c.stroke()}}
      else if(b==='stone'){poly(C('#7f8287',.08),x-9,yy,x-7,yy-26-sel*14,x+2,yy-31-sel*14,x+8,yy-22,x+10,yy);poly(C('#a6a9ab',.08),x-7,yy-26-sel*14,x+2,yy-31-sel*14,x-1,yy-4,x-8,yy-3)}
    }
  });
}

const things=[];
function drawThings(ok){
  for(const e of things){const d=SIGHTS[e.t]; if(!ok(d))continue;
    e.x=e.X-T.s*d.p; e.y=d.sky||d.water||(d.p>.2?g4(e.X)+15:g3(e.X)+3);
    c.save();c.translate(e.x,e.y);d.draw();c.restore();
  }
}
function verge(){
  const p=.62;
  scatterVerge(p);ridge(g5,p,landGrad(p,3,.03));
  ridge(g5,p,landGrad(p,3,0,.86),9,X=>13+noise(X*.02,44)*9);
  cells(p,46,10,(i,X,X0)=>{const s=eq(X,p);if(noise(X*.0011,46)>P(s,'fence')||bridgeAt(s)>.05)return;
    const x=X-X0,y=g5(X),y2=g5(X+46),w=C('#6e5c4b',0);rect(w,x-2,y-25,4,30);line(w,2,x,y-20,x+46,y2-20);line(w,2,x,y-10,x+46,y2-10)});
}
function scatterVerge(p){
  cells(p,120,120,(i,Xc,X0)=>{const r=hash(i,50),X=Xc+r*70,s=eq(X,p),t=P(s,'tree');
    if(hash(i,51)>.12+t*.5||bridgeAt(s)>.02)return;
    const x=X-X0,y=g5(X)+8,b=biomeNear(s,.5);
    if(b===BIOMES.snow)disc(C('#f2f6f8',.02),x,y,44+r*26,24+r*15);
    else{const h=C(b===BIOMES.moor?'#6f4767':'#456a3c',.02),h2=C(b===BIOMES.moor?'#94638a':'#628549',.02);
      for(let n=0;n<4;n++)disc(n%2?h2:h,x+(n-1.5)*22,y-6-hash(i*5+n,52)*10,19+hash(i*5+n,53)*11)}
  });
}

const toScreen=w=>w-T.s+W/2;
function nearStation(){for(const i of [T.cur,T.cur+1]){const x=toScreen(stations[i].s);if(x>-1900&&x<W+1900)return {i,x}}return null}
function track(st){
  const leg=legAt(T.s),br=leg.bridge;
  c.fillStyle=landGrad(1,3,0,.62);
  const g=C('#5c5650',0),a=br?toScreen(br[0]):1e9,b=br?toScreen(br[1]):1e9;
  const strip=(x,w)=>{if(w>0){rect(g,x,574,w,40);rect(C('#8b8378',0),x,574,w,3)}};
  if(a>W||b<0)strip(0,W);else{strip(0,a);strip(b,W-b)}
  // poles and wires
  const gap=920,top=X=>118+hash(X/gap|0,55)*16;
  const wood=C('#33291f',0);
  for(let n=Math.floor((T.s-W/2)/gap)-1;n*gap<T.s+W/2+gap;n++){
    const X=n*gap+300,x=toScreen(X),y=top(X),y2=top(X+gap);
    c.strokeStyle=css(rgb('#1b1b22'),.62);c.lineWidth=1.5;
    for(const [dx,dy] of [[-30,0],[30,0],[-20,26],[20,26]]){c.beginPath();c.moveTo(x+dx,y+dy);c.quadraticCurveTo(x+gap/2,(y+y2)/2+62+dy,x+gap+dx,y2+dy);c.stroke()}
    if(x>-60&&x<W+60){rect(wood,x-5,y-16,10,H);rect(wood,x-36,y,72,6);rect(wood,x-26,y+26,52,5);
      for(const q of [-31,-21,21,31])rect(C('#cfe0dc',0),x+q-2,y+(Math.abs(q)>25?-7:19),4,7)}
  }
  if(br&&a<W+400&&b>-400){
    const col=C('#7a3a30',0),dk=C('#542821',0);c.save();c.beginPath();c.rect(a,-20,b-a,H+60);c.clip();
    rect(dk,a,566,b-a,60);
    for(let x=a;x<b;x+=400)if(x>-420&&x<W+20){line(col,11,x,570,x+200,-30);line(col,11,x+200,-30,x+400,570);rect(dk,x+194,-20,12,600)}
    rect(col,a,556,b-a,14);c.restore();
  }
}
function station({i,x}){
  const top=500,L0=x-1500,k=0,wall=C('#cfc4ae',k),trim=C('#2f5a52',k),on=L.night;
  for(let q=L0;q<x+1500;q+=22)if(q>-20&&q<W+20)rect(C('#efeadd',k),q,452,9,50);
  rect(C('#efeadd',k),L0,462,3000,4);rect(C('#efeadd',k),L0,482,3000,4);
  // building
  const bx=x+330,bw=560;
  if(bx<W+80&&bx+bw>-80){
    poly(C('#5f6673',k),bx-20,262,bx+40,198,bx+bw-40,198,bx+bw+20,262);rect(C('#8c4a42',k),bx+110,168,34,50);
    rect(wall,bx,262,bw,240);rect(C('#b3a78f',k),bx,470,bw,32);
    for(let n=0;n<5;n++){const X=bx+30+n*106,door=n===2,gl=on>.1?css(mix(lit(rgb('#8fa6ac')),[255,214,130],on*.95)):C('#8fa6ac',k);
      rect(trim,X-5,door?342:352,76,door?160:96);rect(door?C('#a5503d',k):gl,X,door?347:357,66,door?155:86);
      if(door)rect(gl,X+10,357,46,52);else{rect(trim,X+31,357,4,86);rect(trim,X,396,66,4)}}
    rect(trim,bx-46,306,bw+92,13);for(let q=0;q<bw+92;q+=16)poly(C('#efeadd',k),bx-46+q,319,bx-30+q,319,bx-38+q,333);
    for(const q of [-30,bw+24])rect(trim,bx+q,319,7,183);
  }
  // clock, telling the real time
  const kx=x-300;rect(trim,kx-4,330,8,172);disc(trim,kx,306,33);disc(on>.1?'#fff4d2':C('#fbf8ee',k),kx,306,27);
  for(let n=0;n<12;n++){const a=n*Math.PI/6;line('#2a2a2a',2,kx+Math.sin(a)*22,306-Math.cos(a)*22,kx+Math.sin(a)*25,306-Math.cos(a)*25)}
  const ha=T.hour*Math.PI/6,ma=T.hour%1*2*Math.PI;line('#1c1c1c',4,kx,306,kx+Math.sin(ha)*13,306-Math.cos(ha)*13);line('#1c1c1c',2.5,kx,306,kx+Math.sin(ma)*21,306-Math.cos(ma)*21);
  rect(C('#8b8782',k),L0,top,3000,H);rect(C('#f4f0e4',k),L0,top+26,3000,7);rect(C('#5d5a58',k),L0,top+46,3000,H);
  // name board
  c.font='600 34px "Gill Sans","Gill Sans MT",Cabin,Calibri,"Trebuchet MS",sans-serif';
  const name=stations[i].name;
  for(const sx of [x,x-860,x+1130]){
    const w=c.measureText(name).width+56; if(sx+w<0||sx-w>W)continue;
    rect(C('#efeadd',k),sx-w/2+14,390,7,114);rect(C('#efeadd',k),sx+w/2-21,390,7,114);
    rr(C('#f4f1e6',k),sx-w/2,358,w,62,5);rr(C('#23486b',k),sx-w/2+5,363,w-10,52,3);
    c.fillStyle=css(mix(lit(rgb('#ffffff')),[255,250,230],on*.8));c.textAlign='center';c.textBaseline='middle';c.fillText(name,sx,390);
  }
  for(let n=-3;n<4;n++){const X=x+n*430-170;if(X<-160||X>W+160)continue;
    rect(C('#2c3a38',k),X-3,290,6,214);poly(C('#2c3a38',k),X-15,286,X,272,X+15,286);rect(on>.1?'#ffe5a8':C('#dfe6e2',k),X-10,286,20,20);
    glow(X,298,150,[255,208,120],on*.5)}
  for(let n=0;n<8;n++){const r=hash(i*20+n,95),X=x-820+n*215+r*110;if(X<-60||X>W+60)continue;
    if(hash(i*20+n,96)<.68)person(X,top+15,102+r*16,hash(i*20+n,97),{bag:r>.5,wave:r<.35&&T.v<260&&(T.dwell>0&&T.dwell<4||T.v>0&&T.cur===i),k:0})}
}
function tunnel(){
  const t=legAt(T.s).tunnel; if(!t)return; const a=toScreen(t[0]),b=toScreen(t[1]); if(a>W+60||b<-60)return;
  const st=C('#7d7b78',0),s2=C('#5f5d5c',0);
  rect('#07080c',a,-20,b-a,H+40);
  for(const [x,d] of [[a,1],[b,-1]])if(x>-90&&x<W+90)for(let i=0;i<13;i++)rect(i%2?st:s2,d>0?x-(i%2?46:62):x,-20+i*50,(i%2?46:62),49);
  for(let X=t[0]+500;X<t[1];X+=1100){const x=toScreen(X);if(x>-200&&x<W+200){glow(x,210,170,[255,190,100],.3);rr('#ffdf9e',x-26,205,52,9,4)}}
}
function passing(){
  if(T.passing===null)return; const x=T.passing,len=3900; if(x>W+20||x+len<0)return;
  const g=c.createLinearGradient(x,0,x+70,0);g.addColorStop(0,css(lit(rgb('#7a2f35')),0));g.addColorStop(1,css(lit(rgb('#7a2f35')),1));
  rect(g,x,120,len,H);rect(C('#e5d9bd',0),x+70,232,len-70,150);
  const w=mix(lit(rgb('#6f8790')),[250,206,130],.25+L.night*.6);rect(css(w),x+70,246,len-70,118);
  for(let q=130;q<len;q+=260)rect(css(lit(rgb('#d3bd92')),.25),x+q,246,90,118);
  rect(C('#2b2729',0),x+40,522,len,H);
}

const drops=[];let fallX=0;
function weather(dt){
  fallX+=(T.v*.9+50)*dt; const hidden=inTunnel();
  if(!hidden&&L.rain>.05){c.strokeStyle=css(mix(L.hor,[255,255,255],.4),.34*L.rain);c.lineWidth=1.2;c.beginPath();const k=(T.v*.9+50)/1050;
    for(let i=0;i<130;i++){const f=.7+hash(i,111)*.5,y=((hash(i,112)*640+T.clock*1050*f)%680)-40,x=((hash(i,113)*4000-fallX*f)%(W+80)+W+80)%(W+80)-40,l=22*f;c.moveTo(x,y);c.lineTo(x+l*k,y-l)}c.stroke()}
  if(!hidden&&L.snow>.05)for(let i=0;i<170;i++){const f=.35+hash(i,114)*.8,y=((hash(i,115)*640+T.clock*95*f)%640)-20,x=((hash(i,116)*4000-fallX*f*.55+Math.sin(T.clock+i)*14)%(W+40)+W+40)%(W+40)-20;
    c.globalAlpha=L.snow*.85;disc(css(mix(L.hor,[255,255,255],.75-L.night*.35)),x,y,1+f*2.2)}
  c.globalAlpha=1;
  if(L.rain>.3&&!hidden&&dt)for(let n=0;n<2&&drops.length<150;n++)if(Math.random()<.5)drops.push({x:Math.random()*(W+100),y:Math.random()*H,r:.8+Math.random()*1.6,g:.2+Math.random()*.6});
  for(let i=drops.length;i--;){const d=drops[i];
    if(L.rain>.3)d.r+=d.g*dt*.55;else d.r-=dt*.25;
    if(d.r>3.1){d.x-=T.v*.16*dt*(d.r-2.4);d.y+=(26+T.v*.03)*dt*(d.r-2)}
    if(d.r<.4||d.x<-9||d.y>H+9||d.r>6.5){drops.splice(i,1);continue}
    if(d.r>3.1&&T.v>30)line(css(L.hor,.22),d.r*.8,d.x,d.y,d.x+T.v*.045,d.y-6);
    const R=d.r*1.25;disc(css(mix(L.top,[8,16,26],.5),.42),d.x,d.y,R,R*1.08);disc(css(mix(L.hor,[255,255,255],.35),.5),d.x,d.y+R*.3,R*.72,R*.6);
    disc('rgba(255,255,255,.8)',d.x-R*.35,d.y-R*.45,R*.24);
  }
}
let lampOn=false, reflect=0;
function reflection(){
  const want=lampOn?Math.max(L.night*.8,inTunnel()?1:0):inTunnel()?.35:L.night*.12; reflect=lerp(reflect,want,.06);
  if(reflect<.02)return; c.save();c.globalCompositeOperation='screen';c.globalAlpha=reflect;
  const warm=lampOn?1:.4,x=W*.24;
  if(lampOn){glow(x,330,300,[255,176,88],.36);poly('rgba(255,196,110,.5)',x-24,292,x+24,292,x+48,352,x-48,352)}
  // you, faintly, in the glass
  c.globalAlpha=reflect*warm;c.drawImage(you,W*.6-200,220,400,400);
  c.restore();
}
// The passenger is painted once, softly, and reused.
const you=document.createElement('canvas');you.width=you.height=400;
{
  const q=you.getContext('2d'),fill=(f,d)=>{q.fillStyle=f;q.fill(new Path2D(d))};q.filter='blur(3px)';
  const g=(a,b)=>{const l=q.createLinearGradient(110,0,300,0);l.addColorStop(0,a);l.addColorStop(1,b);return l};
  fill(g('#4b3a44','#1b1722'),'M44 400C50 300 92 268 160 248H240C308 268 350 300 356 400z');       // coat
  fill(g('#6d4a3c','#251c22'),'M172 205H228V252L200 282L172 252z');                                 // neck
  fill(g('#93644a','#33252a'),'M156 130C156 92 244 92 244 130C246 178 232 222 200 226C168 222 154 178 156 130z'); // face
  fill(g('#3d2a26','#141017'),'M146 168C132 96 160 62 202 62C246 62 268 98 254 168C250 140 240 122 222 112C200 124 168 122 158 132C152 142 150 154 146 168z'); // hair
  fill(g('#8a4a38','#2d1a1e'),'M152 246C176 262 224 262 248 246L256 272C226 292 174 292 144 272z');  // scarf
  fill('#2a1c20','M174 156h16v5h-16zM210 156h16v5h-16zM188 200q12 5 24 0v3q-12 5-24 0z');
}

function draw(dt){
  setLight();
  const scale=cv.height/H; c.setTransform(scale,0,0,scale,0,0);
  const jolt=T.v/CRUISE*(Math.sin(T.clock*23)*.35+(((T.s%420)<34)?.9:0)); if(!calm)c.translate(0,jolt);
  sky();clouds();drawThings(d=>d.sky);
  mountains();mist(385,60,.25);water();
  drawThings(d=>d.water);
  ridge(g3,.11,landGrad(.11,1,.26));ridge(g3,.11,landGrad(.11,1,.2,.94),9,X=>16+noise(X*.012,22)*26);
  scatter(.11,30,g3,.24,.55,2,200);drawThings(d=>d.p===.11);mist(470,55,.1);
  ridge(g4,.28,landGrad(.28,2,.09));ridge(g4,.28,landGrad(.28,2,.05,.93),9,X=>24+noise(X*.009,32)*34);
  scatter(.28,64,g4,.08,1.15,2,300);drawThings(d=>d.p===.28);
  verge();const st=nearStation();track(st);if(st)station(st);
  passing();tunnel();weather(dt);reflection();
}
