// Harbours, lights, names and passages: everything people added to the ground.
const TONGUES = [
  [['Sk','H','V','Br','St','Gr','Th','L','R','M'], ['a','o','u','ei','y'], ['rra','lda','nna','rvik','lsa','ttar','ndoy','gga','rholt']],
  [['P','Tr','C','L','M','K','G','Z','B','R'], ['e','o','a','ea','y'], ['rran','nver','llis','nnack','dreth','bbas','ven','rrow','lgar']],
  [['R','V','L','S','T','M','C','P','N','D'], ['a','e','i','o','u'], ['lmera','rvino','saro','stella','nteo','ravia','rrisa','melo','vanna']],
  [['F','D','B','C','G','K','Dr','Gl','S','Cl'], ['a','o','i','ea'], ['nnoch','rrig','lloch','rdan','bbet','shel','ckan','llagh','rvie']],
];

function buildWorld(no) {
  const rng = mulberry(no * 7919 + 13), pick = a => a[(rng() * a.length) | 0];
  const tongue = pick(TONGUES), used = new Set();
  const name = () => { for (;;) { const s = pick(tongue[0]) + pick(tongue[1]) + pick(tongue[2]); if (!used.has(s)) { used.add(s); return s; } } };
  const h = makeGround(rng), ground = drain(h, rng), { sea, lake, acc, wet } = ground, keel = keelDepth(h);

  const inner = [];
  for (let x = 1; x < W - 1; x++) inner.push(W + x, (H - 2) * W + x);
  const floats = flood(inner, i => keel[i] <= HW - KEEL);

  // Share of land within r cells: high in bays, low on headlands
  const landFrac = (i, r) => {
    let n = 0, t = 0; const x = X(i), y = Y(i);
    for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
      if (j * j + k * k > r * r) continue; t++;
      const a = x + k, b = y + j; if (a >= 0 && b >= 0 && a < W && b < H && !sea[b * W + a]) n++;
    }
    return n / t;
  };
  const apart = (list, i, d) => list.every(o => gap(o, i) > d);
  const islands = components(i => !sea[i], 14), isle = new Int16Array(N).fill(-1);
  islands.forEach((c, k) => c.forEach(i => { isle[i] = k; }));
  const coast = [];
  for (let i = 0; i < N; i++) if (isle[i] >= 0) { let a = 0; around(i, 4, n => { if (sea[n]) a = 1; }); if (a) coast.push(i); }

  // Harbours: sheltered, low, near fresh water, reachable at high tide
  const cand = [];
  for (const i of coast) {
    if (islands[isle[i]].length < 160 || h[i] > 32) continue;
    let best = -1, stream = 0; const x = X(i), y = Y(i);
    for (let b = y - 5; b <= y + 5; b++) for (let a = x - 5; a <= x + 5; a++) {
      if (a < 1 || b < 1 || a >= W - 1 || b >= H - 1) continue;
      const n = b * W + a; if (!sea[n]) stream = Math.max(stream, acc[n]);
      if (floats[n] && (best < 0 || keel[n] < keel[best])) best = n;
    }
    if (best >= 0) cand.push({ i, a: best, s: landFrac(i, 14) * 2 + Math.min(1, stream / 900) * .5 + clamp(-keel[best], -3, 5) * .1 - h[i] * .012 + rng() * .25 });
  }
  cand.sort((a, b) => b.s - a.s);
  const towns = [];
  for (const c of cand) {
    if (towns.length >= 6) break;
    if (apart(towns.map(t => t.i), c.i, 38) && apart(towns.map(t => t.anchor), c.a, 30)) towns.push({ i: c.i, anchor: c.a, name: name() });
  }

  // Lighthouse: an exposed point well away from the towns
  const points = coast.filter(i => h[i] > HW).map(i => ({ i, f: landFrac(i, 13) })).sort((a, b) => a.f - b.f);
  const score = o => o.f - Math.min(60, ...towns.map(t => gap(t.i, o.i))) * .006 - (isle[o.i] === 0 ? .1 : 0) - Math.min(h[o.i], 25) * .004;
  const li = points.reduce((a, b) => score(b) < score(a) ? b : a).i, flashes = 1 + (rng() * 4 | 0);
  const light = { i: li, flashes, period: [0, 6, 10, 15, 20][flashes], miles: 9 + (rng() * 9 | 0), elev: Math.round(h[li] + 17), name: name() + ' Head', reach: [] };
  for (let d = 0; d < 360; d++) {        // furthest point that can see the lamp, on each bearing
    const s = Math.sin(d * Math.PI / 180), c = -Math.cos(d * Math.PI / 180); let max = -1e9, last = 1, end = 1;
    for (let r = 1; r < 210; r++) {
      const x = Math.round(X(li) + s * r), y = Math.round(Y(li) + c * r); if (x < 0 || y < 0 || x >= W || y >= H) break;
      end = r;
      const a = (Math.max(h[y * W + x], 2) - light.elev) / r; if (a >= max) { last = r; max = a; }
    }
    light.reach.push({ r: last, hidden: last < end - 3 });
  }

  const capes = [];
  for (const o of points) {
    if (capes.length >= 5) break;
    if (isle[o.i] === 0 && apart([li, ...capes.map(c => c.i)], o.i, 32) && apart(towns.map(t => t.i), o.i, 14)) capes.push({ i: o.i, name: name() + ' ' + pick(['Point', 'Head', 'Ness']) });
  }
  const bays = [], coves = [];
  for (let y = 4; y < H - 4; y += 2) for (let x = 4; x < W - 4; x += 2) {
    const i = y * W + x; if (!sea[i] || landFrac(i, 3)) continue;
    const f = landFrac(i, 15); if (f > .3 && f < .85) coves.push({ i, f });
  }
  for (const o of coves.sort((a, b) => b.f - a.f)) { if (bays.length >= 4) break; if (apart(bays.map(b => b.i), o.i, 42)) bays.push({ i: o.i, name: name() + ' ' + pick(['Bay', 'Bay', 'Sound', 'Haven']) }); }

  const peaks = [];
  for (const i of islands[0].slice().sort((a, b) => h[b] - h[a])) {
    if (peaks.length >= 4 || h[i] < 40) break;
    if (!apart(peaks.map(p => p.i), i, 26)) continue;
    let top = true;
    for (let j = -4; j < 5; j++) for (let k = -4; k < 5; k++) if (h[i + j * W + k] > h[i]) top = false;
    if (top) peaks.push({ i, name: name() + ' ' + pick(['Hill', 'Fell', 'Top']) });
  }

  // Outlying islands, and the highest tide at which you can still walk to them
  const dry = new Float32Array(N).fill(-1e9), dq = new Heap();
  for (const i of islands[0]) { dry[i] = HW; dq.push(-HW, i); }
  while (dq.size) { const c = dq.pop(); around(c, 8, n => { const v = Math.min(dry[c], h[n]); if (v > 0 && v > dry[n]) { dry[n] = v; dq.push(-v, n); } }); }
  const islets = islands.slice(1, 8).filter(c => c.length > 40).map(c => {
    let sx = 0, sy = 0, walk = 0;
    for (const i of c) { sx += X(i); sy += Y(i); walk = Math.max(walk, dry[i]); }
    return { x: sx / c.length, y: sy / c.length, walk, name: name() + ' ' + (c.length > 700 ? 'Island' : pick(['Holm', 'Rock', 'Islet'])) };
  });

  // Tracks between towns, avoiding steep ground
  const roads = [];
  towns.forEach((t, k) => {
    const near = towns.slice(0, k).filter(o => isle[o.i] === isle[t.i]).sort((a, b) => gap(a.i, t.i) - gap(b.i, t.i))[0];
    if (!near) return;
    const p = search(t.i, near.i, (a, b, d) => sea[b] || lake[b] ? Infinity : d + Math.abs(h[a] - h[b]) * .55 + (wet[b] ? 1.5 : 0) + (h[b] < 7 ? .6 : 0));
    if (p) roads.push(p);
  });

  return { no, rng, h, keel, floats, ...ground, islands, towns, light, capes, bays, peaks, islets, roads,
    name: name(), riverName: name() + ' Water', lakeName: name() + ' ' + pick(['Tarn', 'Mere', 'Pool']) };
}

// Walks a straight line between two cells, half a cell at a time
function along(a, b, f) {
  const x = X(a), y = Y(a), dx = X(b) - x, dy = Y(b) - y, n = Math.ceil(Math.hypot(dx, dy) * 2) || 1;
  for (let k = 0; k <= n; k++) if (f(Math.round(y + dy * k / n) * W + Math.round(x + dx * k / n)) === false) return false;
  return true;
}
const pathLen = p => { let d = 0; for (let i = 1; i < p.length; i++) d += gap(p[i], p[i - 1]); return d; };

// Shortest passage at each height of tide. A route that is good at one height
// stays good at every higher one, so each step can only improve on the last.
function tideTable(w, from, to, tides = Array.from({ length: STEPS }, (_, s) => s * DT)) {
  const out = []; let best = null;
  for (const tide of tides) {
    const limit = tide - KEEL, ok = i => w.keel[i] <= limit;
    // Pull the grid path tight, like string round the rocks
    const pull = p => {
      const r = [p[0]];
      for (let a = 0; a < p.length - 1;) { let b = a + 1; while (b + 1 < p.length && along(p[a], p[b + 1], ok)) b++; r.push(p[b]); a = b; }
      return r;
    };
    const straight = best && best.path.length === 2;
    const raw = !straight && ok(from) && ok(to) && search(from, to, (a, b, d) => ok(b) ? d : Infinity);
    if (raw) {
      const path = pull(pull(raw).reverse()).reverse(), len = pathLen(path);
      if (!best || len < best.len - .5) {
        let top = -1e9;
        for (let i = 1; i < path.length; i++) along(path[i - 1], path[i], c => { top = Math.max(top, w.h[c]); });
        best = { path, len, top };
      }
    }
    out.push(best);
  }
  return out;
}
