'use strict';
/* The line, the timetable, and what the country is like along it.
   Distances are in units: the view is 600 units tall and 37 units is a metre beside the track. */
let SEED = Math.random() * 1e6 | 0;
const LEG = 46000, HY = 330;

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const bump = (x, a, b, c, d) => smooth(clamp((x - a) / (b - a))) * (1 - smooth(clamp((x - c) / (d - c))));

function hash(i, j = 0) {
  let n = Math.imul(i | 0, 374761393) + Math.imul((j + SEED) | 0, 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = Math.imul(n ^ (n >>> 15), 1911520717);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x, j) {
  const i = Math.floor(x), f = smooth(x - i);
  return lerp(hash(i, j), hash(i + 1, j), f);
}
const fbm = (x, j) => noise(x, j) * .57 + noise(x * 2.1, j + 1) * .28 + noise(x * 4.7, j + 2) * .15;
const ridge = (x, j) => {
  const r = (y, k) => 1 - Math.abs(2 * noise(y, k) - 1);
  return r(x, j) * .55 + r(x * 2.3, j + 1) * .28 + r(x * 5.3, j + 2) * .12 + noise(x * 13, j + 3) * .05;
};

const STOPS = [
  { name: 'Vesper Street', arr: 19.65, dep: 19.7, say: 'Someone on the platform is waving. It might be at you.' },
  { name: 'Low Fennick', arr: 21.1, dep: 21.15, say: 'A man with a fishing rod does not get on.' },
  { name: 'Orchard Halt', arr: 22.52, dep: 22.57, say: 'Apples in crates, and a cat who appears to run the place.' },
  { name: 'Hush', arr: 24.23, dep: 24.28, say: 'Nobody gets on. A fox considers it.' },
  { name: 'Coldshoulder', arr: 25.97, dep: 26.05, say: 'A long coat, a short nod. The engine gets its breath back.' },
  { name: 'Ninepin Moor', arr: 27.62, dep: 27.67, say: 'One sheep. No ticket.' },
  { name: 'Gull Road', arr: 29.03, dep: 29.08, say: 'There is salt in the vents now.' },
  { name: 'Morrowmouth', arr: 30.18, dep: 30.25, say: 'End of the line. Somebody got up early to meet you.' }
];
const LEGS = [
  'The city goes by the backs of its houses: kitchens, stairwells, a radio left on.',
  'Flat country. The water keeps the sky for a while after the sky has finished with it.',
  'Rain over the orchards. The windows go out one farm at a time.',
  'Pines, and then more pines. Look up when they thin out.',
  'Up through the pass. In the tunnel, the window shows you yourself.',
  'The turbines are awake. Not much else is.',
  'That is the sea, on the left-hand side, as promised.'
];

/* One value per leg: city, fens, farms, pines, mountains, moor, coast */
const REG = {
  mt:    [.25, .12, .4, .75, 1.5, .5, -.12],
  hill:  [.4, .1, .75, .8, 1, .75, .1],
  build: [.92, .06, .16, .015, .05, .015, .1],
  tree:  [.06, .22, .5, .97, .42, .04, .06],
  pine:  [0, 0, .08, 1, 1, .4, .3],
  city:  [1, 0, 0, 0, 0, 0, 0],
  wet:   [0, 1, 0, 0, 0, 0, 1.15],
  snow:  [0, 0, 0, .05, 1, .08, 0],
  turb:  [0, 0, 0, 0, 0, 1, 0],
  fog:   [.15, .4, .3, .25, .15, .95, .15],
  cloud: [.45, .45, 1, .1, .35, .6, .3]
};
/* Value of a property at journey position s. w is how much of a leg the change takes on each side of a stop. */
function par(arr, s, w = .1) {
  const x = s / LEG, k = Math.floor(x), f = x - k, at = i => arr[clamp(i, 0, 6)];
  if (f < w) return lerp(at(k - 1), at(k), smooth(.5 + f / (2 * w)));
  if (f > 1 - w) return lerp(at(k), at(k + 1), smooth((f - 1 + w) / (2 * w)));
  return at(k);
}

/* Sky through the night: hour, darkness, then top / middle / horizon / ground colours */
const KEYS = [
  [19.6, .12, [48, 62, 116], [150, 108, 146], [250, 166, 112], [44, 36, 56]],
  [20.5, .5, [24, 34, 78], [82, 72, 124], [206, 120, 116], [28, 26, 46]],
  [21.6, .88, [11, 18, 48], [28, 40, 82], [84, 84, 124], [14, 18, 34]],
  [23.2, 1, [6, 11, 32], [16, 29, 62], [42, 62, 96], [9, 14, 27]],
  [26.5, 1, [5, 9, 27], [13, 25, 56], [38, 57, 92], [8, 13, 25]],
  [28.3, .85, [12, 22, 56], [38, 52, 96], [92, 98, 140], [16, 22, 40]],
  [29.3, .4, [38, 62, 120], [142, 116, 158], [240, 160, 140], [34, 38, 60]],
  [30, .06, [84, 134, 186], [226, 186, 184], [255, 206, 142], [58, 66, 84]],
  [30.6, 0, [110, 168, 210], [240, 214, 190], [255, 226, 170], [70, 84, 96]]
];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
function skyAt(t) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a[0]) / (b[0] - a[0]));
  return { dark: lerp(a[1], b[1], f), top: mix(a[2], b[2], f), mid: mix(a[3], b[3], f), hor: mix(a[4], b[4], f), gnd: mix(a[5], b[5], f) };
}
/* Share of house windows still lit at an hour */
function awake(t) {
  const k = [[19, .8], [21, .72], [22.5, .5], [24, .2], [26, .07], [28, .1], [29.5, .38], [30.5, .22]];
  for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], clamp((t - k[i][0]) / (k[i + 1][0] - k[i][0])));
  return .2;
}

const TUNNEL = [4.52 * LEG, 4.52 * LEG + 6200];
const LIGHTHOUSE = 6.5 * LEG;
const MEET = [2.42 * LEG, 5.6 * LEG];   // where another train comes the other way

/* The train itself */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VMAX = calm ? 240 : 900, ACC = calm ? 40 : 110, DWELL = 11;
const train = { cam: 0, v: 0, acc: 0, at: 0, next: 0, dwell: DWELL };

function moveTrain(dt) {
  const T = train, v0 = T.v;
  if (T.at === T.next) {
    T.v = 0;
    if (T.at < 7 && (T.dwell -= dt) <= 0) T.next = T.at + 1;
  } else {
    const d = T.next * LEG - T.cam;
    const want = Math.min(VMAX, Math.sqrt(2 * ACC * Math.max(d, 0)) + 5);
    T.v += clamp(want - T.v, -ACC * 2 * dt, ACC * dt);
    T.cam += Math.min(T.v * dt, d);
    if (d < 1.5) { T.cam = T.next * LEG; T.at = T.next; T.dwell = DWELL; T.v = 0; }
  }
  T.acc = lerp(T.acc, dt ? (T.v - v0) / dt : 0, .06);
}
function hour() {
  const T = train;
  if (T.at === T.next) return lerp(STOPS[T.at].dep, STOPS[T.at].arr, clamp(T.dwell / DWELL));
  const k = clamp(Math.floor(T.cam / LEG), 0, 6);
  return lerp(STOPS[k].dep, STOPS[k + 1].arr, clamp(T.cam / LEG - k));
}
const hhmm = h => { const m = Math.floor(h * 60 + .01) % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
