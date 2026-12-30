// Suien — Living Water Garden Simulation & Renderer

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerpColor(c1, c2, t) {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return [r, g, b];
}

function rgb(c, a = 1) {
  return a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const THEMES = {
  dawn: {
    waterTop: [27, 68, 72],
    waterBottom: [11, 33, 39],
    bedTint: [19, 49, 48],
    vignette: [8, 22, 26],
    causticAlpha: 0.09,
    causticColor: [215, 240, 230],
    sunBeamAlpha: 0.14,
    sunBeamColor: [255, 228, 195],
    skyReflect: [240, 200, 195],
    skyReflectAlpha: 0.09,
    rippleHighlight: [255, 232, 220],
    fireflyAlpha: 0.18,
    lanternGlow: 0.65,
    ambientDarkness: 0.10,
    shadowOffset: [16, 18],
  },
  noon: {
    waterTop: [25, 86, 82],
    waterBottom: [11, 44, 46],
    bedTint: [22, 62, 54],
    vignette: [6, 25, 27],
    causticAlpha: 0.15,
    causticColor: [220, 255, 244],
    sunBeamAlpha: 0.10,
    sunBeamColor: [255, 250, 225],
    skyReflect: [175, 235, 235],
    skyReflectAlpha: 0.08,
    rippleHighlight: [245, 255, 252],
    fireflyAlpha: 0,
    lanternGlow: 0.35,
    ambientDarkness: 0.0,
    shadowOffset: [10, 14],
  },
  dusk: {
    waterTop: [28, 46, 66],
    waterBottom: [12, 22, 36],
    bedTint: [20, 35, 48],
    vignette: [7, 11, 20],
    causticAlpha: 0.07,
    causticColor: [255, 190, 140],
    sunBeamAlpha: 0.12,
    sunBeamColor: [255, 155, 95],
    skyReflect: [255, 145, 95],
    skyReflectAlpha: 0.13,
    rippleHighlight: [255, 195, 150],
    fireflyAlpha: 0.65,
    lanternGlow: 0.95,
    ambientDarkness: 0.22,
    shadowOffset: [20, 14],
  },
  night: {
    waterTop: [8, 22, 32],
    waterBottom: [3, 10, 17],
    bedTint: [7, 18, 24],
    vignette: [2, 5, 10],
    causticAlpha: 0.04,
    causticColor: [150, 195, 230],
    sunBeamAlpha: 0.04,
    sunBeamColor: [170, 205, 245],
    skyReflect: [110, 155, 205],
    skyReflectAlpha: 0.07,
    rippleHighlight: [180, 215, 245],
    fireflyAlpha: 1.0,
    lanternGlow: 1.3,
    ambientDarkness: 0.44,
    shadowOffset: [12, 12],
  },
};

const KOI_PALETTES = [
  {
    name: 'kohaku',
    base: '#f6f3ec',
    belly: '#dfd8cc',
    fin: 'rgba(250, 247, 240, 0.72)',
    spots: ['#e24229', '#d6361f'],
    spotCount: [3, 5],
  },
  {
    name: 'sanke',
    base: '#f5f2ea',
    belly: '#dad3c7',
    fin: 'rgba(248, 245, 238, 0.72)',
    spots: ['#e04528', '#e04528', '#232629'],
    spotCount: [4, 6],
  },
  {
    name: 'showa',
    base: '#24272b',
    belly: '#17191c',
    fin: 'rgba(240, 236, 228, 0.65)',
    spots: ['#f2eee6', '#df4627', '#f2eee6'],
    spotCount: [4, 6],
  },
  {
    name: 'yamabuki',
    base: '#f0b840',
    belly: '#c98e20',
    fin: 'rgba(248, 210, 110, 0.72)',
    spots: ['#f7ce68', '#e29e24'],
    spotCount: [2, 3],
  },
  {
    name: 'tancho',
    base: '#faf8f4',
    belly: '#e2ded5',
    fin: 'rgba(252, 250, 245, 0.78)',
    spots: ['#d93025'],
    tancho: true,
    spotCount: [1, 1],
  },
  {
    name: 'asagi',
    base: '#84a4b8',
    belly: '#617f94',
    fin: 'rgba(232, 126, 84, 0.68)',
    spots: ['#e5764c', '#5b788c'],
    spotCount: [2, 4],
  },
  {
    name: 'ochiba',
    base: '#b8aa99',
    belly: '#8c7e6e',
    fin: 'rgba(218, 206, 190, 0.68)',
    spots: ['#c96f32', '#9e5020'],
    spotCount: [3, 4],
  },
];

class Koi {
  constructor(x, y, palette, scale = 1) {
    this.scale = scale;
    this.palette = palette;
    this.segCount = 11;
    this.segLen = 9.5 * scale;
    this.angle = Math.random() * Math.PI * 2;
    this.speed = 46 + Math.random() * 20;
    this.baseSpeed = this.speed;
    this.targetSpeed = this.speed;
    this.phase = Math.random() * Math.PI * 2;
    this.wanderAngle = this.angle;
    this.turnRate = 0;

    // Spine joints [0 = head, ... tail]
    this.joints = [];
    for (let i = 0; i < this.segCount; i++) {
      this.joints.push({
        x: x - Math.cos(this.angle) * i * this.segLen,
        y: y - Math.sin(this.angle) * i * this.segLen,
      });
    }

    // Width profile from snout to tail peduncle
    this.widths = [8.5, 13.5, 15.2, 14.6, 12.8, 10.6, 8.2, 6.0, 4.1, 2.7, 1.8].map(w => w * scale);

    // Generate organic spots anchored to spine segments
    this.spots = [];
    if (palette.tancho) {
      this.spots.push({
        seg: 0.75,
        lat: 0,
        rx: 5.8 * scale,
        ry: 5.5 * scale,
        rot: 0,
        color: palette.spots[0],
      });
    } else {
      const count = palette.spotCount[0] + Math.floor(Math.random() * (palette.spotCount[1] - palette.spotCount[0] + 1));
      for (let i = 0; i < count; i++) {
        const seg = 1.1 + Math.random() * 6.5;
        this.spots.push({
          seg,
          lat: (Math.random() - 0.5) * 9 * scale,
          rx: (6 + Math.random() * 9) * scale,
          ry: (5 + Math.random() * 7.5) * scale,
          rot: (Math.random() - 0.5) * 1.1,
          color: palette.spots[i % palette.spots.length],
        });
      }
    }
  }

  get head() {
    return this.joints[0];
  }

  update(dt, pond) {
    const head = this.head;
    const { width, height, foods, kois } = pond;

    // 1. Wander steering
    this.wanderAngle += (Math.random() - 0.5) * 1.9 * dt;
    let desiredAngle = this.wanderAngle;
    this.targetSpeed = this.baseSpeed;

    // 2. Seek nearest food pellet
    let nearestFood = null;
    let nearestDist = 300;
    for (let i = 0; i < foods.length; i++) {
      const f = foods[i];
      if (f.eaten) continue;
      const dx = f.x - head.x;
      const dy = f.y - head.y;
      const d = Math.hypot(dx, dy);
      if (d < nearestDist) {
        nearestDist = d;
        nearestFood = f;
      }
    }

    if (nearestFood) {
      desiredAngle = Math.atan2(nearestFood.y - head.y, nearestFood.x - head.x);
      this.wanderAngle = desiredAngle;
      this.targetSpeed = this.baseSpeed * (nearestDist < 90 ? 1.85 : 1.55);

      if (nearestDist < 18 * this.scale) {
        nearestFood.eaten = true;
        pond.addRipple(nearestFood.x, nearestFood.y, 28, 0.55);
        pond.spawnBubbles(nearestFood.x, nearestFood.y, 4);
        if (pond.audio) pond.audio.playWaterChime(nearestFood.x / width, 0.28);
      }
    }

    // 3. Soft boundary steering
    const margin = 95;
    let avoidX = 0;
    let avoidY = 0;
    if (head.x < margin) avoidX += (margin - head.x) / margin;
    if (head.x > width - margin) avoidX -= (head.x - (width - margin)) / margin;
    if (head.y < margin) avoidY += (margin - head.y) / margin;
    if (head.y > height - margin) avoidY -= (head.y - (height - margin)) / margin;

    if (avoidX !== 0 || avoidY !== 0) {
      const avoidAngle = Math.atan2(avoidY, avoidX);
      const strength = clamp(Math.hypot(avoidX, avoidY), 0, 1);
      desiredAngle = this.angle + angleDiff(this.angle, avoidAngle) * clamp(strength * 1.4, 0, 1);
      this.wanderAngle = desiredAngle;
    }

    // 4. Gentle separation from other koi
    for (let i = 0; i < kois.length; i++) {
      const other = kois[i];
      if (other === this) continue;
      const dx = head.x - other.head.x;
      const dy = head.y - other.head.y;
      const d = Math.hypot(dx, dy);
      const minSep = 68 * this.scale;
      if (d > 0.1 && d < minSep) {
        const pushAngle = Math.atan2(dy, dx);
        desiredAngle += angleDiff(desiredAngle, pushAngle) * ((minSep - d) / minSep) * 0.65;
      }
    }

    // Subtle tail-wake ripple
    this.wakeTimer = (this.wakeTimer || Math.random() * 0.6) - dt;
    if (this.wakeTimer <= 0) {
      this.wakeTimer = 0.48 + Math.random() * 0.35;
      const tail = this.joints[this.segCount - 1];
      pond.ripples.push({
        x: tail.x,
        y: tail.y,
        radius: 3,
        maxRadius: 34 * this.scale,
        speed: 26,
        strength: 0.24,
        alpha: 0.2,
      });
    }

    // Smooth angular velocity
    const diff = angleDiff(this.angle, desiredAngle);
    const maxTurn = (nearestFood ? 3.2 : 1.9) * dt;
    const stepTurn = clamp(diff, -maxTurn, maxTurn);
    this.angle += stepTurn;
    this.turnRate = lerp(this.turnRate, stepTurn / Math.max(dt, 0.001), 0.15);

    // Smooth speed
    this.speed = lerp(this.speed, this.targetSpeed, Math.min(1, dt * 2.5));
    this.phase += dt * (4.4 + this.speed * 0.065);

    // Advance head with subtle swimming yaw
    const sway = Math.sin(this.phase) * 0.055;
    head.x += Math.cos(this.angle + sway) * this.speed * dt;
    head.y += Math.sin(this.angle + sway) * this.speed * dt;

    // Update spine segments with follow-the-leader constraints + gentle tail wave
    for (let i = 1; i < this.segCount; i++) {
      const prev = this.joints[i - 1];
      const curr = this.joints[i];
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const baseAngle = Math.atan2(dy, dx);

      // Travelling wave along body
      const waveAmp = (i / this.segCount) * 0.065 * (0.7 + this.speed / 120);
      const wave = Math.sin(this.phase - i * 0.55) * waveAmp;

      const targetX = prev.x + Math.cos(baseAngle + wave) * this.segLen;
      const targetY = prev.y + Math.sin(baseAngle + wave) * this.segLen;
      curr.x = targetX;
      curr.y = targetY;
    }
  }

  getBodyGeometry() {
    const leftPts = [];
    const rightPts = [];
    const spineAngles = [];

    for (let i = 0; i < this.segCount; i++) {
      let ang;
      if (i === 0) {
        ang = Math.atan2(this.joints[0].y - this.joints[1].y, this.joints[0].x - this.joints[1].x);
      } else {
        ang = Math.atan2(this.joints[i - 1].y - this.joints[i].y, this.joints[i - 1].x - this.joints[i].x);
      }
      spineAngles.push(ang);
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const w = this.widths[i];
      leftPts.push({ x: this.joints[i].x + nx * w, y: this.joints[i].y + ny * w });
      rightPts.push({ x: this.joints[i].x - nx * w, y: this.joints[i].y - ny * w });
    }

    return { leftPts, rightPts, spineAngles };
  }

  traceBodyPath(ctx, leftPts, rightPts, offsetX = 0, offsetY = 0) {
    const head = this.joints[0];
    const tail = this.joints[this.segCount - 1];
    const headAng = Math.atan2(head.y - this.joints[1].y, head.x - this.joints[1].x);
    const snoutX = head.x + Math.cos(headAng) * 6.2 * this.scale + offsetX;
    const snoutY = head.y + Math.sin(headAng) * 6.2 * this.scale + offsetY;
    const nx = -Math.sin(headAng);
    const ny = Math.cos(headAng);
    const cheek = 4.8 * this.scale;

    ctx.beginPath();
    ctx.moveTo(snoutX, snoutY);
    ctx.quadraticCurveTo(snoutX + nx * cheek, snoutY + ny * cheek, leftPts[0].x + offsetX, leftPts[0].y + offsetY);

    // Smooth curve down left flank
    for (let i = 0; i < leftPts.length - 1; i++) {
      const xc = (leftPts[i].x + leftPts[i + 1].x) * 0.5 + offsetX;
      const yc = (leftPts[i].y + leftPts[i + 1].y) * 0.5 + offsetY;
      ctx.quadraticCurveTo(leftPts[i].x + offsetX, leftPts[i].y + offsetY, xc, yc);
    }
    const lastL = leftPts[leftPts.length - 1];
    ctx.lineTo(lastL.x + offsetX, lastL.y + offsetY);
    ctx.lineTo(tail.x + offsetX, tail.y + offsetY);

    const lastR = rightPts[rightPts.length - 1];
    ctx.lineTo(lastR.x + offsetX, lastR.y + offsetY);

    // Smooth curve back up right flank
    for (let i = rightPts.length - 1; i > 0; i--) {
      const xc = (rightPts[i].x + rightPts[i - 1].x) * 0.5 + offsetX;
      const yc = (rightPts[i].y + rightPts[i - 1].y) * 0.5 + offsetY;
      ctx.quadraticCurveTo(rightPts[i].x + offsetX, rightPts[i].y + offsetY, xc, yc);
    }
    ctx.quadraticCurveTo(snoutX - nx * cheek, snoutY - ny * cheek, snoutX, snoutY);
    ctx.closePath();
  }

  drawShadow(ctx, sx, sy) {
    const { leftPts, rightPts } = this.getBodyGeometry();
    ctx.save();
    ctx.fillStyle = 'rgba(2, 10, 12, 0.28)';
    this.traceBodyPath(ctx, leftPts, rightPts, sx, sy);
    ctx.fill();
    ctx.restore();
  }

  draw(ctx, darkness = 0) {
    const { leftPts, rightPts, spineAngles } = this.getBodyGeometry();
    const s = this.scale;

    ctx.save();

    // 1. Pectoral & Pelvic Fins (drawn underneath body)
    this.drawSideFin(ctx, 2, spineAngles[2], 1, 22 * s, 10 * s, 0.65);
    this.drawSideFin(ctx, 2, spineAngles[2], -1, 22 * s, 10 * s, 0.65);
    this.drawSideFin(ctx, 5, spineAngles[5], 1, 13 * s, 6.5 * s, 0.45);
    this.drawSideFin(ctx, 5, spineAngles[5], -1, 13 * s, 6.5 * s, 0.45);

    // 2. Flowing Caudal Tail Fin
    this.drawTailFin(ctx, spineAngles[this.segCount - 1]);

    // 3. Body Silhouette + Clipped Markings
    this.traceBodyPath(ctx, leftPts, rightPts, 0, 0);
    ctx.save();
    ctx.clip();

    // Base fill
    ctx.fillStyle = this.palette.base;
    ctx.fill();

    // Subtle side depth shading
    const mid = this.joints[3];
    const bodyGrad = ctx.createRadialGradient(mid.x, mid.y, 2 * s, mid.x, mid.y, 22 * s);
    bodyGrad.addColorStop(0, 'rgba(255,255,255,0.14)');
    bodyGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(mid.x - 140 * s, mid.y - 140 * s, 280 * s, 280 * s);

    // Body-mapped organic spots
    for (let i = 0; i < this.spots.length; i++) {
      const sp = this.spots[i];
      const idx = Math.floor(sp.seg);
      const frac = sp.seg - idx;
      const j0 = this.joints[idx];
      const j1 = this.joints[Math.min(idx + 1, this.segCount - 1)];
      const px = lerp(j0.x, j1.x, frac);
      const py = lerp(j0.y, j1.y, frac);
      const ang = spineAngles[idx];
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);

      ctx.save();
      ctx.translate(px + nx * sp.lat, py + ny * sp.lat);
      ctx.rotate(ang + sp.rot);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, sp.rx, sp.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle ambient water darkening at night
    if (darkness > 0.02) {
      ctx.fillStyle = `rgba(6, 18, 28, ${darkness * 0.45})`;
      ctx.fill();
    }

    // Glossy dorsal spine highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 4.5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.joints[0].x, this.joints[0].y);
    for (let i = 1; i < 6; i++) {
      ctx.lineTo(this.joints[i].x, this.joints[i].y);
    }
    ctx.stroke();

    ctx.restore(); // end clip

    // Soft outer contour
    this.traceBodyPath(ctx, leftPts, rightPts, 0, 0);
    ctx.strokeStyle = 'rgba(10, 22, 24, 0.26)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 4. Dorsal Fin Ridge
    ctx.save();
    ctx.strokeStyle = this.palette.fin;
    ctx.lineWidth = 2.6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.joints[3].x, this.joints[3].y);
    for (let i = 4; i <= 7; i++) {
      const sway = Math.sin(this.phase - i * 0.6) * 2.2 * s;
      const ang = spineAngles[i];
      ctx.lineTo(this.joints[i].x - Math.sin(ang) * sway, this.joints[i].y + Math.cos(ang) * sway);
    }
    ctx.stroke();
    ctx.restore();

    // 5. Eyes & Tiny Barbels
    const h = this.joints[0];
    const hAng = spineAngles[0];
    const nx = -Math.sin(hAng);
    const ny = Math.cos(hAng);
    const fx = Math.cos(hAng);
    const fy = Math.sin(hAng);

    // Delicate koi barbels
    ctx.strokeStyle = this.palette.fin;
    ctx.lineWidth = 1.1 * s;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const bx = h.x + fx * 5.2 * s + nx * side * 3.8 * s;
      const by = h.y + fy * 5.2 * s + ny * side * 3.8 * s;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(
        bx + fx * 3.2 * s + nx * side * 3.5 * s,
        by + fy * 3.2 * s + ny * side * 3.5 * s,
        bx + fx * 1.4 * s + nx * side * 6.2 * s,
        by + fy * 1.4 * s + ny * side * 6.2 * s
      );
      ctx.stroke();
    }

    for (const side of [-1, 1]) {
      const ex = h.x + fx * 1.8 * s + nx * side * 7.0 * s;
      const ey = h.y + fy * 1.8 * s + ny * side * 7.0 * s;
      ctx.fillStyle = '#101417';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.arc(ex + 0.6 * s, ey - 0.6 * s, 0.7 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawSideFin(ctx, jointIdx, ang, side, len, wid, alphaBase) {
    const j = this.joints[jointIdx];
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const bodyEdge = this.widths[jointIdx] * 0.72;
    const baseX = j.x + nx * side * bodyEdge;
    const baseY = j.y + ny * side * bodyEdge;

    const flutter = Math.sin(this.phase * 0.9 + (side > 0 ? 0 : 0.7)) * 0.24;
    const finAng = ang + side * (Math.PI * 0.58 + flutter);

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(finAng);
    ctx.fillStyle = this.palette.fin;
    ctx.globalAlpha = alphaBase;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.55, -side * wid * 0.9, len, -side * wid * 0.15);
    ctx.quadraticCurveTo(len * 0.65, side * wid * 0.55, 0, side * wid * 0.22);
    ctx.closePath();
    ctx.fill();

    // Subtle fin rays
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.78, -side * wid * 0.12);
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.65, side * wid * 0.16);
    ctx.stroke();

    ctx.restore();
  }

  drawTailFin(ctx, ang) {
    const tail = this.joints[this.segCount - 1];
    const s = this.scale;
    const wave = Math.sin(this.phase - this.segCount * 0.52) * 0.35;
    const tailAng = ang + Math.PI + wave;
    const len = 25 * s;
    const spread = 13.5 * s;

    ctx.save();
    ctx.translate(tail.x, tail.y);
    ctx.rotate(tailAng);
    ctx.fillStyle = this.palette.fin;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.55, -spread * 0.9, len, -spread);
    ctx.quadraticCurveTo(len * 0.65, 0, len, spread);
    ctx.quadraticCurveTo(len * 0.55, spread * 0.9, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Delicate tail fin rays
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.88, -spread * 0.65);
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.72, 0);
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.88, spread * 0.65);
    ctx.stroke();

    ctx.restore();
  }
}

class PondSimulation {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.timeName = 'noon';
    this.weather = 'calm';
    this.theme = this.cloneTheme(THEMES.noon);
    this.targetTheme = THEMES.noon;

    this.kois = [];
    this.ripples = [];
    this.foods = [];
    this.petals = [];
    this.lanterns = [];
    this.lilyPads = [];
    this.lotuses = [];
    this.bubbles = [];
    this.raindrops = [];
    this.fireflies = [];
    this.stones = [];

    this.clock = 0;
    this.rainSoundTimer = 0;

    this.bedCanvas = document.createElement('canvas');
    this.causticCanvas = this.createCausticTexture();

    this.resize();
    this.populate();
  }

  cloneTheme(t) {
    return {
      waterTop: [...t.waterTop],
      waterBottom: [...t.waterBottom],
      bedTint: [...t.bedTint],
      vignette: [...t.vignette],
      causticAlpha: t.causticAlpha,
      causticColor: [...t.causticColor],
      sunBeamAlpha: t.sunBeamAlpha,
      sunBeamColor: [...t.sunBeamColor],
      skyReflect: [...t.skyReflect],
      skyReflectAlpha: t.skyReflectAlpha,
      rippleHighlight: [...t.rippleHighlight],
      fireflyAlpha: t.fireflyAlpha,
      lanternGlow: t.lanternGlow,
      ambientDarkness: t.ambientDarkness,
      shadowOffset: [...t.shadowOffset],
    };
  }

  setTimeOfDay(name) {
    if (!THEMES[name]) return;
    this.timeName = name;
    this.targetTheme = THEMES[name];
  }

  setWeather(weather) {
    this.weather = weather;
    if (this.audio) this.audio.setWeather(weather);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.generateStones();
    this.renderPondBed();
  }

  createCausticTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    // Seed points for seamless tileable Voronoi cellular caustics
    const pts = [];
    for (let i = 0; i < 20; i++) {
      pts.push({ x: Math.random() * size, y: Math.random() * size });
    }

    const twoPiOverSize = (Math.PI * 2) / size;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Periodic domain warping so caustic filaments curve organically like water waves
        const wx =
          (x +
            Math.sin(y * twoPiOverSize * 2) * 14 +
            Math.cos((x + y) * twoPiOverSize * 3) * 6 +
            size * 2) %
          size;
        const wy =
          (y +
            Math.cos(x * twoPiOverSize * 2) * 14 +
            Math.sin((x - y) * twoPiOverSize * 3) * 6 +
            size * 2) %
          size;

        let d1 = 1e9;
        let d2 = 1e9;
        for (let i = 0; i < pts.length; i++) {
          let dx = Math.abs(wx - pts[i].x);
          let dy = Math.abs(wy - pts[i].y);
          if (dx > size * 0.5) dx = size - dx;
          if (dy > size * 0.5) dy = size - dy;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) {
            d2 = d;
          }
        }
        const edge = clamp(1 - (d2 - d1) / 16, 0, 1);
        const ridge = Math.pow(edge, 2.6);
        const idx = (y * size + x) * 4;
        data[idx] = 225;
        data[idx + 1] = 255;
        data[idx + 2] = 245;
        data[idx + 3] = Math.round(ridge * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
    return c;
  }

  generateStones() {
    this.stones = [];
    const count = Math.floor((this.width * this.height) / 16000);
    for (let i = 0; i < count; i++) {
      const r = 8 + Math.random() * 24;
      const hue = 155 + Math.random() * 45;
      const sat = 8 + Math.random() * 14;
      const lum = 18 + Math.random() * 18;
      this.stones.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        rx: r * (0.85 + Math.random() * 0.45),
        ry: r * (0.7 + Math.random() * 0.35),
        rot: Math.random() * Math.PI,
        color: `hsl(${hue}, ${sat}%, ${lum}%)`,
        highlight: `hsla(${hue}, ${sat}%, ${lum + 12}%, 0.35)`,
      });
    }
  }

  renderPondBed() {
    const w = this.width;
    const h = this.height;
    this.bedCanvas.width = Math.max(1, Math.floor(w));
    this.bedCanvas.height = Math.max(1, Math.floor(h));
    const ctx = this.bedCanvas.getContext('2d');

    // Deep organic gravel & moss base
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    grad.addColorStop(0, '#275952');
    grad.addColorStop(0.55, '#193e3c');
    grad.addColorStop(1, '#0b1e21');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soft mossy patches
    for (let i = 0; i < 18; i++) {
      const mx = Math.random() * w;
      const my = Math.random() * h;
      const mr = 60 + Math.random() * 160;
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      mg.addColorStop(0, 'rgba(38, 88, 62, 0.22)');
      mg.addColorStop(1, 'rgba(38, 88, 62, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // River pebbles
    for (let i = 0; i < this.stones.length; i++) {
      const st = this.stones[i];
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.rot);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.beginPath();
      ctx.ellipse(2, 3, st.rx * 1.04, st.ry * 1.04, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = st.highlight;
      ctx.beginPath();
      ctx.ellipse(-st.rx * 0.22, -st.ry * 0.22, st.rx * 0.52, st.ry * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  populate() {
    const w = this.width;
    const h = this.height;

    // 9 Koi across classic varieties
    const scales = [1.18, 1.04, 0.94, 1.12, 0.86, 0.98, 1.08, 0.82, 0.92];
    for (let i = 0; i < 9; i++) {
      const pal = KOI_PALETTES[i % KOI_PALETTES.length];
      const kx = w * (0.2 + Math.random() * 0.6);
      const ky = h * (0.2 + Math.random() * 0.6);
      this.kois.push(new Koi(kx, ky, pal, scales[i]));
    }

    // Lily pad clusters framing the pond corners
    const clusters = [
      { cx: w * 0.14, cy: h * 0.22, count: 5, lotus: true },
      { cx: w * 0.84, cy: h * 0.76, count: 5, lotus: true },
      { cx: w * 0.82, cy: h * 0.20, count: 3, lotus: false },
      { cx: w * 0.19, cy: h * 0.82, count: 4, lotus: true },
    ];

    clusters.forEach(cl => {
      for (let i = 0; i < cl.count; i++) {
        const ang = (i / cl.count) * Math.PI * 2 + Math.random() * 0.5;
        const dist = i === 0 ? 0 : 38 + Math.random() * 52;
        const px = cl.cx + Math.cos(ang) * dist;
        const py = cl.cy + Math.sin(ang) * dist;
        const r = 24 + Math.random() * 22;
        const pad = {
          x: px,
          y: py,
          baseX: px,
          baseY: py,
          vx: 0,
          vy: 0,
          r,
          notchAngle: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.03,
          hue: 128 + Math.random() * 20,
        };
        this.lilyPads.push(pad);

        if (cl.lotus && i === 0) {
          this.lotuses.push({
            pad,
            size: r * 0.62,
            pink: Math.random() > 0.3,
            rot: Math.random() * Math.PI * 2,
          });
        }
      }
    });

    // Scatter initial floating sakura petals
    for (let i = 0; i < 16; i++) {
      this.addPetal(Math.random() * w, Math.random() * h, true);
    }

    // Fireflies for dusk/night
    for (let i = 0; i < 26; i++) {
      this.fireflies.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        size: 1.8 + Math.random() * 1.8,
      });
    }
  }

  addRipple(x, y, maxRadius = 115, strength = 1.0) {
    this.ripples.push({
      x,
      y,
      radius: 4,
      maxRadius,
      speed: 52 + strength * 30,
      strength,
      alpha: 0.72 * strength,
    });

    // Gently push nearby petals, lanterns, and lily pads
    const pushForce = 28 * strength;
    const pushList = [...this.petals, ...this.lanterns, ...this.foods];
    for (let i = 0; i < pushList.length; i++) {
      const obj = pushList[i];
      const dx = obj.x - x;
      const dy = obj.y - y;
      const d = Math.hypot(dx, dy);
      if (d > 2 && d < maxRadius * 0.85) {
        const f = ((1 - d / (maxRadius * 0.85)) * pushForce) / Math.max(d, 18);
        obj.vx += dx * f;
        obj.vy += dy * f;
      }
    }
  }

  addFood(x, y) {
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const fx = x + (Math.random() - 0.5) * 26;
      const fy = y + (Math.random() - 0.5) * 26;
      this.foods.push({
        x: fx,
        y: fy,
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        r: 3 + Math.random() * 1.4,
        eaten: false,
      });
    }
    this.addRipple(x, y, 42, 0.5);
  }

  addPetal(x, y, silent = false) {
    this.petals.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 14,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.6,
      size: 5.5 + Math.random() * 4.5,
      tint: Math.random() > 0.35 ? '#f9cfd9' : '#fbe3ea',
      alpha: 0.92,
    });
    if (!silent) {
      this.addRipple(x, y, 36, 0.35);
    }
  }

  addLantern(x, y) {
    if (this.lanterns.length >= 16) {
      this.lanterns.shift();
    }
    this.lanterns.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8,
      rot: (Math.random() - 0.5) * 0.2,
      flickerPhase: Math.random() * Math.PI * 2,
      size: 16 + Math.random() * 3,
    });
    this.addRipple(x, y, 75, 0.75);
  }

  dropStone(x, y) {
    const r = 10 + Math.random() * 12;
    this.stones.push({
      x,
      y,
      rx: r * (0.9 + Math.random() * 0.3),
      ry: r * (0.75 + Math.random() * 0.25),
      rot: Math.random() * Math.PI,
      color: `hsl(${165 + Math.random() * 25}, 14%, ${24 + Math.random() * 12}%)`,
      highlight: 'rgba(220, 238, 232, 0.32)',
    });
    this.renderPondBed();
    this.addRipple(x, y, 165, 1.35);
    this.spawnBubbles(x, y, 8);
  }

  spawnBubbles(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      this.bubbles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        r: 1.5 + Math.random() * 2.8,
        vy: -(16 + Math.random() * 18),
        life: 0,
        maxLife: 0.7 + Math.random() * 0.7,
      });
    }
  }

  updateTheme(dt) {
    const rate = Math.min(1, dt * 1.8);
    const cur = this.theme;
    const tgt = this.targetTheme;

    cur.waterTop = lerpColor(cur.waterTop, tgt.waterTop, rate);
    cur.waterBottom = lerpColor(cur.waterBottom, tgt.waterBottom, rate);
    cur.bedTint = lerpColor(cur.bedTint, tgt.bedTint, rate);
    cur.vignette = lerpColor(cur.vignette, tgt.vignette, rate);
    cur.causticColor = lerpColor(cur.causticColor, tgt.causticColor, rate);
    cur.sunBeamColor = lerpColor(cur.sunBeamColor, tgt.sunBeamColor, rate);
    cur.skyReflect = lerpColor(cur.skyReflect, tgt.skyReflect, rate);
    cur.rippleHighlight = lerpColor(cur.rippleHighlight, tgt.rippleHighlight, rate);

    cur.causticAlpha = lerp(cur.causticAlpha, tgt.causticAlpha, rate);
    cur.sunBeamAlpha = lerp(cur.sunBeamAlpha, tgt.sunBeamAlpha, rate);
    cur.skyReflectAlpha = lerp(cur.skyReflectAlpha, tgt.skyReflectAlpha, rate);
    cur.fireflyAlpha = lerp(cur.fireflyAlpha, tgt.fireflyAlpha, rate);
    cur.lanternGlow = lerp(cur.lanternGlow, tgt.lanternGlow, rate);
    cur.ambientDarkness = lerp(cur.ambientDarkness, tgt.ambientDarkness, rate);
    cur.shadowOffset[0] = lerp(cur.shadowOffset[0], tgt.shadowOffset[0], rate);
    cur.shadowOffset[1] = lerp(cur.shadowOffset[1], tgt.shadowOffset[1], rate);
  }

  update(dt) {
    this.clock += dt;
    this.updateTheme(dt);

    // Update koi
    for (let i = 0; i < this.kois.length; i++) {
      this.kois[i].update(dt, this);
    }

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += r.speed * dt;
      r.speed = Math.max(22, r.speed - 14 * dt);
      const progress = r.radius / r.maxRadius;
      r.alpha = Math.max(0, (1 - progress) * 0.65 * r.strength);
      if (r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }

    // Update food
    for (let i = this.foods.length - 1; i >= 0; i--) {
      const f = this.foods[i];
      if (f.eaten) {
        this.foods.splice(i, 1);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= Math.pow(0.25, dt);
      f.vy *= Math.pow(0.25, dt);
    }

    // Update floating petals with gentle breeze drift
    const breezeX = Math.sin(this.clock * 0.25) * 4.5;
    const breezeY = Math.cos(this.clock * 0.19) * 3.0;
    for (let i = this.petals.length - 1; i >= 0; i--) {
      const p = this.petals[i];
      p.x += (p.vx + breezeX) * dt;
      p.y += (p.vy + breezeY) * dt;
      p.vx *= Math.pow(0.4, dt);
      p.vy *= Math.pow(0.4, dt);
      p.rot += p.vRot * dt;

      if (p.x < -30) p.x = this.width + 25;
      if (p.x > this.width + 30) p.x = -25;
      if (p.y < -30) p.y = this.height + 25;
      if (p.y > this.height + 30) p.y = -25;
    }
    while (this.petals.length > 75) {
      this.petals.shift();
    }

    // Update lanterns
    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      l.x += (l.vx + breezeX * 0.55) * dt;
      l.y += (l.vy + breezeY * 0.55) * dt;
      l.vx *= Math.pow(0.35, dt);
      l.vy *= Math.pow(0.35, dt);
      l.flickerPhase += dt * 7.5;

      // Keep lanterns softly inside view
      if (l.x < 40) l.vx += 15 * dt;
      if (l.x > this.width - 40) l.vx -= 15 * dt;
      if (l.y < 40) l.vy += 15 * dt;
      if (l.y > this.height - 40) l.vy -= 15 * dt;
    }

    // Update lily pads subtle bobbing
    for (let i = 0; i < this.lilyPads.length; i++) {
      const pad = this.lilyPads[i];
      pad.notchAngle += pad.rotSpeed * dt;
      pad.x = pad.baseX + Math.sin(this.clock * 0.65 + i) * 2.2;
      pad.y = pad.baseY + Math.cos(this.clock * 0.52 + i * 1.3) * 1.8;
    }

    // Update bubbles
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life += dt;
      b.y += b.vy * dt;
      b.x += Math.sin(this.clock * 8 + i) * 8 * dt;
      if (b.life >= b.maxLife) this.bubbles.splice(i, 1);
    }

    // Weather rain spawning
    if (this.weather !== 'calm') {
      const rate = this.weather === 'rain' ? 42 : 11;
      const expected = rate * dt;
      const spawnCount = Math.floor(expected) + (Math.random() < (expected % 1) ? 1 : 0);
      for (let i = 0; i < spawnCount; i++) {
        const tx = Math.random() * this.width;
        const ty = Math.random() * this.height;
        this.raindrops.push({
          x: tx - 45,
          y: ty - 140,
          tx,
          ty,
          speed: 620 + Math.random() * 240,
        });
      }

      this.rainSoundTimer -= dt;
      if (this.rainSoundTimer <= 0 && this.audio) {
        this.audio.playRaindrop(Math.random(), this.weather === 'drizzle');
        this.rainSoundTimer = this.weather === 'rain' ? 0.14 + Math.random() * 0.2 : 0.35 + Math.random() * 0.45;
      }
    }

    for (let i = this.raindrops.length - 1; i >= 0; i--) {
      const d = this.raindrops[i];
      const dx = d.tx - d.x;
      const dy = d.ty - d.y;
      const dist = Math.hypot(dx, dy);
      const step = d.speed * dt;
      if (dist <= step) {
        this.addRipple(d.tx, d.ty, this.weather === 'rain' ? 54 : 38, this.weather === 'rain' ? 0.42 : 0.28);
        this.raindrops.splice(i, 1);
      } else {
        d.x += (dx / dist) * step;
        d.y += (dy / dist) * step;
      }
    }

    // Update fireflies
    if (this.theme.fireflyAlpha > 0.02) {
      for (let i = 0; i < this.fireflies.length; i++) {
        const ff = this.fireflies[i];
        ff.phase += dt * 2.4;
        ff.vx += (Math.random() - 0.5) * 28 * dt;
        ff.vy += (Math.random() - 0.5) * 28 * dt;
        ff.vx = clamp(ff.vx, -24, 24);
        ff.vy = clamp(ff.vy, -24, 24);
        ff.x += ff.vx * dt;
        ff.y += ff.vy * dt;
        if (ff.x < 0) ff.x = this.width;
        if (ff.x > this.width) ff.x = 0;
        if (ff.y < 0) ff.y = this.height;
        if (ff.y > this.height) ff.y = 0;
      }
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const th = this.theme;

    // 1. Pond Bed
    ctx.drawImage(this.bedCanvas, 0, 0, w, h);

    // Tint pond bed according to time of day
    const waterGrad = ctx.createLinearGradient(0, 0, 0, h);
    waterGrad.addColorStop(0, rgb(th.waterTop, 0.48));
    waterGrad.addColorStop(1, rgb(th.waterBottom, 0.64));
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Animated Dual-Layer Caustics
    if (th.causticAlpha > 0.01) {
      this.drawCaustics(ctx, w, h, th);
    }

    // 3. Koi Shadows on Pond Bed
    const [sx, sy] = th.shadowOffset;
    for (let i = 0; i < this.kois.length; i++) {
      this.kois[i].drawShadow(ctx, sx, sy);
    }

    // 4. Koi Fish
    for (let i = 0; i < this.kois.length; i++) {
      this.kois[i].draw(ctx, th.ambientDarkness);
    }

    // 5. Underwater Bubbles
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      const alpha = (1 - b.life / b.maxLife) * 0.55;
      ctx.strokeStyle = `rgba(220, 248, 250, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Subtle Water Surface Sky Reflection
    const skyGrad = ctx.createRadialGradient(w * 0.65, h * 0.18, 20, w * 0.55, h * 0.35, Math.max(w, h) * 0.7);
    skyGrad.addColorStop(0, rgb(th.skyReflect, th.skyReflectAlpha));
    skyGrad.addColorStop(1, rgb(th.skyReflect, 0));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 7. Surface Ripples
    this.drawRipples(ctx, th);

    // 8. Koi Food Pellets
    for (let i = 0; i < this.foods.length; i++) {
      const f = this.foods[i];
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.arc(f.x + 2, f.y + 3, f.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d99b43';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8d288';
      ctx.beginPath();
      ctx.arc(f.x - f.r * 0.25, f.y - f.r * 0.25, f.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9. Lily Pads & Lotus Blossoms
    this.drawLilyPads(ctx, th);
    this.drawLotuses(ctx, th);

    // 10. Floating Sakura Petals
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(2, 3, p.size, p.size * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.tint;
      ctx.globalAlpha = th.ambientDarkness > 0.3 ? 0.72 : 0.94;
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.quadraticCurveTo(0, -p.size * 0.85, p.size, -p.size * 0.2);
      ctx.lineTo(p.size * 0.72, 0);
      ctx.lineTo(p.size, p.size * 0.2);
      ctx.quadraticCurveTo(0, p.size * 0.85, -p.size, 0);
      ctx.fill();
      ctx.restore();
    }

    // 11. Floating Paper Lanterns (Toro)
    this.drawLanterns(ctx, th);

    // 12. Falling Rain Streaks
    if (this.raindrops.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(215, 238, 245, 0.38)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < this.raindrops.length; i++) {
        const d = this.raindrops[i];
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4.5, d.y - 16);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 13. Sunbeams / Moonlight Shafts
    if (th.sunBeamAlpha > 0.01) {
      this.drawSunBeams(ctx, w, h, th);
    }

    // 14. Fireflies (Dusk & Night)
    if (th.fireflyAlpha > 0.02) {
      this.drawFireflies(ctx, th);
    }

    // 15. Soft Perimeter Vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, rgb(th.vignette, 0.52));
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  drawCaustics(ctx, w, h, th) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = th.causticAlpha;

    const tile = 256;
    const ox1 = (this.clock * 14) % tile;
    const oy1 = (this.clock * 9) % tile;
    const ox2 = (-this.clock * 11 + 120) % tile;
    const oy2 = (this.clock * 13 + 70) % tile;

    // Layer 1
    for (let x = -tile; x < w + tile; x += tile) {
      for (let y = -tile; y < h + tile; y += tile) {
        ctx.drawImage(this.causticCanvas, x + ox1, y + oy1);
      }
    }
    // Layer 2 (counter-drifting)
    ctx.globalAlpha = th.causticAlpha * 0.7;
    for (let x = -tile; x < w + tile; x += tile) {
      for (let y = -tile; y < h + tile; y += tile) {
        ctx.drawImage(this.causticCanvas, x + ox2, y + oy2);
      }
    }

    ctx.restore();
  }

  drawRipples(ctx, th) {
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      // Outer bright ring
      ctx.strokeStyle = rgb(th.rippleHighlight, r.alpha * 0.58);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Sunlit crest arc
      ctx.strokeStyle = rgb(th.rippleHighlight, r.alpha * 0.85);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();

      // Inner trailing ring
      if (r.radius > 14) {
        ctx.strokeStyle = rgb(th.rippleHighlight, r.alpha * 0.28);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius - 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawLilyPads(ctx, th) {
    const dark = th.ambientDarkness;
    for (let i = 0; i < this.lilyPads.length; i++) {
      const p = this.lilyPads[i];
      ctx.save();
      ctx.translate(p.x, p.y);

      // Soft shadow beneath pad
      ctx.fillStyle = 'rgba(2, 10, 12, 0.34)';
      ctx.beginPath();
      ctx.arc(5, 7, p.r * 1.02, p.notchAngle + 0.16, p.notchAngle + Math.PI * 2 - 0.16);
      ctx.lineTo(5, 7);
      ctx.closePath();
      ctx.fill();

      // Pad body
      const padGrad = ctx.createRadialGradient(-p.r * 0.25, -p.r * 0.25, p.r * 0.1, 0, 0, p.r);
      const lTop = Math.round(38 - dark * 16);
      const lEdge = Math.round(24 - dark * 11);
      padGrad.addColorStop(0, `hsl(${p.hue}, 42%, ${lTop}%)`);
      padGrad.addColorStop(0.85, `hsl(${p.hue}, 38%, ${lEdge}%)`);
      padGrad.addColorStop(1, `hsl(${p.hue - 10}, 44%, ${lEdge - 5}%)`);

      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, p.notchAngle + 0.16, p.notchAngle + Math.PI * 2 - 0.16);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle radial veins
      ctx.strokeStyle = `rgba(170, 215, 160, ${0.14 - dark * 0.08})`;
      ctx.lineWidth = 1;
      for (let v = 0; v < 7; v++) {
        const va = p.notchAngle + 0.45 + (v / 7) * (Math.PI * 2 - 0.9);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(va) * p.r * 0.82, Math.sin(va) * p.r * 0.82);
        ctx.stroke();
      }

      // Delicate rim sheen
      ctx.strokeStyle = `rgba(195, 235, 185, ${0.22 - dark * 0.12})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, p.r - 0.8, p.notchAngle + 0.18, p.notchAngle + Math.PI * 2 - 0.18);
      ctx.stroke();

      ctx.restore();
    }
  }

  drawLotuses(ctx, th) {
    const dark = th.ambientDarkness;
    for (let i = 0; i < this.lotuses.length; i++) {
      const lt = this.lotuses[i];
      const cx = lt.pad.x + 2;
      const cy = lt.pad.y - 2;
      const sz = lt.size;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(lt.rot + Math.sin(this.clock * 0.5 + i) * 0.04);

      // Soft shadow on pad
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.arc(2, 3, sz * 0.85, 0, Math.PI * 2);
      ctx.fill();

      const outerColor = lt.pink
        ? `rgba(244, 174, 196, ${0.95 - dark * 0.35})`
        : `rgba(246, 241, 232, ${0.95 - dark * 0.35})`;
      const innerColor = lt.pink
        ? `rgba(252, 214, 226, ${0.98 - dark * 0.32})`
        : `rgba(255, 252, 245, ${0.98 - dark * 0.32})`;

      // Outer 8 petals
      for (let p = 0; p < 8; p++) {
        ctx.save();
        ctx.rotate((p / 8) * Math.PI * 2);
        ctx.fillStyle = outerColor;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(sz * 0.45, -sz * 0.45, sz * 0.95, 0);
        ctx.quadraticCurveTo(sz * 0.45, sz * 0.45, 0, 0);
        ctx.fill();
        ctx.restore();
      }

      // Inner 6 petals
      for (let p = 0; p < 6; p++) {
        ctx.save();
        ctx.rotate((p / 6) * Math.PI * 2 + 0.25);
        ctx.fillStyle = innerColor;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(sz * 0.3, -sz * 0.3, sz * 0.62, 0);
        ctx.quadraticCurveTo(sz * 0.3, sz * 0.3, 0, 0);
        ctx.fill();
        ctx.restore();
      }

      // Golden stamen center
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawLanterns(ctx, th) {
    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      const flicker = 0.88 + Math.sin(l.flickerPhase) * 0.08 + Math.cos(l.flickerPhase * 2.3) * 0.04;
      const glowR = l.size * (3.6 + th.lanternGlow * 2.4) * flicker;

      ctx.save();
      ctx.translate(l.x, l.y);

      // Warm reflection on water below lantern
      const reflGrad = ctx.createRadialGradient(0, l.size * 0.9, 2, 0, l.size * 1.1, glowR);
      reflGrad.addColorStop(0, `rgba(255, 175, 72, ${0.38 * th.lanternGlow * flicker})`);
      reflGrad.addColorStop(0.45, `rgba(255, 130, 45, ${0.14 * th.lanternGlow * flicker})`);
      reflGrad.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = reflGrad;
      ctx.beginPath();
      ctx.arc(0, l.size * 0.8, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Wooden square float base
      ctx.rotate(l.rot);
      const b = l.size * 1.1;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(-b + 2, -b + 4, b * 2, b * 2);
      ctx.fillStyle = '#4e3322';
      ctx.fillRect(-b, -b, b * 2, b * 2);
      ctx.strokeStyle = '#6c4932';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-b, -b, b * 2, b * 2);

      // Translucent warm rice-paper cube
      const p = l.size * 0.72;
      const paperGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, p * 1.35);
      paperGrad.addColorStop(0, '#fff7d6');
      paperGrad.addColorStop(0.45, '#ffbe63');
      paperGrad.addColorStop(1, '#e87d2e');
      ctx.fillStyle = paperGrad;
      ctx.fillRect(-p, -p, p * 2, p * 2);

      // Wooden frame corners & delicate cedar lattice
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-p, -p, p * 2, p * 2);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-p, -p);
      ctx.lineTo(p, p);
      ctx.moveTo(p, -p);
      ctx.lineTo(-p, p);
      ctx.stroke();

      // Bright candle heart
      ctx.fillStyle = `rgba(255, 250, 220, ${0.92 * flicker})`;
      ctx.beginPath();
      ctx.arc(0, 0, p * 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawSunBeams(ctx, w, h, th) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const bx = w * (0.2 + i * 0.28) + Math.sin(this.clock * 0.15 + i) * 35;
      const grad = ctx.createLinearGradient(bx, 0, bx + 180, h);
      grad.addColorStop(0, rgb(th.sunBeamColor, th.sunBeamAlpha));
      grad.addColorStop(0.65, rgb(th.sunBeamColor, th.sunBeamAlpha * 0.35));
      grad.addColorStop(1, rgb(th.sunBeamColor, 0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - 60, 0);
      ctx.lineTo(bx + 120, 0);
      ctx.lineTo(bx + 340, h);
      ctx.lineTo(bx + 90, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawFireflies(ctx, th) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < this.fireflies.length; i++) {
      const ff = this.fireflies[i];
      const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(ff.phase), 2);
      const alpha = th.fireflyAlpha * pulse;
      if (alpha < 0.02) continue;

      const grad = ctx.createRadialGradient(ff.x, ff.y, 0, ff.x, ff.y, ff.size * 6.5);
      grad.addColorStop(0, `rgba(235, 255, 165, ${alpha})`);
      grad.addColorStop(0.35, `rgba(175, 235, 95, ${alpha * 0.45})`);
      grad.addColorStop(1, 'rgba(130, 210, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ff.x, ff.y, ff.size * 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

window.PondSimulation = PondSimulation;
