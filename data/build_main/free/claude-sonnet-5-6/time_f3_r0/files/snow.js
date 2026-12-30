// Reiter's snow crystal model on a hexagonal lattice, computed on 1/12 of the
// plane. A cell's orbit under the hexagon's symmetries is fixed by (m, k):
// m = distance from centre, k = smallest |cube coordinate|, 0 <= k <= m/2.
const R = 170;
const id = (m, k) => rowStart[m] + k;
const rowStart = [];
let N = 0;
for (let m = 0; m <= R; m++) { rowStart[m] = N; N += (m >> 1) + 1; }

function canon(q, r) {
  const a = Math.abs(q), b = Math.abs(r), c = Math.abs(q + r);
  const m = Math.max(a, b, c);
  return m > R ? -1 : id(m, Math.min(a, b, c));
}

const NB = new Int32Array(N * 6), dist = new Int16Array(N);
for (let m = 0; m <= R; m++) for (let k = 0; k <= m >> 1; k++) {
  const i = id(m, k), q = m - k, r = k;
  dist[i] = m;
  [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]].forEach(([dq, dr], n) => {
    const j = canon(q + dq, r + dr);
    NB[i * 6 + n] = j < 0 ? i : j;
  });
}

// Each character is a parcel of air: beta = how much vapour, gamma = how fast it sticks.
function airFor(ch) {
  const c = ch.codePointAt(0);
  if (ch === ' ') return { ch, beta: 0.32, gamma: 0.0001 };   // a pause: thin, dry air
  if ('.!?'.includes(ch)) return { ch, beta: 0.78, gamma: 0.002 }; // an ending: a broad plate
  const f = x => x - Math.floor(x);
  const x = f(c * 0.6180339887), y = f(c * 0.7548776662 + 0.31);
  return {
    ch,
    beta: 0.31 + 0.53 * Math.pow(x, 1.3),
    gamma: Math.pow(10, -4 + 2.3 * Math.pow(y, 1.2))
  };
}

class Crystal {
  constructor(text) {
    this.text = text;
    this.air = [...(text || ' ')].map(airFor);
    this.target = Math.floor(R * 0.9);
    this.s = new Float32Array(N).fill(this.air[0].beta);
    this.u = new Float32Array(N);
    this.rec = new Uint8Array(N);
    this.born = new Int16Array(N).fill(-1); // index of the character that froze it
    this.s[0] = 1; this.born[0] = 0;
    this.reach = 0; this.steps = 0; this.done = false;
  }
  letterAt(radius) {
    return Math.min(this.air.length - 1, Math.floor(radius / this.target * this.air.length));
  }
  step() {
    if (this.done) return;
    const { s, u, rec, born } = this;
    const li = this.letterAt(this.reach), { beta, gamma } = this.air[li];
    const inner = rowStart[R]; // outermost ring is the open sky
    if (li !== this.current) {
      // the flake falls into a new layer of air: the vapour around it changes at once
      if (this.current !== undefined) {
        const shift = beta - this.air[this.current].beta;
        for (let i = 0; i < N; i++) {
          let wet = s[i] >= 1;
          for (let n = i * 6, e = n + 6; !wet && n < e; n++) wet = s[NB[n]] >= 1;
          if (!wet) s[i] = Math.max(0, Math.min(0.97, s[i] + shift));
        }
      }
      this.current = li;
    }
    for (let i = 0; i < N; i++) {
      let w = s[i] >= 1;
      for (let n = i * 6, e = n + 6; !w && n < e; n++) w = s[NB[n]] >= 1;
      rec[i] = w;
      u[i] = w ? 0 : s[i];
    }
    for (let i = 0; i < inner; i++) {
      const n = i * 6;
      const avg = (u[NB[n]] + u[NB[n+1]] + u[NB[n+2]] + u[NB[n+3]] + u[NB[n+4]] + u[NB[n+5]]) / 6;
      let v = u[i] + 0.5 * (avg - u[i]);
      if (rec[i]) v += s[i] + gamma;
      else v += 0.0006 * (beta - v); // the wind slowly brings the new weather
      s[i] = v;
      if (v >= 1 && born[i] < 0) {
        born[i] = li;
        if (dist[i] > this.reach) this.reach = dist[i];
      }
    }
    for (let i = inner; i < N; i++) s[i] = beta;
    this.steps++;
    if (this.reach >= this.target || this.steps > 30000) this.done = true;
  }
}

// ---------- drawing ----------
const maps = new Map();
function pixelMap(size) {
  if (maps.has(size)) return maps.get(size);
  const map = new Int32Array(size * size);
  const unit = size / (2 * R * 0.94);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = (x + 0.5 - size / 2) / unit, py = (y + 0.5 - size / 2) / unit;
    // pointy axis vertical
    const r = px / (Math.sqrt(3) / 2), q = py - r / 2;
    let a = Math.round(q), b = Math.round(r), c = Math.round(-q - r);
    const da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c + q + r);
    if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c;
    map[y * size + x] = canon(a, b);
  }
  const out = { map, unit };
  maps.set(size, out);
  return out;
}

function draw(canvas, cr, highlight = -1) {
  const size = canvas.width, ctx = canvas.getContext('2d');
  const { map } = pixelMap(size);
  const h = new Float32Array(N), tone = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const s = cr.s[i];
    if (s >= 1) {
      let open = 0;
      for (let n = 0; n < 6; n++) if (cr.s[NB[i * 6 + n]] < 1) open++;
      const mass = 1 - Math.exp(-(s - 1) * 1.3);
      h[i] = 0.35 + mass * 0.65;
      tone[i] = 0.34 + 0.3 * mass + (open ? 0.34 : 0);
    } else tone[i] = 0;
  }
  const img = ctx.createImageData(size, size), d = img.data;
  const off = Math.max(1, Math.round(size / 450));
  for (let y = 0, p = 0; y < size; y++) for (let x = 0; x < size; x++, p++) {
    const i = map[p];
    if (i < 0 || !tone[i]) continue;
    const a = p - off * (size + 1), b = p + off * (size + 1);
    const ha = a >= 0 && map[a] >= 0 ? h[map[a]] : 0;
    const hb = b < size * size && map[b] >= 0 ? h[map[b]] : 0;
    let L = tone[i] + (hb - ha) * -0.55;
    L = Math.max(0.12, Math.min(1, L));
    let red = 70 + 185 * L, green = 120 + 135 * L, blue = 175 + 80 * L;
    if (highlight >= 0 && cr.born[i] === highlight) { red = 255; green = 180 + 60 * L; blue = 90 + 80 * L; }
    d[p*4] = red; d[p*4+1] = green; d[p*4+2] = blue;
    d[p*4+3] = 150 + 105 * L;
  }
  ctx.putImageData(img, 0, 0);
}

function describe(cr) {
  let ice = 0, all = 0;
  for (let i = 0; i < N; i++) {
    const m = dist[i];
    if (m > cr.reach || m === 0) continue;
    const k = i - rowStart[m], mult = (k === 0 || 2 * k === m) ? 6 : 12;
    all += mult; if (cr.s[i] >= 1) ice += mult;
  }
  const f = ice / all;
  const name = f > 0.72 ? 'Hexagonal plate' : f > 0.52 ? 'Sectored plate' :
    f > 0.36 ? 'Broad-branched star' : f > 0.22 ? 'Stellar dendrite' : 'Fernlike dendrite';
  return { name, fill: f };
}
