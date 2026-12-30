/* base.js: numbers, noise, names, sun. Same name in, same rock out. */
const GW = 260, GH = 200, CELL = 50;      // 13 km x 10 km, 50 m cells
const TIDE = 1.5;                          // chart datum sits this far below the coastline
const N = GW * GH;
const N8 = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const N16 = N8.concat([[2,1],[1,2],[-1,2],[-2,1],[-2,-1],[-1,-2],[1,-2],[2,-1]]);

function makeRng(str) {
  let a = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    a = Math.imul(a ^ str.charCodeAt(i), 3432918353);
    a = (a << 13) | (a >>> 19);
  }
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function makeNoise(rng) {
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  const ang = p.map(() => rng() * Math.PI * 2), cs = ang.map(Math.cos), sn = ang.map(Math.sin);
  const g = (ix, iy, dx, dy) => { const k = p[(p[ix & 255] + iy) & 255]; return cs[k] * dx + sn[k] * dy; };
  const f = t => t * t * t * (t * (t * 6 - 15) + 10);
  const n = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), dx = x - ix, dy = y - iy, u = f(dx), v = f(dy);
    return 1.5 * lerp(lerp(g(ix, iy, dx, dy), g(ix + 1, iy, dx - 1, dy), u),
      lerp(g(ix, iy + 1, dx, dy - 1), g(ix + 1, iy + 1, dx - 1, dy - 1), u), v);
  };
  return (x, y, o) => {
    let s = 0, a = 1, t = 0;
    for (let i = 0; i < o; i++) { s += a * n(x, y); t += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; }
    return s / t;
  };
}

class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(k, v) {
    const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v);
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; }
    K[i] = k; V[i] = v;
  }
  pop() {
    const K = this.k, V = this.v, top = V[0], k = K.pop(), v = V.pop(), n = K.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1; if (c >= n) break;
        if (c + 1 < n && K[c + 1] < K[c]) c++;
        if (K[c] >= k) break;
        K[i] = K[c]; V[i] = V[c]; i = c;
      }
      K[i] = k; V[i] = v;
    }
    return top;
  }
}

const TONGUES = {
  norwegian: {
    lat: [61, 66],
    roots: ['Sand', 'Hval', 'Lamb', 'Svart', 'Hvit', 'Ørn', 'Sel', 'Rev', 'Stein', 'Korp', 'Geit', 'Torsk', 'Kald', 'Lang', 'Brei', 'Skarv', 'Grå', 'Kråk'],
    harbour: r => r + 'havn', village: (r, q) => r + (q < .5 ? 'bø' : 'vær'), head: r => r + 'neset', bay: r => r + 'vika',
    peak: (r, q) => r + (q < .5 ? 'fjellet' : 'tinden'), river: r => r + 'elva', lake: r => r + 'vatnet', islet: r => r + 'holmen'
  },
  portuguese: {
    lat: [32, 40],
    roots: ['da Areia', 'das Gaivotas', 'da Névoa', 'dos Ventos', 'do Sal', 'da Cinza', 'do Corvo', 'das Cabras', 'da Urze', 'dos Lobos', 'da Figueira', 'do Cedro', 'da Lua', 'das Pedras', 'do Moinho', 'da Garça', 'das Ondas', 'do Feto'],
    harbour: r => 'Porto ' + r, village: (r, q) => (q < .5 ? 'Vila ' : 'Fajã ') + r, head: r => 'Ponta ' + r, bay: r => 'Baía ' + r,
    peak: r => 'Pico ' + r, river: r => 'Ribeira ' + r, lake: r => 'Lagoa ' + r, islet: r => 'Ilhéu ' + r
  },
  cornish: {
    lat: [48, 51],
    roots: ['Garrow', 'Mellin', 'Voren', 'Dower', 'Kerris', 'Vean', 'Withen', 'Corran', 'Marrack', 'Lowen', 'Skerrow', 'Nance', 'Bray', 'Gwidden', 'Morva', 'Hallow', 'Carrick', 'Zennen'],
    harbour: r => 'Porth' + r.toLowerCase(), village: r => 'Tre' + r.toLowerCase(), head: r => 'Pen' + r.toLowerCase(), bay: r => r + ' Cove',
    peak: r => 'Carn ' + r, river: r => r + ' Stream', lake: r => r + ' Pool', islet: r => 'Enys ' + r
  },
  english: {
    lat: [50, 59],
    roots: ['Cutler', 'Widow', 'Lantern', 'Barrow', 'Gannet', 'Tallow', 'Candle', 'Hollis', 'Marrow', 'Sexton', 'Thrift', 'Pilot', 'Heron', 'Mercy', 'Kettle', 'Ashen', 'Quarrel', 'Saltern'],
    harbour: r => r + ' Harbour', village: (r, q) => q < .35 ? 'Nether ' + r : r + (q < .7 ? ' Cross' : ' Green'), head: (r, q) => r + (q < .6 ? ' Head' : ' Point'), bay: r => r + ' Bay',
    peak: (r, q) => r + (q < .5 ? ' Fell' : ' Hill'), river: r => r + ' Water', lake: r => r + ' Tarn', islet: r => r + ' Holm'
  }
};

/* The sun, always at the equinox, in local solar time. */
function sunAt(hour, lat) {
  const H = (hour - 12) * Math.PI / 12, p = lat * Math.PI / 180;
  const e = -Math.sin(H), n = -Math.sin(p) * Math.cos(H), up = Math.cos(p) * Math.cos(H);
  return { e, n, up, alt: Math.asin(up) * 180 / Math.PI };
}
/* Metres by which terrain hides the sun from cell x,y. Zero or less means sunlit. */
function blocked(isl, x, y, sun) {
  const flat = Math.hypot(sun.e, sun.n) || 1e-6, dx = sun.e / flat, dy = -sun.n / flat, rise = sun.up / flat * CELL;
  const h0 = Math.max(0, isl.h[y * GW + x]); let worst = -1e9;
  const max = Math.min(300, (isl.top - h0) / Math.max(rise, .5));
  for (let d = 1.5; d < max; d++) {
    const X = Math.round(x + dx * d), Y = Math.round(y + dy * d);
    if (X < 0 || Y < 0 || X >= GW || Y >= GH) break;
    const over = isl.h[Y * GW + X] - h0 - rise * d;
    if (over > worst) { worst = over; if (worst > 25) break; }
  }
  return worst;
}
