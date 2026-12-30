// All synthesised: rolling noise, rail joints, rain, a whistle, and a few sparse notes.
const Sound = {
  on: false, ctx: null, joint: 0, nextNote: 0, lastAt: 0,
  toggle() {
    if (!this.ctx) this.build();
    this.on = !this.on;
    if (this.on) this.ctx.resume();
    this.master.gain.setTargetAtTime(this.on ? .8 : 0, this.ctx.currentTime, .3);
    return this.on;
  },
  build() {
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = c.createGain(); this.master.gain.value = 0;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp).connect(c.destination);
    const buf = this.buf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bed = (type, f, q) => {
      const n = c.createBufferSource(); n.buffer = buf; n.loop = true;
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = c.createGain(); g.gain.value = 0;
      n.connect(fl).connect(g).connect(this.master); n.start(0, Math.random() * 2);
      return g;
    };
    this.rumble = bed('lowpass', 150, .7); this.air = bed('bandpass', 520, .5); this.rain = bed('highpass', 2600, .3);
  },
  thump(when, vol) {
    const c = this.ctx, t = c.currentTime + when;
    const n = c.createBufferSource(); n.buffer = this.buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.4;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .09);
    n.connect(f).connect(g).connect(this.master); n.start(t, Math.random() * 2, .12);
    const o = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + .1);
    h.gain.setValueAtTime(vol * .8, t); h.gain.exponentialRampToValueAtTime(.001, t + .14);
    o.connect(h).connect(this.master); o.start(t); o.stop(t + .16);
  },
  tone(f, vol, att, dec, type = 'sine') {
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0005, t + att + dec);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + att + dec + .05);
  },
  update(t, m, w, inTunnel) {
    if (!this.on) return;
    const n = this.ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, n, .25);
    set(this.rumble, .05 + m.v * (inTunnel ? .75 : .42));
    set(this.air, m.v * (inTunnel ? .12 : .035));
    set(this.rain, w.rain * .045);
    const j = Math.floor(m.s / (V * 1.35));
    if (j !== this.joint && m.v > .05) { const e = .11 / Math.max(m.v, .3), a = .16 + .1 * m.v; this.thump(0, a); this.thump(e, a * .8); this.thump(e * 3.4, a * .7); this.thump(e * 4.4, a * .55); }
    this.joint = j;
    if (m.at < 0 && this.lastAt >= 0) [370, 466, 554].forEach(f => this.tone(f, .035, .12, 1.6, 'triangle'));
    this.lastAt = m.at;
    if (n > this.nextNote) {
      const scale = t > 600 ? [294, 370, 440, 494, 587] : [220, 262, 294, 330, 392, 440], f = scale[Math.random() * scale.length | 0];
      this.tone(f, .05, .02, 4.5); this.tone(f * 2, .012, .02, 2.5);
      if (Math.random() < .35) this.tone(f / 2, .04, .05, 5);
      this.nextNote = n + 2.2 + Math.random() * 4.5;
    }
  },
};
