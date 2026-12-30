'use strict';
// Rails, rain and a few slow notes, all synthesised.
const Sound = {
  ctx: null, on: false,
  start() {
    const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = A.createGain(); this.out.gain.value = 0; this.out.connect(A.destination);
    const len = A.sampleRate * 3, buf = this.buf = A.createBuffer(1, len, A.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const bed = (type, freq, q) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.out); s.start(0, Math.random() * 2); return { f, g }; };
    this.rumble = bed('lowpass', 130, .8); this.air = bed('bandpass', 520, .5); this.rain = bed('highpass', 3200, .4);
    const dl = this.delay = A.createDelay(2), fb = A.createGain(), lp = A.createBiquadFilter();
    dl.delayTime.value = .62; fb.gain.value = .42; lp.frequency.value = 1500;
    dl.connect(lp).connect(fb).connect(dl); lp.connect(this.out);
  },
  toggle() {
    if (!this.ctx) this.start();
    this.on = !this.on; this.ctx.resume();
    this.out.gain.setTargetAtTime(this.on ? .8 : 0, this.ctx.currentTime, .3);
    return this.on;
  },
  thud(at, v) {
    const A = this.ctx, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime + at;
    s.buffer = this.buf; f.type = 'bandpass'; f.frequency.value = 210 + Math.random() * 60; f.Q.value = 1.4;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .13);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 2, .16);
  },
  joint(speed) { // two wheels over one gap in the rail
    if (!this.on || speed < 30) return;
    const v = .25 + .45 * speed / 700, gap = clamp(95 / speed, .11, .5);
    this.thud(0, v); this.thud(gap, v * .8);
  },
  note(f, v, at = 0) {
    const A = this.ctx, t = A.currentTime + at, g = A.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0005, t + 3.4);
    [[1, 1], [2, .28], [3, .08]].forEach(([m, a]) => { const o = A.createOscillator(), k = A.createGain(); o.frequency.value = f * m; k.gain.value = a; o.connect(k).connect(g); o.start(t); o.stop(t + 3.5); });
    g.connect(this.out); g.connect(this.delay);
  },
  next: 0,
  update(speed, p, tun, T) {
    if (!this.on) return;
    const t = this.ctx.currentTime, k = speed / 700;
    this.rumble.g.gain.setTargetAtTime(k * (.34 + tun * .4), t, .2); this.air.g.gain.setTargetAtTime(k * (.02 + tun * .09), t, .2);
    this.rain.g.gain.setTargetAtTime(p.rain * .045 * (1 - tun), t, .5);
    if (T > this.next) {
      const mode = { farm: [0, 2, 4, 7, 9], mountain: [0, 2, 5, 7, 10], coast: [0, 2, 4, 7, 11], forest: [0, 3, 5, 7, 10], moor: [0, 2, 3, 7, 10], fen: [0, 2, 5, 7, 9] }[p.name];
      const pick = () => 196 * Math.pow(2, (mode[Math.floor(Math.random() * 5)] + (Math.random() < .35 ? 12 : 0)) / 12);
      this.note(pick(), .06); if (Math.random() < .5) this.note(pick(), .045, .62); if (Math.random() < .3) this.note(98, .07);
      this.next = T + 2.5 + Math.random() * 4.5;
    }
  },
  scratch() { if (this.on) { this.note(784, .035); this.note(1175, .025, .1); } }
};
