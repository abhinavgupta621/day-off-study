'use strict';
/* All synthesised: rolling noise, rail joints, rain, a station chime, and a slow chord for each leg. */
const Snd = { on: false, ac: null };
const CHORDS = [[45, 52, 57, 61, 64], [43, 50, 57, 59, 66], [40, 47, 55, 59, 62], [38, 45, 53, 57, 64], [41, 48, 55, 60, 64], [36, 43, 51, 58, 62], [43, 50, 59, 62, 69]];
const midi = n => 440 * 2 ** ((n - 69) / 12);

function startSound() {
  const A = Snd.ac = new (window.AudioContext || window.webkitAudioContext)();
  const out = Snd.out = A.createGain(); out.gain.value = 0;
  const lim = A.createDynamicsCompressor(); out.connect(lim); lim.connect(A.destination);
  const n = A.sampleRate * 4, buf = Snd.buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const chan = (type, f, Q) => { const s = A.createBufferSource(), k = A.createBiquadFilter(), v = A.createGain(); s.buffer = buf; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = Q; v.gain.value = 0; s.connect(k); k.connect(v); v.connect(out); s.start(0, Math.random() * 3); return { f: k.frequency, g: v.gain }; };
  Snd.roll = chan('lowpass', 90, .8); Snd.air = chan('bandpass', 420, .6); Snd.rain = chan('highpass', 3200, .3); Snd.sea = chan('lowpass', 520, .3);
  Snd.joint = 0; Snd.leg = -1; Snd.nextPad = 0;
}
function thump(t, vol, f) {
  const A = Snd.ac, s = A.createBufferSource(), k = A.createBiquadFilter(), v = A.createGain();
  s.buffer = Snd.buf; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = 1.6;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0008, t + .13);
  s.connect(k); k.connect(v); v.connect(Snd.out); s.start(t, Math.random() * 3, .16);
}
function tone(f, t, a, hold, vol, type = 'sine') {
  const A = Snd.ac, o = A.createOscillator(), v = A.createGain(); o.type = type; o.frequency.value = f;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + a); v.gain.setTargetAtTime(0, t + a + hold, a * .6 + .25);
  o.connect(v); v.connect(Snd.out); o.start(t); o.stop(t + a + hold + a * 4 + 2);
}
function chime() { if (Snd.on) { const t = Snd.ac.currentTime + .1; [76, 72, 67].forEach((n, i) => { tone(midi(n), t + i * .42, .01, .12, .07); tone(midi(n) * 2.01, t + i * .42, .01, .04, .02); }); } }
function toggleSound(on) {
  if (on && !Snd.ac) startSound();
  Snd.on = on; if (!Snd.ac) return;
  if (on) Snd.ac.resume();
  Snd.out.gain.setTargetAtTime(on ? .8 : 0, Snd.ac.currentTime, .25);
}
function tickSound() {
  if (!Snd.on) return;
  const A = Snd.ac, t = A.currentTime, s = train.v / 900, set = (p, v) => p.setTargetAtTime(v, t, .12), tun = F.tunnel;
  set(Snd.roll.g, .1 + .85 * s * (1 + .5 * tun)); set(Snd.roll.f, 60 + 95 * s + 120 * tun);
  set(Snd.air.g, .012 + .06 * s * s + .16 * tun * s + .3 * F.passing); set(Snd.rain.g, .035 * F.rain * (1 - tun));
  set(Snd.sea.g, .1 * clamp(F.x - 5.9) * (.55 + .45 * Math.sin(F.now * .55)));
  const J = 1050, n = Math.floor(train.cam / J);
  if (n !== Snd.joint) { if (n === Snd.joint + 1 && s > .04) { const gap = Math.min(.24, 82 / train.v); [0, gap, gap * 3.4, gap * 4.4].forEach((d, i) => thump(t + d, (.2 + .3 * s) * (i % 2 ? .7 : 1), i % 2 ? 175 : 230)); } Snd.joint = n; }
  if (t > Snd.nextPad) {
    const c = CHORDS[clamp(Math.floor(F.x + .02), 0, 6)]; Snd.nextPad = t + 11;
    c.forEach((m, i) => tone(midi(m), t + i * .5, 3.5, 3, i ? .02 : .036, i > 2 ? 'sine' : 'triangle'));
    if (Math.random() < .7) tone(midi(c[2 + (Math.random() * 3 | 0)] + 12), t + 3 + Math.random() * 4, .03, .2, .03);
  }
}
