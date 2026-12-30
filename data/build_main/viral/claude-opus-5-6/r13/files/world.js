/* World generation and routing. No DOM in here, so test.html can exercise it on its own.
   Heights are metres above chart datum; land proper starts at 6 m (high water). */
(function (root) {
  'use strict';
  const C = 4, GW = 301, GH = 226, W = 1200, H = 900, N = GW * GH;
  const NEAT = 38, NM = 160, HW = 6, CLEAR = 0.5;
  const idx = (i, j) => j * GW + i;

  function hash(s) {
    let h = 1779033703 ^ s.length;
    for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function rngFrom(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeNoise(rng) {
    const p = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256);
    for (let i = 0; i < 256; i++) { p[i] = i; const a = rng() * 6.2832; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
    for (let i = 255; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); const t = p[i]; p[i] = p[k]; p[k] = t; }
    for (let i = 0; i < 256; i++) p[i + 256] = p[i];
    const f = t => t * t * t * (t * (t * 6 - 15) + 10);
    function n(x, y) {
      const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, X = xi & 255, Y = yi & 255;
      const a = p[p[X] + Y], b = p[p[X + 1] + Y], c = p[p[X] + Y + 1], d = p[p[X + 1] + Y + 1];
      const fu = f(u), fv = f(v);
      const q = gx[a] * u + gy[a] * v, r = gx[b] * (u - 1) + gy[b] * v;
      const s = gx[c] * u + gy[c] * (v - 1), t = gx[d] * (u - 1) + gy[d] * (v - 1);
      return ((q + (r - q) * fu) * (1 - fv) + (s + (t - s) * fu) * fv) * 1.4;
    }
    n.fbm = (x, y, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; };
    return n;
  }
  const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };

  /* ---------- binary heap + A* on the grid ---------- */
  function Heap() { this.k = []; this.v = []; }
  Heap.prototype.push = function (k, v) {
    const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v);
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; }
    K[i] = k; V[i] = v;
  };
  Heap.prototype.pop = function () {
    const K = this.k, V = this.v, top = V[0], k = K.pop(), v = V.pop(), n = K.length;
    if (n) {
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; }
      K[i] = k; V[i] = v;
    }
    return top;
  };
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DL = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];

  function astar(mult, s, g) { // mult >= 1 per cell, Infinity = blocked
    if (mult[s] === Infinity || mult[g] === Infinity) return null;
    const G = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), q = new Heap();
    const gi = g % GW, gj = (g / GW) | 0;
    const est = (i, j) => { const a = Math.abs(i - gi), b = Math.abs(j - gj); return Math.max(a, b) + .41421 * Math.min(a, b); };
    G[s] = 0; q.push(0, s);
    while (q.k.length) {
      const c = q.pop(); if (done[c]) continue; done[c] = 1; if (c === g) break;
      const ci = c % GW, cj = (c / GW) | 0;
      for (let d = 0; d < 8; d++) {
        const i = ci + DX[d], j = cj + DY[d]; if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
        const n = idx(i, j); if (done[n] || mult[n] === Infinity) continue;
        if (d > 3 && (mult[idx(i, cj)] === Infinity || mult[idx(ci, j)] === Infinity)) continue; // no squeezing past corners
        const t = G[c] + DL[d] * (mult[c] + mult[n]) / 2;
        if (t < G[n]) { G[n] = t; from[n] = c; q.push(t + est(i, j), n); }
      }
    }
    if (!done[g]) return null;
    const path = []; for (let c = g; c !== -1; c = from[c]) path.push(c);
    path.reverse(); path.cost = path.map(c => G[c]);
    return path;
  }
  function lineCost(mult, a, b) { // integrated cost of the straight line, or Infinity
    const ai = a % GW, aj = (a / GW) | 0, bi = b % GW, bj = (b / GW) | 0, L = Math.hypot(bi - ai, bj - aj), n = Math.ceil(L * 2);
    let s = 0;
    for (let k = 0; k <= n; k++) {
      const m = mult[idx(Math.round(ai + (bi - ai) * k / n), Math.round(aj + (bj - aj) * k / n))];
      if (m === Infinity) return Infinity; s += m;
    }
    return s / (n + 1) * L;
  }
  const cellXY = c => [(c % GW) * C, ((c / GW) | 0) * C];
  const cellAt = (x, y) => idx(Math.max(0, Math.min(GW - 1, Math.round(x / C))), Math.max(0, Math.min(GH - 1, Math.round(y / C))));

  function seaCost(h, tide, draught) {
    const m = new Float32Array(N), e = Math.ceil((NEAT + 6) / C);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const k = idx(i, j), c = tide - h[k] - draught;
      m[k] = (c < CLEAR || i < e || j < e || i >= GW - e || j >= GH - e) ? Infinity : 1 + 1.6 * Math.max(0, 1 - (c - CLEAR) / 3);
    }
    return m;
  }
  function nearest(ok, x, y) {
    const c0 = cellAt(x, y), ci = c0 % GW, cj = (c0 / GW) | 0;
    for (let r = 0; r < 200; r++) {
      let best = -1, bd = 1e9;
      for (let j = cj - r; j <= cj + r; j++) {
        const edge = j === cj - r || j === cj + r;
        for (let i = ci - r; i <= ci + r; i += edge || r === 0 ? 1 : 2 * r) {
          if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
          const k = idx(i, j); if (!ok(k)) continue;
          const d = Math.hypot(i - ci, j - cj); if (d < bd) { bd = d; best = k; }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  function cross(a, b, c, d) {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (o(a, b, c) === 0 && o(a, b, d) === 0) return false; // merely in line with each other
    return o(a, b, c) * o(a, b, d) <= 0 && o(c, d, a) * o(c, d, b) <= 0;
  }

  /* Shortest safe passage between two cells at a given height of tide. */
  function route(w, a, b, tide, draught) {
    const m = seaCost(w.h, tide, draught);
    if (m[a] === Infinity) return { error: 'start' };
    if (m[b] === Infinity) return { error: 'end' };
    const p = astar(m, a, b); if (!p) return { error: 'none' };
    const out = [p[0]]; let i = 0;
    while (i < p.length - 1) {
      let n = i + 1;
      for (let j = p.length - 1; j > i + 1; j -= (j - i > 12 ? 3 : 1))
        if (lineCost(m, p[i], p[j]) <= (p.cost[j] - p.cost[i]) * 1.015 + .05) { n = j; break; }
      out.push(p[n]); i = n;
    }
    const pts = out.map(cellXY), legs = []; let total = 0, over = false;
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / C * 2));
      let top = -1e9;
      for (let q = 0; q <= n; q++) top = Math.max(top, w.h[cellAt(x0 + (x1 - x0) * q / n, y0 + (y1 - y0) * q / n)]);
      legs.push({ brg: (Math.atan2(x1 - x0, y0 - y1) * 180 / Math.PI + 360) % 360, nm: L / NM, depth: tide - top });
      total += L / NM;
      if (w.road) for (let q = 1; q < w.road.length && !over; q++)
        if (Math.min(w.roadH[q], w.roadH[q - 1]) < HW && cross(pts[k - 1], pts[k], w.road[q - 1], w.road[q])) over = true;
    }
    return { pts, legs, total, over };
  }

  /* ---------- the island itself ---------- */
  function attempt(name, salt) {
    const rng = rngFrom(hash(name.trim().toLowerCase() + '#' + salt)), noise = makeNoise(rng), fbm = noise.fbm;
    const s = rng() < .5 ? -1 : 1, R1 = 188 + rng() * 42, R2 = 60 + rng() * 30, squash = .82 + rng() * .3;
    const c1 = [600 - s * 125, 450 + (rng() - .5) * 80], ang = (rng() - .5) * 1.3, D = R1 + R2 + 72 + rng() * 30;
    const c2 = [c1[0] + s * D * Math.cos(ang), c1[1] + D * Math.sin(ang)], peak = 170 + rng() * 260;
    const rocks = []; const nr = 2 + Math.floor(rng() * 3);
    for (let t = 0; t < 60 && rocks.length < nr; t++) {
      const x = 130 + rng() * 940, y = 120 + rng() * 660, r = 6 + rng() * 22;
      if (Math.hypot(x - c1[0], y - c1[1]) < R1 + r + 75 || Math.hypot(x - c2[0], y - c2[1]) < R2 + r + 85) continue;
      if (rocks.some(q => Math.hypot(q.x - x, q.y - y) < 150)) continue;
      rocks.push({ x, y, r, best: -1e9, cell: -1 });
    }
    const h = new Float32Array(N), islet = new Uint8Array(N), vx = c2[0] - c1[0], vy = c2[1] - c1[1], vv = vx * vx + vy * vy;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = i * C, y = j * C, k = idx(i, j);
      const X = x + fbm(x * .0055 + 3, y * .0055, 3) * 95, Y = y + fbm(x * .0055, y * .0055 + 41, 3) * 95;
      const d1 = R1 - Math.hypot(X - c1[0], (Y - c1[1]) / squash), d2 = R2 - Math.hypot(X - c2[0], Y - c2[1]);
      const rough = fbm(x * .011 + 80, y * .011, 4) * 88 + noise(x * .06, y * .06) * 5;
      let d = smax(d1 + rough, d2 + rough * .5, 14);
      islet[k] = d2 > d1 ? 1 : 0;
      for (const q of rocks) {
        const dr = q.r - Math.hypot(x - q.x, y - q.y) + rough * .18;
        if (dr > q.best) { q.best = dr; q.cell = k; } d = smax(d, dr, 10);
      }
      let v;
      if (d >= 0) {
        const ridge = 1 - Math.abs(noise(x * .009 + 7, y * .009 + 200));
        v = HW + peak * Math.pow(1 - Math.exp(-d / 95), 1.35) * (.3 + .75 * ridge * ridge + fbm(x * .02, y * .02 + 60, 3) * .3);
        v = Math.max(v, HW + Math.min(4, d * .5));
      } else {
        const e = -d, f = 6 + 30 * Math.max(0, .35 + noise(x * .008 + 50, y * .008 + 50));
        if (e < f) v = HW * (1 - e / f);
        else {
          const g = e - f; v = -(g * .115 + g * g * .00016);
          v += fbm(x * .0105 + 140, y * .0105 + 20, 3) * 17 * Math.min(1, g / 90);
          if (g > 10) v = Math.min(v, -1.1);
        }
      }
      if (v < HW) { // the causeway: a ridge of sand between the two
        const t = Math.max(0, Math.min(1, ((X - c1[0]) * vx + (Y - c1[1]) * vy) / vv));
        const q = Math.hypot(X - c1[0] - vx * t, Y - c1[1] - vy * t);
        v = smax(v, 2 + noise(x * .03, y * .03 + 300) * .8 - Math.pow(q / 17, 1.7) * 1.3, .8);
      }
      h[k] = v;
    }

    /* coast cells: land all round means a bay, water all round means a headland */
    const coast = [], R = 11;
    for (let j = 12; j < GH - 12; j++) for (let i = 12; i < GW - 12; i++) {
      const k = idx(i, j);
      if (h[k] <= HW || (h[k - 1] > HW && h[k + 1] > HW && h[k - GW] > HW && h[k + GW] > HW)) continue;
      let land = 0, n = 0, ox = 0, oy = 0;
      for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (a * a + b * b <= R * R) {
        n++; if (h[k + b * GW + a] > HW) land++; else { ox += a; oy += b; }
      }
      const L = Math.hypot(ox, oy) || 1;
      coast.push({ x: i * C, y: j * C, k, f: land / n, ox: ox / L, oy: oy / L, islet: islet[k], main: Math.hypot(i * C - c1[0], j * C - c1[1]) < R1 + 130 && !islet[k] });
    }
    const away = (p, list, d) => list.every(q => Math.hypot(p.x - q.x, p.y - q.y) > d);
    const mains = coast.filter(p => p.main), isle = coast.filter(p => p.islet && Math.hypot(p.x - c2[0], p.y - c2[1]) < R2 + 90);
    if (mains.length < 60 || isle.length < 15) return null;
    const heads = [], bays = [];
    for (const p of mains.slice().sort((a, b) => b.f - a.f)) if (bays.length < 4 && p.f > .52 && away(p, bays, 120)) bays.push(p);
    for (const p of mains.slice().sort((a, b) => a.f - b.f)) if (heads.length < 5 && p.f < .46 && away(p, heads, 125) && away(p, bays, 50)) heads.push(p);
    if (!bays.length || heads.length < 2) return null;
    const light = isle.reduce((m, p) => { const q = Math.hypot(p.x - c1[0], p.y - c1[1]) - p.f * 60; return q > m.q ? { q, p } : m; }, { q: -1e9, p: null }).p;
    const vill = bays.reduce((m, p) => { const q = p.f * 260 - Math.hypot(p.x - c2[0], p.y - c2[1]) * .25; return q > m.q ? { q, p } : m; }, { q: -1e9, p: null }).p;
    const lightCell = nearest(k => h[k] > 7.5 && islet[k], light.x - light.ox * 8, light.y - light.oy * 8);
    const villCell = nearest(k => h[k] > 8 && !islet[k], vill.x - vill.ox * 16, vill.y - vill.oy * 16);
    if (lightCell < 0 || villCell < 0) return null;

    /* the keeper's road, village to light, sticking to the highest sand it can find */
    const m = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      const v = h[k], i = k % GW;
      if (v < 0 || i === 0 || i === GW - 1 || k < GW || k >= N - GW) { m[k] = Infinity; continue; }
      m[k] = v < HW ? 1 + (HW - v) * (HW - v) * 1.5 : 1 + Math.hypot(h[k + 1] - h[k - 1], h[k + GW] - h[k - GW]) * .22;
    }
    const rp = astar(m, villCell, lightCell); if (!rp) return null;
    const roadH = rp.map(k => h[k]); let sill = 1e9, sillAt = 0;
    roadH.forEach((v, i) => { if (v < sill) { sill = v; sillAt = i; } });
    if (sill < 1.2 || sill > 3) return null;
    const road = rp.map(cellXY), roadLen = rp.reduce((a, c, i) => i ? a + Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]) : 0, 0) / NM;

    const w = { name, salt, rng, h, islet, c1, c2, coast, heads, bays, light, vill, lightCell, villCell, road, roadH, sill, sillAt, roadLen, rocks };

    /* default passage: one side of the causeway to the other. Must be a real choice between over and round. */
    const S = road[sillAt], pa = road[Math.max(0, sillAt - 6)], pb = road[Math.min(road.length - 1, sillAt + 6)];
    let nx = -(pb[1] - pa[1]), ny = pb[0] - pa[0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    const deep = k => h[k] < -3.7 && k % GW > 13 && k % GW < GW - 13 && k > 13 * GW && k < (GH - 13) * GW;
    w.a = nearest(deep, S[0] + nx * 125, S[1] + ny * 125); w.b = nearest(deep, S[0] - nx * 125, S[1] - ny * 125);
    if (w.a < 0 || w.b < 0) return null;
    const lo = route(w, w.a, w.b, .2, 1.5), hi = route(w, w.a, w.b, 5.8, 1.5);
    if (lo.error || hi.error || !hi.over || lo.over || lo.total < hi.total * 1.3) return null;
    w.lo = lo.total; w.hi = hi.total; w.tracks = [lo.pts, hi.pts];

    let top = 0, isleTop = -1;
    for (let k = 0; k < N; k++) { if (h[k] > h[top]) top = k; if (islet[k] && h[k] > HW && (isleTop < 0 || h[k] > h[isleTop]) && Math.hypot((k % GW) * C - c2[0], ((k / GW) | 0) * C - c2[1]) < R2 + 90) isleTop = k; }
    w.top = top; w.isleTop = isleTop; w.streams = streams(h);
    return w;
  }

  /* Priority flood from the sea inward: every land cell learns which way its rain runs. */
  function streams(h) {
    const down = new Int32Array(N).fill(-1), seen = new Uint8Array(N), order = [], acc = new Float32Array(N).fill(1), q = new Heap();
    for (let k = 0; k < N; k++) if (h[k] <= HW) { seen[k] = 1; const i = k % GW, j = (k / GW) | 0; if (i && j && i < GW - 1 && j < GH - 1 && (h[k - 1] > HW || h[k + 1] > HW || h[k - GW] > HW || h[k + GW] > HW)) q.push(h[k], k); }
    while (q.k.length) {
      const lvl = q.k[0], c = q.pop(), ci = c % GW, cj = (c / GW) | 0; if (h[c] > HW) order.push(c);
      for (let d = 0; d < 8; d++) {
        const i = ci + DX[d], j = cj + DY[d]; if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
        const n = idx(i, j); if (seen[n]) continue; seen[n] = 1; down[n] = c; q.push(Math.max(h[n], lvl + .001), n);
      }
    }
    for (let i = order.length - 1; i >= 0; i--) if (down[order[i]] >= 0) acc[down[order[i]]] += acc[order[i]];
    const T = 170, fed = new Uint8Array(N), used = new Uint8Array(N), out = [];
    for (const c of order) if (acc[c] > T && down[c] >= 0) fed[down[c]] = 1;
    for (let i = order.length - 1; i >= 0; i--) {
      let c = order[i]; if (acc[c] <= T || fed[c]) continue;
      const line = []; let big = 0;
      while (c >= 0) { line.push(cellXY(c)); big = Math.max(big, h[c] > HW ? acc[c] : 0); if (used[c] || h[c] <= HW) break; used[c] = 1; c = down[c]; }
      if (line.length < 9) continue;
      let L = line;
      for (let r = 0; r < 4; r++) L = L.map((p, n) => n && n < L.length - 1 ? [(L[n - 1][0] + 2 * p[0] + L[n + 1][0]) / 4, (L[n - 1][1] + 2 * p[1] + L[n + 1][1]) / 4] : p);
      out.push({ pts: L, acc: big });
    }
    return out;
  }

  function make(name) {
    for (let s = 0; s < 80; s++) { const w = attempt(name, s); if (w) return w; }
    return null;
  }

  /* Closed contour loops around everything higher than `lev`. The grid is padded so loops always close. */
  function contours(h, lev) {
    const PW = GW + 2, PH = GH + 2, next = new Int32Array(2 * PW * PH).fill(-1), starts = [];
    const at = (i, j) => (i < 1 || j < 1 || i > GW || j > GH) ? -1000 : h[(j - 1) * GW + i - 1];
    for (let j = 0; j < PH - 1; j++) for (let i = 0; i < PW - 1; i++) {
      const c = (at(i, j) > lev ? 1 : 0) | (at(i + 1, j) > lev ? 2 : 0) | (at(i + 1, j + 1) > lev ? 4 : 0) | (at(i, j + 1) > lev ? 8 : 0);
      if (c === 0 || c === 15) continue;
      const T = 2 * (j * PW + i), B = 2 * ((j + 1) * PW + i), L = T + 1, R = 2 * (j * PW + i + 1) + 1;
      const seg = (a, b) => { next[a] = b; starts.push(a); };
      switch (c) {
        case 1: seg(T, L); break; case 2: seg(R, T); break; case 4: seg(B, R); break; case 8: seg(L, B); break;
        case 3: seg(R, L); break; case 6: seg(B, T); break; case 12: seg(L, R); break; case 9: seg(T, B); break;
        case 7: seg(B, L); break; case 11: seg(R, B); break; case 13: seg(T, R); break; case 14: seg(L, T); break;
        case 5: seg(T, L); seg(B, R); break; case 10: seg(R, T); seg(L, B); break;
      }
    }
    const pos = e => {
      const k = e >> 1, i = k % PW, j = (k / PW) | 0, v = at(i, j), u = e & 1 ? at(i, j + 1) : at(i + 1, j), t = (lev - v) / (u - v);
      return e & 1 ? [(i - 1) * C, (j - 1 + t) * C] : [(i - 1 + t) * C, (j - 1) * C];
    };
    const loops = [];
    for (const s of starts) {
      if (next[s] < 0) continue;
      const loop = []; let e = s;
      while (next[e] >= 0) { loop.push(pos(e)); const n = next[e]; next[e] = -1; e = n; }
      if (loop.length > 5) loops.push(loop);
    }
    return loops;
  }

  root.World = { C, GW, GH, W, H, N, NEAT, NM, HW, CLEAR, make, route, contours, nearest, cellXY, cellAt, seaCost, hash, rngFrom };
})(window);
