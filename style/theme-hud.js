/* ==========================================================================
   战术终端动态层
   --------------------------------------------------------------------------
   只做三件事：低亮 Canvas、首页环形仪表、路由变化后的重新挂载。
   所有动效都有暂停与 reduced-motion 降级；离开 HUD 主题时彻底卸载。
   ========================================================================== */

(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CARD_SELECTOR = '.record, .timeline-card, .document-card, .mission-card, .faction-card, .archive-card, .galaxy-card, .data-card, .stack-card, .hero-seal-card, .relationship-type-panel, .term-entry, .interviewer-bag, .archive-purpose';
  const INTERACTIVE_SELECTOR = 'a, button, .btn, .card-link, .graph-node, .geo-location, .geo-planet-summary, .geo-galaxy-summary, .term-entry, .archive-card';
  const state = {
    mounted: false,
    canvas: null,
    ctx: null,
    raf: 0,
    lastFrame: 0,
    particles: [],
    streams: [],
    observer: null,
    chronoObserver: null,
    routeTimer: 0,
    onResize: null,
    onVisibility: null,
    onHash: null,
    onMotion: null,
    motionMedia: null,
    telemetry: null,
    telemetryTimer: 0,
    backdrop: null,
    bookFrame: null,
    radar: null,
    grid3d: null,
    scanDish: null,
    hudLock: null,
    lockTarget: null,
    lockFrame: 0,
    spotlightBound: false,
    spotFrame: 0,
    spotTarget: null,
    selectionTimer: 0,
    rippleTimers: [],
    readRails: [],
    readFrame: 0,
    pendingUnlock: null,
    typingFrame: 0,
    typingNodes: [],
    reducedMotion: null,
    width: 0,
    height: 0,
    dpr: 1
  };

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function archiveProgress() {
    try {
      const world = window.ArchiveApp && window.ArchiveApp.world;
      if (!world) return 86;
      const total = ['characters', 'events', 'factions', 'galaxies', 'planets', 'locations', 'terms', 'documents', 'missions', 'relationships']
        .reduce((sum, key) => sum + (Array.isArray(world[key]) ? world[key].length : 0), 0);
      return Math.max(48, Math.min(94, 64 + Math.round(total / 3)));
    } catch (_) {
      return 86;
    }
  }

  function svgEl(name, attrs) {
    const node = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach((key) => node.setAttribute(key, String(attrs[key])));
    return node;
  }

  function ringMarkup() {
    const progress = archiveProgress();
    const radius = 82;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - progress / 100);
    const ticks = [];
    for (let index = 0; index < 72; index += 1) {
      const angle = (index / 72) * Math.PI * 2 - Math.PI / 2;
      const major = index % 6 === 0;
      const inner = major ? 88 : 91;
      const outer = major ? 98 : 95;
      ticks.push(svgEl('line', {
        x1: 110 + Math.cos(angle) * inner,
        y1: 110 + Math.sin(angle) * inner,
        x2: 110 + Math.cos(angle) * outer,
        y2: 110 + Math.sin(angle) * outer,
        class: `hud-ring-tick${major ? ' hud-ring-tick--major' : ''}`
      }));
    }
    const svg = svgEl('svg', { class: 'hud-ring', viewBox: '0 0 220 220', 'aria-hidden': 'true', focusable: 'false' });
    svg.appendChild(svgEl('circle', { class: 'hud-ring-track', cx: 110, cy: 110, r: 102 }));
    svg.appendChild(svgEl('line', { class: 'hud-ring-crosshair', x1: 110, y1: 2, x2: 110, y2: 18 }));
    svg.appendChild(svgEl('line', { class: 'hud-ring-crosshair', x1: 110, y1: 202, x2: 110, y2: 218 }));
    svg.appendChild(svgEl('line', { class: 'hud-ring-crosshair', x1: 2, y1: 110, x2: 18, y2: 110 }));
    svg.appendChild(svgEl('line', { class: 'hud-ring-crosshair', x1: 202, y1: 110, x2: 218, y2: 110 }));
    ticks.forEach((tick) => svg.appendChild(tick));
    const progressCircle = svgEl('circle', {
      class: 'hud-ring-progress',
      cx: 110,
      cy: 110,
      r: radius,
      transform: 'rotate(-90 110 110)',
      strokeDasharray: `${circumference.toFixed(2)}`,
      strokeDashoffset: `${offset.toFixed(2)}`
    });
    svg.appendChild(progressCircle);
    return { svg, progress };
  }

  function ensureRing() {
    if (!state.mounted) return;
    ensureDecor();
    const isHome = !window.location.hash || window.location.hash === '#/home' || window.location.hash.startsWith('#/home?');
    const host = document.querySelector('.hero-seal-card');
    const existing = host && host.querySelector('.hud-instrument');
    if (!isHome || !host) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    const instrument = document.createElement('div');
    instrument.className = 'hud-instrument';
    instrument.setAttribute('aria-hidden', 'true');
    const { svg, progress } = ringMarkup();
    const scan = document.createElement('span');
    scan.className = 'hud-ring-scan';
    const readout = document.createElement('div');
    readout.className = 'hud-ring-readout';
    readout.innerHTML = `<b>${progress}</b><span>ARCHIVE INTEGRITY</span><small>SYS.LOG // 094</small>`;
    instrument.append(svg, scan, readout);
    host.insertBefore(instrument, host.firstChild);
  }

  function scheduleRing() {
    if (!state.mounted) return;
    window.clearTimeout(state.routeTimer);
    state.routeTimer = window.setTimeout(() => {
      ensureRing();
    }, 90);
  }

  function makeParticles() {
    const count = state.width < 700 ? 18 : 34;
    state.particles = Array.from({ length: count }, () => ({
      x: Math.random() * state.width,
      y: Math.random() * state.height,
      length: 2 + Math.random() * 14,
      speed: 0.08 + Math.random() * 0.22,
      alpha: 0.035 + Math.random() * 0.065,
      warm: Math.random() > 0.72
    }));
    const glyphs = '0123456789ABCDEF<>[]/\\|_';
    const streamCount = state.width < 700 ? 7 : 15;
    state.streams = Array.from({ length: streamCount }, () => ({
      x: Math.random() * state.width,
      y: Math.random() * state.height,
      speed: 0.18 + Math.random() * 0.34,
      alpha: 0.035 + Math.random() * 0.045,
      glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
      warm: Math.random() > 0.75
    }));
  }

  function resizeCanvas() {
    if (!state.canvas || !state.ctx) return;
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(1.75, window.devicePixelRatio || 1);
    state.canvas.width = Math.round(state.width * state.dpr);
    state.canvas.height = Math.round(state.height * state.dpr);
    state.canvas.style.width = `${state.width}px`;
    state.canvas.style.height = `${state.height}px`;
    state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    makeParticles();
  }

  function draw(now) {
    if (!state.mounted || !state.ctx) return;
    state.raf = window.requestAnimationFrame(draw);
    if (document.hidden || state.reducedMotion) return;
    if (now - state.lastFrame < 33) return;
    state.lastFrame = now;
    const ctx = state.ctx;
    ctx.clearRect(0, 0, state.width, state.height);
    ctx.lineWidth = 1;
    for (const particle of state.particles) {
      particle.y -= particle.speed;
      if (particle.y < -particle.length) {
        particle.y = state.height + particle.length;
        particle.x = Math.random() * state.width;
      }
      ctx.strokeStyle = particle.warm
        ? `rgba(255, 107, 0, ${particle.alpha})`
        : `rgba(168, 189, 196, ${particle.alpha * 0.72})`;
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      ctx.lineTo(particle.x, particle.y + particle.length);
      ctx.stroke();
    }
    ctx.font = '10px "Share Tech Mono", monospace';
    for (const stream of state.streams) {
      stream.y -= stream.speed;
      if (stream.y < -16) {
        stream.y = state.height + 16;
        stream.x = Math.random() * state.width;
      }
      ctx.fillStyle = stream.warm
        ? `rgba(255, 107, 0, ${stream.alpha})`
        : `rgba(168, 189, 196, ${stream.alpha})`;
      ctx.fillText(stream.glyph, stream.x, stream.y);
    }
  }

  function stopCanvas() {
    if (state.raf) window.cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  function startCanvas() {
    stopCanvas();
    state.reducedMotion = prefersReducedMotion();
    if (state.reducedMotion) return;
    state.lastFrame = 0;
    state.raf = window.requestAnimationFrame(draw);
  }

  const TELEMETRY_LINES = [
    'UPLINK: SECURE [23ms]',
    'SCAN: SECTOR 04 [OK]',
    'THERMAL: 31.4C / NOMINAL',
    'BUFFER: 0x7F2A / 98.2%',
    'SYNC: 0.004s / LOCKED',
    'NODE: M207/04 [STABLE]',
    'PACKET LOSS: 0.00%',
    'ARCHIVE INDEX: 54 RECORDS'
  ];

  function tickTelemetry() {
    if (!state.mounted || !state.telemetry) return;
    const line = state.telemetry.querySelector('[data-hud-log]');
    if (line) line.textContent = `> ${TELEMETRY_LINES[Math.floor(Math.random() * TELEMETRY_LINES.length)]}`;
    state.telemetryTimer = window.setTimeout(tickTelemetry, 2200 + Math.floor(Math.random() * 800));
  }

  function ensureTelemetry() {
    if (!state.mounted || state.telemetry) return;
    const node = document.createElement('div');
    node.className = 'hud-telemetry';
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = '<span class="hud-telemetry-kicker">SYS.TRACE // LIVE</span><span class="hud-telemetry-line" data-hud-log>&gt; UPLINK: SECURE [23ms]</span><span class="hud-telemetry-cursor">_</span>';
    document.body.appendChild(node);
    state.telemetry = node;
    tickTelemetry();
  }

  function ensureTelemetry() {
    if (!state.mounted || state.telemetry) return;
    const node = document.createElement('div');
    node.className = 'hud-telemetry';
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = '<span class="hud-telemetry-kicker">SYS.TRACE // LIVE</span><span class="hud-telemetry-line" data-hud-log>&gt; UPLINK: SECURE [23ms]</span><span class="hud-telemetry-cursor">_</span>';
    document.body.appendChild(node);
    state.telemetry = node;
    tickTelemetry();
  }

  function bookFrameMarkup() {
    return `<svg viewBox="0 0 1200 820" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" stroke-width="1.2">
        <path d="M18 96V18h82M18 96v22M18 18h30"/>
        <path d="M1182 96V18h-82M1182 96v22M1182 18h-30"/>
        <path d="M18 724v78h82M18 724v-22M18 802h30"/>
        <path d="M1182 724v78h-82M1182 724v-22M1182 802h-30"/>
        <path d="M118 18h210M368 18h86M520 18h142M704 18h96M856 18h212M118 802h210M368 802h86M520 802h142M704 802h96M856 802h212"/>
        <path d="M18 146v126M18 310v132M18 480v58M1182 146v126M1182 310v132M1182 480v58"/>
        <path d="M56 56h18M65 47v18M1126 56h18M1135 47v18M56 764h18M65 755v18M1126 764h18M1135 755v18"/>
        <path d="M178 34h26M1018 34h26M178 786h26M1018 786h26" opacity=".55"/>
        <path d="M18 390h18M18 414h10M18 438h18M18 462h10" opacity=".55"/>
        <path d="M1182 390h-18M1182 414h-10M1182 438h-18M1182 462h-10" opacity=".55"/>
      </g>
      <g fill="currentColor" opacity=".8">
        <circle cx="18" cy="18" r="2"/><circle cx="1182" cy="18" r="2"/>
        <circle cx="18" cy="802" r="2"/><circle cx="1182" cy="802" r="2"/>
      </g>
    </svg>`;
  }

  function radarMarkup() {
    const ticks = [];
    for (let index = 0; index < 60; index += 1) {
      const angle = (index / 60) * Math.PI * 2;
      const major = index % 5 === 0;
      const inner = major ? 82 : 88;
      ticks.push(`<line class="hud-radar-tick${major ? ' hud-radar-tick--major' : ''}" x1="${110 + Math.cos(angle) * inner}" y1="${110 + Math.sin(angle) * inner}" x2="${110 + Math.cos(angle) * 98}" y2="${110 + Math.sin(angle) * 98}"/>`);
    }
    return `<svg viewBox="0 0 220 220" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" stroke-width=".8" opacity=".55">
        <circle cx="110" cy="110" r="100"/><circle cx="110" cy="110" r="76"/><circle cx="110" cy="110" r="52"/>
        <path d="M110 4v26M110 190v26M4 110h26M190 110h26"/>
        <path d="M110 34v64M110 122v64M34 110h64M122 110h64" opacity=".3"/>
      </g>
      <g>${ticks.join('')}</g>
      <path class="hud-radar-sweep" d="M110 110 L110 10 A100 100 0 0 1 196 62 Z"/>
      <circle cx="110" cy="110" r="3" fill="currentColor"/>
    </svg>`;
  }

  function ensureDecor() {
    if (!state.mounted) return;
    const book = document.querySelector('.book');
    if (!book) return;
    if (!state.bookFrame || !book.contains(state.bookFrame)) {
      const frame = document.createElement('div');
      frame.className = 'hud-book-frame';
      frame.setAttribute('aria-hidden', 'true');
      frame.innerHTML = bookFrameMarkup();
      book.appendChild(frame);
      state.bookFrame = frame;
    }
    if (!state.radar || !book.contains(state.radar)) {
      const radar = document.createElement('div');
      radar.className = 'hud-radar';
      radar.setAttribute('aria-hidden', 'true');
      radar.innerHTML = radarMarkup();
      book.insertBefore(radar, book.firstChild);
      state.radar = radar;
    }
    decorateCards();
    setupChronoObserver();
    decorateDossier();
    revealPendingUnlock();
  }

  function ensureGrid3d() {
    if (!state.mounted || state.grid3d) return;
    const grid = document.createElement('div');
    grid.className = 'hud-grid3d';
    grid.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grid);
    state.grid3d = grid;
  }

  function ensureScanDish() {
    if (!state.mounted || state.scanDish) return;
    const dish = document.createElement('div');
    dish.className = 'hud-scan-dish';
    dish.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dish);
    state.scanDish = dish;
  }

  function ensureHudLock() {
    if (!state.mounted || state.hudLock) return;
    const lock = document.createElement('div');
    lock.className = 'hud-lock';
    lock.setAttribute('aria-hidden', 'true');
    lock.innerHTML = '<i class="hud-lock-c1"></i><i class="hud-lock-c2"></i><i class="hud-lock-c3"></i><i class="hud-lock-c4"></i><span class="hud-lock-label">SYS.LOCK</span>';
    document.body.appendChild(lock);
    state.hudLock = lock;
  }

  function positionLock(target) {
    if (!state.hudLock || !target || !target.isConnected) return;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    state.hudLock.style.left = `${rect.left}px`;
    state.hudLock.style.top = `${rect.top}px`;
    state.hudLock.style.width = `${rect.width}px`;
    state.hudLock.style.height = `${rect.height}px`;
  }

  function showLock(target) {
    if (!state.mounted || !state.hudLock || state.reducedMotion) return;
    if (target.closest('#editorDrawer, .display-dialog')) { hideLock(); return; }
    state.lockTarget = target;
    positionLock(target);
    const label = (target.getAttribute('aria-label') || target.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 22);
    state.hudLock.querySelector('.hud-lock-label').textContent = label ? `SYS.LOCK // ${label}` : 'SYS.LOCK // TARGET';
    state.hudLock.classList.add('is-visible');
  }

  function hideLock() {
    state.lockTarget = null;
    state.hudLock?.classList.remove('is-visible');
  }

  function onLockOver(event) {
    const target = event.target.closest?.(INTERACTIVE_SELECTOR);
    if (!target || target === state.lockTarget) return;
    showLock(target);
  }

  function onLockOut(event) {
    if (!state.lockTarget) return;
    if (event.relatedTarget && state.lockTarget.contains(event.relatedTarget)) return;
    hideLock();
  }

  function repositionLock() {
    if (state.lockTarget) positionLock(state.lockTarget);
  }

  function setupChronoObserver() {
    state.chronoObserver?.disconnect();
    state.chronoObserver = null;
    const rows = document.querySelectorAll('[data-chrono-event]');
    if (!rows.length) return;
    state.chronoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-hud-current', entry.isIntersecting);
      });
    }, { rootMargin: '-42% 0px -42% 0px', threshold: 0 });
    rows.forEach((row) => state.chronoObserver.observe(row));
  }

  function clearGraphFocus(graph) {
    if (!graph) return;
    graph.classList.remove('has-hud-focus');
    graph.querySelectorAll('.is-hud-focus, .is-hud-edge-focus').forEach((node) => node.classList.remove('is-hud-focus', 'is-hud-edge-focus'));
  }

  function focusGraphNode(node) {
    const graph = node.closest('.relationship-graph');
    if (!graph) return;
    const id = node.dataset.characterId;
    if (!id) return;
    clearGraphFocus(document.querySelector('.relationship-graph.has-hud-focus'));
    graph.classList.add('has-hud-focus');
    graph.querySelectorAll('.graph-node').forEach((item) => item.classList.toggle('is-hud-focus', item === node));
    graph.querySelectorAll('.relationship-edge').forEach((edge) => {
      edge.classList.toggle('is-hud-edge-focus', edge.dataset.relationshipA === id || edge.dataset.relationshipB === id);
    });
  }

  function onGraphOver(event) {
    const node = event.target.closest?.('.graph-node');
    if (!node) return;
    focusGraphNode(node);
  }

  function onGraphOut(event) {
    const node = event.target.closest?.('.graph-node');
    if (!node) return;
    const graph = node.closest('.relationship-graph');
    if (event.relatedTarget && graph && graph.contains(event.relatedTarget)) return;
    clearGraphFocus(graph);
  }

  function spawnDataBurst(event) {
    if (!state.mounted || state.reducedMotion) return;
    const burst = document.createElement('span');
    burst.className = 'hud-data-burst';
    burst.style.left = `${event.clientX}px`;
    burst.style.top = `${event.clientY}px`;
    document.body.appendChild(burst);
    const timer = window.setTimeout(() => {
      burst.remove();
      state.rippleTimers = state.rippleTimers.filter((id) => id !== timer);
    }, 860);
    state.rippleTimers.push(timer);
  }

  function decorateDossier() {
    const sheet = document.querySelector('.dossier-sheet');
    if (!sheet) {
      state.readRails = [];
      return;
    }
    let left = sheet.querySelector(':scope > .hud-col-left');
    let right = sheet.querySelector(':scope > .hud-col-right');
    if (!left || !right) {
      const columnLeft = document.createElement('div');
      columnLeft.className = 'hud-col-left';
      const columnRight = document.createElement('div');
      columnRight.className = 'hud-col-right';
      const anchor = sheet.querySelector(':scope > .sheet-head') || sheet.firstElementChild;
      if (anchor) {
        anchor.after(columnLeft);
        columnLeft.after(columnRight);
      } else {
        sheet.append(columnLeft, columnRight);
      }
      left = columnLeft;
      right = columnRight;
    }
    const leftSelector = '.superior-signature, .meta-grid, .character-location, .hobby-line, .quote-block, .painting-chapter, .game-chapter, .skills-chapter, .if-chapter, .past-chapter';
    const rightSelector = '.profile-layout, .detail-section:not(.relationship-section), .appearance-chapter';
    Array.from(sheet.children).forEach((child) => {
      if (child === left || child === right) return;
      if (child.classList.contains('edit-corners')) return;
      if (child.matches(leftSelector)) left.appendChild(child);
      else if (child.matches(rightSelector)) right.appendChild(child);
    });
    const panels = Array.from(sheet.querySelectorAll('.hud-col-left > *, .hud-col-right > *, :scope > .unlock-chapter, :scope > .relationship-section, :scope > .relation-grid, :scope > .sheet-head'));
    panels.forEach((child, index) => {
      child.classList.add('is-hud-panel');
      child.style.setProperty('--hud-index', String(Math.min(index, 8)));
    });
    state.readRails = [];
    sheet.querySelectorAll('.profile-main, .story-list, .appearance-copy, .past-attachment').forEach((host) => {
      if (!host.querySelector(':scope > .hud-read-rail')) {
        const rail = document.createElement('span');
        rail.className = 'hud-read-rail';
        rail.setAttribute('aria-hidden', 'true');
        rail.innerHTML = '<i></i>';
        host.appendChild(rail);
      }
      state.readRails.push(host);
    });
    updateReadRails();
  }

  function updateReadRails() {
    const center = window.innerHeight * 0.5;
    state.readRails.forEach((host) => {
      if (!host.isConnected) return;
      const rect = host.getBoundingClientRect();
      if (!rect.height) return;
      const progress = Math.max(0, Math.min(1, (center - rect.top) / rect.height));
      host.style.setProperty('--hud-read-progress', `${(progress * 100).toFixed(1)}%`);
    });
  }

  function scheduleReadRails() {
    if (state.readFrame) return;
    state.readFrame = window.requestAnimationFrame(() => {
      state.readFrame = 0;
      updateReadRails();
    });
  }

  function onUnlockClick(event) {
    const seal = event.target.closest?.('[data-unlock-level]');
    if (!seal) return;
    const section = seal.closest('[data-unlock-section]');
    if (!section) return;
    state.pendingUnlock = {
      characterId: section.dataset.characterId,
      level: Number(seal.dataset.unlockLevel)
    };
  }

  function typeUnlockBody(body) {
    if (!body || state.reducedMotion) return;
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let maxLength = 0;
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      nodes.push({ node, text: node.nodeValue });
      maxLength = Math.max(maxLength, node.nodeValue.length);
    }
    if (!nodes.length) return;
    nodes.forEach((entry) => { entry.node.nodeValue = ''; });
    const stage = body.closest('.unlock-stage');
    stage?.classList.add('is-hud-typing');
    const started = performance.now();
    window.cancelAnimationFrame(state.typingFrame);
    state.typingNodes = nodes;
    const step = (now) => {
      const count = Math.min(maxLength, Math.floor((now - started) / 10) * 4);
      nodes.forEach((entry) => {
        entry.node.nodeValue = entry.text.slice(0, Math.min(count, entry.text.length));
      });
      if (count < maxLength) {
        state.typingFrame = window.requestAnimationFrame(step);
      } else {
        nodes.forEach((entry) => { entry.node.nodeValue = entry.text; });
        stage?.classList.remove('is-hud-typing');
        state.typingNodes = [];
        state.typingFrame = 0;
      }
    };
    state.typingFrame = window.requestAnimationFrame(step);
  }

  function revealPendingUnlock() {
    const pending = state.pendingUnlock;
    if (!pending) return;
    const stage = document.querySelector(`[data-unlock-section][data-character-id="${pending.characterId}"] [data-unlock-stage="${pending.level}"]`);
    if (!stage) return;
    state.pendingUnlock = null;
    stage.classList.add('is-hud-decrypted');
    const body = stage.querySelector('.unlock-body');
    if (body) typeUnlockBody(body);
  }

  function decorateCards() {
    if (!state.mounted) return;
    document.querySelectorAll(CARD_SELECTOR).forEach((card) => {
      if (!card.querySelector(':scope > .hud-corner-cluster')) {
        const cluster = document.createElement('span');
        cluster.className = 'hud-corner-cluster';
        cluster.setAttribute('aria-hidden', 'true');
        cluster.innerHTML = '<i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i>';
        card.appendChild(cluster);
      }
      if (!card.querySelector(':scope > .hud-scan')) {
        const scan = document.createElement('span');
        scan.className = 'hud-scan';
        scan.setAttribute('aria-hidden', 'true');
        card.appendChild(scan);
      }
      if (card.matches('.term-entry, .archive-card') && !card.querySelector(':scope > .hud-warning-tag')) {
        const tag = document.createElement('span');
        tag.className = 'hud-warning-tag';
        tag.setAttribute('aria-hidden', 'true');
        tag.textContent = '⚠ DECRYPT';
        card.appendChild(tag);
      }
    });
  }

  function resetCardTilt(card) {
    if (!card) return;
    card.style.setProperty('--hud-tilt-x', '0deg');
    card.style.setProperty('--hud-tilt-y', '0deg');
    card.style.setProperty('--hud-spot-x', '50%');
    card.style.setProperty('--hud-spot-y', '50%');
  }

  function spotlightOut(event) {
    if (!state.mounted) return;
    const card = event.target.closest?.(CARD_SELECTOR);
    if (!card) return;
    if (event.relatedTarget && card.contains(event.relatedTarget)) return;
    resetCardTilt(card);
    if (state.spotTarget === card) state.spotTarget = null;
  }

  function applyCardSelection(card) {
    if (!state.mounted || state.reducedMotion || window.innerWidth <= 760) return;
    document.querySelectorAll('.is-hud-selected, .hud-dimmed').forEach((node) => node.classList.remove('is-hud-selected', 'hud-dimmed'));
    const scope = card.closest('.page, .deck, .archive-grid, .term-list, .interviewer-archive, .archive-purpose') || document;
    const siblings = scope.querySelectorAll(CARD_SELECTOR);
    siblings.forEach((node) => {
      if (node !== card) node.classList.add('hud-dimmed');
    });
    card.classList.add('is-hud-selected');
    window.clearTimeout(state.selectionTimer);
    state.selectionTimer = window.setTimeout(() => {
      card.classList.remove('is-hud-selected');
      siblings.forEach((node) => node.classList.remove('hud-dimmed'));
    }, 720);
  }

  function spawnRipple(event) {
    if (!state.mounted || state.reducedMotion) return;
    const node = document.createElement('span');
    node.className = 'hud-ripple';
    node.style.left = `${event.clientX}px`;
    node.style.top = `${event.clientY}px`;
    document.body.appendChild(node);
    const timer = window.setTimeout(() => {
      node.remove();
      state.rippleTimers = state.rippleTimers.filter((id) => id !== timer);
    }, 760);
    state.rippleTimers.push(timer);
  }

  function onCardPointerDown(event) {
    if (!state.mounted) return;
    const card = event.target.closest?.(CARD_SELECTOR);
    const button = event.target.closest?.('button, .btn, .nav-tab');
    const interactive = event.target.closest?.(INTERACTIVE_SELECTOR);
    if (!card) {
      if (button || interactive) spawnRipple(event);
      return;
    }
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    spawnRipple(event);
    spawnDataBurst(event);
    applyCardSelection(card);
  }

  function bindSpotlight() {
    if (state.spotlightBound) return;
    state.spotlightBound = true;
    document.addEventListener('pointermove', spotlightMove, { passive: true });
    document.addEventListener('pointerout', spotlightOut, { passive: true });
    document.addEventListener('pointerout', onLockOut, { passive: true });
    document.addEventListener('pointerout', onGraphOut, { passive: true });
    document.addEventListener('pointerover', onLockOver, { passive: true });
    document.addEventListener('pointerover', onGraphOver, { passive: true });
    document.addEventListener('pointerdown', onCardPointerDown, { passive: true });
    document.addEventListener('click', onUnlockClick, true);
    window.addEventListener('scroll', scheduleReadRails, { passive: true });
    window.addEventListener('resize', scheduleReadRails, { passive: true });
    window.addEventListener('scroll', repositionLock, { passive: true });
    window.addEventListener('resize', repositionLock, { passive: true });
  }

  function spotlightMove(event) {
    if (!state.mounted) return;
    if (!state.reducedMotion && window.innerWidth > 760) {
      const root = document.documentElement;
      root.style.setProperty('--hud-grid-x', `${((event.clientX / state.width) - 0.5) * 18}px`);
      root.style.setProperty('--hud-grid-y', `${((event.clientY / state.height) - 0.5) * 8}px`);
    }
    const card = event.target.closest?.(CARD_SELECTOR);
    if (!card) return;
    if (state.spotTarget !== card) {
      state.spotTarget = card;
      card.style.setProperty('--hud-spot-x', '50%');
      card.style.setProperty('--hud-spot-y', '50%');
    }
    if (state.spotFrame) return;
    state.spotFrame = window.requestAnimationFrame(() => {
      state.spotFrame = 0;
      if (!card.isConnected) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
      card.style.setProperty('--hud-spot-x', `${x.toFixed(1)}%`);
      card.style.setProperty('--hud-spot-y', `${y.toFixed(1)}%`);
      if (!state.reducedMotion) {
        card.style.setProperty('--hud-tilt-y', `${((x / 50) - 1) * 7.5}deg`);
        card.style.setProperty('--hud-tilt-x', `${((y / 50) - 1) * -6}deg`);
      }
      if (window.innerWidth <= 760 || state.reducedMotion) {
        card.style.setProperty('--hud-tilt-x', '0deg');
        card.style.setProperty('--hud-tilt-y', '0deg');
      }
      state.spotTarget = card;
    });
  }

  function mount() {
    if (state.mounted) {
      ensureRing();
      return;
    }
    state.mounted = true;
    state.reducedMotion = prefersReducedMotion();

    if (!document.querySelector('.hud-backdrop')) {
      state.backdrop = document.createElement('div');
      state.backdrop.className = 'hud-backdrop';
      state.backdrop.setAttribute('aria-hidden', 'true');
      document.body.appendChild(state.backdrop);
    }

    ensureGrid3d();
    ensureScanDish();
    ensureHudLock();

    if (!document.querySelector('.hud-canvas')) {
      state.canvas = document.createElement('canvas');
      state.canvas.className = 'hud-canvas';
      state.canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(state.canvas);
      state.ctx = state.canvas.getContext('2d', { alpha: true });
      resizeCanvas();
      state.onResize = () => resizeCanvas();
      window.addEventListener('resize', state.onResize, { passive: true });
      startCanvas();
    }

    ensureTelemetry();
    ensureDecor();
    bindSpotlight();

    state.onVisibility = () => {
      if (document.hidden) {
        stopCanvas();
        window.clearTimeout(state.telemetryTimer);
      } else {
        startCanvas();
        if (state.telemetry) {
          window.clearTimeout(state.telemetryTimer);
          tickTelemetry();
        }
      }
    };
    document.addEventListener('visibilitychange', state.onVisibility);

    state.onHash = () => scheduleRing();
    window.addEventListener('hashchange', state.onHash);

    state.motionMedia = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    state.onMotion = (event) => {
      state.reducedMotion = event.matches;
      if (event.matches) stopCanvas();
      else startCanvas();
    };
    state.motionMedia?.addEventListener?.('change', state.onMotion);

    state.observer = new MutationObserver(() => scheduleRing());
    const app = document.getElementById('app');
    if (app) state.observer.observe(app, { childList: true, subtree: false });

    ensureRing();
  }

  function unmount() {
    if (!state.mounted) return;
    state.mounted = false;
    stopCanvas();
    window.clearTimeout(state.routeTimer);
    window.clearTimeout(state.telemetryTimer);
    if (state.onResize) window.removeEventListener('resize', state.onResize);
    if (state.onVisibility) document.removeEventListener('visibilitychange', state.onVisibility);
    if (state.onHash) window.removeEventListener('hashchange', state.onHash);
    if (state.motionMedia && state.onMotion) state.motionMedia.removeEventListener?.('change', state.onMotion);
    if (state.spotlightBound) {
      document.removeEventListener('pointermove', spotlightMove);
      document.removeEventListener('pointerout', spotlightOut);
      document.removeEventListener('pointerout', onLockOut);
      document.removeEventListener('pointerout', onGraphOut);
      document.removeEventListener('pointerover', onLockOver);
      document.removeEventListener('pointerover', onGraphOver);
      document.removeEventListener('pointerdown', onCardPointerDown);
      document.removeEventListener('click', onUnlockClick, true);
      window.removeEventListener('scroll', scheduleReadRails);
      window.removeEventListener('resize', scheduleReadRails);
      window.removeEventListener('scroll', repositionLock);
      window.removeEventListener('resize', repositionLock);
      state.spotlightBound = false;
    }
    state.chronoObserver?.disconnect();
    state.chronoObserver = null;
    window.cancelAnimationFrame(state.readFrame);
    state.readFrame = 0;
    window.cancelAnimationFrame(state.typingFrame);
    state.typingFrame = 0;
    state.typingNodes = [];
    state.readRails = [];
    state.pendingUnlock = null;
    document.querySelectorAll('.hud-read-rail').forEach((node) => node.remove());
    clearGraphFocus(document.querySelector('.relationship-graph.has-hud-focus'));
    window.cancelAnimationFrame(state.spotFrame);
    state.spotFrame = 0;
    state.spotTarget = null;
    window.clearTimeout(state.selectionTimer);
    state.selectionTimer = 0;
    state.rippleTimers.forEach((timer) => window.clearTimeout(timer));
    state.rippleTimers = [];
    document.querySelectorAll('.hud-ripple, .hud-data-burst, .hud-warning-tag, .hud-corner-cluster, .hud-scan').forEach((node) => node.remove());
    document.querySelectorAll('.dossier-sheet > .hud-col-left, .dossier-sheet > .hud-col-right').forEach((column) => {
      const sheet = column.parentElement;
      if (!sheet) return;
      while (column.firstChild) sheet.insertBefore(column.firstChild, column);
      column.remove();
    });
    document.querySelectorAll('.is-hud-selected, .hud-dimmed, .is-hud-current, .is-hud-focus, .is-hud-edge-focus').forEach((node) => node.classList.remove('is-hud-selected', 'hud-dimmed', 'is-hud-current', 'is-hud-focus', 'is-hud-edge-focus'));
    state.grid3d?.remove();
    state.grid3d = null;
    state.scanDish?.remove();
    state.scanDish = null;
    state.hudLock?.remove();
    state.hudLock = null;
    state.lockTarget = null;
    document.documentElement.style.removeProperty('--hud-grid-x');
    document.documentElement.style.removeProperty('--hud-grid-y');
    if (state.observer) state.observer.disconnect();
    state.observer = null;
    state.onResize = null;
    state.onVisibility = null;
    state.onHash = null;
    state.onMotion = null;
    state.motionMedia = null;
    state.telemetry?.remove();
    state.telemetry = null;
    state.bookFrame?.remove();
    state.bookFrame = null;
    state.radar?.remove();
    state.radar = null;
    state.backdrop?.remove();
    state.backdrop = null;
    state.canvas?.remove();
    state.canvas = null;
    state.ctx = null;
    state.particles = [];
    document.querySelectorAll('.hud-instrument').forEach((node) => node.remove());
  }

  window.HUDTheme = {
    mount,
    unmount,
    ensureRing,
    get mounted() { return state.mounted; }
  };

  if (document.documentElement.dataset.theme === 'hud') mount();
})();
