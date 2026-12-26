(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const menuEl = byId('menu');
  const mapOverlay = byId('map-overlay');

  /* ---------- 1. Top-bar Help Button ---------- */
  const helpBtn = document.createElement('div');
  helpBtn.className = 'topbar-btn';
  helpBtn.id = 'helpbtn';
  helpBtn.title = 'Controls & Guide (H / ?)';
  helpBtn.textContent = '?';
  document.body.appendChild(helpBtn);

  /* ---------- 2. Controls & Guide Overlay ---------- */
  const helpOverlay = document.createElement('div');
  helpOverlay.id = 'help-overlay';
  helpOverlay.setAttribute('role', 'dialog');
  helpOverlay.setAttribute('aria-modal', 'true');
  helpOverlay.setAttribute('aria-label', 'Emberfall Controls and Guide');
  helpOverlay.innerHTML = `
    <div class="help-card">
      <div class="help-header">
        <h2>Controls &amp; Guide</h2>
        <button type="button" class="help-close" id="help-close" aria-label="Close guide">&times;</button>
      </div>
      <div class="help-grid">
        <div class="help-section">
          <h3>Movement &amp; Combat</h3>
          <ul class="help-list">
            <li><span>Move</span><kbd>A / D or &larr; / &rarr;</kbd></li>
            <li><span>Jump / Double Jump</span><kbd>W / &uarr; / Space / Z</kbd></li>
            <li><span>Drop / Down</span><kbd>S / &darr;</kbd></li>
            <li><span>Slash</span><kbd>X / K</kbd></li>
            <li><span>Cinder Dash</span><kbd>Shift / C / J</kbd></li>
          </ul>
        </div>
        <div class="help-section">
          <h3>Shortcuts</h3>
          <ul class="help-list">
            <li><span>World Map</span><kbd>M</kbd></li>
            <li><span>Pause / Resume</span><kbd>P / Esc</kbd></li>
            <li><span>Cycle Resolution</span><kbd>R</kbd></li>
            <li><span>Mute Sound</span><kbd>U</kbd></li>
            <li><span>Fullscreen</span><kbd>F</kbd></li>
            <li><span>Scale Mode (menu)</span><kbd>S</kbd></li>
            <li><span>This Guide</span><kbd>H / ?</kbd></li>
          </ul>
        </div>
      </div>
      <div class="help-footer">
        <span>Session play time: <b id="session-time">00:00</b></span>
        <span>Press <b>H</b>, <b>?</b>, or <b>Esc</b> to close</span>
      </div>
    </div>
  `;
  document.body.appendChild(helpOverlay);

  const helpClose = byId('help-close');
  const sessionTimeEl = byId('session-time');

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  let activeSeconds = 0;
  function isActivelyPlaying() {
    if (!menuEl) return false;
    const menuHidden = menuEl.classList.contains('hide');
    const mapHidden = !mapOverlay || !mapOverlay.classList.contains('show');
    const helpHidden = !helpOverlay.classList.contains('show');
    return menuHidden && mapHidden && helpHidden && !document.hidden;
  }

  setInterval(() => {
    if (isActivelyPlaying()) activeSeconds += 1;
    if (sessionTimeEl) sessionTimeEl.textContent = formatTime(activeSeconds);
  }, 1000);

  function setHelpOpen(open) {
    helpOverlay.classList.toggle('show', open);
    if (open && sessionTimeEl) {
      sessionTimeEl.textContent = formatTime(activeSeconds);
    }
  }

  function toggleHelp() {
    setHelpOpen(!helpOverlay.classList.contains('show'));
  }

  helpBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    toggleHelp();
  });

  helpClose.addEventListener('click', () => setHelpOpen(false));
  helpOverlay.addEventListener('click', e => {
    if (e.target === helpOverlay) setHelpOpen(false);
  });

  // Capture phase lets Escape close the guide cleanly without toggling pause/menu underneath.
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyH' || e.key === '?') {
      e.preventDefault();
      e.stopPropagation();
      toggleHelp();
      return;
    }
    if (e.code === 'Escape' && helpOverlay.classList.contains('show')) {
      e.preventDefault();
      e.stopPropagation();
      setHelpOpen(false);
    }
  }, true);

  /* ---------- 3. Ambient Ember Particles on Menu Screen ---------- */
  const emberCanvas = document.createElement('canvas');
  emberCanvas.id = 'menu-embers';
  document.body.insertBefore(emberCanvas, menuEl ? menuEl.nextSibling : null);
  const ctx = emberCanvas.getContext('2d');

  const embers = [];
  const EMBER_COUNT = 34;

  function resizeEmbers() {
    emberCanvas.width = window.innerWidth;
    emberCanvas.height = window.innerHeight;
  }

  function spawnEmber(randomY) {
    const w = emberCanvas.width || window.innerWidth;
    const h = emberCanvas.height || window.innerHeight;
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + 10 + Math.random() * 40,
      r: 1.2 + Math.random() * 2.2,
      vy: 18 + Math.random() * 34,
      vx: -10 + Math.random() * 20,
      phase: Math.random() * Math.PI * 2,
      life: 0.45 + Math.random() * 0.5,
      hue: Math.random() < 0.35 ? '#ffd9a8' : '#ff7a3d'
    };
  }

  resizeEmbers();
  for (let i = 0; i < EMBER_COUNT; i++) embers.push(spawnEmber(true));
  window.addEventListener('resize', resizeEmbers);

  let lastTs = performance.now();
  function drawEmbers(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    const show = Boolean(menuEl && !menuEl.classList.contains('hide'));
    emberCanvas.classList.toggle('active', show);

    if (show && ctx) {
      const w = emberCanvas.width;
      const h = emberCanvas.height;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < embers.length; i++) {
        const p = embers[i];
        p.phase += dt * 2.4;
        p.x += (p.vx + Math.sin(p.phase) * 14) * dt;
        p.y -= p.vy * dt;

        if (p.y < -12 || p.x < -12 || p.x > w + 12) {
          embers[i] = spawnEmber(false);
          continue;
        }

        const fade = Math.min(1, p.y / (h * 0.3));
        ctx.globalAlpha = p.life * fade;
        ctx.fillStyle = p.hue;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.r), Math.round(p.r));
      }
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(drawEmbers);
  }

  requestAnimationFrame(drawEmbers);
})();
