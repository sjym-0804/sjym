/* ==========================================================================
   深渊低语 · abyss 动态层
   SAN、竖瞳之眼、触手、乱码、画作眼球爆发与塞西希尔彩蛋。
   只在 html[data-theme="abyss"] 下运行。
   ========================================================================== */

(function () {
  'use strict';

  const ABYSS_KEY = 'unconventional-archive-abyss-v1';
  const EYE_SELECTOR = '.abyss-eye';
  const PAINTING_SELECTOR = '.soul-painting-card .painting-frame';
  const INK_SELECTOR = '.archive-card, .chrono-card, .document-card, .mission-card, .faction-card, .detail-section, .data-card';
  const CECILE_KEYS = ['海洋之女', '塞西希尔'];
  const MAX_EYES = 34;
  const MAX_GLITCH = 120;
  const MAX_INTERVIEWER = 90;

  const state = {
    mounted: false,
    reduced: false,
    san: 100,
    brightness: 1.18,
    effects: true,
    root: null,
    eyes: [],
    eyeTimer: 0,
    pointerRaf: 0,
    pointerX: window.innerWidth / 2,
    pointerY: window.innerHeight / 2,
    sanTimer: 0,
    dwellTimer: 0,
    cecileTimer: 0,
    paintingTimer: 0,
    paintingFrame: null,
    paintingEyes: [],
    paintingActive: false,
    swarmTimer: 0,
    swarmRoot: null,
    glitchTimer: 0,
    modal: null,
    breathTimer: 0,
    canvas: null,
    canvasCtx: null,
    particles: [],
    canvasRaf: 0,
    canvasVisible: true,
    settingsBound: false,
    settingsObserver: null,
    zalgoBound: new WeakSet(),
    zalgoTimers: new WeakMap(),
    bgEyes: [],
    glowTimer: 0,
    whisperTimer: 0,
    whisperIntroTimer: 0,
    crestClicks: 0,
    crestTimer: 0,
    rippleCount: 0,
    scrollVignette: null,
    scrollRaf: 0,
    docPanel: null,
    docEnvironment: null,
    docWater: null,
    docHauntTimer: 0,
    docHauntInterval: 0,
    docScrollTimer: 0,
    docClosing: false,
    docCloseSuppress: false,
    docPointerBound: false
  };

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function readState() {
    try {
      const raw = window.localStorage.getItem(ABYSS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        san: Number.isFinite(Number(parsed.san)) ? Math.max(0, Math.min(100, Number(parsed.san))) : 100,
        brightness: Number.isFinite(Number(parsed.brightness)) ? Math.max(0.55, Math.min(1.45, Number(parsed.brightness))) : 1.18,
        effects: parsed.effects !== false
      };
    } catch (_) {
      return { san: 100, brightness: 1.18, effects: true };
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(ABYSS_KEY, JSON.stringify({
        san: state.san,
        brightness: state.brightness,
        effects: state.effects
      }));
    } catch (_) {
      /* storage unavailable */
    }
  }

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  /* ------------------------------------------------------------------ */
  /* 详情三栏：缝合卷宗                                               */
  /* ------------------------------------------------------------------ */

  function decorateDossier() {
    const sheet = document.querySelector('.dossier-sheet');
    if (!sheet) return;
    let left = sheet.querySelector(':scope > .abyss-col-left');
    let center = sheet.querySelector(':scope > .abyss-col-center');
    let right = sheet.querySelector(':scope > .abyss-col-right');
    if (!left || !center || !right) {
      left = document.createElement('div');
      left.className = 'abyss-col-left';
      center = document.createElement('div');
      center.className = 'abyss-col-center';
      right = document.createElement('div');
      right.className = 'abyss-col-right';
      const anchor = sheet.querySelector(':scope > .sheet-head') || sheet.firstElementChild;
      if (anchor) {
        anchor.after(left);
        left.after(center);
        center.after(right);
      } else {
        sheet.append(left, center, right);
      }
    }
    const leftSelector = '.superior-signature, .meta-grid, .character-location, .hobby-line, .quote-block, .skills-chapter';
    const centerSelector = '.profile-layout, .detail-section:not(.relationship-section), .appearance-chapter, .past-chapter, .if-chapter';
    const rightSelector = '.painting-chapter, .game-chapter';
    Array.from(sheet.children).forEach((child) => {
      if (child === left || child === center || child === right || child.classList.contains('edit-corners')) return;
      if (child.matches(leftSelector)) left.appendChild(child);
      else if (child.matches(centerSelector)) center.appendChild(child);
      else if (child.matches(rightSelector)) right.appendChild(child);
    });
  }

  /* ------------------------------------------------------------------ */
  /* 眼睛：全部竖瞳                                                       */
  /* ------------------------------------------------------------------ */

  function createEye(options) {
    const opts = options || {};
    const eye = document.createElement('div');
    eye.className = `abyss-eye${opts.className ? ` ${opts.className}` : ''}`;
    eye.setAttribute('aria-hidden', 'true');
    if (opts.size) {
      eye.style.setProperty('--eye-w', `${opts.size}px`);
      eye.style.setProperty('--eye-h', `${Math.round(opts.size * 0.63)}px`);
    }
    if (opts.iris) eye.style.setProperty('--iris', opts.iris);
    eye.innerHTML = `
      <div class="abyss-eye-socket">
        <div class="abyss-eye-sclera">
          <div class="abyss-eye-iris">
            <span class="abyss-eye-pupil"></span>
            <span class="abyss-eye-highlight"></span>
          </div>
        </div>
        <div class="abyss-eye-lid abyss-eye-lid--top"></div>
        <div class="abyss-eye-lid abyss-eye-lid--bottom"></div>
      </div>`;
    if (opts.locked) eye.classList.add('is-locked');
    return eye;
  }

  function ensureEyeLayer() {
    const eyes = [];
    const positions = [
      { left: '7%', top: '22%' },
      { left: '91%', top: '18%' },
      { left: '12%', top: '78%' },
      { left: '88%', top: '76%' }
    ];
    positions.forEach((position, index) => {
      const holder = document.createElement('div');
      holder.className = 'abyss-bg-eye';
      holder.style.left = position.left;
      holder.style.top = position.top;
      const eye = createEye({ size: 88 + (index % 2) * 20, iris: index % 2 ? '#5b2020' : '#9d711d' });
      eye.classList.add('abyss-eye--bg');
      holder.appendChild(eye);
      document.body.appendChild(holder);
      eyes.push({ el: eye, holder, kind: 'bg' });
      state.bgEyes.push(holder);
    });
    state.eyes.push(...eyes);
  }

  function blinkEyes() {
    if (!state.mounted || state.reduced || !state.effects) return;
    const candidates = state.eyes.filter((item) => item.el && item.el.isConnected);
    if (!candidates.length) return;
    const count = Math.max(1, Math.min(3, Math.round(candidates.length * 0.35)));
    for (let index = 0; index < count; index += 1) {
      const item = pick(candidates);
      if (!item) continue;
      item.el.classList.add('is-blinking');
      window.setTimeout(() => item.el.classList.remove('is-blinking'), 190);
    }
    state.eyeTimer = window.setTimeout(blinkEyes, random(2800, 6800));
  }

  function updateEye(item) {
    if (!item.el || !item.el.isConnected) return;
    if (item.el.closest?.('.abyss-carousel-eye')?.classList.contains('is-locked')) return;
    const rect = item.el.getBoundingClientRect();
    if (!rect.width) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clamp((state.pointerX - cx) / Math.max(120, window.innerWidth * 0.55), -1, 1);
    const dy = clamp((state.pointerY - cy) / Math.max(100, window.innerHeight * 0.5), -1, 1);
    item.el.style.setProperty('--pupil-x', `${dx * 19}%`);
    item.el.style.setProperty('--pupil-y', `${dy * 13}%`);
    item.el.style.setProperty('--slit-w', `${4.2 + Math.abs(dx) * 2.4}px`);
    item.el.style.setProperty('--slit-h', `${27.5 - Math.abs(dy) * 4.5}px`);
  }

  function updateAllEyes() {
    state.eyes.forEach(updateEye);
    state.paintingEyes.forEach((eye) => {
      if (!state.paintingFrame) return;
      const rect = state.paintingFrame.getBoundingClientRect();
      const dx = clamp((state.pointerX - (rect.left + rect.width / 2)) / Math.max(80, rect.width * 0.5), -1, 1);
      const dy = clamp((state.pointerY - (rect.top + rect.height / 2)) / Math.max(80, rect.height * 0.5), -1, 1);
      if (!eye.isConnected) return;
      eye.style.setProperty('--pupil-x', `${dx * 22}%`);
      eye.style.setProperty('--pupil-y', `${dy * 15}%`);
      eye.style.setProperty('--slit-w', `${eye.classList.contains('is-locked') ? 2.1 : 4 + Math.abs(dx) * 3}px`);
      eye.style.setProperty('--slit-h', `${eye.classList.contains('is-locked') ? 34 : 26 - Math.abs(dy) * 5}px`);
    });
  }

  /* ------------------------------------------------------------------ */
  /* 背景：触手 / 血滴 / 浮游生物                                        */
  /* ------------------------------------------------------------------ */

  function createTentacleFrame() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'abyss-tentacle-frame');
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const paths = [
      'M -30 130 C 140 80, 180 210, 80 300 C -15 385, 55 470, 15 560',
      'M 1030 110 C 850 70, 810 210, 930 300 C 1010 365, 960 450, 1010 550',
      'M -30 860 C 120 900, 185 780, 105 700 C 40 640, 100 560, 45 505',
      'M 1030 880 C 870 930, 815 795, 900 710 C 960 650, 920 565, 980 510',
      'M 220 -20 C 210 120, 340 180, 300 270 C 270 340, 390 410, 360 490',
      'M 760 1020 C 730 900, 860 820, 800 730 C 760 660, 850 590, 820 520'
    ];
    paths.forEach((d, index) => {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', `abyss-tentacle${index % 3 === 1 ? ' abyss-tentacle--thin' : ''}${index === 4 ? ' abyss-tentacle--green' : ''}`);
      path.style.animationDelay = `${index * -3.1}s`;
      svg.appendChild(path);
    });
    document.body.appendChild(svg);
    state.tentacleSvg = svg;
  }

  function createBloodEdge() {
    const edge = document.createElement('div');
    edge.className = 'abyss-blood-edge';
    edge.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 7; index += 1) {
      const drip = document.createElement('span');
      drip.className = 'abyss-drip';
      drip.style.left = `${6 + index * 14 + random(-2, 2)}%`;
      drip.style.animationDelay = `${random(-8, 2)}s`;
      drip.style.animationDuration = `${random(7, 14)}s`;
      edge.appendChild(drip);
    }
    document.body.appendChild(edge);
    state.bloodEdge = edge;
  }

  function createPlankton() {
    const canvas = document.createElement('canvas');
    canvas.className = 'abyss-plankton';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    state.canvas = canvas;
    state.canvasCtx = ctx;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = state.reduced ? 16 : 58;
      state.particles = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: random(0.4, 1.5),
        vx: random(-0.08, 0.08),
        vy: random(-0.05, 0.05),
        a: random(0.08, 0.28),
        phase: Math.random() * Math.PI * 2
      }));
    };
    resize();
    window.addEventListener('resize', resize);
    const draw = () => {
      if (!state.mounted) return;
      if (!state.canvasVisible) {
        state.canvasRaf = window.requestAnimationFrame(draw);
        return;
      }
      const width = window.innerWidth;
      const height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);
      state.particles.forEach((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.phase += 0.004;
        if (particle.x < -8) particle.x = width + 8;
        if (particle.x > width + 8) particle.x = -8;
        if (particle.y < -8) particle.y = height + 8;
        if (particle.y > height + 8) particle.y = -8;
        const alpha = particle.a * (0.65 + Math.sin(particle.phase) * 0.35);
        ctx.beginPath();
        ctx.fillStyle = `rgba(0, 255, 204, ${alpha})`;
        ctx.shadowColor = 'rgba(0, 255, 204, .12)';
        ctx.shadowBlur = 3;
        ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.shadowBlur = 0;
      state.canvasRaf = window.requestAnimationFrame(draw);
    };
    state.canvasRaf = window.requestAnimationFrame(draw);
    state.canvasResize = resize;
  }

  function createTitleTendrils() {
    const masthead = document.querySelector('.masthead');
    if (!masthead) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'abyss-title-tendrils');
    svg.setAttribute('viewBox', '0 0 760 210');
    svg.setAttribute('aria-hidden', 'true');
    const paths = [
      'M 24 146 C 110 84, 200 190, 300 112 C 390 42, 470 160, 574 92 C 640 50, 706 90, 748 52',
      'M 32 62 C 150 128, 230 26, 332 88 C 430 146, 516 34, 632 74 C 690 94, 720 74, 748 118',
      'M 46 168 C 170 148, 260 186, 360 148 C 448 114, 548 186, 690 132'
    ];
    paths.forEach((d) => {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', 'abyss-title-tendril');
      path.setAttribute('pathLength', '1');
      svg.appendChild(path);
    });
    masthead.appendChild(svg);
  }

  function createFilters() {
    if (document.getElementById('abyss-filters')) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('id', 'abyss-filters');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
      <filter id="abyss-distort" x="-12%" y="-12%" width="124%" height="124%">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.009" numOctaves="2" seed="7" result="noise"/>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="abyss-turbulence" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02 0.03" numOctaves="3" seed="11"/>
        <feDisplacementMap in="SourceGraphic" scale="3"/>
      </filter>`;
    document.body.appendChild(svg);
  }

  /* ------------------------------------------------------------------ */
  /* SAN 系统                                                            */
  /* ------------------------------------------------------------------ */

  function sanLevel(value) {
    if (value > 75) return 'normal';
    if (value > 50) return 'mid';
    if (value > 25) return 'low';
    return 'critical';
  }

  function applySan() {
    const level = sanLevel(state.san);
    state.root.dataset.abyssSan = level;
    state.root.dataset.abyssEffects = state.effects ? 'on' : 'off';
    state.root.style.setProperty('--abyss-brightness', String(state.brightness));
    if (state.sanValue) state.sanValue.textContent = `${Math.round(state.san)}%`;
    if (state.sanFill) state.sanFill.style.width = `${state.san}%`;
    if (state.brightnessValue) state.brightnessValue.textContent = `${Math.round(state.brightness * 100)}%`;
    if (state.brightnessInput) state.brightnessInput.value = String(Math.round(state.brightness * 100));
    if (state.panel) state.panel.dataset.level = level;
  }

  function setBrightness(value) {
    state.brightness = clamp(Number(value) / 100, 0.55, 1.45);
    applySan();
    saveState();
  }

  function setSan(value) {
    state.san = clamp(Math.round(value), 0, 100);
    applySan();
    saveState();
  }

  function drainSan(amount) {
    if (!state.effects || state.reduced) return;
    setSan(state.san - amount);
  }

  function ensureSanPanel() {
    const panel = document.createElement('aside');
    panel.className = 'abyss-san-panel';
    panel.setAttribute('aria-label', '理智值');
    panel.innerHTML = `
      <div class="abyss-san-head"><span>SAN 理智</span><b class="abyss-san-value">100%</b></div>
      <div class="abyss-san-track"><i class="abyss-san-fill"></i></div>
      <label class="abyss-brightness-row"><span>亮度</span><input type="range" min="55" max="145" step="1" value="100" data-abyss-brightness><b>100%</b></label>
      <div class="abyss-san-actions">
        <button type="button" data-abyss-breath>深呼吸</button>
        <button type="button" data-abyss-hide>隐藏</button>
      </div>`;
    document.body.appendChild(panel);
    state.panel = panel;
    state.sanValue = panel.querySelector('.abyss-san-value');
    state.sanFill = panel.querySelector('.abyss-san-fill');
    state.brightnessInput = panel.querySelector('[data-abyss-brightness]');
    state.brightnessValue = panel.querySelector('.abyss-brightness-row b');
    panel.addEventListener('input', (event) => {
      if (!event.target.matches('[data-abyss-brightness]')) return;
      setBrightness(event.target.value);
    });
    panel.addEventListener('click', (event) => {
      if (event.target.closest('[data-abyss-hide]')) {
        panel.classList.add('is-hidden');
        return;
      }
      if (event.target.closest('[data-abyss-breath]')) deepBreath();
    });
    applySan();
  }

  function deepBreath() {
    if (!state.mounted) return;
    document.querySelector('.abyss-breath')?.remove();
    const veil = document.createElement('div');
    veil.className = 'abyss-breath';
    veil.setAttribute('aria-hidden', 'true');
    document.body.appendChild(veil);
    window.clearTimeout(state.breathTimer);
    state.breathTimer = window.setTimeout(() => {
      veil.remove();
      setSan(100);
      showToast('你闭上了眼。有什么东西从视网膜后面退了回去。');
    }, 2600);
    playHeartbeat();
    document.querySelectorAll('.abyss-glitch-layer, .abyss-interviewer-layer').forEach((node) => node.remove());
    stopSwarm();
  }

  function playHeartbeat() {
    if (state.reduced || !window.AudioContext) return;
    try {
      const audio = new window.AudioContext();
      const gain = audio.createGain();
      gain.gain.value = 0.0001;
      gain.connect(audio.destination);
      const now = audio.currentTime;
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      const osc = audio.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 43;
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.6);
      window.setTimeout(() => { try { audio.close(); } catch (_) { /* ignore */ } }, 900);
    } catch (_) {
      /* audio is optional */
    }
  }

  function ensureSettingsToggle() {
    const dialog = document.getElementById('displaySettingsDialog');
    if (!dialog) return;
    const install = () => {
      if (!dialog.open || dialog.querySelector('.abyss-settings-row')) return;
      const row = document.createElement('div');
      row.className = 'abyss-settings-row';
      row.innerHTML = `<span>深渊异变</span><label><input type="checkbox" data-abyss-effects ${state.effects ? '' : 'checked'}> 关闭 SAN 异变特效</label>`;
      dialog.appendChild(row);
      row.querySelector('[data-abyss-effects]')?.addEventListener('change', (event) => {
        state.effects = !Boolean(event.target.checked);
        applySan();
        saveState();
        toggleEffects();
      });
    };
    install();
    if (!state.settingsObserver) {
      state.settingsObserver = new MutationObserver(() => install());
      state.settingsObserver.observe(dialog, { childList: true, subtree: false });
    }
  }

  function toggleEffects() {
    if (state.effects) {
      ensureEyeLayerIfNeeded();
      ensureSanPanel();
      if (!state.reduced) blinkEyes();
    } else {
      removeAmbientEffects();
      stopSwarm();
      document.querySelectorAll('.abyss-glitch-layer').forEach((node) => node.remove());
    }
    applySan();
  }

  function removeAmbientEffects() {
    state.bgEyes.forEach((node) => node.remove());
    state.bgEyes = [];
    state.eyes = state.eyes.filter((item) => item.el && item.el.isConnected && item.kind === 'painting');
    state.tentacleSvg?.remove();
    state.tentacleSvg = null;
    state.bloodEdge?.remove();
    state.bloodEdge = null;
    state.canvas?.remove();
    state.canvas = null;
    state.canvasCtx = null;
    window.cancelAnimationFrame(state.canvasRaf);
    state.paintingEyes.forEach((eye) => eye.remove());
    state.paintingEyes = [];
    state.paintingActive = false;
    state.paintingFrame?.classList.remove('is-eyes-active');
    document.querySelectorAll('.abyss-vignette, .abyss-redwash').forEach((node) => node.remove());
  }

  function ensureEyeLayerIfNeeded() {
    if (!state.effects || state.reduced) return;
    if (!document.querySelector('.abyss-vignette')) {
      const vignette = document.createElement('div');
      vignette.className = 'abyss-vignette';
      vignette.setAttribute('aria-hidden', 'true');
      const redwash = document.createElement('div');
      redwash.className = 'abyss-redwash';
      redwash.setAttribute('aria-hidden', 'true');
      document.body.append(vignette, redwash);
    }
    if (!document.querySelector('.abyss-tentacle-frame')) createTentacleFrame();
    if (!document.querySelector('.abyss-bg-eye')) ensureEyeLayer();
    if (!document.querySelector('.abyss-blood-edge')) createBloodEdge();
    if (!state.canvas) createPlankton();
    if (!document.querySelector('.abyss-title-tendrils')) createTitleTendrils();
  }

  /* ------------------------------------------------------------------ */
  /* 画作眼球爆发                                                         */
  /* ------------------------------------------------------------------ */

  function setupPainting() {
    const frame = document.querySelector(PAINTING_SELECTOR);
    if (!frame || frame.dataset.abyssEyeBound === '1') return;
    frame.dataset.abyssEyeBound = '1';
    state.paintingFrame = frame;
    const layer = document.createElement('div');
    layer.className = 'abyss-painting-eyes';
    layer.setAttribute('aria-hidden', 'true');
    frame.appendChild(layer);
    const show = () => {
      if (!state.effects || state.reduced) return;
      state.paintingActive = true;
      frame.classList.add('is-eyes-active');
      layer.textContent = '';
      state.paintingEyes = [];
      const central = createEye({ className: 'abyss-eye--central', size: 128, iris: '#5b1717' });
      central.style.left = '50%';
      central.style.top = '50%';
      layer.appendChild(central);
      state.paintingEyes.push(central);
      const count = 28;
      for (let index = 0; index < count; index += 1) {
        const size = index < 8 ? random(46, 72) : random(22, 54);
        const eye = createEye({
          size,
          className: `abyss-eye--painting${index < 5 ? ' is-locked' : ''}`,
          iris: index % 3 === 0 ? '#6e1010' : '#9d711d'
        });
        eye.style.left = `${random(8, 92)}%`;
        eye.style.top = `${random(10, 90)}%`;
        eye.style.opacity = String(random(0.5, 0.92));
        layer.appendChild(eye);
        state.paintingEyes.push(eye);
        if (state.paintingEyes.length >= MAX_EYES) break;
      }
      updateAllEyes();
    };
    const hide = () => {
      window.clearTimeout(state.paintingTimer);
      state.paintingActive = false;
      frame.classList.remove('is-eyes-active');
      layer.textContent = '';
      state.paintingEyes = [];
    };
    frame.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      window.clearTimeout(state.paintingTimer);
      state.paintingTimer = window.setTimeout(show, 1000);
    });
    frame.addEventListener('pointerleave', hide);
    frame.addEventListener('pointermove', (event) => {
      state.pointerX = event.clientX;
      state.pointerY = event.clientY;
      if (state.paintingActive) updateAllEyes();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Zalgo / 乱码                                                        */
  /* ------------------------------------------------------------------ */

  function zalgoChars() {
    const chars = '█▓▒░@#￥%&*不可名状';
    return chars[Math.floor(Math.random() * chars.length)];
  }

  function scrambleText(text) {
    if (!text) return text;
    return Array.from(text).map((char) => {
      if (char.trim() === '') return char;
      if (Math.random() < 0.32) return zalgoChars();
      return char + (Math.random() < 0.18 ? pick(['\u0301', '\u0308', '\u0333', '\u0353']) : '');
    }).join('');
  }

  function bindZalgo() {
    const selectors = '.site-title a, .dossier-name, .page-title, .section-title';
    document.querySelectorAll(selectors).forEach((element) => {
      if (state.zalgoBound.has(element) || element.closest('.editor-drawer')) return;
      state.zalgoBound.add(element);
      const original = element.textContent;
      element.addEventListener('pointerenter', () => {
        if (!state.effects || state.reduced) return;
        if (state.zalgoTimers.has(element)) window.clearInterval(state.zalgoTimers.get(element));
        const timer = window.setInterval(() => {
          element.textContent = scrambleText(original);
        }, 85);
        state.zalgoTimers.set(element, timer);
      });
      element.addEventListener('pointerleave', () => {
        const timer = state.zalgoTimers.get(element);
        if (timer) window.clearInterval(timer);
        state.zalgoTimers.delete(element);
        element.textContent = original;
      });
    });
  }

  function triggerGlitch(container) {
    if (!state.effects || state.reduced) return;
    document.querySelector('.abyss-glitch-layer')?.remove();
    const layer = document.createElement('div');
    layer.className = 'abyss-glitch-layer';
    layer.setAttribute('aria-hidden', 'true');
    const words = ['████', '@#￥%', '不可名状', 'ΘΔΨ', 'NO!', '■■■■', '祂在看', 'ERROR', '囗囗囗', '∅'];
    for (let index = 0; index < MAX_GLITCH; index += 1) {
      const span = document.createElement('span');
      span.textContent = pick(words);
      span.style.setProperty('--size', `${random(0.55, 2.1)}rem`);
      span.style.transform = `rotate(${random(-8, 8)}deg)`;
      layer.appendChild(span);
    }
    (container || document.body).appendChild(layer);
    layer.style.position = 'fixed';
    layer.style.inset = '0';
    window.clearTimeout(state.glitchTimer);
    state.glitchTimer = window.setTimeout(() => layer.remove(), 1150);
  }

  function updateSanDwell() {
    if (!state.mounted || !state.effects || state.reduced) return;
    const hash = window.location.hash || '';
    if (hash.startsWith('#/character/')) drainSan(2);
  }

  /* ------------------------------------------------------------------ */
  /* 塞西希尔：面试官精神污染                                              */
  /* ------------------------------------------------------------------ */

  function isCecileRoute() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#/character/')) return false;
    const id = hash.split('/')[2];
    const world = window.ArchiveApp?.world;
    const character = world?.characters?.find((item) => item.id === id);
    if (!character) return false;
    return character.id === 'char-009' || CECILE_KEYS.some((key) => `${character.name} ${character.title}`.includes(key));
  }

  function scheduleCecile() {
    window.clearTimeout(state.cecileTimer);
    if (!state.mounted || !state.effects || state.reduced || !isCecileRoute()) return;
    state.cecileTimer = window.setTimeout(() => {
      if (state.mounted && isCecileRoute()) startInterviewerSwarm();
    }, 10000);
  }

  function startInterviewerSwarm() {
    stopSwarm();
    if (!state.effects || state.reduced) return;
    const layer = document.createElement('div');
    layer.className = 'abyss-interviewer-layer';
    layer.setAttribute('role', 'presentation');
    const words = ['面试官', '面试官？', '面试官！', '面试官……', '面试官#', '面试官？!', '面试官……？'];
    const count = state.reduced ? 0 : MAX_INTERVIEWER;
    for (let index = 0; index < count; index += 1) {
      const span = document.createElement('span');
      span.className = 'abyss-interviewer-word';
      const edge = index % 4;
      const left = edge === 0 ? random(0, 12) : edge === 1 ? random(88, 100) : random(12, 88);
      const top = edge === 2 ? random(86, 100) : edge === 3 ? random(0, 12) : random(0, 100);
      span.textContent = pick(words);
      span.style.left = `${left}%`;
      span.style.top = `${top}%`;
      span.style.setProperty('--rot', `${random(-10, 10)}deg`);
      span.style.transform = `translate(-50%, -50%) rotate(${random(-10, 10)}deg)`;
      span.style.opacity = String(random(0.35, 0.88));
      span.style.fontSize = `${random(1.1, 3.8)}rem`;
      span.style.animationDelay = `${random(0, 1.8)}s`;
      layer.appendChild(span);
      if (index % 7 === 0) {
        const eye = createEye({ className: 'abyss-eye--small', size: 26, iris: '#5b1717' });
        eye.style.left = `${left}%`;
        eye.style.top = `${top}%`;
        eye.style.opacity = '0.6';
        layer.appendChild(eye);
        state.eyes.push({ el: eye, holder: eye, kind: 'swarm' });
      }
    }
    document.body.appendChild(layer);
    document.querySelector('.book')?.classList.add('is-abyss-shaking');
    state.swarmRoot = layer;
    state.swarmTimer = window.setTimeout(stopSwarm, 7000);
    layer.addEventListener('click', stopSwarm);
    updateSanDwell();
  }

  function stopSwarm() {
    window.clearTimeout(state.swarmTimer);
    state.swarmTimer = 0;
    document.querySelectorAll('.abyss-interviewer-layer').forEach((node) => node.remove());
    document.querySelector('.book')?.classList.remove('is-abyss-shaking');
    state.swarmRoot = null;
  }

  /* ------------------------------------------------------------------ */
  /* 恐怖弹窗 / 裂隙                                                     */
  /* ------------------------------------------------------------------ */

  function showEyeModal(message) {
    if (!state.effects || state.reduced) return;
    document.querySelector('.abyss-modal')?.remove();
    const modal = document.createElement('div');
    modal.className = 'abyss-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', '不可名状的凝视');
    const eye = createEye({ size: 340, iris: '#6e1010' });
    eye.style.position = 'relative';
    eye.style.opacity = '1';
    const copy = document.createElement('p');
    copy.className = 'abyss-modal-copy';
    copy.textContent = message || '它也在看你。点击任意处闭眼。';
    modal.append(eye, copy);
    modal.addEventListener('click', () => modal.remove());
    document.body.appendChild(modal);
    state.eyes.push({ el: eye, holder: modal, kind: 'modal' });
    state.modal = modal;
    updateAllEyes();
  }

  function showRift() {
    if (!state.effects || state.reduced) return;
    document.querySelector('.abyss-rift')?.remove();
    const rift = document.createElement('div');
    rift.className = 'abyss-rift';
    rift.setAttribute('aria-hidden', 'true');
    document.body.appendChild(rift);
    const page = document.querySelector('.page');
    page?.classList.add('is-abyss-turning');
    window.setTimeout(() => {
      rift.remove();
      page?.classList.remove('is-abyss-turning');
    }, 950);
  }

  /* ------------------------------------------------------------------ */
  /* 额外动态：耳语 / 墨迹 / 纹章彩蛋                                    */
  /* ------------------------------------------------------------------ */

  function spawnWhisper(message) {
    if (!state.effects || state.reduced) return;
    const existing = document.querySelectorAll('.abyss-whisper').length;
    if (existing >= 5) return;
    const whisper = document.createElement('p');
    whisper.className = 'abyss-whisper';
    whisper.setAttribute('aria-hidden', 'true');
    whisper.textContent = message || pick(['它记得你。', '别回头。', '下面还有东西。', '第 7 位正在看。', '不要把灯关掉。', '祂在听。']);
    const edge = Math.floor(Math.random() * 4);
    whisper.style.left = edge === 0 ? `${random(4, 18)}%` : edge === 1 ? `${random(82, 94)}%` : `${random(20, 80)}%`;
    whisper.style.top = edge === 2 ? `${random(80, 92)}%` : edge === 3 ? `${random(7, 16)}%` : `${random(24, 72)}%`;
    whisper.style.transform = `rotate(${random(-4, 4)}deg)`;
    document.body.appendChild(whisper);
    window.setTimeout(() => whisper.remove(), 6000);
  }

  function startWhispers() {
    window.clearInterval(state.whisperTimer);
    state.whisperTimer = window.setInterval(() => {
      if (!state.effects || state.reduced) return;
      if (Math.random() < 0.72) spawnWhisper();
    }, 13000);
  }

  function handleWhisperIntro() {
    window.clearTimeout(state.whisperIntroTimer);
    if (!state.effects || state.reduced) return;
    state.whisperIntroTimer = window.setTimeout(() => {
      spawnWhisper('你终于来了。');
    }, 3800);
  }

  function createInkRipple(x, y) {
    if (!state.effects || state.reduced) return;
    if (state.rippleCount >= 4) return;
    const bloom = document.createElement('span');
    bloom.className = 'abyss-ink-bloom';
    bloom.setAttribute('aria-hidden', 'true');
    bloom.style.left = `${x}px`;
    bloom.style.top = `${y}px`;
    document.body.appendChild(bloom);
    state.rippleCount += 1;
    window.setTimeout(() => {
      bloom.remove();
      state.rippleCount = Math.max(0, state.rippleCount - 1);
    }, 700);
  }

  function onCrestClick(event) {
    if (!state.mounted || !event.target.closest('.crest')) return;
    state.crestClicks += 1;
    window.clearTimeout(state.crestTimer);
    state.crestTimer = window.setTimeout(() => { state.crestClicks = 0; }, 1500);
    if (state.crestClicks < 3) return;
    state.crestClicks = 0;
    if (!state.effects || state.reduced) return;
    triggerGlitch(document.body);
    spawnWhisper('别用这个名字叫祂。');
    showToast('它在纹章后面眨了一下眼。');
    setSan(state.san - 4);
  }

  function showSecretWhisper(message) {
    if (!state.effects || state.reduced) return;
    document.querySelector('.abyss-secret-whisper')?.remove();
    const note = document.createElement('p');
    note.className = 'abyss-secret-whisper';
    note.textContent = message;
    document.body.appendChild(note);
    window.setTimeout(() => note.remove(), 3400);
  }

  /* ------------------------------------------------------------------ */
  /* 事件                                                                */
  /* ------------------------------------------------------------------ */

  function onPointerMove(event) {
    state.pointerX = event.clientX;
    state.pointerY = event.clientY;
    if (state.pointerRaf) return;
    state.pointerRaf = window.requestAnimationFrame(() => {
      state.pointerRaf = 0;
      updateAllEyes();
    });
  }

  function onDocumentClick(event) {
    if (!state.mounted) return;
    if (event.target.closest?.(INK_SELECTOR)) {
      createInkRipple(event.clientX, event.clientY);
    }
    const secret = event.target.closest?.('[data-secret-key]');
    const unlock = event.target.closest?.('[data-unlock-level]');
    const open = event.target.closest?.('[data-action="open-dossier"]');
    if (secret) {
      drainSan(9);
      triggerGlitch(document.body);
      showSecretWhisper('它在你读它的时候，也读完了你。');
    }
    if (unlock) {
      drainSan(11);
      triggerGlitch(document.body);
    }
    if (open) {
      showRift();
      scheduleCecile();
    }
    const blocked = event.target.closest?.('.mission-sealed, .is-invalid, [data-unavailable]');
    if (blocked) {
      event.preventDefault();
      showEyeModal('不可名状之物拒绝被阅读。');
    }
  }

  function onHashChange() {
    scheduleCecile();
    document.querySelectorAll('.abyss-glitch-layer, .abyss-interviewer-layer').forEach((node) => node.remove());
  }

  function onEditToggle(event) {
    if (!event.target.closest?.('#editToggle')) return;
    window.setTimeout(refresh, 140);
  }

  function onVisibilityChange() {
    state.canvasVisible = !document.hidden;
  }

  function showToast(message) {
    document.querySelector('.abyss-toast')?.remove();
    const toast = document.createElement('p');
    toast.className = 'abyss-toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    window.setTimeout(() => toast.remove(), 3000);
  }

  /* ------------------------------------------------------------------ */
  /* 挂载 / 卸载                                                         */
  /* ------------------------------------------------------------------ */

  function decorateCharacters() {
    const grid = document.querySelector('.character-archive-grid');
    if (!grid || grid.dataset.abyssCarousel === '1') return;

    const isEditing = Boolean(window.ArchiveApp?.isEditing?.());
    const existing = document.querySelectorAll('.abyss-carousel-stack');
    if (isEditing) {
      existing.forEach((node) => node.remove());
      grid.classList.remove('abyss-carousel-origin');
      grid.style.removeProperty('display');
      delete grid.dataset.abyssCarousel;
      return;
    }

    const cards = Array.from(grid.querySelectorAll('.archive-card'));
    if (!cards.length) return;

    existing.forEach((node) => node.remove());
    state.eyes = state.eyes.filter((item) => item.kind !== 'carousel' || item.el.isConnected);

    const stack = document.createElement('div');
    stack.className = 'abyss-carousel-stack';

    for (let start = 0; start < cards.length; start += 5) {
      const group = cards.slice(start, start + 5);
      const carousel = document.createElement('section');
      carousel.className = 'abyss-carousel';
      carousel.setAttribute('aria-label', `血肉转盘 · 第 ${Math.floor(start / 5) + 1} 组`);

      const altar = document.createElement('span');
      altar.className = 'abyss-carousel-altar';
      altar.setAttribute('aria-hidden', 'true');

      const ring = document.createElement('div');
      ring.className = 'abyss-ring';

      const radius = group.length === 1 ? 0 : 278;
      group.forEach((card, index) => {
        const sourceLink = card.querySelector('.archive-card-link');
        const href = sourceLink ? sourceLink.getAttribute('href') : '#/characters';
        const no = card.querySelector('.archive-no')?.textContent.replace(/\s+/g, ' ').trim() || `NO. ${start + index + 1}`;
        const name = card.querySelector('.archive-card-name, .card-name')?.textContent.trim() || '未命名';
        const title = card.querySelector('.archive-card-title, .card-title')?.textContent.trim() || '身份未载';
        const angle = group.length === 1 ? 0 : (360 / group.length) * index;

        const slot = document.createElement('div');
        slot.className = 'abyss-slot';
        slot.style.setProperty('--angle', `${angle}deg`);
        slot.style.setProperty('--radius', `${radius}px`);
        slot.style.setProperty('--slot-x', group.length === 1 ? (window.innerWidth < 900 ? '132px' : '246px') : '0px');

        const link = document.createElement('a');
        link.className = 'abyss-flesh-card';
        link.href = href;
        link.setAttribute('aria-label', `${no} · ${name} · ${title}`);
        link.innerHTML = `
          <span class="abyss-flesh-no">${escapeText(no)}</span>
          <b class="abyss-flesh-name">${escapeText(name)}</b>
          <span class="abyss-flesh-title">${escapeText(title)}</span>
          <span class="abyss-flesh-mark" aria-hidden="true"></span>`;
        slot.appendChild(link);
        ring.appendChild(slot);
      });

      const eyeWrap = document.createElement('div');
      eyeWrap.className = 'abyss-carousel-eye';
      eyeWrap.setAttribute('aria-hidden', 'true');
      const eye = createEye({ size: 230, iris: '#761414' });
      eye.style.position = 'relative';
      eye.style.opacity = '1';
      eyeWrap.appendChild(eye);
      carousel.append(altar, ring, eyeWrap);

      const note = document.createElement('p');
      note.className = 'abyss-carousel-note';
      note.textContent = '悬停肉块 · 转盘停止 · 瞳孔锁定';
      carousel.appendChild(note);

      state.eyes.push({ el: eye, holder: eyeWrap, kind: 'carousel' });

      ring.querySelectorAll('.abyss-flesh-card').forEach((card) => {
        card.addEventListener('pointerenter', () => {
          carousel.dataset.locked = 'true';
          eyeWrap.classList.add('is-locked');
          eye.classList.add('is-locked');
        });
        card.addEventListener('pointerleave', () => {
          delete carousel.dataset.locked;
          eyeWrap.classList.remove('is-locked');
          eye.classList.remove('is-locked');
        });
        card.addEventListener('focus', () => {
          carousel.dataset.locked = 'true';
          eyeWrap.classList.add('is-locked');
          eye.classList.add('is-locked');
        });
        card.addEventListener('blur', () => {
          delete carousel.dataset.locked;
          eyeWrap.classList.remove('is-locked');
          eye.classList.remove('is-locked');
        });
      });

      stack.appendChild(carousel);
    }

    grid.classList.add('abyss-carousel-origin');
    grid.style.setProperty('display', 'none', 'important');
    grid.dataset.abyssCarousel = '1';
    grid.after(stack);
    updateAllEyes();
  }

  function ensureScrollVignette() {
    if (state.scrollVignette) return;
    const veil = document.createElement('div');
    veil.className = 'abyss-scroll-vignette';
    veil.setAttribute('aria-hidden', 'true');
    document.body.appendChild(veil);
    state.scrollVignette = veil;
    updateScrollVignette();
  }

  function updateScrollVignette() {
    if (!state.scrollVignette) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, window.scrollY / max));
    const reading = /#\/(document|mission|character)\//.test(window.location.hash || '');
    const base = reading ? 0.14 : 0.03;
    const range = reading ? 0.62 : 0.28;
    state.scrollVignette.style.setProperty('--abyss-scroll-vignette', String(base + progress * range));
  }

  function scheduleScrollVignette() {
    if (state.scrollRaf) return;
    state.scrollRaf = window.requestAnimationFrame(() => {
      state.scrollRaf = 0;
      updateScrollVignette();
    });
  }

  /* ------------------------------------------------------------------ */
  /* 文献阅读室                                                          */
  /* ------------------------------------------------------------------ */

  function isDocumentRoute() {
    return /^#\/document\//.test(window.location.hash || '');
  }

  function currentDocumentPanel() {
    return document.querySelector('.document-letter, .document-flat, .newspaper-sheet, .special-sheet');
  }

  function onDocPointer(event) {
    if (!state.docPanel) return;
    const rect = state.docPanel.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(rect.width, 1)));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(rect.height, 1)));
    state.docPanel.style.setProperty('--doc-x', `${(x * 100).toFixed(2)}%`);
    state.docPanel.style.setProperty('--doc-y', `${(y * 100).toFixed(2)}%`);
    state.docPanel.classList.add('is-water-hover');
  }

  function onDocPointerLeave() {
    state.docPanel?.classList.remove('is-water-hover');
  }

  function onDocScroll() {
    if (!state.docPanel) return;
    document.body.classList.add('is-abyss-doc-scrolling');
    window.clearTimeout(state.docScrollTimer);
    state.docScrollTimer = window.setTimeout(() => {
      document.body.classList.remove('is-abyss-doc-scrolling');
    }, 360);
  }

  function hauntDocument() {
    if (!state.docPanel || !isDocumentRoute() || !state.effects || state.reduced) return;
    const paragraphs = Array.from(state.docPanel.querySelectorAll(
      '.document-prose p, .document-body p, .letter-paper .prose p, .notice-scroll p, .diary-page p, .wanted-poster p, .special-prose p'
    )).filter((node) => (node.textContent || '').trim().length > 36);
    if (!paragraphs.length) return;
    const paragraph = pick(paragraphs);
    const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.nodeValue && node.nodeValue.trim().length > 8 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    if (!nodes.length) return;
    const textNode = pick(nodes);
    const original = textNode.nodeValue;
    const start = Math.max(0, Math.floor(Math.random() * Math.max(1, original.length - 3)));
    const phrase = pick(['看我', '快逃', '祂在注视', '别读下去', '你身后']);
    const range = document.createRange();
    range.setStart(textNode, start);
    range.setEnd(textNode, Math.min(original.length, start + Math.min(phrase.length, 3)));
    range.deleteContents();
    const ghost = document.createElement('span');
    ghost.className = 'abyss-doc-phantom';
    ghost.textContent = phrase;
    range.insertNode(ghost);
    window.setTimeout(() => {
      if (!ghost.isConnected) return;
      ghost.replaceWith(document.createTextNode(original.slice(start, start + 3)));
    }, 1450);
  }

  function stopDocHaunt() {
    window.clearTimeout(state.docHauntTimer);
    window.clearInterval(state.docHauntInterval);
    state.docHauntTimer = 0;
    state.docHauntInterval = 0;
  }

  function startDocHaunt() {
    stopDocHaunt();
    if (!state.docPanel || !state.effects || state.reduced) return;
    if ((state.docPanel.textContent || '').replace(/\s+/g, '').length < 500) return;
    state.docHauntTimer = window.setTimeout(() => {
      if (!state.docPanel || !isDocumentRoute()) return;
      hauntDocument();
      state.docHauntInterval = window.setInterval(hauntDocument, 7600);
    }, 20000);
  }

  function teardownDocumentReading() {
    stopDocHaunt();
    window.clearTimeout(state.docScrollTimer);
    document.body.classList.remove('abyss-doc-reading', 'is-abyss-doc-scrolling');
    if (state.docPanel) {
      state.docPanel.classList.remove('abyss-doc-panel', 'abyss-doc-special', 'is-water-hover', 'is-closing');
      state.docPanel.style.removeProperty('--doc-x');
      state.docPanel.style.removeProperty('--doc-y');
      state.docPanel.removeEventListener('pointermove', onDocPointer);
      state.docPanel.removeEventListener('pointerleave', onDocPointerLeave);
    }
    state.docPanel = null;
    state.docPointerBound = false;
    state.docEnvironment?.remove();
    state.docEnvironment = null;
    state.docWater?.remove();
    state.docWater = null;
  }

  function setupDocumentReading() {
    const panel = currentDocumentPanel();
    if (!isDocumentRoute() || !panel) {
      teardownDocumentReading();
      return;
    }
    if (state.docPanel === panel && document.body.classList.contains('abyss-doc-reading')) return;
    teardownDocumentReading();
    state.docPanel = panel;
    panel.classList.add('abyss-doc-panel');
    document.body.classList.add('abyss-doc-reading');

    const environment = document.createElement('div');
    environment.className = 'abyss-doc-environment';
    environment.setAttribute('aria-hidden', 'true');
    const environmentHost = document.querySelector('.page') || document.querySelector('.book') || document.body;
    environmentHost.appendChild(environment);
    state.docEnvironment = environment;

    const water = document.createElement('div');
    water.className = 'abyss-doc-water';
    water.setAttribute('aria-hidden', 'true');
    panel.prepend(water);
    state.docWater = water;

    const documentId = (window.location.hash || '').split('/')[2] || '';
    const record = window.ArchiveApp?.world?.documents?.find((item) => item.id === documentId);
    if (record && String(record.type || '').includes('特殊')) panel.classList.add('abyss-doc-special');
    if (record && String(record.type || '').includes('报纸')) panel.classList.add('abyss-doc-newspaper');
    if (panel.matches('.newspaper-sheet')) panel.classList.add('abyss-doc-newspaper');

    panel.addEventListener('pointermove', onDocPointer, { passive: true });
    panel.addEventListener('pointerleave', onDocPointerLeave);
    state.docPointerBound = true;

    startDocHaunt();
    updateScrollVignette();
  }

  function onDocumentOpenClick(event) {
    const button = event.target.closest?.('[data-action="open-document"]');
    if (!button) return;
    const panel = button.closest('.document-letter');
    if (!panel) return;
    panel.classList.add('is-torn');
    window.setTimeout(() => panel.classList.remove('is-torn'), 720);
  }

  function finishDocumentClose(href, button) {
    if (href) {
      window.location.hash = href;
    } else if (button) {
      state.docCloseSuppress = true;
      button.click();
    }
    document.querySelector('.abyss-doc-blackout')?.remove();
    state.docClosing = false;
  }

  function onDocumentClose(event) {
    if (!state.docPanel || !isDocumentRoute() || state.docClosing) return;
    if (state.docCloseSuppress) {
      state.docCloseSuppress = false;
      return;
    }
    const button = event.target.closest?.('[data-action="close-document"]');
    const link = event.target.closest?.('.detail-context-nav a[href^="#/"], .breadcrumb a[href^="#/"]');
    if (!button && !link) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    state.docClosing = true;

    if (state.reduced) {
      finishDocumentClose(link ? link.getAttribute('href') : '', button);
      return;
    }

    state.docPanel.classList.add('is-closing');
    const blackout = document.createElement('div');
    blackout.className = 'abyss-doc-blackout';
    blackout.setAttribute('aria-hidden', 'true');
    document.body.appendChild(blackout);
    window.setTimeout(() => {
      if (state.docPanel) state.docPanel.classList.remove('is-closing');
      finishDocumentClose(link ? link.getAttribute('href') : '', button);
    }, 600);
    window.setTimeout(() => blackout.remove(), 1000);
  }

  function refresh() {
    if (!state.mounted || document.documentElement.dataset.theme !== 'abyss') return;
    decorateDossier();
    decorateCharacters();
    setupDocumentReading();
    bindZalgo();
    setupPainting();
    ensureSettingsToggle();
    if (state.effects && !state.reduced) ensureEyeLayerIfNeeded();
    scheduleCecile();
    updateAllEyes();
    updateScrollVignette();
  }

  function observeApp() {
    state.appObserver?.disconnect();
    const app = document.getElementById('app');
    if (!app) return;
    state.appObserver = new MutationObserver(() => {
      window.clearTimeout(state.refreshTimer);
      state.refreshTimer = window.setTimeout(refresh, 110);
    });
    state.appObserver.observe(app, { childList: true, subtree: false });
  }

  function mount() {
    if (document.documentElement.dataset.theme !== 'abyss' || state.mounted) return;
    state.mounted = true;
    state.reduced = reducedMotion();
    state.root = document.documentElement;
    const saved = readState();
    state.san = saved.san;
    state.brightness = saved.brightness;
    state.effects = saved.effects && !state.reduced;
    createFilters();
    ensureSanPanel();
    applySan();
    if (state.effects) {
      ensureEyeLayerIfNeeded();
      if (!state.reduced) blinkEyes();
    }
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('click', onCrestClick);
    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('click', onEditToggle, true);
    document.addEventListener('click', onDocumentOpenClick, true);
    document.addEventListener('click', onDocumentClose, true);
    window.addEventListener('scroll', onDocScroll, { passive: true });
    window.addEventListener('resize', updateAllEyes);
    window.addEventListener('scroll', scheduleScrollVignette, { passive: true });
    document.addEventListener('click', () => ensureSettingsToggle(), true);
    ensureScrollVignette();
    observeApp();
    refresh();
    startWhispers();
    handleWhisperIntro();
    window.clearInterval(state.sanTimer);
    state.sanTimer = window.setInterval(updateSanDwell, 30000);
    state.glowTimer = window.setInterval(() => {
      if (!state.mounted || !state.effects) return;
      document.querySelectorAll('.abyss-bg-eye').forEach((node) => {
        if (Math.random() < 0.25) node.classList.add('is-watching');
        window.setTimeout(() => node.classList.remove('is-watching'), 1100);
      });
    }, 7000);
  }

  function unmount() {
    if (!state.mounted) return;
    state.mounted = false;
    window.clearTimeout(state.refreshTimer);
    window.clearTimeout(state.eyeTimer);
    window.clearTimeout(state.paintingTimer);
    window.clearTimeout(state.swarmTimer);
    window.clearTimeout(state.glitchTimer);
    window.clearTimeout(state.breathTimer);
    window.clearTimeout(state.cecileTimer);
    window.clearTimeout(state.crestTimer);
    window.clearInterval(state.sanTimer);
    window.clearInterval(state.glowTimer);
    window.clearInterval(state.whisperTimer);
    window.clearTimeout(state.whisperIntroTimer);
    window.cancelAnimationFrame(state.pointerRaf);
    window.cancelAnimationFrame(state.canvasRaf);
    state.appObserver?.disconnect();
    state.appObserver = null;
    state.settingsObserver?.disconnect();
    state.settingsObserver = null;
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('click', onDocumentClick, true);
    document.removeEventListener('click', onCrestClick);
    window.removeEventListener('hashchange', onHashChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.removeEventListener('click', onEditToggle, true);
    document.removeEventListener('click', onDocumentOpenClick, true);
    document.removeEventListener('click', onDocumentClose, true);
    window.removeEventListener('scroll', onDocScroll);
    window.removeEventListener('resize', updateAllEyes);
    teardownDocumentReading();
    window.removeEventListener('scroll', scheduleScrollVignette);
    window.cancelAnimationFrame(state.scrollRaf);
    state.scrollVignette?.remove();
    state.scrollVignette = null;
    if (state.canvasResize) window.removeEventListener('resize', state.canvasResize);
    document.querySelectorAll('.abyss-tentacle-frame, .abyss-blood-edge, .abyss-bg-eye, .abyss-plankton, .abyss-title-tendrils, .abyss-vignette, .abyss-redwash, .abyss-san-panel, .abyss-breath, .abyss-toast, .abyss-glitch-layer, .abyss-interviewer-layer, .abyss-modal, .abyss-rift, #abyss-filters, .abyss-whisper, .abyss-ink-bloom, .abyss-secret-whisper').forEach((node) => node.remove());
    document.querySelectorAll('.abyss-painting-eyes').forEach((node) => node.remove());
    document.querySelectorAll('.painting-frame.is-eyes-active').forEach((node) => node.classList.remove('is-eyes-active'));
    document.querySelectorAll('.abyss-carousel-stack').forEach((node) => node.remove());
    document.querySelectorAll('.abyss-carousel-origin').forEach((node) => {
      node.classList.remove('abyss-carousel-origin');
      node.style.removeProperty('display');
      delete node.dataset.abyssCarousel;
    });
    document.querySelectorAll('.dossier-sheet > .abyss-col-left, .dossier-sheet > .abyss-col-center, .dossier-sheet > .abyss-col-right').forEach((column) => {
      const sheet = column.parentElement;
      if (!sheet) return;
      while (column.firstChild) sheet.insertBefore(column.firstChild, column);
      column.remove();
    });
    document.querySelectorAll('.abyss-settings-row').forEach((node) => node.remove());
    document.querySelectorAll('.abyss-zalgo, .is-abyss-shaking, .is-abyss-turning').forEach((node) => node.classList.remove('abyss-zalgo', 'is-abyss-shaking', 'is-abyss-turning'));
    document.querySelectorAll('[data-abyss-san], [data-abyss-effects]').forEach((node) => {
      if (node === document.documentElement) {
        node.removeAttribute('data-abyss-san');
        node.removeAttribute('data-abyss-effects');
      }
    });
    document.querySelectorAll(EYE_SELECTOR).forEach((eye) => eye.remove());
    state.eyes = [];
    state.paintingEyes = [];
    state.bgEyes = [];
    state.canvas = null;
    state.paintingFrame = null;
    state.swarmRoot = null;
    state.root = null;
    state.zalgoTimers = new WeakMap();
  }

  window.AbyssTheme = { mount, unmount, refresh, get san() { return state.san; }, get effects() { return state.effects; } };

  if (document.documentElement.dataset.theme === 'abyss') mount();
})();
