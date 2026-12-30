class SoundSanctuary {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.reverbNode = null;
    this.rainGain = null;
    this.rainFilter = null;
    this.windGain = null;
    this.windFilter = null;

    this.scaleName = 'hirajoshi';
    this.scales = {
      hirajoshi: [0, 2, 3, 7, 8],
      pentatonic: [0, 2, 4, 7, 9],
      lydian: [0, 2, 4, 6, 7, 9, 11],
      insen: [0, 1, 5, 7, 10]
    };

    this.lastDropTime = 0;
    this.lastChimeTime = 0;
  }

  setScale(name) {
    if (this.scales[name]) {
      this.scaleName = name;
    }
  }

  midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  getScaleFreq(stepIndex, baseMidi = 60, octaves = 2) {
    const scale = this.scales[this.scaleName] || this.scales.hirajoshi;
    const len = scale.length;
    const wrapped = ((stepIndex % (len * octaves)) + len * octaves) % (len * octaves);
    const oct = Math.floor(wrapped / len);
    const degree = scale[wrapped % len];
    return this.midiToFreq(baseMidi + oct * 12 + degree);
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    const now = this.ctx.currentTime;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.connect(this.ctx.destination);

    // Subtle compressor to keep layered chimes silken
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -16;
    this.comp.knee.value = 18;
    this.comp.ratio.value = 3;
    this.comp.connect(this.masterGain);

    // Algorithmic courtyard reverb
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createImpulse(2.6, 2.8);
    this.reverbWet = this.ctx.createGain();
    this.reverbWet.gain.value = 0.42;
    this.reverbNode.connect(this.reverbWet);
    this.reverbWet.connect(this.comp);

    this.dryBus = this.ctx.createGain();
    this.dryBus.gain.value = 0.78;
    this.dryBus.connect(this.comp);
    this.dryBus.connect(this.reverbNode);

    this.setupAmbience();
  }

  createImpulse(duration, decay) {
    const sr = this.ctx.sampleRate;
    const length = Math.floor(sr * duration);
    const impulse = this.ctx.createBuffer(2, length, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        const white = (Math.random() * 2 - 1) * env;
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * (i < 400 ? i / 400 : 1);
      }
    }
    return impulse;
  }

  createPinkNoiseBuffer(seconds = 4) {
    const sr = this.ctx.sampleRate;
    const len = sr * seconds;
    const buf = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const out = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buf;
  }

  setupAmbience() {
    const noiseBuf = this.createPinkNoiseBuffer(5);

    // Rain bed
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;

    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 1300;
    this.rainFilter.Q.value = 0.55;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.04;

    rainSrc.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.comp);
    rainSrc.start();

    // Soft wind shimmer
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 2.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.015;

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.reverbNode);
    windSrc.start();
  }

  async toggle() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.85 : 0.0001, now, 0.25);
    return this.enabled;
  }

  async enableIfNeeded() {
    if (!this.enabled) {
      return await this.toggle();
    }
    return true;
  }

  updateAmbience(rainIntensity, windMagnitude) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const rainVol = 0.012 + rainIntensity * 0.22;
    const rainFreq = 900 + rainIntensity * 1400;
    this.rainGain.gain.setTargetAtTime(rainVol, now, 0.15);
    this.rainFilter.frequency.setTargetAtTime(rainFreq, now, 0.2);

    const w = Math.min(1, windMagnitude);
    const windVol = 0.008 + w * 0.14;
    const windFreq = 240 + w * 520;
    this.windGain.gain.setTargetAtTime(windVol, now, 0.2);
    this.windFilter.frequency.setTargetAtTime(windFreq, now, 0.25);
  }

  playChime(stepIndex, pan = 0, velocity = 0.7) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastChimeTime < 0.035) return;
    this.lastChimeTime = now;

    const freq = this.getScaleFreq(stepIndex, 69, 2);
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    panner.connect(this.dryBus);

    // Glass / bronze furin harmonics
    const partials = [
      { ratio: 1.0, amp: 0.22, decay: 2.8 },
      { ratio: 2.756, amp: 0.075, decay: 1.35 },
      { ratio: 5.404, amp: 0.028, decay: 0.65 }
    ];

    const vel = Math.max(0.15, Math.min(1, velocity));

    partials.forEach((p, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * p.ratio, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp * vel, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(panner);
      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    });
  }

  playDrop(stepIndex, pan = 0, intensity = 0.5) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastDropTime < 0.055) return;
    this.lastDropTime = now;

    const freq = this.getScaleFreq(stepIndex, 72, 2);
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    panner.connect(this.dryBus);

    // Suikinkutsu resonant water droplet plink
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.032);

    const amp = 0.065 * Math.max(0.25, Math.min(1, intensity));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    osc.connect(gain);
    gain.connect(panner);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  playBambooClack(pan = 0.5) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    panner.connect(this.dryBus);

    // Hollow bamboo knock (two woody modes)
    const modes = [
      { f1: 410, f2: 340, amp: 0.24, dur: 0.14 },
      { f1: 860, f2: 720, amp: 0.12, dur: 0.09 }
    ];

    modes.forEach(m => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(m.f1, now);
      osc.frequency.exponentialRampToValueAtTime(m.f2, now + m.dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(m.amp, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + m.dur);

      osc.connect(gain);
      gain.connect(panner);
      osc.start(now);
      osc.stop(now + m.dur + 0.03);
    });
  }
}
