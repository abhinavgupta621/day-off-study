/* Drawing and naming. Conventions borrowed from Admiralty charts: buff land, green ground that
   covers and dries, blue shallows, white deeps, magenta for anything added by people;
   upright lettering for things on land, italic for things in the water. */
(function (root) {
  'use strict';
  const { C, GW, GH, W, H, N, NEAT, NM, HW, contours, cellXY, cellAt, rngFrom, hash } = World;
  const S = 2;
  const COL = { deep: '#fbfdfc', ten: '#dcecf2', five: '#a9d2e6', wet: '#93c4c4', dry: '#b3cc9a', land: '#f1dc9f', line: '#22313c', contour: '#b98f4b', mag: '#b0206f', stream: '#4b93b8' };
  const SANS = '"Gill Sans","Gill Sans MT","Gill Sans Nova",Optima,Candara,"Segoe UI",sans-serif';
  const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif';

  /* ---------- names ---------- */
  const PRE = 'Skar Hal Orm Vens Tarra Muck Fenn Ull Corr Bray Stro Hesk Lin Wether Gars Ronn Pell Inch Sull Mor Quen Dunn'.split(' ');
  const SUF = 'ay say holm a ey sker more aig ness inay'.split(' ');
  const WHO = "Widow’s,Cooper’s,Nan’s,Parson’s,Tinker’s,Hob’s,Maud’s,Pilot’s,Fiddler’s,Aunt’s,Miller’s,Orphan’s,Nobody’s,Brother’s".split(',');
  const HOW = 'Cold,Long,Black,Grey,Hollow,Crooked,Late,Honest,Quiet,Thin,Lost,White,Second,Idle,Patient,Lesser'.split(',');
  const KIND = {
    head: ['Point', 'Head', 'Ness', 'Nose', 'Elbow', 'End'], bay: ['Bay', 'Wick', 'Haven', 'Hope', 'Cove'],
    hill: ['Fell', 'Law', 'Top', 'Beacon', 'Seat'], rock: ['Skerry', 'Stack', 'Holm', 'Rock'],
    bank: ['Bank', 'Ledge', 'Ground', 'Table'], town: ['Staithe', 'Quay', 'Landing', 'Harbour'], cause: ['Strand', 'Wade', 'Strood']
  };
  const SHIPS = 'Patience,Good Intent,Marguerite,Second Thoughts,Perseverance,Amity,Halcyon,Constance'.split(',');
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function islandName(r) { let p = pick(r, PRE), s = pick(r, SUF); if (/a$/.test(p) && /^[aei]/.test(s)) s = 's' + s; return p + s; }
  function namer(r) {
    const pool = WHO.concat(HOW); const used = {};
    return kind => {
      const first = pool.splice(Math.floor(r() * pool.length), 1)[0] || 'Far';
      let k = pick(r, KIND[kind]); for (let i = 0; i < 6 && used[k]; i++) k = pick(r, KIND[kind]); used[k] = 1;
      return first + ' ' + k;
    };
  }

  /* ---------- small drawing helpers ---------- */
  const canvas = () => { const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const g = c.getContext('2d'); g.scale(S, S); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
  function pathOf(loops) { const p = new Path2D(); for (const l of loops) { l.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); } return p; }
  function text(g, s, x, y, o) {
    g.font = o.font; g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
    if (o.halo) { g.strokeStyle = o.halo; g.lineWidth = o.hw || 4; g.strokeText(s, x, y); }
    g.fillStyle = o.fill || COL.line; g.fillText(s, x, y);
  }

  function build(w) {
    const r = rngFrom(hash(w.name.trim().toLowerCase() + '~names')), nm = namer(r), h = w.h;
    const info = { heads: [], bays: [], rocks: [], banks: [] };
    info.islet = islandName(r); if (info.islet.toLowerCase() === w.name.trim().toLowerCase()) info.islet = 'Little ' + info.islet;
    info.town = nm('town'); info.cause = nm('cause'); info.hill = nm('hill');
    info.lat0 = 56 + Math.floor(r() * 4) + r() * .8; info.lon0 = 7 + r() * 5;
    info.light = { n: 1 + Math.floor(r() * 4), s: 10 + 5 * Math.floor(r() * 4), m: Math.round(h[w.lightCell] + 14 + r() * 12), nm: 12 + Math.floor(r() * 9) };

    const [seaC, g] = canvas(), [landC, l] = canvas(), [topC, t] = canvas();

    /* sea floor */
    g.fillStyle = COL.deep; g.fillRect(0, 0, W, H);
    for (const [lev, col] of [[-10, COL.ten], [-5, COL.five]]) { const p = pathOf(contours(h, lev)); g.fillStyle = col; g.fill(p, 'evenodd'); g.strokeStyle = 'rgba(52,106,134,.65)'; g.lineWidth = .8; g.stroke(p); }
    g.strokeStyle = 'rgba(52,106,134,.45)'; g.lineWidth = .8;
    for (const lev of [-20, -30, -50]) g.stroke(pathOf(contours(h, lev)));

    /* land */
    const shore = pathOf(contours(h, HW));
    l.fillStyle = COL.land; l.fill(shore, 'evenodd');
    l.strokeStyle = COL.contour;
    for (let v = 25; v < h[w.top]; v += 25) { l.lineWidth = v % 100 === 0 ? 1.3 : .65; l.globalAlpha = v % 100 === 0 ? .9 : .7; l.stroke(pathOf(contours(h, v))); }
    l.globalAlpha = 1; l.strokeStyle = COL.stream;
    for (const s of w.streams) for (let i = 1; i < s.pts.length; i++) {
      l.lineWidth = .7 + 1.5 * (i / s.pts.length) * Math.min(1, s.acc / 900);
      l.beginPath(); l.moveTo(...s.pts[i - 1]); l.lineTo(...s.pts[i]); l.stroke();
    }
    l.strokeStyle = COL.line; l.lineWidth = 1.7; l.stroke(shore);

    /* the village */
    const [vx, vy] = cellXY(w.villCell), taken = [];
    for (let i = 0, made = 0; i < 160 && made < 13; i++) {
      const a = r() * 6.28, d = 7 + r() * 34, x = vx + Math.cos(a) * d, y = vy + Math.sin(a) * d;
      if (h[cellAt(x, y)] < 9 || h[cellAt(x + 7, y)] < 7.5 || h[cellAt(x - 7, y)] < 7.5 || taken.some(q => Math.hypot(q[0] - x, q[1] - y) < 10)) continue;
      if (w.road.some(q => Math.hypot(q[0] - x, q[1] - y) < 6)) continue;
      taken.push([x, y]); made++;
      l.save(); l.translate(x, y); l.rotate(Math.atan2(w.vill.oy, w.vill.ox) + (r() - .5) * .4); l.fillStyle = COL.line; l.fillRect(-2.6, -3.8, 5.2, 7.6); l.restore();
    }

    /* ---------- lettering, most important first ---------- */
    const occ = [];
    const hits = (b, pad) => occ.some(o => b[0] - pad < o[2] && b[2] + pad > o[0] && b[1] - pad < o[3] && b[3] + pad > o[1]);
    const inside = b => b[0] > NEAT + 5 && b[1] > NEAT + 5 && b[2] < W - NEAT - 5 && b[3] < H - NEAT - 5;
    const block = (x, y, a, b) => occ.push([x - a, y - (b || a), x + a, y + (b || a)]);
    taken.forEach(q => block(q[0], q[1], 5));

    const landShare = (b, lev) => { let n = 0, k = 0; for (let y = b[1]; y <= b[3]; y += 4) for (let x = b[0]; x <= b[2]; x += 6) { n++; if (h[cellAt(x, y)] > lev) k++; } return k / n; };

    // title goes in whichever corner has the emptiest sea
    const TW = 312, TH = 158, corners = [[NEAT + 14, NEAT + 14], [W - NEAT - 14 - TW, NEAT + 14], [NEAT + 14, H - NEAT - 14 - TH], [W - NEAT - 14 - TW, H - NEAT - 14 - TH]];
    const endA = cellXY(w.a), endB = cellXY(w.b), inBox = (p, b, m) => p[0] > b[0] - m && p[0] < b[2] + m && p[1] > b[1] - m && p[1] < b[3] + m;
    const tb = corners.map(c => { const b = [c[0], c[1], c[0] + TW, c[1] + TH]; return { b, q: landShare(b, -1) * 10 + landShare(b, -5) + (inBox(endA, b, 25) || inBox(endB, b, 25) ? 3 : 0) }; }).sort((a, b) => a.q - b.q)[0].b;
    occ.push(tb);

    // compass rose: the clearest circle of sea that is left
    const RR = 80; let rose = null;
    for (let y = NEAT + RR + 12; y < H - NEAT - RR - 12; y += 14) for (let x = NEAT + RR + 12; x < W - NEAT - RR - 12; x += 14) {
      if (hits([x - RR, y - RR, x + RR, y + RR], 8)) continue;
      let q = 0; for (let a = 0; a < 6.28; a += .39) { if (h[cellAt(x + Math.cos(a) * RR, y + Math.sin(a) * RR)] > -2) q += 5; if (h[cellAt(x + Math.cos(a) * RR * 1.3, y + Math.sin(a) * RR * 1.3)] > -4) q += 1; if (h[cellAt(x + Math.cos(a) * RR * .55, y + Math.sin(a) * RR * .55)] > -2) q += 5; }
      for (const e of [endA, endB]) q += Math.max(0, 150 - Math.hypot(x - e[0], y - e[1])) * .2;
      q += Math.hypot(x - 600, y - 450) * .001;
      if (!rose || q < rose.q) rose = { x, y, q };
    }
    if (rose && rose.q < 24) { drawRose(t, rose.x, rose.y, RR, info); block(rose.x, rose.y, RR * .8); block(rose.x, rose.y, RR + 4, RR * .45); block(rose.x, rose.y, RR * .45, RR + 4); }

    const track = []; // points along the two default passages, so lettering can keep off them
    for (const p of w.tracks) for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.ceil(L / 7); for (let k = 0; k < n; k++) track.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / n, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / n]); }
    function place(s, x, y, ox, oy, o) {
      t.font = o.font; const tw = t.measureText(s).width + 4, th = o.size * 1.05, base = Math.atan2(oy, ox); let best = null;
      for (const d of o.dists || [12, 20, 30, 42]) for (const da of [0, .5, -.5, 1, -1, 1.5, -1.5, 2.3, -2.3, 3.14]) {
        const a = base + da, cx = x + Math.cos(a) * (d + tw / 2), cy = y + Math.sin(a) * (d + th / 2), b = [cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2];
        if (!inside(b) || hits(b, 2)) continue;
        const share = landShare(b, o.sea ? 0 : HW); let q = (o.sea ? share : 1 - share) * 60 + d * .35 + Math.abs(da) * 4;
        for (const p of w.road) if (p[0] > b[0] - 3 && p[0] < b[2] + 3 && p[1] > b[1] - 3 && p[1] < b[3] + 3) q += 7;
        for (const p of track) if (p[0] > b[0] - 4 && p[0] < b[2] + 4 && p[1] > b[1] - 4 && p[1] < b[3] + 4) q += 11;
        if (!best || q < best.q) best = { q, cx, cy, b };
      }
      if (!best || best.q > (o.max || 90)) return false;
      occ.push(best.b); text(t, s, best.cx, best.cy, o); return true;
    }
    const up = (n, wt) => ({ font: `${wt || 500} ${n}px ${SANS}`, size: n }), it = n => ({ font: `italic 500 ${n}px ${SANS}`, size: n });
    const seaHalo = 'rgba(240,248,250,.85)', landHalo = 'rgba(241,220,159,.9)';

    // reserve room round the two default ends of the passage
    block(endA[0], endA[1], 17); block(endB[0], endB[1], 17);

    // the light
    const [lx, ly] = cellXY(w.lightCell);
    t.save(); t.translate(lx, ly); t.rotate(Math.atan2(w.light.oy, w.light.ox)); t.fillStyle = COL.mag; t.globalAlpha = .85;
    t.beginPath(); t.moveTo(4, 0); t.quadraticCurveTo(18, -8, 34, -3); t.quadraticCurveTo(38, 0, 34, 3); t.quadraticCurveTo(18, 8, 4, 0); t.fill(); t.restore();
    star(t, lx, ly, 7.5, COL.line); block(lx, ly, 9); block(lx + w.light.ox * 20, ly + w.light.oy * 20, 12, 8);
    const lc = `${info.light.n > 1 ? `Fl(${info.light.n})` : 'Fl'} ${info.light.s}s ${info.light.m}m ${info.light.nm}M`;
    place(lc, lx, ly, w.light.ox, w.light.oy, { ...up(14), sea: true, fill: COL.mag, halo: seaHalo, dists: [38, 46, 24, 16, 66, 84], max: 400 });

    // summits
    const summit = (c, s, big) => { const [x, y] = cellXY(c); t.fillStyle = COL.line; t.beginPath(); t.moveTo(x, y - 5); t.lineTo(x + 4.6, y + 3.4); t.lineTo(x - 4.6, y + 3.4); t.fill(); block(x, y, 6); place(s, x, y, .2, -1, { ...up(big), halo: landHalo, dists: [8, 14, 22], max: 200 }); };
    summit(w.top, `${info.hill} ${Math.round(h[w.top])}`, 16);
    place(info.town, vx, vy, -w.vill.ox, -w.vill.oy, { ...up(18, 700), halo: landHalo, dists: [24, 34, 46, 58], max: 200 });
    const [ix, iy] = cellXY(w.isleTop); place(info.islet.toUpperCase(), ix, iy, 0, -1, { ...up(17, 600), halo: landHalo, dists: [2, 10, 18, 28, 60, 80], max: 220 });

    // the causeway
    const sp = w.road[w.sillAt], pa = w.road[Math.max(0, w.sillAt - 6)], pb = w.road[Math.min(w.road.length - 1, w.sillAt + 6)];
    place(info.cause, sp[0], sp[1], pb[1] - pa[1], pa[0] - pb[0], { ...it(16), sea: true, halo: seaHalo, dists: [16, 24, 34, 48], max: 200 });

    w.bays.forEach(p => { const s = nm('bay'); info.bays.push({ name: s, p }); if (p === w.vill) info.harbour = s; place(s, p.x, p.y, p.ox, p.oy, { ...it(16), sea: true, halo: seaHalo, dists: [12, 20, 32, 46, 60], max: 75 }); });
    w.heads.forEach(p => { const s = nm('head'); info.heads.push({ name: s, p }); place(s, p.x, p.y, p.ox, p.oy, { ...up(15), sea: true, halo: seaHalo, dists: [10, 16, 26, 38], max: 75 }); });

    // rocks: an islet if it stands above high water, otherwise a warning
    for (const q of w.rocks) {
      let top = q.cell; const [qx, qy] = cellXY(q.cell);
      for (let y = qy - 40; y <= qy + 40; y += 4) for (let x = qx - 40; x <= qx + 40; x += 4) { const c = cellAt(x, y); if (h[c] > h[top]) top = c; }
      const [x, y] = cellXY(top), s = nm('rock'); info.rocks.push({ name: s, x, y, h: h[top] });
      if (h[top] < HW) { t.strokeStyle = COL.line; t.lineWidth = 1.4; t.beginPath(); t.moveTo(x - 5, y); t.lineTo(x + 5, y); t.moveTo(x, y - 5); t.lineTo(x, y + 5); t.stroke(); }
      block(x, y, 8); place(s, x, y, 0, 1, { ...(h[top] < HW ? it(14) : up(14)), sea: true, halo: seaHalo, dists: [12, 18, 28, 38], max: 100 });
    }
    // banks: high places on the sea floor, away from everything
    const cand = [];
    for (let j = 16; j < GH - 16; j += 2) for (let i = 16; i < GW - 16; i += 2) {
      const k = j * GW + i, v = h[k]; if (v > -1.05 || v < -11) continue; let ok = true;
      for (let a = 0; a < 6.28 && ok; a += .52) if (h[cellAt(i * C + Math.cos(a) * 34, j * C + Math.sin(a) * 34)] > v - 2.2) ok = false;
      if (ok) cand.push([v, i * C, j * C]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    for (const [v, x, y] of cand) if (info.banks.length < 2 && info.banks.every(b => Math.hypot(b.x - x, b.y - y) > 150)) {
      const s = nm('bank'); if (place(s, x, y, 0, 1, { ...it(15), sea: true, halo: seaHalo, dists: [11, 16, 24], max: 60 })) info.banks.push({ name: s, x, y, d: -v });
    }
    // one wreck, in deep water
    for (let i = 0; i < 400; i++) {
      const x = 80 + r() * (W - 160), y = 80 + r() * (H - 160), d = -h[cellAt(x, y)];
      if (d < 14 || hits([x - 16, y - 10, x + 16, y + 10], 6)) continue;
      t.strokeStyle = COL.line; t.lineWidth = 1.3; t.beginPath(); t.moveTo(x - 11, y); t.lineTo(x + 11, y);
      for (const [a, b] of [[-5, 4], [0, 6], [5, 4]]) { t.moveTo(x + a, y - b); t.lineTo(x + a, y + b); } t.stroke();
      block(x, y, 14, 9); info.wreck = { x, y, d, ship: pick(r, SHIPS), year: 1790 + Math.floor(r() * 130) };
      place('Wk', x, y, 1, 0, { ...it(13), sea: true, halo: seaHalo, dists: [13], max: 200 }); break;
    }

    // soundings fill whatever sea remains: close together inshore, sparse in the deeps
    w.road.forEach((p, i) => { if (i % 3 === 0) block(p[0], p[1], 5); });
    const spots = [];
    for (let i = 0; i < 9000; i++) {
      const x = 52 + r() * (W - 104), y = 52 + r() * (H - 104), v = h[cellAt(x, y)];
      if (v > 5 || (v > -.6 && v < .4)) continue;
      const gap = v > 0 ? 40 : 34 + Math.min(34, -v * 1.05);
      if (hits([x - 11, y - 8, x + 11, y + 8], 3) || spots.some(q => Math.hypot(q[0] - x, q[1] - y) < gap)) continue;
      spots.push([x, y]); sounding(t, x, y, v);
    }

    drawTitle(t, tb, w, info); drawBorder(t, info);
    return { info, seaC, landC, topC, shore };
  }

  function sounding(g, x, y, v) {
    const d = Math.abs(v), a = Math.floor(d), b = Math.floor((d - a) * 10), deci = d < 21 && b > 0;
    g.font = `400 14px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#3b4c58';
    const wa = g.measureText(a).width; g.fillText(a, x - wa / 2 - 2, y);
    if (deci) { g.font = `400 10px ${SANS}`; g.fillText(b, x + wa / 2 - 1.5, y + 5); }
    if (v > 0) { g.fillRect(x - wa / 2 - 2, y + 8, wa, 1); } // underlined figures dry at low water
  }
  function star(g, x, y, R, col) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? R * .42 : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  function drawRose(g, x, y, R, info) {
    g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = COL.mag; g.globalAlpha = .82; g.lineWidth = .9;
    for (const q of [R, R * .64]) { g.beginPath(); g.arc(0, 0, q, 0, 7); g.stroke(); }
    const ring = (q, off, step) => { for (let d = 0; d < 360; d += step) { const a = (d + off - 90) * Math.PI / 180, L = d % 30 === 0 ? 9 : d % 10 === 0 ? 6 : 3; g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a) * (q - L), Math.sin(a) * (q - L)); g.stroke(); } };
    info.varn = 3 + (info.lon0 % 4); ring(R, 0, 5); ring(R * .64, -info.varn, 10);
    g.font = `500 10px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 30) { g.save(); g.rotate(d * Math.PI / 180); g.fillText(String(d).padStart(3, '0'), 0, -R + 15); g.restore(); }
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(0, -R * .5); g.lineTo(5, -5); g.lineTo(0, 0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -R * .5); g.lineTo(-5, -5); g.lineTo(0, 0); g.closePath(); g.stroke(); g.restore(); }
    star(g, 0, -R - 7, 7, COL.mag); g.restore();
  }
  function drawTitle(g, b, w, info) {
    const cx = (b[0] + b[2]) / 2; let y = b[1] + 30, n = 42; const name = w.name.trim();
    do { g.font = `600 ${n}px ${SERIF}`; n -= 2; } while (g.measureText(name).width > b[2] - b[0] - 8 && n > 12);
    text(g, name, cx, y, { font: `600 ${n + 2}px ${SERIF}`, halo: 'rgba(251,253,252,.9)', hw: 6 });
    const line = (s, dy, f) => { y += dy; text(g, s, cx, y, { font: f, halo: 'rgba(251,253,252,.9)', hw: 4 }); };
    line(`with ${info.islet} and ${info.cause}`, 34, `italic 500 18px ${SERIF}`);
    line('Depths in metres below lowest tide. Underlined figures dry.', 24, `400 12px ${SANS}`);
    line('An imaginary place. Not to be used for navigation.', 16, `500 12px ${SANS}`);
    y += 22; const x0 = cx - NM; // two nautical miles
    g.lineWidth = 1; g.strokeStyle = COL.line;
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : COL.line; g.fillRect(x0 + i * NM / 2, y, NM / 2, 5); g.strokeRect(x0 + i * NM / 2, y, NM / 2, 5); }
    [['0', 0], ['1', 1], ['2 sea miles', 2]].forEach(([s, i]) => text(g, s, x0 + i * NM - (i === 2 ? 26 : 0), y + 15, { font: `400 12px ${SANS}`, halo: 'rgba(251,253,252,.9)' }));
  }
  function geo(info, x, y) { const lat = info.lat0 + (H / 2 - y) / NM / 60; return [lat, info.lon0 - (x - W / 2) / (NM * Math.cos(info.lat0 * Math.PI / 180)) / 60]; }
  function dm(v, pos, neg, dp) { const s = v < 0 ? neg : pos; v = Math.abs(v); let d = Math.floor(v), m = ((v - d) * 60).toFixed(dp); if (+m >= 60) { d++; m = (0).toFixed(dp); } return `${d}°${String(m).padStart(dp ? 3 + dp : 2, '0')}′${s}`; }
  function drawBorder(g, info) {
    g.fillStyle = '#fbfdfc'; g.fillRect(0, 0, W, NEAT); g.fillRect(0, H - NEAT, W, NEAT); g.fillRect(0, 0, NEAT, H); g.fillRect(W - NEAT, 0, NEAT, H);
    const c = Math.cos(info.lat0 * Math.PI / 180), a = NEAT - 7; g.save(); g.beginPath(); g.rect(a, a, W - 2 * a, H - 2 * a); g.rect(NEAT, NEAT, W - 2 * NEAT, H - 2 * NEAT); g.clip('evenodd'); g.fillStyle = COL.line;
    const latM = info.lat0 * 60, lonM = info.lon0 * 60, Y = m => H / 2 - (m - latM) * NM, X = m => W / 2 - (m - lonM) * NM * c;
    for (let m = Math.floor(latM) - 6; m < latM + 6; m++) for (const x of [a, W - NEAT]) g.fillRect(x, Y(m + .5), 7, NM / 2);
    for (let m = Math.floor(lonM) - 10; m < lonM + 10; m++) for (const y of [a, H - NEAT]) g.fillRect(X(m + .5), y, NM * c / 2, 7);
    g.restore();
    const f = { font: `400 13px ${SANS}` };
    for (let m = Math.ceil(latM - 3); m < latM + 3; m++) for (const x of [16, W - 16]) { g.save(); g.translate(x, Y(m)); g.rotate(-Math.PI / 2); text(g, dm(m / 60, 'N', 'S', 0), 0, 0, f); g.restore(); }
    for (let m = Math.ceil(lonM - 5.8); m < lonM + 5.8; m++) for (const y of [17, H - 16]) if (X(m) > 70 && X(m) < W - 70) text(g, dm(m / 60, 'W', 'E', 0), X(m), y, f);
    g.strokeStyle = COL.line; g.lineWidth = 1; g.strokeRect(a, a, W - 2 * a, H - 2 * a); g.lineWidth = 1.6; g.strokeRect(NEAT, NEAT, W - 2 * NEAT, H - 2 * NEAT); g.lineWidth = 1; g.strokeRect(4, 4, W - 8, H - 8);
  }

  /* One frame: everything static, plus the ground between the tides. */
  function paint(g, w, art, tide) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(art.seaC, 0, 0); g.scale(S, S); g.lineJoin = g.lineCap = 'round';
    art.zero = art.zero || pathOf(contours(w.h, 0));
    g.fillStyle = COL.wet; g.fill(art.zero, 'evenodd'); g.strokeStyle = 'rgba(52,106,134,.6)'; g.lineWidth = .8; g.stroke(art.zero);
    const edge = pathOf(contours(w.h, tide)); g.fillStyle = COL.dry; g.fill(edge, 'evenodd'); g.strokeStyle = 'rgba(34,49,60,.75)'; g.lineWidth = 1; g.stroke(edge);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(art.landC, 0, 0); g.scale(S, S);
    for (const under of [true, false]) { // the road, pale where the tide has it
      g.beginPath(); for (let i = 1; i < w.road.length; i++) if ((w.roadH[i] < tide && w.roadH[i] < HW) === under) { g.moveTo(...w.road[i - 1]); g.lineTo(...w.road[i]); }
      if (under) { g.setLineDash([]); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.2; } else { g.strokeStyle = '#7a4a2a'; g.lineWidth = 2; }
      g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(art.topC, 0, 0);
  }

  root.Chart = { S, COL, build, paint, geo, dm, islandName };
})(window);
