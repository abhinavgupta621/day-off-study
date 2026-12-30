// All synthesised: rumble, rail joints, rain, and a two-note station bell.
'use strict';
const Sound=(()=>{
  let ac,master,rumble,rumF,rain,buf,on=false,lastJoint=null,lastAt=-1;
  const JOINT=430;
  function init(){
    ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
    buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const loop=(type,f,q)=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(b).connect(g).connect(master);s.start(0,Math.random()*3);return[g,b]};
    [rumble,rumF]=loop('lowpass',130,.6);[rain]=loop('highpass',3800,.3);
  }
  function thump(when,vol,f){const s=ac.createBufferSource();s.buffer=buf;const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=1.6;const g=ac.createGain();g.gain.setValueAtTime(vol,when);g.gain.exponentialRampToValueAtTime(.001,when+.13);s.connect(b).connect(g).connect(master);s.start(when,Math.random()*3,.16)}
  function bell(f,when){for(const[k,v]of[[1,.09],[2.76,.025]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*k;g.gain.setValueAtTime(.0001,when);g.gain.linearRampToValueAtTime(v,when+.01);g.gain.exponentialRampToValueAtTime(.0001,when+2.4);o.connect(g).connect(master);o.start(when);o.stop(when+2.5)}}
  return{
    toggle(){if(!ac)init();on=!on;ac.resume();master.gain.setTargetAtTime(on?.85:0,ac.currentTime,.25);return on},
    hush(h){if(ac&&on)master.gain.setTargetAtTime(h?0:.85,ac.currentTime,.3)},
    step(env){
      const j=Math.floor(env.M.pos/JOINT),moved=lastJoint!==null&&j!==lastJoint;lastJoint=j;
      if(ac&&on){const now=ac.currentTime,s=env.M.v/V;
        rumble.gain.setTargetAtTime(.05+s*.5+env.cover*.55*s,now,.15);rumF.frequency.setTargetAtTime(90+s*90+env.cover*260,now,.15);rain.gain.setTargetAtTime(env.snow>.5?0:env.rain*.035*(1-env.cover),now,.4);
        if(moved&&s>.02){const gap=Math.min(.32,.085/Math.max(s,.2)),v=.3+.35*s;thump(now,v,210);thump(now+gap,v*.8,170)}
        if(env.M.at!==lastAt&&env.M.at>0){bell(659,now+.6);bell(523,now+1.15)}}
      lastAt=env.M.at;return moved;
    }};
})();
