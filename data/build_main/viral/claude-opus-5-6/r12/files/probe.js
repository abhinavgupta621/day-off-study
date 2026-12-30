if (t > 700) { J.notes.filter(n => n.keep).forEach(n => seen.set(n, clockAt(J, n.t))); ended = false; }
else {
  $('bLamp').click(); lampV = 0;
  const go = (type, x, y) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1 }));
  canvas.setPointerCapture = () => {};
  go('pointerdown', 500, 200);
  for (let a = 0; a <= 6.3; a += .1) go('pointermove', 400 + Math.cos(a) * 100, 200 + Math.sin(a) * 100);
  go('pointerup', 0, 0);
  for (const x of [365, 435]) { go('pointerdown', x, 160); go('pointermove', x + 2, 190); go('pointerup', 0, 0); }
  go('pointerdown', 350, 230); for (let i = 0; i <= 10; i++) go('pointermove', 350 + i * 10, 230 + Math.sin(i / 10 * 3.14) * 30); go('pointerup', 0, 0);
}
