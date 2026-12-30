// Waves, crickets and the town bell, all synthesised.
const Sound = (() => {
  let ac, master, crickets, on = false;
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    const len = ac.sampleRate * 6, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 5; }
    // Two swells at unrelated speeds, so the sea never quite repeats.
    [[.11, 520, .20], [.071, 1100, .10]].forEach(([rate, freq, vol], i) => {
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = 1 + i * .37;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = freq;
      const g = ac.createGain(); g.gain.value = vol;
      const lfo = ac.createOscillator(), depth = ac.createGain();
      lfo.frequency.value = rate; depth.gain.value = vol * .8;
      lfo.connect(depth).connect(g.gain); lfo.start();
      src.connect(lp).connect(g).connect(master); src.start();
    });
    crickets = ac.createGain(); crickets.gain.value = 0; crickets.connect(master);
    [[4150, 15, .7], [4420, 17, .43]].forEach(([f, trill, chirp]) => {
      const o = ac.createOscillator(); o.frequency.value = f;
      const g1 = ac.createGain(), g2 = ac.createGain(); g1.gain.value = .5; g2.gain.value = .3;
      const l1 = ac.createOscillator(), l2 = ac.createOscillator(), d1 = ac.createGain(), d2 = ac.createGain();
      l1.frequency.value = trill; d1.gain.value = .5; l2.type = 'square'; l2.frequency.value = chirp; d2.gain.value = .3;
      l1.connect(d1).connect(g1.gain); l2.connect(d2).connect(g2.gain);
      o.connect(g1).connect(g2).connect(crickets); [o, l1, l2].forEach(n => n.start());
    });
  }
  function tone(f, vol, dur, slide = 1) {
    if (!on) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
  }
  return {
    toggle() {
      if (!ac) build();
      on = !on; ac.resume();
      master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .4);
      return on;
    },
    night(n) { if (on) crickets.gain.setTargetAtTime(n * .02, ac.currentTime, .6); },
    bell() { [[1, .09, 4], [2.02, .04, 2.6], [2.74, .03, 1.8], [5.1, .012, .9]].forEach(([r, v, d]) => tone(392 * r, v, d)); },
    plop() { tone(320, .12, .16, 2.4); },
    mrrp() { tone(480, .07, .22, 1.7); },
  };
})();
