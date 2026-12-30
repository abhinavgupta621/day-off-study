'use strict';
// The rules of the country outside. Everything is a pure function of the seed
// and of J, a distance along the line, so the landscape holds still while we move.
const Q = new URLSearchParams(location.hash.slice(1));
const SEED = Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6);

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rgb = (c, a) => a === undefined
  ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`
  : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function hash(n, k = 0) {
  let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((k + SEED) | 0, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
function noise(x, k) {
  const i = Math.floor(x), t = x - i;
  return lerp(hash(i, k), hash(i + 1, k), t * t * (3 - 2 * t));
}
const fbm = (x, k) => noise(x, k) * .55 + noise(x * 2.1, k + 1) * .29 + noise(x * 4.7, k + 2) * .16;
const ridge = (x, k) => {
  const r = 1 - Math.abs(noise(x, k) * 2 - 1);
  return r * .62 + (1 - Math.abs(noise(x * 2.7, k + 1) * 2 - 1)) * .26 + noise(x * 8, k + 2) * .12;
};

const BIOMES = [
  { name: 'farm',     mt: 0,   hill: .75, water: 0,  trees: .34, con: .05, house: .3,  field: 1,   ground: [140, 160, 78] },
  { name: 'mountain', mt: 1,   hill: .9,  water: 0,  trees: .5,  con: .95, house: .1,  field: 0,   ground: [96, 124, 90] },
  { name: 'coast',    mt: .1,  hill: .3,  water: 1,  trees: .12, con: .3,  house: .26, field: .15, ground: [184, 176, 116] },
  { name: 'forest',   mt: .2,  hill: .8,  water: 0,  trees: 1,   con: .7,  house: .04, field: 0,   ground: [84, 116, 70] },
  { name: 'moor',     mt: .25, hill: .65, water: 0,  trees: .07, con: .4,  house: .04, field: 0,   ground: [140, 108, 116] },
  { name: 'fen',      mt: 0,   hill: .15, water: .8, trees: .3,  con: 0,   house: .1,  field: .3,  ground: [122, 150, 100] }
];
const SEG = 60000;
const stationJ = i => i * SEG + hash(i, 501) * 9000;
const orders = new Map();
function order(b) {
  if (!orders.has(b)) {
    const a = [0, 1, 2, 3, 4, 5];
    for (let i = 5; i > 0; i--) { const j = Math.floor(hash(b * 10 + i, 77) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    orders.set(b, a);
  }
  return orders.get(b);
}
function biomeIndex(i) {
  const b = Math.floor(i / 6), n = i - b * 6, a = order(b);
  // avoid the same country twice running across a shuffle boundary
  if (n === 0 && order(b - 1)[5] === a[0]) return a[1];
  if (n === 1 && order(b - 1)[5] === a[0]) return a[0];
  return a[n];
}
const segments = new Map();
function segment(i) {
  if (segments.has(i)) return segments.get(i);
  const b = BIOMES[biomeIndex(i)], w = hash(i, 91);
  const s = {
    ...b, i, autumn: hash(i, 92) < .4 ? .3 + .6 * hash(i, 93) : .06,
    cloud: .2 + .5 * hash(i, 94), rain: 0, snow: 0, mist: .15
  };
  if (b.name === 'mountain' && w < .55) { s.snow = 1; s.cloud = .75; s.autumn = 0; }
  else if (w < .24) { s.rain = .5 + hash(i, 95) * .5; s.cloud = 1; s.mist = .45; }
  else if (w > .84) { s.mist = 1; s.cloud = .6; }
  segments.set(i, s);
  return s;
}
const KEYS = ['mt', 'hill', 'water', 'trees', 'con', 'house', 'field', 'autumn', 'cloud', 'rain', 'snow', 'mist'];
function legOf(J) {
  let i = Math.floor(J / SEG);
  if (J < stationJ(i)) i--;
  return i;
}
// Blended country at J. Returns a fresh object.
function country(J) {
  const i = legOf(J), a = stationJ(i), b = stationJ(i + 1), R = 8000;
  const s = segment(i);
  let o = s, t = 0;
  if (J - a < R) { o = segment(i - 1); t = .5 - .5 * smooth((J - a) / R); }
  else if (b - J < R) { o = segment(i + 1); t = .5 - .5 * smooth((b - J) / R); }
  const p = { name: s.name, i };
  for (const k of KEYS) p[k] = lerp(s[k], o[k], t);
  p.ground = mix(s.ground, o.ground, t);
  p.town = 1 - smooth(Math.min(J - a, b - J) / 6500);
  return p;
}
function tunnelOf(i) {
  if (segment(i).name !== 'mountain') return null;
  const a = stationJ(i) + SEG * .44;
  return [a, a + 5600];
}

// ---- names ----
const HEAD = ['Ash', 'Thorn', 'Nether', 'Marl', 'Sedge', 'Cold', 'Harrow', 'Lark', 'Pen', 'Quill', 'Ember', 'Winter', 'Otter', 'Hazel', 'Rook', 'Salt', 'Tarn', 'Wether', 'Bram', 'Elder', 'Mickle', 'Hollin', 'Candle', 'Over'];
const TAIL = {
  farm: ['ley', 'combe', 'stow', 'garth', 'ham', 'bourne'], mountain: ['gill', 'fell', 'head', 'thwaite', 'pass'],
  coast: ['ness', 'haven', 'sands', 'staithe', 'mouth'], forest: ['holt', 'wood', 'den', 'hurst', 'shaw'],
  moor: ['rigg', 'tor', 'cross', 'howe', 'law'], fen: ['mere', 'ey', 'fleet', 'wick', 'lode']
};
function stationName(i) {
  const t = TAIL[segment(i).name], h = hash(i, 301);
  const n = HEAD[Math.floor(hash(i, 302) * HEAD.length)] + t[Math.floor(hash(i, 303) * t.length)];
  return h < .1 ? 'Little ' + n : h < .2 ? n + ' Road' : h < .3 ? n + ' Halt' : h < .37 ? 'Great ' + n : n;
}

// ---- hours ----
const SKY = [
  [0, '#070b1e', '#0f1734', '#1c2746', [.15, .19, .36]],
  [4.6, '#0a1029', '#1a2246', '#39395e', [.18, .21, .38]],
  [5.6, '#1b2856', '#6a5480', '#dc9078', [.52, .43, .54]],
  [6.7, '#4c7fb0', '#a9c0cc', '#ffd9a0', [.93, .8, .7]],
  [9, '#3f8ac4', '#8fc1dc', '#dcebe6', [1, 1, .97]],
  [15, '#3c82bd', '#93bfd6', '#efe9d2', [1, .99, .93]],
  [17.3, '#3a6ca3', '#b9a898', '#ffc678', [1, .84, .64]],
  [18.6, '#2c3a70', '#a8587a', '#ff925a', [.62, .44, .5]],
  [19.6, '#161d48', '#4a3a70', '#b9607a', [.34, .28, .46]],
  [21, '#0a1029', '#151e42', '#2b3358', [.17, .21, .38]],
  [24, '#070b1e', '#0f1734', '#1c2746', [.15, .19, .36]]
].map(k => [k[0], hex(k[1]), hex(k[2]), hex(k[3]), k[4]]);
function skyAt(h) {
  let i = 0;
  while (SKY[i + 1][0] < h) i++;
  const a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]);
  return { top: mix(a[1], b[1], t), mid: mix(a[2], b[2], t), hor: mix(a[3], b[3], t), amb: mix(a[4], b[4], t) };
}
