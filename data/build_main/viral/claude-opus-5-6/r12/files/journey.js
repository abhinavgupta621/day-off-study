// The journey: a seeded timetable. Everything here is a pure function of time,
// so the scrubber can jump anywhere and find the same night waiting.
'use strict';

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const table = (rows, x) => {
  if (x <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) {
    const [a, va] = rows[i - 1], [b, vb] = rows[i];
    return lerp(va, vb, (x - a) / (b - a));
  }
  return rows[rows.length - 1][1];
};

let SEED = 1;
// Integer hash -> [0,1)
function hash(i, k = 0) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(k + 1, 668265263) ^ Math.imul(SEED, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
function noise(x, k) {
  const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f);
  return lerp(hash(i, k), hash(i + 1, k), t);
}
const fbm = (x, k) => noise(x, k) * .57 + noise(x * 2.1, k + 1) * .29 + noise(x * 4.3, k + 2) * .14;

const SPEED = 700;   // trackside units per second at full tilt
const RAMP = 9;      // seconds to pull away, and to stop
const NIGHT = 504;   // minutes, 21:48 to 06:12

const ORIGINS = ['Cardinal Street', 'Great Orchard Street', 'Halfmoon Central', 'Tiller Row'];
const HALTS = ['Low Anselm', 'Harrowmere', 'Quill St Mary', 'Nettlebridge', 'Tansy Halt', 'Oxlip Road',
  'Little Vesper', 'Cold Ferry', 'Marrow Junction', 'Thrushgate', 'Upper Fenn', 'Candlewick',
  'Sallow Green', 'Much Dithering', 'Pewter Hill', 'Owlcote', 'Bramble Cross', 'Nine Wells'];
const TERMINI = ['Gannet Quay', 'Farewell Sands', 'Saltholme Pier', 'Lantern Bay'];

const PLATFORM = [
  ['cello', 'A woman is waiting with a cello. She has bought it a ticket.'],
  ['dog', 'A man and a dog are waiting for someone. The dog is better at it.'],
  ['umbrella', 'Someone under a very large umbrella, meeting nobody, looking content.'],
  ['suitcase', 'Someone sits on a suitcase, reading the last page of a book as slowly as possible.'],
  ['balloon', 'A child, up far too late, is in charge of a balloon.'],
  ['ladder', 'Two porters are holding a ladder. Neither seems to know whose idea it was.'],
  ['lemon', 'A man on the platform is holding a lemon tree in a pot.'],
  ['hug', 'Two people hug for the entire stop.'],
  ['moth', 'Nobody gets on. Nobody gets off. A moth has the lamp to itself.'],
];

// kind: [ [drawing, depth, note], ... ]
const SIGHTS = {
  town: [
    ['wheel', .14, 'A fairground closing up. The big wheel is still going round with nobody on it.'],
    ['trombone', .32, 'Top floor, one light on. Somebody is practising the trombone.']],
  farm: [
    ['tractor', .32, 'A tractor out ploughing in the dark, with gulls behind it that ought to be asleep.'],
    ['bonfire', .32, 'Four people around a bonfire. One waves at the train, because you have to.']],
  forest: [
    ['deer', .6, 'Three deer in a clearing. None of them is impressed.'],
    ['cabin', .32, 'A cabin with the stove lit and a bicycle against the wall.']],
  lake: [
    ['rowboat', .14, 'A rowing boat with a lantern, a long way out. Fishing, or thinking.'],
    ['island', .14, 'A house on an island with the kitchen light on. How do they get their post?']],
  mountain: [
    ['train', .14, 'Another night train across the valley, heading for where we have been.'],
    ['observatory', .14, 'An observatory with its roof open. Somebody is having a good night up there.']],
  moor: [
    ['stones', .32, 'A ring of standing stones, and beside it a parked car with its indicator on.'],
    ['mast', .14, 'A radio mast, telling low aeroplanes about itself.']],
  sea: [
    ['boats', .14, 'Fishing boats coming home in a line.'],
    ['lighthouse', .14, 'The lighthouse is still going, though you can nearly manage without it.']],
};

const LEAVING = {
  town: 'Backs of houses. Washing somebody forgot. Then fewer houses.',
  farm: 'Fields, probably. Hedges, certainly.',
  forest: 'Into the trees. The window goes very dark.',
  lake: 'The land drops away, and there is water where the fields were.',
  mountain: 'Climbing now. It has started to snow.',
  moor: 'Open moor, with mist lying in the low places.',
  sea: 'The air through the vent smells of salt.',
};

function buildJourney(seed) {
  SEED = seed;
  let r = 0;
  const rnd = () => hash(r++, 999);
  const shuffle = a => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const pick = a => a[Math.floor(rnd() * a.length)];

  const kinds = ['town', ...shuffle(['farm', 'forest', 'lake', 'mountain', 'moor']), 'sea'];
  const names = [pick(ORIGINS), ...shuffle(HALTS).slice(0, 6), pick(TERMINI)];
  const people = shuffle(PLATFORM);
  let rainy = 1 + Math.floor(rnd() * 5);
  if (kinds[rainy] === 'mountain') rainy = rainy % 5 + 1;   // it snows there instead

  const J = { seed, legs: [], stations: [], sights: [], notes: [], moonPhase: rnd() < .4 ? .16 + rnd() * .12 : .7 + rnd() * .22 };
  let t = 0, x = 0;
  names.forEach((name, i) => {
    const st = { name, i, x, arrive: t, depart: t + (i ? 11 : 13), scene: i === 0 ? 'guard' : i === 7 ? 'gulls' : people[i - 1][0] };
    J.stations.push(st);
    if (i === 7) { st.depart = Infinity; return; }
    const dur = 56 + rnd() * 14, len = SPEED * (dur - RAMP), kind = kinds[i];
    J.legs.push({ kind, t0: st.depart, dur, x0: x, len, rain: i === rainy });
    (kind === 'sea' ? [0, 1] : shuffle([0, 1])).forEach((s, n) => {
      const [draw, p, note] = SIGHTS[kind][s];
      J.sights.push({ draw, p, note, x: x + len * (n ? .7 : .42) });
    });
    t = st.depart + dur; x += len;
  });
  J.total = t; J.length = x;

  const N = (t, text, keep) => J.notes.push({ t, text, keep });
  J.stations.forEach((s, i) => {
    if (i === 0) N(0, `The 21:48 from ${s.name}, calling at six places and the sea. You can draw on the glass.`, false);
    else if (i === 7) N(s.arrive - 3, `${s.name}. End of the line, and there is the sun.`, false);
    else N(s.arrive - 3, `${s.name}. ` + people[i - 1][1], true);
    if (i < 7) N(s.depart + 5, LEAVING[J.legs[i].kind] + (J.legs[i].rain ? ' Rain, too.' : ''), false);
  });
  J.sights.forEach(s => N(timeAt(J, s.x - 380 / s.p), s.note, true));
  J.notes.sort((a, b) => a.t - b.t);
  return J;
}

function whereAt(J, t) {           // -> [position, speed 0..1]
  for (const L of J.legs) {
    if (t < L.t0) return [L.x0, 0];
    const u = t - L.t0;
    if (u < L.dur) {
      const a = SPEED / RAMP, back = L.dur - u;
      if (u < RAMP) return [L.x0 + a * u * u / 2, u / RAMP];
      if (back < RAMP) return [L.x0 + L.len - a * back * back / 2, back / RAMP];
      return [L.x0 + SPEED * (u - RAMP / 2), 1];
    }
  }
  return [J.length, 0];
}
function timeAt(J, x) {
  let a = 0, b = J.total;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (whereAt(J, m)[0] < x) a = m; else b = m; }
  return b;
}
// How much of a given landscape there is at track position x.
function land(J, kind, x) {
  let w = 0;
  for (let i = 0; i < J.legs.length; i++) {
    const L = J.legs[i];
    if (L.kind !== kind) continue;
    const f = (x - L.x0) / L.len;
    w += (i === 0 ? 1 : smooth(.03, .24, f)) * (i === J.legs.length - 1 ? 1 : 1 - smooth(.8, .97, f));
  }
  return w;
}
function settled(J, x) {           // houses gather around stations
  let w = land(J, 'town', x) * .55;
  for (const s of J.stations) {
    const reach = s.i === 0 ? 14000 : 5200, d = Math.abs(x - s.x);
    if (d < reach) w = Math.max(w, (1 - smooth(.25, 1, d / reach)) * (s.i === 7 ? .4 : 1));
  }
  return w;
}
const minutesAt = (J, t) => clamp(t / J.total) * NIGHT;
function clockAt(J, t) {
  const m = (21 * 60 + 48 + Math.floor(minutesAt(J, t) + 1e-6)) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
