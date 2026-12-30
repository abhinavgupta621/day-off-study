/* land.js: raises the ground, lets rain wear it down, and works out who can walk where. */
const FORMS = ['cone', 'ridge', 'twins', 'crescent', 'scatter', 'fjords'];

function rawField(rng, form) {
  const fbm = makeNoise(rng), h = new Float32Array(N);
  const rot = rng() * Math.PI, cr = Math.cos(rot), sr = Math.sin(rot);
  const seg = (x, y, ax, ay, bx, by) => {
    const vx = bx - ax, vy = by - ay, t = clamp(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1);
    return Math.hypot(x - ax - t * vx, y - ay - t * vy);
  };
  const blobs = [[rng() * .3 - .15, rng() * .3 - .15, .5]];
  for (let i = 0; i < 6; i++) {
    const a = rot + i * 1.05 + rng() * .5, d = .55 + rng() * .3;
    blobs.push([Math.cos(a) * d * 1.2, Math.sin(a) * d * .85, .13 + rng() * .16]);
  }
  const cuts = [], nc = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < nc; i++) {
    const a = rot + i / nc * Math.PI * 2 + rng() * .6, b = a + rng() * .5 - .25, d = .2 + rng() * .15;
    cuts.push([Math.cos(a) * 1.05, Math.sin(a) * .95, Math.cos(b) * d, Math.sin(b) * d]);
  }
  const breach = rng() * Math.PI * 2 - Math.PI, wob = .16 + rng() * .1, sep = .36 + rng() * .1;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const u0 = (x / GW * 2 - 1) * 1.3, v0 = y / GH * 2 - 1;
    const u = u0 + wob * fbm(u0 * 1.7 + 3, v0 * 1.7, 4), v = v0 + wob * fbm(u0 * 1.7, v0 * 1.7 + 40, 4);
    const a = u * cr + v * sr, b = -u * sr + v * cr;
    let s;
    if (form === 'cone') s = 1 - Math.hypot(a * .95, b * 1.12) / .66;
    else if (form === 'ridge') s = 1 - seg(a, b * 1.1, -.5, -.05, .5, .08) / .36;
    else if (form === 'twins') s = Math.max(1 - Math.hypot(a + sep, b) / .42, .85 - Math.hypot(a - sep, b - .1) / .42, .26 - seg(a, b, -sep, 0, sep, .1) / .45);
    else if (form === 'crescent') {
      const r = Math.hypot(u, v * 1.05); let da = Math.abs(Math.atan2(v, u) - breach); da = Math.min(da, 2 * Math.PI - da);
      s = 1 - Math.abs(r - .47) / .27 - 1.5 * (1 - smooth(.1, .75, da));
      if (r < .3) s = Math.min(s, .1 - (.3 - r) * 1.6);
    } else if (form === 'scatter') {
      s = -1;
      for (const [bx, by, r] of blobs) s = Math.max(s, (1 - Math.hypot(u - bx, v - by) / r) * Math.min(1, r / .42));
    } else {
      s = 1 - Math.hypot(a * .9, b * 1.05) / .78;
      for (const c of cuts) s -= .75 * (1 - smooth(0, .13, seg(u, v, c[0], c[1], c[2], c[3])));
    }
    s = Math.max(s, -1.1);
    const rough = fbm(u0 * 3.1 + 80, v0 * 3.1 + 11, 5), ridged = 1 - Math.abs(fbm(u0 * 2.3 - 30, v0 * 2.3 + 60, 4)) * 2.2;
    h[y * GW + x] = s + .55 * rough + .16 * (ridged - .5) * smooth(-.1, .5, s)
      - 1.3 * smooth(.76, 1, Math.max(Math.abs(u0) / 1.3, Math.abs(v0)));
  }
  return h;
}

/* Priority flood: fills hollows to their lips, then sends every drop downhill to the sea. */
function flood(h) {
  const filled = new Float32Array(N), done = new Uint8Array(N), order = [], heap = new Heap();
  for (let i = 0; i < N; i++) if (h[i] <= 0) { done[i] = 1; filled[i] = h[i]; }
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
    const i = y * GW + x; if (h[i] > 0) continue;
    for (const [dx, dy] of N8) { const j = i + dx + dy * GW; if (!done[j]) { done[j] = 1; filled[j] = h[j]; heap.push(h[j], j); } }
  }
  while (heap.size) {
    const i = heap.pop(); order.push(i);
    const x = i % GW, y = (i / GW) | 0;
    for (const [dx, dy] of N8) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
      const j = Y * GW + X; if (done[j]) continue;
      done[j] = 1; filled[j] = Math.max(h[j], filled[i] + .01); heap.push(filled[j], j);
    }
  }
  const rec = new Int32Array(N).fill(-1), acc = new Float32Array(N);
  for (const i of order) {
    let best = 0;
    for (const [dx, dy] of N8) {
      const j = i + dx + dy * GW, drop = (filled[i] - Math.max(0, filled[j])) / Math.hypot(dx, dy);
      if (drop > best) { best = drop; rec[i] = j; }
    }
    acc[i] = 1;
  }
  for (let q = order.length - 1; q >= 0; q--) { const r = rec[order[q]]; if (r >= 0) acc[r] += acc[order[q]]; }
  return { filled, order, rec, acc };
}

function erode(h, rounds, K) {
  const z = v => Math.max(0, v);
  for (let r = 0; r < rounds; r++) {
    const { order, rec, acc } = flood(h);
    for (const i of order) {
      const j = rec[i]; if (j < 0) continue;
      const base = z(h[j]); if (h[i] <= base) continue;
      const F = K * Math.sqrt(acc[i]);
      h[i] = Math.max(.4, (h[i] + F * base) / (1 + F));
    }
    const c = h.slice();
    for (const i of order) h[i] = Math.max(.4, c[i] + .1 * (z(c[i - 1]) + z(c[i + 1]) + z(c[i - GW]) + z(c[i + GW]) - 4 * c[i]));
  }
}

const near4 = i => { const x = i % GW, o = []; if (x) o.push(i - 1); if (x < GW - 1) o.push(i + 1); if (i >= GW) o.push(i - GW); if (i < N - GW) o.push(i + GW); return o; };

function components(test) {
  const id = new Int32Array(N).fill(-1), list = [];
  for (let s = 0; s < N; s++) {
    if (id[s] >= 0 || !test(s)) continue;
    const c = list.length, cells = [s]; id[s] = c;
    for (let q = 0; q < cells.length; q++) for (const j of near4(cells[q])) if (id[j] < 0 && test(j)) { id[j] = c; cells.push(j); }
    list.push(cells);
  }
  return { id, list };
}

/* Tobler's hiking function. Rough ground at 60% of path speed, three minutes to ford a stream. */
function walkFrom(isl, src, bonus = 1) {
  const time = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = new Heap();
  const { h, wet, path, isRiver } = isl;
  time[src] = 0; heap.push(0, src);
  while (heap.size) {
    const i = heap.pop(); if (done[i]) continue; done[i] = 1;
    for (let q = 0; q < 16; q++) {
      const dx = N16[q][0], dy = N16[q][1], j = i + dx + dy * GW;
      if (wet[j] || done[j]) continue;
      if (q > 7) { // no hopping over inlets
        if (wet[i + Math.trunc(dx / 2) + Math.trunc(dy / 2) * GW] || wet[i + Math.sign(dx) + Math.sign(dy) * GW]) continue;
      } else if (dx && dy && wet[i + dx] && wet[i + dy * GW]) continue;
      const len = Math.hypot(dx, dy) * CELL, s = (h[j] - h[i]) / len, made = path[i] && path[j];
      let t = len / 1000 / (6 * Math.exp(-3.5 * Math.abs(s + .05))) / (made ? bonus : .6);
      if (!made && isRiver[j] && !isRiver[i]) t += .05;
      if (time[i] + t < time[j]) { time[j] = time[i] + t; prev[j] = i; heap.push(time[j], j); }
    }
  }
  return { time, prev };
}
function trail(prev, i) { const out = [i]; while (prev[i] >= 0) { i = prev[i]; out.push(i); } return out; }

/* Hollow out a tarn on some level inland spot. */
function scoop(h, rng, cells, inland, slope) {
  let best = -1, bs = 1e9;
  for (let k = 0; k < 500; k++) {
    const i = cells[Math.floor(rng() * cells.length)]; if (inland[i] < 9) continue;
    const s = slope(i) + rng() * .05; if (s < bs) { bs = s; best = i; }
  }
  if (best < 0) return;
  const bx = best % GW, by = (best / GW) | 0, sx = 2.6 + rng() * 3, sy = 2.6 + rng() * 2, a = rng() * 3, c = Math.cos(a), s = Math.sin(a), lip = h[best];
  for (let y = by - 16; y <= by + 16; y++) for (let x = bx - 16; x <= bx + 16; x++) {
    if (x < 1 || y < 1 || x >= GW - 1 || y >= GH - 1) continue;
    const i = y * GW + x; if (h[i] <= 0) continue;
    const u = ((x - bx) * c + (y - by) * s) / sx, v = ((y - by) * c - (x - bx) * s) / sy;
    h[i] = Math.max(.5, lerp(h[i], lip - 12, Math.exp(-(u * u + v * v) / 2) * .85));
  }
}
