/* survey.js: finds the rivers, harbours, headlands and paths, and gives them names. */
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const at = i => ({ x: i % GW, y: (i / GW) | 0 });

function survey(name) {
  const key = name.trim().toLowerCase().normalize('NFC');
  for (let k = 0; k < 12; k++) {
    const isl = attempt(name.trim(), makeRng(key + (k ? '#' + k : '')));
    if (isl) return isl;
  }
  return null;
}

function attempt(name, rng) {
  for (let i = 0; i < 6; i++) rng();
  const form = FORMS[Math.floor(rng() * FORMS.length)];
  const tongueKey = Object.keys(TONGUES)[Math.floor(rng() * 4)], tongue = TONGUES[tongueKey];
  const top = 130 + Math.pow(rng(), 1.3) * 900;
  const h = rawField(rng, form);
  let hi = 0; for (const v of h) if (v > hi) hi = v;
  for (let i = 0; i < N; i++) h[i] = h[i] > 0 ? .4 + top * Math.pow(h[i] / hi, 1.25) : -Math.pow(-h[i], 1.25) * 62 - .15;
  const pockets = components(i => h[i] <= 0); // sea stranded inland becomes low ground
  pockets.list.forEach((c, k) => { if (k !== pockets.id[0] && c.length < 400) for (const i of c) h[i] = .5; });
  erode(h, 5, .045);

  let land = components(i => h[i] > 0);
  for (const c of land.list) if (c.length < 7) for (const i of c) h[i] = -.8;
  land = components(i => h[i] > 0);
  if (!land.list.length) return null;
  let mi = 0; land.list.forEach((c, k) => { if (c.length > land.list[mi].length) mi = k; });
  const main = land.list[mi]; if (main.length < 2600) return null;

  const inland = new Float32Array(N), seen0 = new Uint8Array(N), q0 = [];
  for (let i = 0; i < N; i++) if (h[i] <= 0) { seen0[i] = 1; q0.push(i); }
  for (let k = 0; k < q0.length; k++) for (const j of near4(q0[k])) if (!seen0[j]) { seen0[j] = 1; inland[j] = inland[q0[k]] + 1; q0.push(j); }
  const slope = i => Math.hypot(h[i + 1] - h[i - 1], h[i + GW] - h[i - GW]) / (2 * CELL);
  if (rng() < .7) scoop(h, rng, main, inland, slope);

  // lakes
  const { filled, rec, acc, order } = flood(h);
  const lakeOf = new Int32Array(N).fill(-1), lakes = [];
  for (const cells of components(i => h[i] > 0 && filled[i] - h[i] > .6).list) {
    let deep = 0, level = 1e9, x = 0, y = 0;
    for (const i of cells) { deep = Math.max(deep, filled[i] - h[i]); level = Math.min(level, filled[i]); x += i % GW; y += (i / GW) | 0; }
    if (cells.length < 14 || deep < 1.8) continue;
    for (const i of cells) lakeOf[i] = 1;
    lakes.push({ kind: 'lake', cells, level, deep, area: cells.length * CELL * CELL / 1e6, x: x / cells.length, y: y / cells.length });
  }
  lakes.sort((a, b) => b.area - a.area);

  // rivers, longest first
  const isRiver = new Uint8Array(N), down = new Float32Array(N), donors = new Uint8Array(N);
  for (const i of order) { const r = rec[i]; if (r < 0) continue; down[i] = down[r] + dist(at(i), at(r)); if (acc[i] > 95) { isRiver[i] = 1; donors[r]++; } }
  const used = new Uint8Array(N), rivers = [];
  for (const s of order.filter(i => isRiver[i] && !donors[i]).sort((a, b) => down[b] - down[a])) {
    const pts = []; let i = s, join = false;
    while (i >= 0) { pts.push(i); if (h[i] <= 0) break; if (used[i]) { join = true; break; } used[i] = 1; i = rec[i]; }
    let len = 0; for (let k = 1; k < pts.length; k++) len += dist(at(pts[k]), at(pts[k - 1]));
    if (len < (join ? 4 : 7)) { for (const p of join ? pts.slice(0, -1) : pts) isRiver[p] = 0; continue; }
    rivers.push({ kind: 'river', pts, km: len * CELL / 1000, join, acc: pts.map(p => acc[p]) });
  }

  const wet = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const { x, y } = at(i); if (h[i] <= 0 || lakeOf[i] >= 0 || x < 2 || y < 2 || x > GW - 3 || y > GH - 3) wet[i] = 1; }

  // coast, and how exposed each bit of it is: 16 rays, 3 km each
  const sea = components(i => h[i] <= 0), open = sea.id[0];
  const rays = i => {
    const { x, y } = at(i), bits = [];
    for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, dx = Math.sin(a), dy = -Math.cos(a); let ok = 1;
      for (let d = 1; d < 60; d++) { const X = Math.round(x + dx * d), Y = Math.round(y + dy * d); if (X < 0 || Y < 0 || X >= GW || Y >= GH) break; if (h[Y * GW + X] > 0) { ok = 0; break; } }
      bits.push(ok);
    }
    return bits;
  };
  const coast = [];
  for (const i of main) for (const j of near4(i)) if (sea.id[j] === open) {
    const r = rays(j); coast.push({ i, j, ...at(i), rays: r, open: r.reduce((a, b) => a + b) / 16 }); break;
  }
  if (!coast.length) return null;
  const area = main.length * CELL * CELL / 1e6;

  // settlements want shelter, level ground and a river mouth
  const around = (i, r, f) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const j = i + dx + dy * GW; if (j >= GW && j < N - GW && !wet[j]) f(j, dx, dy); } };
  for (const c of coast) {
    let s = 0, n = 0, mouth = 0;
    around(c.i, 4, j => { s += slope(j); n++; if (acc[j] > 200) mouth = 1; });
    c.score = (c.open > .03 ? 1 - Math.abs(c.open - .16) * 1.5 : -.5) - (n ? s / n : 1) * 2.2 + mouth * .22 + Math.min(n / 81, .55) * .6 + rng() * .12;
  }
  const want = clamp(Math.round(area / 5) + 1, 2, 5), sites = [];
  for (const c of [...coast].sort((a, b) => b.score - a.score)) {
    if (sites.length >= want) break;
    if (sites.some(s => dist(s, c) < 30)) continue;
    let best = -1, bs = 1e9;
    around(c.i, 3, (j, dx, dy) => { if (land.id[j] !== mi || inland[j] < 2) return; const s = slope(j) + Math.hypot(dx, dy) * .02; if (s < bs) { bs = s; best = j; } });
    if (best >= 0) sites.push({ kind: 'village', i: best, ...at(best), coast: c });
  }
  if (!sites.length) return null;
  const harbour = sites[0]; harbour.kind = 'harbour';

  const heads = [];
  for (const c of coast.map(c => ({ ...c, v: c.open + rng() * .05 })).sort((a, b) => b.v - a.v)) {
    if (heads.length >= 5 || c.open < .5) break;
    if (!heads.some(s => dist(s, c) < 34) && !sites.some(s => dist(s, c) < 15)) heads.push({ ...c, kind: 'head' });
  }
  const bays = [];
  for (const c of [...coast].sort((a, b) => a.open - b.open)) {
    if (bays.length >= 4) break;
    if (c.open < .1 || c.open > .45 || bays.some(s => dist(s, c) < 30) || heads.some(s => dist(s, c) < 12)) continue;
    let vx = 0, vy = 0; c.rays.forEach((r, k) => { if (r) { vx += Math.sin(k * Math.PI / 8); vy -= Math.cos(k * Math.PI / 8); } });
    const l = Math.hypot(vx, vy) || 1, p = at(c.j); let bx = p.x, by = p.y;
    for (let d = 0; d < 6; d++) { const X = bx + vx / l, Y = by + vy / l; if (h[Math.round(Y) * GW + Math.round(X)] > 0) break; bx = X; by = Y; }
    bays.push({ kind: 'bay', x: bx, y: by });
  }
  const peaks = [];
  for (const i of [...main].sort((a, b) => h[b] - h[a])) {
    if (peaks.length >= 4 || (peaks.length && h[i] < peaks[0].m * .3)) break;
    const p = at(i); if (peaks.some(o => dist(o, p) < 22)) continue;
    let ok = !peaks.length || !wet[i]; around(i, 5, j => { if (h[j] > h[i]) ok = false; });
    if (ok) peaks.push({ kind: 'peak', i, ...p, m: h[i] });
  }

  const isl = { name, form, tongue: tongueKey, h, filled, wet, isRiver, lakeOf, lakes, rivers, heads, bays, peaks, villages: sites, harbour, area, land, main: mi, path: new Uint8Array(N), roads: [] };
  isl.top = h.reduce((a, b) => Math.max(a, b), 0);
  isl.lat = lerp(tongue.lat[0], tongue.lat[1], rng()); isl.lon = 9 + rng() * 22;

  // paths: villages first, then the light and the summit
  const link = (i, kind) => {
    const { time, prev } = walkFrom(isl, harbour.i, 1.7); if (!isFinite(time[i])) return;
    const t = trail(prev, i); let run = [], fresh = false;
    const cut = () => { if (fresh && run.length > 1) isl.roads.push({ kind, pts: run }); fresh = false; };
    for (const c of t) { run.push(c); if (isl.path[c]) { cut(); run = [c]; } else fresh = true; }
    cut(); for (const c of t) isl.path[c] = 1;
  };
  const first = walkFrom(isl, harbour.i).time;
  sites.slice(1).sort((a, b) => first[a.i] - first[b.i]).forEach(v => link(v.i, 'road'));
  isl.light = heads[0] || null;
  if (isl.light) link(isl.light.i, 'track');
  if (peaks[0]) link(peaks[0].i, 'track');
  isl.walk = walkFrom(isl, harbour.i);

  // islets, and whether low water joins them to the shore
  const low = components(i => h[i] > -TIDE), mainLow = low.id[main[0]];
  isl.islets = land.list.filter((c, k) => k !== mi).map(cells => {
    let x = 0, y = 0, m = 0; for (const i of cells) { x += i % GW; y += (i / GW) | 0; m = Math.max(m, h[i]); }
    return { kind: 'islet', x: x / cells.length, y: y / cells.length, m, area: cells.length * CELL * CELL / 1e6, tidal: low.id[cells[0]] === mainLow };
  }).sort((a, b) => b.area - a.area);

  // anchorage: the nearest 4 m of water to the harbour
  const s = harbour.coast.j, seen = new Uint8Array(N), q = [s]; seen[s] = 1; let a = s;
  for (let k = 0; k < q.length; k++) { if (-h[q[k]] - TIDE >= 4) { a = q[k]; break; } for (const j of near4(q[k])) if (!seen[j] && h[j] <= 0) { seen[j] = 1; q.push(j); } }
  isl.anchor = { kind: 'anchor', i: a, ...at(a), depth: Math.max(0, -h[a] - TIDE), rays: rays(a) };

  // the light, with its geographic range for an eye 3 m above the sea
  if (isl.light) {
    const L = isl.light; L.n = 1 + Math.floor(rng() * 4); L.T = [5, 10, 15, 20][Math.max(L.n - 1, Math.floor(rng() * 4))];
    L.m = Math.round(h[L.i] + 9 + rng() * 14); L.range = Math.round(2.08 * (Math.sqrt(L.m) + Math.sqrt(3)));
    L.code = `Fl${L.n > 1 ? `(${L.n})` : ''} ${L.T}s ${L.m}m ${L.range}M`;
  }

  for (const v of sites) {
    const big = v === harbour, n = (big ? 17 : 7) + Math.floor(rng() * 7); v.houses = [];
    for (let k = 0; k < 260 && v.houses.length < n; k++) {
      const a = rng() * 7, d = Math.pow(rng(), .8) * (big ? 6.5 : 4.6), x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d, i = Math.round(y) * GW + Math.round(x);
      if (wet[i] || slope(i) > .3 || v.houses.some(o => Math.hypot(o.x - x, o.y - y) < 1.25)) continue;
      v.houses.push({ x, y, a: rng() * .5 - .25, bed: 20.6 + rng() * 3.1, up: 4.8 + rng() * 1.9 });
    }
    // first and last direct sun
    v.sunOff = v.sunOn = 12;
    for (let t = 12; t < 18; t += 1 / 30) if (blocked(isl, v.x, v.y, sunAt(t, isl.lat)) <= 0) v.sunOff = t;
    for (let t = 12; t > 6; t -= 1 / 30) if (blocked(isl, v.x, v.y, sunAt(t, isl.lat)) <= 0) v.sunOn = t;
  }

  isl.length = 0;
  for (let a = 0; a < coast.length; a += 4) for (let b = a + 4; b < coast.length; b += 4) isl.length = Math.max(isl.length, dist(coast[a], coast[b]) * CELL / 1000);

  let pool = [];
  const root = () => { if (!pool.length) pool = tongue.roots.map(r => [rng(), r]).sort((a, b) => a[0] - b[0]).map(a => a[1]); return pool.pop(); };
  const christen = (o, k) => { if (o) o.name = tongue[k](root(), rng()); };
  christen(harbour, 'harbour'); peaks.forEach(p => christen(p, 'peak')); sites.slice(1).forEach(v => christen(v, 'village'));
  heads.forEach(p => christen(p, 'head')); christen(rivers[0], 'river'); christen(lakes[0], 'lake');
  isl.islets.slice(0, 4).forEach(p => { if (p.area > .05) christen(p, 'islet'); }); bays.forEach(p => christen(p, 'bay'));
  return isl;
}
