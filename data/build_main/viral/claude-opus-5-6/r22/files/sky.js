'use strict';
/* Shared drawing state. g is the scene context, scaled so the view is 600 units tall and WU wide. */
let g, WU = 1000, cv;
const F = {};                       // this frame: t, sky, x (legs travelled), now, lampMix ...
const glowCache = new Map();

/* A soft round light, cached by colour */
function glow(c, x, y, rx, ry, a) {
  if (a < .004) return;
  const q = c.map(v => v >> 3 << 3), key = q.join();
  let s = glowCache.get(key);
  if (!s) {
    if (glowCache.size > 300) glowCache.clear();
    s = document.createElement('canvas'); s.width = s.height = 64;
    const k = s.getContext('2d'), gr = k.createRadialGradient(32, 32, 0, 32, 32, 32);
    [[0, 1], [.2, .66], [.45, .26], [.7, .07], [1, 0]].forEach(p => gr.addColorStop(p[0], css(q, p[1])));
    k.fillStyle = gr; k.fillRect(0, 0, 64, 64);
    glowCache.set(key, s);
  }
  g.globalAlpha = Math.min(a, 1);
  g.drawImage(s, x - rx, y - ry, rx * 2, ry * 2);
  g.globalAlpha = 1;
}

let auroraStrip;
function drawAurora(a) {
  if (!auroraStrip) {
    auroraStrip = document.createElement('canvas'); auroraStrip.width = 1; auroraStrip.height = 128;
    const k = auroraStrip.getContext('2d'), gr = k.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(150,80,200,0)'); gr.addColorStop(.35, 'rgba(110,90,200,.35)');
    gr.addColorStop(.72, 'rgba(70,225,160,.8)'); gr.addColorStop(.93, 'rgba(150,255,200,.9)'); gr.addColorStop(1, 'rgba(120,255,190,0)');
    k.fillStyle = gr; k.fillRect(0, 0, 1, 128);
  }
  const t = F.now * .05;
  g.globalCompositeOperation = 'screen';
  for (let b = 0; b < 3; b++) for (let x = -10; x < WU + 10; x += 7) {
    const X = x * .0032 + b * 7;
    const fold = noise(X * 9 + t * 2.2 + b, 900 + b), env = smooth(clamp(noise(X * 1.3 - t * .5, 910 + b) * 2 - .55));
    const y = 215 - b * 34 + 85 * (noise(X + t * .7, 920 + b) - .5) + 16 * fold, h = 110 + 110 * noise(X * 3 - t, 930 + b);
    g.globalAlpha = a * env * (.12 + .5 * fold * fold);
    g.drawImage(auroraStrip, x, y - h, 7.6, h);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

function drawSky() {
  const S = F.sky, gr = g.createLinearGradient(0, 0, 0, HY + 10), cloud = par(REG.cloud, train.cam, .3);
  gr.addColorStop(0, css(S.top)); gr.addColorStop(.55, css(S.mid)); gr.addColorStop(1, css(S.hor));
  g.fillStyle = gr; g.fillRect(0, 0, WU, HY + 12);

  const sa = Math.pow(S.dark, 2.2) * (1 - cloud * .85);
  if (sa > .02) {
    for (let i = 0; i < 330; i++) {
      const x = ((hash(i, 50) * 2000 - train.cam * .0007) % 2000 + 2000) % 2000;
      if (x > WU) continue;
      const y = Math.pow(hash(i, 51), 1.25) * HY, b = hash(i, 52);
      const tw = .72 + .28 * Math.sin(F.now * (1 + b * 3) + i);
      g.fillStyle = b > .85 ? '#ffe2c0' : b < .2 ? '#c4d8ff' : '#f4f6ff';
      g.globalAlpha = sa * tw * (.25 + .75 * b * b) * (1 - Math.pow(y / HY, 4));
      const r = b > .96 ? 2 : b > .7 ? 1.35 : .95;
      g.fillRect(x, y, r, r);
    }
    g.globalAlpha = 1;
  }

  /* Moon crosses from left to right between nine and five */
  const m = (F.t - 20.7) / 8.6;
  if (m > 0 && m < 1) {
    const x = WU * lerp(.1, .92, m), y = 300 - 235 * Math.sin(Math.PI * m) + 0, a = (1 - cloud * .7) * clamp(S.dark * 1.6 - .2);
    const c = mix([255, 214, 160], [226, 234, 250], clamp(Math.sin(Math.PI * m) * 1.7));
    glow(c, x, y, 170, 170, .2 * a); glow(c, x, y, 52, 52, .4 * a);
    g.fillStyle = css(c, a); g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill();
    g.fillStyle = `rgba(120,135,165,${.28 * a})`;
    for (const [dx, dy, r] of [[-5, -4, 4.5], [4, 1, 3.5], [-2, 7, 3], [6, -7, 2]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
  }
  /* Sun, from ten to six */
  const su = (F.t - 29.72) / .5;
  if (su > -.6) {
    const x = WU * .66, y = HY + 14 - 62 * su;
    const a = clamp(su * 2 + 1.2);
    glow([255, 170, 90], x, Math.min(y, HY), 420, 190, .55 * a); glow([255, 220, 150], x, y, 90, 90, .9 * a);
    g.fillStyle = css([255, 244, 214], a); g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill();
  }

  if (F.aurora > .01) drawAurora(F.aurora);

  /* Clouds: bands of soft puffs, lit from the horizon */
  const cc = mix(mix(S.mid, S.hor, .55), [255, 255, 255], .05 * (1 - S.dark)), low = mix(S.top, S.gnd, .4);
  for (let i = 0; i < 16; i++) {
    const p = .003 + .006 * hash(i, 61), W = WU + 900;
    const x = ((hash(i, 60) * W * 3 - train.cam * p - F.now * 1.5) % W + W) % W - 450;
    const near = hash(i, 62), y = 60 + near * 225, w = 190 + 250 * hash(i, 63), on = clamp((cloud * 1.25 - hash(i, 64)) * 3);
    if (!on) continue;
    for (let j = 0; j < 6; j++) {
      const f = j / 5 - .5, r = w * (.28 + .22 * hash(i * 9 + j, 65)), h = (15 + 17 * hash(i * 9 + j, 66)) * (1.35 - near * .75);
      glow(low, x + f * w * 1.5, y + 5, r, h, .34 * on);
      glow(cc, x + f * w * 1.5 + 6, y + 9 - h * .25, r * .9, h * .55, .42 * on);
    }
  }
  if (F.rain > .01 || F.snow > .01) { g.fillStyle = css(mix(S.mid, S.gnd, .5), .5 * Math.max(F.rain, F.snow * .6)); g.fillRect(0, 0, WU, HY + 12); }
}
