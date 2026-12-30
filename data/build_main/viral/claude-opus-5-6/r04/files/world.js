// The journey. Everything here is a pure function of t, in seconds aboard.
// One second aboard is one minute on the pocket watch.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = calm ? 330 : 900;            // cruising speed, scene units per second
const DWELL = 14, RUN = 60, RAMP = 10, FIRST = 10, L = V * (RUN - RAMP);
const START_CLOCK = 19 * 60 + 40;

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const hash = (n, s = 0) => { const x = Math.sin(n * 127.1 + s * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
const noise = (x, s = 0) => { const i = Math.floor(x); return lerp(hash(i, s), hash(i + 1, s), smooth(x - i)); };
const fbm = (x, s = 0) => noise(x, s) * .56 + noise(x * 2.1, s + 1) * .29 + noise(x * 4.3, s + 2) * .15;
const bump = (t, a, b, e) => smooth((t - a) / e) * smooth((b - t) / e);

const STATIONS = [
  { name: 'Evening',       coat: '#7d3b34' },
  { name: 'Tallow Cross',  coat: '#5b5a3c' },
  { name: 'Little Hesper', coat: '#6d4a63' },
  { name: 'Underhallow',   coat: '#3f5a58' },
  { name: 'Mire Junction', coat: '#33405e' },
  { name: 'Nought',        coat: '#444444' },
  { name: 'Saint Orrin',   coat: '#4b3b34' },
  { name: 'Farrow',        coat: '#444444' },
  { name: 'Saltby',        coat: '#8a6a2c' },
  { name: 'Morning',       coat: '#7d3b34' },
];
const LAST = STATIONS.length - 1;
const arrive = k => k === 0 ? 0 : FIRST + RUN * k + DWELL * (k - 1);
const depart = k => k === 0 ? FIRST : arrive(k) + DWELL;
const END = arrive(LAST);

function motion(t) {
  if (t <= FIRST) return { s: 0, v: 0, at: 0, leg: 0 };
  if (t >= END) return { s: LAST * L, v: 0, at: LAST, leg: LAST };
  const k = Math.floor((t - FIRST) / (RUN + DWELL)), q = t - depart(k);
  if (q >= RUN) return { s: (k + 1) * L, v: 0, at: k + 1, leg: k + 1 };
  const G = u => u * u * u - u * u * u * u / 2;
  let p, v;
  if (q < RAMP) { p = RAMP * G(q / RAMP); v = smooth(q / RAMP); }
  else if (q < RUN - RAMP) { p = RAMP / 2 + q - RAMP; v = 1; }
  else { const u = (RUN - q) / RAMP; p = RUN - RAMP - RAMP * G(u); v = smooth(u); }
  return { s: k * L + p * V, v, at: -1, leg: k };
}

// What the country is like on each of the nine legs.
const LAND = {
  mount: [.25, .5, .3, .1, .15, 1, .95, .5, .08],
  hill:  [.55, .8, .8, .2, .3, 1, .7, .6, .15],
  tree:  [.3, .4, .95, .14, .08, .7, .5, .4, .05],
  house: [.8, .5, .12, .05, .12, .1, .2, .35, .12],
  water: [0, .8, 0, .42, 0, 0, 0, .1, 1],
  pine:  [0, .3, .75, .1, .1, 1, 1, .6, .2],
};
function land(name, u) {
  const a = LAND[name], n = a.length - 1, b = Math.round(u), d = u - b;
  if (Math.abs(d) < .18) return lerp(a[clamp(b - 1, 0, n)], a[clamp(b, 0, n)], smooth((d + .18) / .36));
  return a[clamp(Math.floor(u), 0, n)];
}
const TUNNEL = [motion(400).s, motion(414).s];
const snowAt = s => smooth((s - TUNNEL[0]) / (L * .08)) * (1 - smooth((s - 7.1 * L) / (L * .4)));

const weather = t => ({
  rain: bump(t, 172, 254, 10),
  snow: bump(t, 412, 470, 6),
  fog: Math.max(bump(t, 236, 306, 18), .3 * bump(t, 160, 250, 12), .25 * bump(t, 412, 470, 8)),
  cloud: Math.max(bump(t, 158, 276, 14), .85 * bump(t, 405, 472, 8)),
  aurora: bump(t, 468, 514, 9),
});

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// t, top of sky, middle, horizon, ground, how much night
const LIGHT = [
  [0,   '#3a4470', '#c0716c', '#f7b567', '#3b3342', .12],
  [26,  '#2a3260', '#8d5b78', '#e08a68', '#2a2838', .4],
  [55,  '#161d42', '#3c3a66', '#8b5a70', '#171a2a', .8],
  [95,  '#0a1029', '#17224a', '#30406b', '#0b1020', 1],
  [530, '#0a1029', '#16214a', '#2d3f6c', '#0b1122', 1],
  [590, '#15254f', '#3c4c80', '#8d7c9c', '#182236', .75],
  [630, '#33548a', '#b08aa0', '#f3ae86', '#2c3a48', .3],
  [662, '#6a9cc6', '#eccbb0', '#ffe0a2', '#43544f', 0],
].map(r => [r[0], hex(r[1]), hex(r[2]), hex(r[3]), hex(r[4]), r[5]]);
function light(t) {
  let i = 0; while (i < LIGHT.length - 2 && t > LIGHT[i + 1][0]) i++;
  const a = LIGHT[i], b = LIGHT[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]));
  return { top: mix(a[1], b[1], k), mid: mix(a[2], b[2], k), low: mix(a[3], b[3], k), land: mix(a[4], b[4], k), night: lerp(a[5], b[5], k) };
}

const NOTES = [
  [.2, 'Evening station. Found my seat. Someone on the platform is waving, so I waved back. I don’t think it was meant for me.'],
  [27, 'Farms. One by one they are turning their kitchens on.'],
  [50, 'The wires climb the window, and every time they nearly reach the top a pole knocks them down again.'],
  [71, 'Tallow Cross. A dog sits exactly where the doors open. It looks along the whole train, then goes back to sitting.'],
  [112, 'A lake, all at once. The carriage goes quiet, the way people do.'],
  [145, 'Little Hesper. A woman with one suitcase. She lets the train go without her and doesn’t seem to mind.'],
  [184, 'Rain on the glass. I’ve picked a drop and am backing it to reach the corner first.'],
  [219, 'Underhallow. One umbrella, with room under it for two.'],
  [260, 'Midnight, somewhere in the fog. The marsh has no lights, only places where lights would be.'],
  [293, 'Mire Junction. The stationmaster is swinging his lantern. I don’t know what it means, but we aren’t leaving until he’s finished.'],
  [325, 'Another train, going back the way we came. In one lit window, somebody writing in a notebook.'],
  [349, 'No houses now. So many stars that the dark looks like the gaps.'],
  [367, 'Nought. There is an empty chair on the platform, facing the rails. We stopped for it anyway.'],
  [404, 'Tunnel. The window shows me the carriage, with me left out of it.'],
  [420, 'Out of the mountain, into snow.'],
  [441, 'Saint Orrin. A man sweeping the platform while it snows. He looks content with the arrangement.'],
  [480, 'Green light over the ridge, moving like a curtain when someone has just left the room.'],
  [515, 'Farrow. A fox on the platform, with the air of having a ticket.'],
  [556, 'Going downhill. My ears noticed first.'],
  [589, 'Saltby. Two men and a crate of something that is still moving.'],
  [622, 'The sea, and along the far edge of it a line where they keep the day.'],
  [645, 'There.'],
  [664, 'Morning. End of the line. Someone on the platform is waving. I looked behind me, and there was nobody there.'],
];
