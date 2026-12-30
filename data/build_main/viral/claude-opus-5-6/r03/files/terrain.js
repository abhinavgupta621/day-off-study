// Grid, noise, searches and the shape of the ground.
const W = 360, H = 240, N = W * H;     // cells
const CELL = 40;                        // metres per cell
const NM = 1852 / CELL;                 // cells per nautical mile
const HW = 5;                           // high water, metres above datum
const KEEL = 2;                         // water the boat needs, metres
const STEPS = 21, DT = 0.25;            // tide table resolution

const mulberry = a => () => {
  a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const X = i => i % W, Y = i => (i / W) | 0;
const gap = (a, b) => Math.hypot(X(a) - X(b), Y(a) - Y(b));
const N8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
// Calls f for each neighbour that is on the grid
function around(c, count, f) {
  const x = X(c), y = Y(c);
  for (let k = 0; k < count; k++) {
    const a = x + N8[k][0], b = y + N8[k][1];
    if (a >= 0 && b >= 0 && a < W && b < H) f(b * W + a, k > 3 ? 1.41421 : 1);
  }
}

function makeNoise(rng) {
  const p = new Uint8Array(512), g = [];
  for (let i = 0; i < 256; i++) { p[i] = i; const a = rng() * 6.2832; g.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 255; i > 0; i--) { const j = (rng() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const f = t => t * t * t * (t * (t * 6 - 15) + 10);
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = xi & 255, b = yi & 255;
    const d = (i, j) => { const q = g[p[p[(a + i) & 255] + ((b + j) & 255)]]; return q[0] * (u - i) + q[1] * (v - j); };
    const s = f(u), t = f(v);
    const l = d(0,0) + s * (d(1,0) - d(0,0)), m = d(0,1) + s * (d(1,1) - d(0,1));
    return (l + t * (m - l)) * 1.5;
  };
  return (x, y, oct) => { let s = 0, a = 1, k = 1; for (let o = 0; o < oct; o++) { s += a * n(x * k + o * 17.3, y * k - o * 9.1); a *= .5; k *= 2; } return s; };
}

class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v, top = v[0], key = k.pop(), val = v.pop(), n = k.length;
    if (n) {
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= key) break; k[i] = k[c]; v[i] = v[c]; i = c; }
      k[i] = key; v[i] = val;
    }
    return top;
  }
}

// A* over the grid. cost(from, to, length) returns Infinity where you cannot go.
function search(start, goal, cost) {
  const dist = new Float32Array(N).fill(Infinity), par = new Int32Array(N).fill(-1), done = new Uint8Array(N), q = new Heap();
  dist[start] = 0; q.push(0, start);
  while (q.size) {
    const c = q.pop(); if (done[c]) continue; done[c] = 1;
    if (c === goal) { const out = []; for (let i = c; i >= 0; i = par[i]) out.push(i); return out.reverse(); }
    around(c, 8, (n, l) => {
      if (done[n]) return;
      const d = dist[c] + cost(c, n, l);
      if (d < dist[n]) { dist[n] = d; par[n] = c; q.push(d + gap(n, goal), n); }
    });
  }
  return null;
}

function flood(seeds, ok) {
  const m = new Uint8Array(N), s = [];
  for (const i of seeds) if (ok(i) && !m[i]) { m[i] = 1; s.push(i); }
  while (s.length) around(s.pop(), 4, n => { if (!m[n] && ok(n)) { m[n] = 1; s.push(n); } });
  return m;
}
function components(ok, min) {
  const seen = new Uint8Array(N), out = [];
  for (let i = 0; i < N; i++) if (!seen[i] && ok(i)) {
    const cells = [i]; seen[i] = 1;
    for (let q = 0; q < cells.length; q++) around(cells[q], 4, n => { if (!seen[n] && ok(n)) { seen[n] = 1; cells.push(n); } });
    if (cells.length >= min) out.push(cells);
  }
  return out.sort((a, b) => b.length - a.length);
}

// A main island and a few satellites, roughened with warped noise
function makeGround(rng) {
  const noise = makeNoise(rng), range = (a, b) => a + rng() * (b - a);
  const cx = W / 2 + range(-24, 24), cy = H / 2 + range(-14, 14);
  const blobs = [{ x: cx, y: cy, a: range(66, 90), b: range(42, 58), r: range(-.5, .5), s: 1 }];
  const sats = 3 + (rng() * 3 | 0), a0 = rng() * 6.28;
  for (let i = 0; i < sats; i++) {
    const t = a0 + i * 6.283 / sats + range(-.4, .4), r = range(.95, 1.25);
    blobs.push({ x: cx + Math.cos(t) * 92 * r, y: cy + Math.sin(t) * 58 * r, a: range(20, 38), b: range(16, 26), r: rng() * 3, s: range(.45, .7) });
  }
  const h = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = x + 16 * noise(x / 60 + 50, y / 60, 2), wy = y + 16 * noise(x / 60, y / 60 + 80, 2);
    let sum = 0;
    for (const b of blobs) {
      const dx = wx - b.x, dy = wy - b.y, c = Math.cos(b.r), s = Math.sin(b.r);
      sum += Math.exp(7 * b.s * Math.max(-1.3, 1 - Math.hypot((dx * c + dy * s) / b.a, (dy * c - dx * s) / b.b)));
    }
    let e = Math.log(sum) / 7 * .8 - .1 + .42 * noise(x / 58, y / 58, 5);
    const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (edge < 26) e -= .9 * (1 - edge / 26) ** 2;
    h[y * W + x] = e > 0 ? 330 * e ** 1.45 : -62 * (-e) ** 1.35;
  }
  return h;
}

// Sea, lakes and rivers. Basins too small to matter are filled in.
function drain(h, rng) {
  const edges = [];
  for (let x = 0; x < W; x++) edges.push(x, N - 1 - x);
  for (let y = 0; y < H; y++) edges.push(y * W, y * W + W - 1);
  const sea = flood(edges, i => h[i] <= HW);
  const fill = new Float32Array(N), down = new Int32Array(N).fill(-1), seen = new Uint8Array(N), order = [], q = new Heap();
  for (let i = 0; i < N; i++) if (sea[i]) { seen[i] = 1; fill[i] = h[i]; q.push(HW, i); }
  while (q.size) {
    const c = q.pop(); if (!sea[c]) order.push(c);
    around(c, 8, n => {
      if (seen[n]) return; seen[n] = 1; down[n] = c;
      fill[n] = Math.max(h[n], sea[c] ? HW + .2 : fill[c]);
      q.push(fill[n] + rng() * .01, n);
    });
  }
  const lake = new Float32Array(N), lakes = components(i => !sea[i] && fill[i] - h[i] > .6, 45);
  for (const c of lakes) for (const i of c) lake[i] = fill[i] - h[i];
  for (let i = 0; i < N; i++) if (!sea[i] && !lake[i]) h[i] = fill[i];

  const acc = new Float32Array(N).fill(1), len = new Float32Array(N), fed = new Uint8Array(N), drawn = new Uint8Array(N), MIN = 170;
  for (let k = order.length - 1; k >= 0; k--) acc[down[order[k]]] += acc[order[k]];
  for (const i of order) { len[i] = len[down[i]] + 1; if (acc[i] > MIN) fed[down[i]] = 1; }
  const rivers = [];
  for (const s of order.filter(i => acc[i] > MIN && !fed[i]).sort((a, b) => len[b] - len[a])) {
    const p = [s]; let i = s;
    while (!sea[i] && !drawn[i]) { drawn[i] = 1; i = down[i]; p.push(i); }
    if (p.length > 9) rivers.push({ cells: p, flow: acc[p[p.length - 2]] });
  }
  return { sea, lake, lakes, rivers, acc, wet: drawn };
}

// The bottom as a boat sees it: the shallowest cell nearby
function keelDepth(h) {
  const k = new Float32Array(N).fill(999);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    let m = -1e9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) m = Math.max(m, h[(y + j) * W + x + i]);
    k[y * W + x] = m;
  }
  return k;
}
