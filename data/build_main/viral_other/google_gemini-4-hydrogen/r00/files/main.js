(() => {
  const canvas = document.getElementById('pond');
  const hud = document.getElementById('hud');
  const statusLabel = document.getElementById('status-label');
  const btnSound = document.getElementById('btn-sound');
  const btnHide = document.getElementById('btn-hide');
  const btnRestore = document.getElementById('btn-restore-hud');
  const soundMute1 = document.getElementById('sound-mute-1');
  const soundMute2 = document.getElementById('sound-mute-2');
  const soundWave1 = document.getElementById('sound-wave-1');
  const soundWave2 = document.getElementById('sound-wave-2');

  const audio = new window.PondAudio();
  const pond = new window.PondSimulation(canvas, audio);

  let activeTool = 'ripple';
  let isPointerDown = false;
  let lastDragTime = 0;
  let lastDragPos = { x: 0, y: 0 };

  const TIME_LABELS = {
    dawn: 'Dawn Mist',
    noon: 'Sunlit Afternoon',
    dusk: 'Golden Dusk',
    night: 'Lantern Night',
  };

  const WEATHER_LABELS = {
    calm: 'Calm',
    drizzle: 'Gentle Drizzle',
    rain: 'Evening Rain',
  };

  function updateStatusLabel() {
    statusLabel.textContent = `${TIME_LABELS[pond.timeName]} · ${WEATHER_LABELS[pond.weather]}`;
  }

  function setTool(tool) {
    activeTool = tool;
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
  }

  function setTime(timeName) {
    pond.setTimeOfDay(timeName);
    document.querySelectorAll('[data-time]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.time === timeName);
    });

    // If entering dusk or night with no lanterns yet, gently float two warm lanterns
    if ((timeName === 'dusk' || timeName === 'night') && pond.lanterns.length === 0) {
      pond.addLantern(pond.width * 0.34, pond.height * 0.42);
      pond.addLantern(pond.width * 0.66, pond.height * 0.56);
    }

    updateStatusLabel();
  }

  function setWeather(weather) {
    pond.setWeather(weather);
    document.querySelectorAll('[data-weather]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.weather === weather);
    });
    updateStatusLabel();
  }

  function toggleSound() {
    const enabled = audio.toggle();
    btnSound.classList.toggle('active', enabled);
    btnSound.setAttribute('aria-pressed', String(enabled));
    soundMute1.classList.toggle('hidden', enabled);
    soundMute2.classList.toggle('hidden', enabled);
    soundWave1.classList.toggle('hidden', !enabled);
    soundWave2.classList.toggle('hidden', !enabled);
  }

  function toggleHud(forceHide) {
    const hide = typeof forceHide === 'boolean' ? forceHide : !hud.classList.contains('hidden-ui');
    hud.classList.toggle('hidden-ui', hide);
    btnRestore.classList.toggle('hidden', !hide);
  }

  // Tool buttons
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => setTool(btn.dataset.tool));
  });

  // Time buttons
  document.querySelectorAll('[data-time]').forEach(btn => {
    btn.addEventListener('click', () => setTime(btn.dataset.time));
  });

  // Weather buttons
  document.querySelectorAll('[data-weather]').forEach(btn => {
    btn.addEventListener('click', () => setWeather(btn.dataset.weather));
  });

  btnSound.addEventListener('click', toggleSound);
  btnHide.addEventListener('click', () => toggleHud(true));
  btnRestore.addEventListener('click', () => toggleHud(false));

  // Keyboard shortcuts
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (k === '1') setTool('ripple');
    else if (k === '2') setTool('feed');
    else if (k === '3') setTool('blossom');
    else if (k === '4') setTool('lantern');
    else if (k === '5') setTool('pebble');
    else if (k === 'h') toggleHud();
    else if (k === 'm') toggleSound();
  });

  // Canvas interactions
  function applyToolAt(x, y, isDrag = false) {
    const normX = Math.max(0, Math.min(1, x / pond.width));

    if (activeTool === 'ripple') {
      pond.addRipple(x, y, isDrag ? 82 : 135, isDrag ? 0.65 : 1.05);
      audio.playWaterChime(normX, isDrag ? 0.35 : 0.72);
    } else if (activeTool === 'feed') {
      pond.addFood(x, y);
      audio.playWaterChime(normX, 0.35);
    } else if (activeTool === 'blossom') {
      const count = isDrag ? 1 : 4;
      for (let i = 0; i < count; i++) {
        pond.addPetal(x + (Math.random() - 0.5) * 34, y + (Math.random() - 0.5) * 34, i > 0);
      }
      audio.playSoftSparkle(normX);
    } else if (activeTool === 'lantern') {
      if (!isDrag) {
        pond.addLantern(x, y);
        audio.playSoftSparkle(normX);
      }
    } else if (activeTool === 'pebble') {
      if (!isDrag) {
        pond.dropStone(x, y);
        audio.playStonePlop(normX);
      }
    }
  }

  canvas.addEventListener('pointerdown', e => {
    isPointerDown = true;
    lastDragPos = { x: e.clientX, y: e.clientY };
    lastDragTime = performance.now();
    applyToolAt(e.clientX, e.clientY, false);
  });

  window.addEventListener('pointerup', () => {
    isPointerDown = false;
  });

  canvas.addEventListener('pointermove', e => {
    const now = performance.now();
    const dist = Math.hypot(e.clientX - lastDragPos.x, e.clientY - lastDragPos.y);

    if (isPointerDown) {
      if (dist > 22 && now - lastDragTime > 65) {
        applyToolAt(e.clientX, e.clientY, true);
        lastDragPos = { x: e.clientX, y: e.clientY };
        lastDragTime = now;
      }
    } else if (activeTool === 'ripple' && dist > 38 && now - lastDragTime > 110) {
      // Gentle surface wake on hover
      pond.addRipple(e.clientX, e.clientY, 54, 0.34);
      lastDragPos = { x: e.clientX, y: e.clientY };
      lastDragTime = now;
    }
  });

  window.addEventListener('resize', () => {
    pond.resize();
  });

  // Initial welcoming ripple
  setTimeout(() => {
    pond.addRipple(pond.width * 0.48, pond.height * 0.45, 130, 0.85);
  }, 250);

  // Main animation loop
  let prevTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
    prevTime = now;

    pond.update(dt);
    pond.draw();

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
