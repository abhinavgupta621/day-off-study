// Procedural Web Audio API soundscape for Suien
class PondAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.rainGain = null;
    this.delayNode = null;
    this.weather = 'calm';
    this.lastNoteTime = 0;

    // Japanese Yo pentatonic scale (Hz): D4, E4, G4, A4, B4, D5, E5, G5, A5
    this.scale = [293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25, 783.99, 880.00];
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    // Warm stereo-like delay tail for water bells
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.34;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.36;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1800;

    this.delayNode.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(this.delayNode);
    delayFilter.connect(this.masterGain);

    this.setupAmbience();
  }

  setupAmbience() {
    if (!this.ctx) return;

    // 3-second looping pink-ish noise buffer
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 0.45;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.03;

    noise.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    noise.start();
  }

  toggle() {
    if (!this.ctx) this.init();
    if (!this.ctx) return false;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.68 : 0, now, 0.18);

    if (this.enabled) {
      this.setWeather(this.weather);
      // Gentle welcome chime
      this.playWaterChime(0.5, 0.55);
    }
    return this.enabled;
  }

  setWeather(weather) {
    this.weather = weather;
    if (!this.ctx || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const target = weather === 'rain' ? 0.34 : weather === 'drizzle' ? 0.15 : 0.035;
    this.rainGain.gain.setTargetAtTime(target, now, 0.8);
  }

  playWaterChime(normX = 0.5, intensity = 0.6) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastNoteTime < 0.09) return;
    this.lastNoteTime = now;

    const idx = Math.max(0, Math.min(this.scale.length - 1, Math.floor(normX * this.scale.length)));
    const freq = this.scale[idx];

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    // Subtle liquid pitch settle
    osc.frequency.exponentialRampToValueAtTime(freq * 0.996, now + 0.5);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.12 * intensity, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    const vol = 0.14 * intensity;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);

    if (pan) {
      pan.pan.value = Math.max(-0.85, Math.min(0.85, (normX - 0.5) * 1.5));
      gain.connect(pan);
      pan.connect(this.masterGain);
      pan.connect(this.delayNode);
    } else {
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);
    }

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.5);
    osc2.stop(now + 1.5);
  }

  playRaindrop(normX = 0.5, small = true) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const baseFreq = small ? 900 + Math.random() * 900 : 520 + Math.random() * 350;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.065);

    const amp = small ? 0.018 : 0.045;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.delayNode);

    osc.start(now);
    osc.stop(now + 0.095);
  }

  playStonePlop(normX = 0.5) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Deep resonant plop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.35);

    // Delayed bubble upward chirp
    const bOsc = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    bOsc.type = 'sine';
    const startT = now + 0.06;
    bOsc.frequency.setValueAtTime(420, startT);
    bOsc.frequency.exponentialRampToValueAtTime(860, startT + 0.08);
    bGain.gain.setValueAtTime(0.0001, startT);
    bGain.gain.linearRampToValueAtTime(0.09, startT + 0.01);
    bGain.gain.exponentialRampToValueAtTime(0.0005, startT + 0.11);

    bOsc.connect(bGain);
    bGain.connect(this.delayNode);
    bGain.connect(this.masterGain);
    bOsc.start(startT);
    bOsc.stop(startT + 0.12);
  }

  playSoftSparkle(normX = 0.5) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freq = this.scale[Math.floor(Math.random() * 4) + 5] * 1.5;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.9);
    osc.connect(gain);
    gain.connect(this.delayNode);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }
}

window.PondAudio = PondAudio;
