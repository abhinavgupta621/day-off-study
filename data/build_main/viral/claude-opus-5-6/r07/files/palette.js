// Colour, maths and randomness. Everything in the bay is a function of the hour.
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => [0, 1, 2].map(i => lerp(a[i], b[i], t));
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// hour, sky top / middle / low, sea far / near, cloud, ambient light multiplier
const KEYS = [
  [0,    '#0b1030', '#16214d', '#2b3a6b', '#22305f', '#0a1230', '#2c3866', [.30, .36, .60]],
  [4.3,  '#111a45', '#2f3670', '#6b5688', '#4b4a7c', '#121b42', '#4a4a7c', [.38, .40, .62]],
  [5.8,  '#44619f', '#cf8f9c', '#ffc38c', '#e0a28d', '#35507f', '#f2b3a2', [.82, .68, .70]],
  [7.5,  '#5fa3cf', '#abd4da', '#fbe6bd', '#a9cfca', '#2f7f9b', '#fff3df', [1, .95, .86]],
  [12,   '#4ba3d6', '#8fcde4', '#d9efe4', '#6cc3cc', '#1f7a9c', '#ffffff', [1, 1, 1]],
  [16.4, '#569bc8', '#a9d0d0', '#f8e0ae', '#8cc0bb', '#286f90', '#fff2da', [1, .94, .82]],
  [18.5, '#4a5899', '#e18a72', '#ffc266', '#f0a26e', '#47497f', '#f59a7e', [.95, .69, .58]],
  [19.8, '#232c69', '#74508c', '#e07c78', '#96608a', '#1f285a', '#8a5a8c', [.52, .44, .62]],
  [21.3, '#0f1740', '#232c62', '#46467c', '#2f3a6c', '#0d1638', '#353c6e', [.33, .37, .60]],
  [24,   '#0b1030', '#16214d', '#2b3a6b', '#22305f', '#0a1230', '#2c3866', [.30, .36, .60]],
].map(k => k.map((v, i) => i > 0 && i < 7 ? hex(v) : v));

function paletteAt(h) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]));
  const m = n => mix(a[n], b[n], t);
  const p = { top: m(1), mid: m(2), low: m(3), far: m(4), near: m(5), cloud: m(6), amb: m(7) };
  p.night = h < 12 ? 1 - ss(4.2, 5.9, h) : ss(19, 20.9, h);
  const cache = new Map();
  // Paint a daylight colour as it would look right now; haze pushes it toward the horizon.
  p.lit = (c, haze = 0) => {
    const id = c + haze;
    if (!cache.has(id)) cache.set(id, css(mix(hex(c).map((v, i) => v * p.amb[i]), p.low, haze)));
    return cache.get(id);
  };
  return p;
}

// The slider's track is the day's own sky.
const daySky = 'linear-gradient(90deg,' + KEYS.map(k => `${css(mix(k[2], k[3], .4))} ${(k[0] / 24 * 100).toFixed(1)}%`).join(',') + ')';
