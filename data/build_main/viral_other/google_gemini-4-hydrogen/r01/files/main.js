(function () {
  const canvas = document.getElementById('scene');
  const audio = new SoundSanctuary();
  const sim = new GardenSimulation(canvas, audio);

  // UI elements
  const audioBtn = document.getElementById('audio-btn');
  const audioLabel = document.getElementById('audio-label');
  const zenBtn = document.getElementById('zen-btn');
  const zenRestore = document.getElementById('zen-restore');
  const toolBtns = Array.from(document.querySelectorAll('.tool-btn'));
  const moodSelect = document.getElementById('mood-select');
  const treeSelect = document.getElementById('tree-select');
  const scaleSelect = document.getElementById('scale-select');
  const rainSlider = document.getElementById('rain-slider');
  const windSlider = document.getElementById('wind-slider');
  const regrowBtn = document.getElementById('regrow-btn');
  const snapshotBtn = document.getElementById('snapshot-btn');

  let activeTool = 'rain';
  let isPointerDown = false;
  let lastX = 0;
  let lastY = 0;
  let pointerMoved = false;
  let zenMode = false;

  function setTool(tool) {
    activeTool = tool;
    toolBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
  }

  function updateAudioUI(isOn) {
    audioBtn.classList.toggle('active', isOn);
    audioLabel.textContent = isOn ? 'Sound On' : 'Awaken Sound';
  }

  async function toggleAudio() {
    const isOn = await audio.toggle();
    updateAudioUI(isOn);
  }

  function toggleZen() {
    zenMode = !zenMode;
    document.body.classList.toggle('zen-hidden', zenMode);
    zenRestore.classList.toggle('hidden', !zenMode);
  }

  audioBtn.addEventListener('click', toggleAudio);
  zenBtn.addEventListener('click', toggleZen);
  zenRestore.addEventListener('click', toggleZen);

  toolBtns.forEach(btn => {
    btn.addEventListener('click', () => setTool(btn.dataset.tool));
  });

  moodSelect.addEventListener('change', e => sim.setMood(e.target.value));
  treeSelect.addEventListener('change', e => sim.setSpecies(e.target.value));
  scaleSelect.addEventListener('change', e => audio.setScale(e.target.value));

  rainSlider.addEventListener('input', e => {
    sim.rainLevel = Number(e.target.value) / 100;
  });

  windSlider.addEventListener('input', e => {
    sim.windLevel = Number(e.target.value) / 100;
  });

  regrowBtn.addEventListener('click', () => sim.regrowTree());

  snapshotBtn.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `koen-garden-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  // Pointer interactions on canvas
  canvas.addEventListener('pointerdown', async e => {
    isPointerDown = true;
    pointerMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);

    // Clicking a chime or bamboo or canvas also gently awakens audio if first click
    sim.handleClick(e.clientX, e.clientY, activeTool);
  });

  canvas.addEventListener('pointermove', e => {
    const x = e.clientX;
    const y = e.clientY;
    const dx = x - lastX;
    const dy = y - lastY;

    if (isPointerDown) {
      if (Math.hypot(dx, dy) > 4) pointerMoved = true;

      if (activeTool === 'rain') {
        for (let i = 0; i < 4; i++) {
          sim.spawnRaindrop(x + (Math.random() - 0.5) * 38, y + (Math.random() - 0.5) * 18, dx * 2);
        }
      } else if (activeTool === 'wind') {
        sim.addWindGust(x, y, dx * 12, dy * 6);
      } else if (activeTool === 'lantern') {
        if (Math.random() < 0.35) {
          sim.addGlow(x, y, false);
        }
      } else if (activeTool === 'ripple') {
        if (Math.hypot(dx, dy) > 8) {
          sim.spawnRipple(x, Math.max(sim.waterY + 8, y), 44, Math.random() < 0.35);
        }
      }
    } else {
      // Gentle hover breeze interaction on chimes if moving quickly
      if (Math.hypot(dx, dy) > 14) {
        sim.addWindGust(x, y, dx * 4, dy * 2);
      }
    }

    lastX = x;
    lastY = y;
  });

  canvas.addEventListener('pointerup', e => {
    isPointerDown = false;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
    const key = e.key.toLowerCase();
    if (key === '1') setTool('rain');
    else if (key === '2') setTool('wind');
    else if (key === '3') setTool('chime');
    else if (key === '4') setTool('lantern');
    else if (key === '5') setTool('ripple');
    else if (key === 'm') toggleAudio();
    else if (key === 'h') toggleZen();
    else if (key === 'r') sim.regrowTree();
    else if (key === 's') snapshotBtn.click();
  });

  window.addEventListener('resize', () => {
    sim.resize(window.innerWidth, window.innerHeight);
  });

  // Main animation loop
  let lastTime = performance.now();
  function frame(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    sim.update(dt);
    sim.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
