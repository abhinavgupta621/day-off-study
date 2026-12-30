// The mathematics of a draft: no drawing in here.
//   thr[i]  shaft carrying warp thread i      (tiles)
//   tie[t]  bitmask of shafts treadle t lifts
//   tr[p]   treadle pressed for weft pick p   (tiles)
//   wc, fc  dye index for each warp / weft thread (tile independently)
const N = 8, MAXREP = 48;

const DYES = [
  ['Undyed', '#e8e1cd'], ['Weld', '#dbab2f'], ['Madder', '#b7432f'],
  ['Cochineal', '#8b2350'], ['Woad', '#6793b0'], ['Indigo', '#213f6c'],
  ['Lincoln green', '#4c7347'], ['Walnut', '#674835'], ['Iron black', '#25292c'],
];

const mod = (a, n) => ((a % n) + n) % n;
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const mask = shafts => shafts.reduce((m, s) => m | (1 << s), 0);
const rep = (a, n) => seq(a.length * n, i => a[i % a.length]);
// A twill tie-up: the same lift, stepping along one shaft per treadle.
const twill = (offsets, n = N) => seq(N, t => t < n ? mask(offsets.map(o => mod(o + t, n))) : 0);
const pad = a => a.concat(Array(N - a.length).fill(0));
const POINT = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1];
const WAVE = [1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 2, 2, 1, 1, 1, 1].flatMap((w, i) => Array(w).fill(i % 8));

const PATTERNS = [
  { name: 'Diamonds', thr: POINT, tie: twill([0, 1, 2, 5]), tr: POINT, wc: [5], fc: [1] },
  { name: 'Wave', thr: WAVE, tie: twill([0, 1, 2, 4]), tr: seq(8, i => i), wc: [0], fc: [3] },
  { name: 'Log cabin', thr: [0, 1], tie: pad([1, 2]), tr: [0, 1],
    wc: [...rep([7, 0], 5), ...rep([0, 7], 5)], fc: [...rep([7, 0], 5), ...rep([0, 7], 5)] },
  { name: 'Houndstooth', thr: [0, 1, 2, 3], tie: twill([0, 1], 4), tr: [0, 1, 2, 3],
    wc: [8, 8, 8, 8, 0, 0, 0, 0], fc: [8, 8, 8, 8, 0, 0, 0, 0] },
  { name: 'Herringbone', thr: [...rep([0, 1, 2, 3], 2), ...rep([1, 0, 3, 2], 2)], tie: twill([0, 1], 4),
    tr: [0, 1, 2, 3], wc: [6], fc: [0] },
  { name: 'Satin', thr: seq(8, i => i), tie: seq(8, t => 255 ^ (1 << (t * 3) % 8)), tr: seq(8, i => i), wc: [2], fc: [1] },
  { name: 'Plain', thr: [0, 1], tie: pad([1, 2]), tr: [0, 1], wc: [0], fc: [4] },
  // Two plain weaves, one lying on the other, sharing no crossing that binds them.
  { name: 'Two cloths', thr: [0, 1, 2, 3], tie: pad([mask([0]), mask([0, 2, 1]), mask([2]), mask([0, 2, 3])]),
    tr: [0, 1, 2, 3], wc: [1, 5], fc: [1, 5] },
  // The same two cloths, but trading places block by block, which locks them together.
  { name: 'Traded', thr: [...rep([0, 1, 2, 3], 3), ...rep([4, 5, 6, 7], 3)],
    tie: [[0, 4, 5, 7], [0, 1, 2, 5], [2, 5, 6, 7], [0, 2, 3, 7], [0, 1, 3, 4], [1, 4, 5, 6], [1, 2, 3, 6], [3, 4, 6, 7]].map(mask),
    tr: [...rep([0, 1, 2, 3], 3), ...rep([4, 5, 6, 7], 3)], wc: [0, 2], fc: [0, 2] },
];

const warpUp = (d, i, p) => (d.tie[d.tr[p % d.tr.length]] >> d.thr[i % d.thr.length]) & 1;

// Does the cloth hang together? Draw an arrow from the thread on top to the
// thread beneath at every crossing. Threads that can reach each other both ways
// are locked; if they are not all locked, the cloth separates into layers.
// Threads on the same shaft behave identically, so 16 nodes are enough.
function layersOf(d) {
  const nodes = [...new Set(d.thr)].map(s => ({ warp: true, n: s }))
    .concat([...new Set(d.tr)].map(t => ({ warp: false, n: t })));
  const k = nodes.length;
  const reach = nodes.map(a => nodes.map(b => {
    if (a.warp === b.warp) return false;
    const up = (d.tie[a.warp ? b.n : a.n] >> (a.warp ? a.n : b.n)) & 1;
    return a.warp ? !!up : !up;
  }));
  for (let m = 0; m < k; m++) for (let a = 0; a < k; a++) if (reach[a][m])
    for (let b = 0; b < k; b++) if (reach[m][b]) reach[a][b] = true;

  const order = nodes.map((_, i) => i).sort((a, b) =>
    reach[b].filter(Boolean).length - reach[a].filter(Boolean).length);
  const seen = new Set(), out = [];
  for (const a of order) {
    if (seen.has(a)) continue;
    const group = order.filter(b => b === a || (reach[a][b] && reach[b][a]));
    group.forEach(b => seen.add(b));
    const woven = group.length > 1;
    const last = out[out.length - 1];
    if (!woven && last && !last.woven && last.kind === nodes[a].warp) last.nodes.push(nodes[a]);
    else out.push({ woven, kind: nodes[a].warp, nodes: group.map(g => nodes[g]) });
  }
  return out.map(l => ({
    woven: l.woven, kind: l.kind,
    shafts: mask(l.nodes.filter(n => n.warp).map(n => n.n)),
    treadles: mask(l.nodes.filter(n => !n.warp).map(n => n.n)),
  })); // top layer first
}

// Longest run a thread travels without crossing to the other face.
function longestFloat(d) {
  const run = a => {
    if (a.every(v => v === a[0])) return Infinity;
    let best = 0, cur = 0, prev = null;
    for (const v of a.concat(a)) { cur = v === prev ? cur + 1 : 1; prev = v; if (cur > best) best = cur; }
    return best;
  };
  const warps = d.thr.map((_, i) => run(d.tr.map((_, p) => warpUp(d, i, p))));
  const wefts = d.tr.map((_, p) => run(d.thr.map((_, i) => warpUp(d, i, p))));
  return Math.max(...warps, ...wefts);
}

const encode = d => [d.thr.join(''), d.tie.map(m => m.toString(16).padStart(2, '0')).join(''),
  d.tr.join(''), d.wc.join(''), d.fc.join('')].join('-');

function decode(str) {
  const m = /^([0-7]{1,48})-([0-9a-f]{16})-([0-7]{1,48})-([0-8]{1,48})-([0-8]{1,48})$/.exec(str);
  if (!m) return null;
  const ds = s => [...s].map(Number);
  return { thr: ds(m[1]), tie: m[2].match(/../g).map(h => parseInt(h, 16)), tr: ds(m[3]), wc: ds(m[4]), fc: ds(m[5]) };
}

function randomDraft() {
  const r = n => Math.floor(Math.random() * n), pick = a => a[r(a.length)];
  const path = () => pick([
    () => seq(8, i => i),
    () => POINT.slice(),
    () => WAVE.slice(),
    () => { // a walk up and down the shafts, then the same way home
      let s = r(8), a = [s], dir = 1;
      for (let i = 0; i < 5 + r(9); i++) { if (r(4) === 0) dir = -dir; s = mod(s + dir, 8); a.push(s); }
      return a.concat(a.slice(1, -1).reverse());
    },
  ])();
  const thr = path();
  let offs;
  do offs = seq(8, i => i).filter(() => r(2)); while (offs.length < 3 || offs.length > 5);
  const cols = seq(9, i => i).sort(() => Math.random() - .5);
  const stripes = (a, b) => pick([[a], [a], [a, b], [...Array(8).fill(a), ...Array(4).fill(b)], [...Array(12).fill(a), b, b]]);
  return { thr, tie: twill(offs), tr: r(2) ? thr.slice() : path(), wc: stripes(cols[0], cols[2]), fc: stripes(cols[1], cols[2]) };
}
