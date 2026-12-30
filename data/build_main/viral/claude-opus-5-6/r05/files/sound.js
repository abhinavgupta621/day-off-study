// All sound is synthesised here: rumble, rail joints, rain, a chime and a horn.
const Snd={ctx:null,on:false,joint:0};
Snd.start=()=>{
  const A=Snd.ctx=new (window.AudioContext||window.webkitAudioContext)(),n=A.sampleRate*3,buf=A.createBuffer(1,n,A.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  Snd.noise=buf;Snd.out=A.createGain();Snd.out.gain.value=0;Snd.out.connect(A.destination);
  const loop=(type,f,q)=>{const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=buf;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(Snd.out);s.start();return {b,g}};
  Snd.rumble=loop('lowpass',130,.7);Snd.air=loop('bandpass',480,.5);Snd.rain=loop('highpass',2600,.4);
};
Snd.toggle=()=>{Snd.on=!Snd.on;if(!Snd.ctx)Snd.start();Snd.ctx.resume();Snd.level();return Snd.on};
Snd.level=()=>{if(Snd.ctx)Snd.out.gain.setTargetAtTime(Snd.on&&!paused?.8:0,Snd.ctx.currentTime,.25)};
Snd.clack=(when,vol,f)=>{const A=Snd.ctx,s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=Snd.noise;b.type='bandpass';b.frequency.value=f;b.Q.value=2.2;
  g.gain.setValueAtTime(vol,when);g.gain.exponentialRampToValueAtTime(.001,when+.085);s.connect(b).connect(g).connect(Snd.out);s.start(when,Math.random()*2,.1)};
Snd.tone=(f,when,len,vol,type='sine')=>{const A=Snd.ctx,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+.03);g.gain.exponentialRampToValueAtTime(.0008,when+len);o.connect(g).connect(Snd.out);o.start(when);o.stop(when+len)};
Snd.chime=()=>{if(!Snd.on)return;const t=Snd.ctx.currentTime;[659,523,392].forEach((f,i)=>Snd.tone(f,t+i*.42,1.7,.1))};
Snd.horn=()=>{if(!Snd.on)return;const t=Snd.ctx.currentTime;[311,370,466].forEach(f=>Snd.tone(f,t,1.3,.028,'triangle'))};
Snd.tick=()=>{
  if(!Snd.on)return; const t=Snd.ctx.currentTime,q=T.v/CRUISE,tun=inTunnel()?1:0,set=(n,v)=>n.g.gain.setTargetAtTime(v,t,.2);
  set(Snd.rumble,q*(.55+tun*.6)+.05);set(Snd.air,q*(.035+tun*.12)+(T.passing!==null&&T.passing<W&&T.passing>-3900?.3:0));set(Snd.rain,L.rain*.05*(1-tun));
  const j=Math.floor(T.s/420);
  if(j!==Snd.joint){Snd.joint=j;if(T.v>25){const v=.1+q*.13+tun*.12,g=Math.min(.32,72/T.v);Snd.clack(t,v,330);Snd.clack(t+g,v*.75,270)}}
};
