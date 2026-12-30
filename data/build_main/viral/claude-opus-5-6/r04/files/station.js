// Platforms and whoever happens to be standing on them.
const PY = 492;                         // platform height
function person(x, h, coat, o = {}) {
  const y = PY + 6, d = o.left ? -1 : 1, dark = '#17131b';
  g.save(); g.translate(x, y); g.scale(d * h / 100, h / 100);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); blob(0, 1, 24, 4); g.fill();
  rect(-9, -28, 7, 28, dark); rect(2, -28, 7, 28, dark);
  g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = coat;
  const arm = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(9, -70); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  if (o.wave) { const a = Math.sin(o.t * 5) * 7; arm(20, -84, 23 + a, -106); g.fillStyle = '#fdf6e4'; fillPoly('#fdf6e4', 20 + a, -108, 27 + a, -106, 32 + a * 2.1, -122, 20 + a * 2, -124); }
  else if (o.umbrella) arm(18, -62, 18, -76);
  else if (o.lantern) { const a = Math.sin(o.t * 2.6) * 13; arm(20, -58, 25 + a * .6, -44); g.lineWidth = 1.5; g.strokeStyle = '#caa565'; g.beginPath(); g.moveTo(25 + a * .6, -44); g.lineTo(25 + a, -32); g.stroke(); halo(25 + a, -26, 75, [255, 190, 90], .75); rect(20 + a, -33, 10, 14, '#ffe3a0'); }
  else if (o.broom) { const a = Math.sin(o.t * 2) * 9; arm(20, -58, 24, -48); g.lineWidth = 2.5; g.strokeStyle = '#a9824d'; g.beginPath(); g.moveTo(16, -78); g.lineTo(34 + a, -6); g.stroke(); fillPoly('#c39a57', 29 + a, -11, 39 + a, -11, 45 + a, 1, 26 + a, 1); }
  else arm(14, -52, 13, -38);
  fillPoly(coat, -10, -75, 10, -75, 17, -22, -17, -22);
  g.fillStyle = '#d2a286'; g.beginPath(); blob(0, -85, 8, 9.5); g.fill();
  if (o.long) { g.fillStyle = '#33221f'; g.beginPath(); blob(-4, -86, 8, 10); g.fill(); }
  g.fillStyle = dark; g.beginPath(); blob(0, -91, o.cap ? 10 : 14, 2.6); g.fill(); rect(-8, -101, 16, 10, dark);
  if (o.case) { rect(20, -24, 32, 23, '#8a5a34'); rect(26, -24, 3, 23, '#5c3920'); rect(43, -24, 3, 23, '#5c3920'); rect(31, -28, 10, 4, '#5c3920'); }
  if (o.umbrella) { rect(17, -122, 2.4, 60, '#1a1a22'); g.fillStyle = '#a63a32'; g.beginPath(); g.moveTo(-32, -112); g.quadraticCurveTo(18, -168, 68, -112); g.quadraticCurveTo(51, -120, 35, -112); g.quadraticCurveTo(18, -120, 1, -112); g.quadraticCurveTo(-15, -120, -32, -112); g.fill(); }
  g.restore();
}
function animal(x, fox, t) {
  const c = fox ? '#c2622d' : '#6b5038', y = PY + 6, turn = Math.sin(t * .5) > 0 ? 1 : -1;
  g.save(); g.translate(x, y); g.scale(1.15, 1.15); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); blob(0, 0, 24, 4); g.fill();
  g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = fox ? 10 : 5; g.beginPath(); g.moveTo(-14, -5); g.quadraticCurveTo(-30, -4, -33, fox ? -11 : -13 + Math.sin(t * 9) * 4); g.stroke();
  if (fox) { g.fillStyle = '#f2e6d4'; g.beginPath(); blob(-34, -12, 5, 5); g.fill(); }
  g.fillStyle = c; g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(-20, -24, 0, -40); g.lineTo(12, -36); g.quadraticCurveTo(13, -16, 11, 0); g.fill();
  if (fox) fillPoly('#f2e6d4', 5, -33, 12, -34, 12, -12);
  g.translate(6, -46); g.scale(turn, 1); g.fillStyle = c; g.beginPath(); blob(0, 0, 10, 8.5);
  if (fox) { poly(3, -6, 20, 4, 4, 7); poly(-8, -4, -7, -19, 0, -8); poly(1, -7, 5, -19, 8, -5); } else { blob(10, 3, 8, 4.6); }
  g.fill();
  if (!fox) { g.fillStyle = '#3f2d20'; g.beginPath(); blob(-6, 2, 4, 9); g.fill(); }
  g.fillStyle = '#17131b'; g.beginPath(); blob(fox ? 19 : 17, fox ? 4 : 1.5, 2, 1.8); blob(4, -2, 1.3, 1.3); g.fill(); g.restore();
}

function station(k, cx, t, L0, w, snowLand, sn) {
  if (cx < -1700 || cx > VW + 1700) return;
  const st = STATIONS[k], n = L0.night, shade = (h, a = .5) => css(mix(hex(h), mix(L0.land, [8, 8, 18], .3), a * n));
  const lampsOn = n > .1 ? 1 : 0, empty = st.name === 'Nought';
  // fence
  g.fillStyle = shade('#8b7a68', .75); g.beginPath();
  for (let x = Math.max(-1500, -cx - 30 - (-cx % 26)); x < 1500 && cx + x < VW + 30; x += 26) g.rect(cx + x, PY - 52, 9, 52);
  g.rect(cx - 1500, PY - 42, 3000, 5); g.rect(cx - 1500, PY - 18, 3000, 5); g.fill();

  if (!empty) {                         // station house
    const x = cx - 690, W = 470, H = 176, wall = ['#b3705a', '#a8906e', '#8f7f8c', '#6f8078', '#7a7480', '#000000', '#9a8878', '#a07560', '#c3b9a4', '#c98a6c'][k];
    rect(x, PY - H, W, H, shade(wall)); rect(x, PY - 34, W, 34, shade(wall, .85));
    fillPoly(shade('#4a3a42', .6), x - 20, PY - H, x + 52, PY - H - 74, x + W - 52, PY - H - 74, x + W + 20, PY - H);
    rect(x + 90, PY - H - 112, 30, 60, shade(wall, .7)); rect(x + W - 130, PY - H - 104, 30, 50, shade(wall, .7));
    if (sn > .1) { g.globalAlpha = sn; fillPoly(css(mix(snowLand, [255, 255, 255], .25)), x - 20, PY - H, x + 52, PY - H - 74, x + W - 52, PY - H - 74, x + W + 20, PY - H, x + W + 6, PY - H - 14, x - 6, PY - H - 14); g.globalAlpha = 1; }
    for (let i = 0; i < 5; i++) {
      const X = x + 34 + i * 88, door = i === 3, on = !(k === 4 && i !== 1) && hash(k * 9 + i, 12) < .8;
      const col = n > .1 && on ? '#ffc870' : shade('#3c4658', .5);
      if (on && n > .1) halo(X + 25, PY - 80, 95, AMBER, .28 * n);
      rect(X - 4, PY - (door ? 116 : 124), 58, door ? 116 : 80, shade('#efe3cc', .7)); rect(X, PY - (door ? 112 : 120), 50, door ? 112 : 72, door ? shade('#5e2f2a') : col);
      if (!door) { rect(X + 23, PY - 120, 4, 72, shade('#efe3cc', .7)); rect(X, PY - 88, 50, 4, shade('#efe3cc', .7)); } else rect(X + 9, PY - 100, 32, 34, col);
    }
    fillPoly(shade('#54362f', .6), x + W - 480, PY - 150, x + W + 26, PY - 150, x + W + 44, PY - 130, x + W - 498, PY - 130);
    g.fillStyle = shade('#d9c9a8', .65); g.beginPath(); for (let i = 0; i < 37; i++) poly(x - 26 + i * 14.6, PY - 130, x - 12 + i * 14.6, PY - 130, x - 19 + i * 14.6, PY - 119); g.fill();
    g.fillStyle = '#f5ecd6'; g.beginPath(); g.arc(x + W + 4, PY - 172, 19, 0, 6.3); g.fill(); g.strokeStyle = '#2b2030'; g.lineWidth = 3; g.stroke();
    const c = START_CLOCK + Math.min(t, END), hand = (a, l, wd) => { g.lineWidth = wd; g.beginPath(); g.moveTo(x + W + 4, PY - 172); g.lineTo(x + W + 4 + Math.sin(a) * l, PY - 172 - Math.cos(a) * l); g.stroke(); };
    hand(c / 60 * 6.2832, 14, 1.8); hand(c / 720 * 6.2832, 9, 2.8);
  }
  // platform
  const pl = mix(hex('#8d8580'), mix(L0.land, [30, 30, 46], .5), n * .72), snowy = mix(pl, snowLand, sn * .8);
  rect(cx - 1500, PY, 3000, 120, css(snowy)); rect(cx - 1500, PY + 34, 3000, 7, css(mix(snowy, [244, 232, 200], .5))); rect(cx - 1500, PY + 46, 3000, 90, css(mix(pl, [0, 0, 0], .5)));
  // lamps
  for (const X of [-1300, -900, -152, 480, 900, 1300]) {
    const x = cx + X; if (x < -260 || x > VW + 260) continue;
    rect(x - 3, PY - 196, 6, 198, shade('#22262c', .4)); rect(x - 7, PY - 16, 14, 18, shade('#22262c', .4));
    if (lampsOn) {
      halo(x, PY - 208, 200, AMBER, .55 * n + .1);
      g.save(); g.translate(x, PY + 14); g.scale(1, .16); halo(0, 0, 200, AMBER, .6 * n); g.restore();
    }
    fillPoly(lampsOn ? '#ffe2a3' : '#dfe4de', x - 10, PY - 218, x + 10, PY - 218, x + 6, PY - 196, x - 6, PY - 196); fillPoly('#22262c', x - 14, PY - 217, x, PY - 230, x + 14, PY - 217);
  }
  // name board
  g.font = '700 27px "Gill Sans","Gill Sans MT","Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const nm = st.name.toUpperCase(), bw = Math.min(g.measureText(nm).width, 236) + 38;
  rect(cx - bw / 2 + 14, PY - 130, 6, 132, shade('#22262c', .4)); rect(cx + bw / 2 - 20, PY - 130, 6, 132, shade('#22262c', .4));
  rect(cx - bw / 2, PY - 152, bw, 48, '#1f3354'); g.strokeStyle = '#f3e9d0'; g.lineWidth = 2; g.strokeRect(cx - bw / 2 + 4, PY - 148, bw - 8, 40);
  g.fillStyle = '#f7eed8'; g.fillText(nm, cx, PY - 127, 236);
  if (sn > .3) rect(cx - bw / 2 - 2, PY - 157, bw + 4, 6, css(mix(snowLand, [255, 255, 255], .4)));

  const fx = cx + Math.min(205, VW * .5 - 42), coat = shade(st.coat, .3);
  switch (k) {
    case 0: person(fx, 112, coat, { wave: 1, t, long: 1 }); person(fx + 68, 118, shade('#4a5668', .3), { case: 1 }); break;
    case 1: animal(fx, false, t); break;
    case 2: person(fx - 12, 110, coat, { case: 1, long: 1 }); break;
    case 3: person(fx - 14, 114, coat, { umbrella: 1 }); break;
    case 4: person(fx - 8, 118, coat, { lantern: 1, cap: 1, t }); break;
    case 5: { const c = '#a57a4a', y = PY + 8; rect(fx - 18, y - 74, 5, 74, c); rect(fx + 14, y - 38, 5, 38, c); rect(fx - 18, y - 40, 37, 6, '#c4965f'); rect(fx - 18, y - 74, 5, 40, '#c4965f'); rect(fx - 4, y - 36, 4, 28, '#7d5b36'); halo(fx, y - 40, 90, AMBER, .22); break; }
    case 6: person(fx - 12, 112, coat, { broom: 1, cap: 1, t }); break;
    case 7: animal(fx, true, t); break;
    case 8: { const j = Math.sin(t * 13) * (Math.sin(t * 1.7) > .5 ? 1.6 : 0); person(fx - 48, 114, coat, { cap: 1 }); rect(fx - 22 + j, PY - 28, 46, 32, '#9a7547'); for (let i = 0; i < 3; i++) rect(fx - 22 + j, PY - 20 + i * 10, 46, 2, '#5f4527'); person(fx + 48, 108, shade('#45606b', .3), { cap: 1, left: 1 }); break; }
    case 9: person(fx, 112, coat, { wave: 1, t, long: 1 }); break;
  }
}
