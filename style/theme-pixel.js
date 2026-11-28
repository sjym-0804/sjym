/* ==========================================================================
   NEO-PIXEL · 像素街机 2.0 动态层
   只在 html[data-theme="pixel"] 下挂载。
   不包含打字机：文字由 CSS 百叶窗遮罩整块显现。
   ========================================================================== */

(function () {
  'use strict';

  const CARD_SELECTOR = [
    '.archive-card', '.record', '.timeline-card', '.chrono-card',
    '.document-card', '.mission-card', '.faction-card', '.galaxy-card',
    '.data-card', '.stack-card', '.term-entry', '.overview-block',
    '.detail-section', '.profile-layout', '.dossier-cover', '.archive-chapter'
  ].join(', ');
  const GLYPHS = ['✦', '❤', '◆', '✧', '▪'];
  const state = {
    mounted: false,
    particles: null,
    observer: null,
    appObserver: null,
    refreshTimer: 0,
    resizeTimer: 0,
    revealTimers: [],
    scanTimers: [],
    wireLayer: null,
    graph: null,
    graphBound: false,
    wipeTimer: 0,
    reduced: false
  };

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeParticles() {
    if (state.particles || state.reduced) return;
    const layer = document.createElement('div');
    layer.className = 'pixel-particles';
    layer.setAttribute('aria-hidden', 'true');
    const count = window.innerWidth < 700 ? 14 : 24;
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement('i');
      particle.textContent = GLYPHS[i % GLYPHS.length];
      particle.style.left = `${randomBetween(2, 98)}vw`;
      particle.style.fontSize = `${randomBetween(7, 14)}px`;
      particle.style.animationDelay = `${randomBetween(-16, 0)}s`;
      particle.style.animationDuration = `${randomBetween(9, 18)}s`;
      particle.style.opacity = `${randomBetween(0.2, 0.62)}`;
      layer.appendChild(particle);
    }
    document.body.appendChild(layer);
    state.particles = layer;
  }

  function addBoot(panel, index) {
    if (!panel || panel.classList.contains('pixel-boot')) return;
    panel.classList.add(index % 2 === 0 ? 'pixel-enter-left' : 'pixel-enter-right');
    const scan = document.createElement('span');
    scan.className = 'pixel-scan';
    scan.setAttribute('aria-hidden', 'true');
    panel.appendChild(scan);
    const timer = window.setTimeout(() => {
      scan.remove();
      panel.classList.remove('pixel-enter-left', 'pixel-enter-right');
    }, 620);
    state.scanTimers.push(timer);
  }

  function decoratePanels() {
    const panels = Array.from(document.querySelectorAll(CARD_SELECTOR)).filter((panel) => !panel.closest('.editor-drawer'));
    panels.forEach((panel, index) => addBoot(panel, index));
  }

  function clearRevealTimers() {
    state.revealTimers.forEach((timer) => window.clearTimeout(timer));
    state.revealTimers = [];
  }

  function setupTextReveal() {
    state.observer?.disconnect();
    state.observer = null;
    if (state.reduced) return;
    const paragraphs = Array.from(document.querySelectorAll('.prose p, .record-prose p, .archive-prose p')).filter((p) => p.textContent.trim().length > 50);
    state.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const node = entry.target;
        node.classList.add('pixel-text-in');
        const timer = window.setTimeout(() => node.classList.remove('pixel-text-in'), 380);
        state.revealTimers.push(timer);
        state.observer.unobserve(node);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    paragraphs.forEach((p) => state.observer.observe(p));
  }

  function decorateDossier() {
    const sheet = document.querySelector('.dossier-sheet');
    if (!sheet) return;
    let left = sheet.querySelector(':scope > .pixel-col-left');
    let right = sheet.querySelector(':scope > .pixel-col-right');
    if (!left || !right) {
      const leftCol = document.createElement('div');
      leftCol.className = 'pixel-col-left';
      const rightCol = document.createElement('div');
      rightCol.className = 'pixel-col-right';
      const anchor = sheet.querySelector(':scope > .sheet-head') || sheet.firstElementChild;
      if (anchor) {
        anchor.after(leftCol);
        leftCol.after(rightCol);
      } else {
        sheet.append(leftCol, rightCol);
      }
      left = leftCol;
      right = rightCol;
    }
    const leftSelector = '.superior-signature, .meta-grid, .character-location, .hobby-line, .quote-block, .painting-chapter, .game-chapter, .if-chapter, .past-chapter, .skills-chapter';
    const rightSelector = '.profile-layout, .detail-section:not(.relationship-section), .appearance-chapter';
    Array.from(sheet.children).forEach((child) => {
      if (child === left || child === right || child.classList.contains('edit-corners')) return;
      if (child.matches(leftSelector)) left.appendChild(child);
      else if (child.matches(rightSelector)) right.appendChild(child);
    });
  }

  function clearWires() {
    state.wireLayer?.remove();
    state.wireLayer = null;
    state.graph = null;
  }

  function makeWireSegment(layer, x, y, width, height, vertical, edge) {
    const seg = document.createElement('span');
    seg.className = `pixel-wire-seg${vertical ? ' pixel-wire-seg--v' : ''}`;
    seg.style.left = `${x}px`;
    seg.style.top = `${y}px`;
    if (vertical) seg.style.height = `${height}px`;
    else seg.style.width = `${width}px`;
    seg.dataset.wireA = edge.a;
    seg.dataset.wireB = edge.b;
    layer.appendChild(seg);
    const packet = document.createElement('span');
    packet.className = `pixel-wire-packet${vertical ? ' pixel-wire-packet--v' : ''}`;
    packet.style.left = `${x}px`;
    packet.style.top = `${y}px`;
    packet.dataset.wireA = edge.a;
    packet.dataset.wireB = edge.b;
    layer.appendChild(packet);
  }

  function setupWires() {
    clearWires();
    const graph = document.querySelector('.relationship-graph');
    if (!graph) return;
    const svg = graph.querySelector('.relationship-edges');
    if (!svg) return;
    const nodes = Array.from(graph.querySelectorAll('.graph-node[data-character-id]'));
    if (!nodes.length) return;
    const graphRect = graph.getBoundingClientRect();
    const points = new Map();
    nodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      points.set(node.dataset.characterId, {
        x: rect.left - graphRect.left + rect.width / 2,
        y: rect.top - graphRect.top + rect.height / 2
      });
    });
    const edges = Array.from(svg.querySelectorAll('.relationship-edge'));
    if (!edges.length) return;
    const layer = document.createElement('div');
    layer.className = 'pixel-wire-layer';
    const graphWidth = graphRect.width;
    const graphHeight = graphRect.height;
    edges.forEach((edge, index) => {
      const from = points.get(edge.dataset.relationshipA);
      const to = points.get(edge.dataset.relationshipB);
      if (!from || !to) return;
      const wire = { a: edge.dataset.relationshipA, b: edge.dataset.relationshipB };
      const midX = Math.min(Math.max((from.x + to.x) / 2 + ((index % 3) - 1) * 28, 10), graphWidth - 10);
      makeWireSegment(layer, Math.min(from.x, midX), from.y, Math.abs(midX - from.x), 4, false, wire);
      makeWireSegment(layer, midX, Math.min(from.y, to.y), 4, Math.abs(to.y - from.y), true, wire);
      makeWireSegment(layer, Math.min(midX, to.x), to.y, Math.abs(to.x - midX), 4, false, wire);
    });
    graph.appendChild(layer);
    state.wireLayer = layer;
    state.graph = graph;
    if (!graph.dataset.pixelWireBound) {
      graph.dataset.pixelWireBound = '1';
      graph.addEventListener('pointerover', onGraphNodeOver);
      graph.addEventListener('pointerout', onGraphNodeOut);
    }
  }

  function setWireActive(graph, id, active) {
    if (!graph) return;
    graph.querySelectorAll('.pixel-wire-seg, .pixel-wire-packet').forEach((node) => {
      if (node.dataset.wireA !== id && node.dataset.wireB !== id) return;
      node.classList.toggle('is-active', active);
    });
  }

  function onGraphNodeOver(event) {
    const node = event.target.closest?.('.graph-node[data-character-id]');
    if (!node || !state.graph) return;
    state.graph.classList.add('has-pixel-focus');
    setWireActive(state.graph, node.dataset.characterId, true);
  }

  function onGraphNodeOut(event) {
    const node = event.target.closest?.('.graph-node[data-character-id]');
    if (!node || !state.graph) return;
    state.graph.classList.remove('has-pixel-focus');
    setWireActive(state.graph, node.dataset.characterId, false);
  }

  function spawnPaintSpark(card) {
    if (state.reduced) return;
    const frame = card.querySelector('.painting-frame');
    if (!frame) return;
    for (let i = 0; i < 4; i += 1) {
      const spark = document.createElement('span');
      spark.className = 'pixel-paint-spark';
      spark.textContent = i % 2 === 0 ? '✦' : '❤';
      spark.style.left = `${randomBetween(18, 82)}%`;
      spark.style.top = `${randomBetween(20, 70)}%`;
      spark.style.color = i % 2 === 0 ? '#00e7f2' : '#ff2d9e';
      spark.style.animationDelay = `${i * 70}ms`;
      frame.appendChild(spark);
      window.setTimeout(() => spark.remove(), 900);
    }
  }

  function onPaintEnter(event) {
    const card = event.target.closest?.('.soul-painting-card');
    if (!card) return;
    if (event.relatedTarget && card.contains(event.relatedTarget)) return;
    spawnPaintSpark(card);
  }

  function onDeniedClick(event) {
    const button = event.target.closest?.('[data-action="try-mission"]');
    if (!button) return;
    const card = button.closest('.mission-card');
    if (!card) return;
    card.classList.add('is-denied');
    window.setTimeout(() => card.classList.remove('is-denied'), 520);
  }

  function makeWipe(x, y) {
    if (state.reduced) return;
    document.querySelector('.pixel-wipe')?.remove();
    const columns = 16;
    const rows = 10;
    const layer = document.createElement('div');
    layer.className = 'pixel-wipe';
    layer.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
    layer.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    const col = Math.min(columns - 1, Math.max(0, Math.floor((x / window.innerWidth) * columns)));
    const row = Math.min(rows - 1, Math.max(0, Math.floor((y / window.innerHeight) * rows)));
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < columns; c += 1) {
        const cell = document.createElement('i');
        cell.style.animationDelay = `${Math.min(0.3, (Math.abs(c - col) + Math.abs(r - row)) * 0.015)}s`;
        layer.appendChild(cell);
      }
    }
    document.body.appendChild(layer);
    window.clearTimeout(state.wipeTimer);
    state.wipeTimer = window.setTimeout(() => layer.remove(), 900);
  }

  function onWipeClick(event) {
    if (!state.mounted) return;
    const themeOption = event.target.closest?.('.theme-option');
    const openDossier = event.target.closest?.('[data-action="open-dossier"]');
    if (!themeOption && !openDossier) return;
    makeWipe(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2);
  }

  function refresh() {
    if (!state.mounted) return;
    decorateDossier();
    decoratePanels();
    setupTextReveal();
    setupWires();
  }

  function observeApp() {
    state.appObserver?.disconnect();
    const app = document.getElementById('app');
    if (!app) return;
    state.appObserver = new MutationObserver(() => {
      window.clearTimeout(state.refreshTimer);
      state.refreshTimer = window.setTimeout(refresh, 80);
    });
    state.appObserver.observe(app, { childList: true, subtree: false });
  }

  function onResize() {
    window.clearTimeout(state.resizeTimer);
    state.resizeTimer = window.setTimeout(() => {
      if (!state.mounted) return;
      setupWires();
    }, 140);
  }

  function mount() {
    if (document.documentElement.dataset.theme !== 'pixel' || state.mounted) return;
    state.mounted = true;
    state.reduced = reducedMotion();
    makeParticles();
    observeApp();
    document.addEventListener('pointerover', onPaintEnter, { passive: true });
    document.addEventListener('click', onDeniedClick, true);
    document.addEventListener('click', onWipeClick, true);
    window.addEventListener('resize', onResize, { passive: true });
    refresh();
    makeWipe(window.innerWidth / 2, window.innerHeight / 2);
  }

  function unmount() {
    if (!state.mounted) return;
    state.mounted = false;
    window.clearTimeout(state.refreshTimer);
    window.clearTimeout(state.resizeTimer);
    window.clearTimeout(state.wipeTimer);
    clearRevealTimers();
    state.scanTimers.forEach((timer) => window.clearTimeout(timer));
    state.scanTimers = [];
    state.appObserver?.disconnect();
    state.observer?.disconnect();
    state.appObserver = null;
    state.observer = null;
    state.particles?.remove();
    state.particles = null;
    clearWires();
    document.removeEventListener('pointerover', onPaintEnter);
    document.removeEventListener('click', onDeniedClick, true);
    document.removeEventListener('click', onWipeClick, true);
    window.removeEventListener('resize', onResize);
    document.querySelectorAll('.pixel-wipe, .pixel-scan, .pixel-paint-spark').forEach((node) => node.remove());
    document.querySelectorAll('.pixel-boot, .pixel-enter-left, .pixel-enter-right, .pixel-text-in, .is-denied').forEach((node) => node.classList.remove('pixel-boot', 'pixel-enter-left', 'pixel-enter-right', 'pixel-text-in', 'is-denied'));
    document.querySelectorAll('.dossier-sheet > .pixel-col-left, .dossier-sheet > .pixel-col-right').forEach((column) => {
      const sheet = column.parentElement;
      if (!sheet) return;
      while (column.firstChild) sheet.insertBefore(column.firstChild, column);
      column.remove();
    });
  }

  window.PixelTheme = { mount, unmount, refresh, get mounted() { return state.mounted; } };

  if (document.documentElement.dataset.theme === 'pixel') mount();
})();
