/* ==========================================================================
   甜酷果冻 · candy 动态层
   气泡、果冻按压、鼠标光影、时间轴点亮、势力倾斜和关系光纤。
   ========================================================================== */

(function () {
  'use strict';

  const CARD_SELECTOR = '.archive-card, .record, .chrono-card, .mission-card, .faction-card, .document-card, .detail-section, .stack-card, .term-entry, .overview-block, .archive-purpose, .interviewer-bag, .dossier-cover, .archive-chapter, .profile-layout';
  const state = {
    mounted: false,
    bubbles: null,
    timelineObserver: null,
    appObserver: null,
    refreshTimer: 0,
    resizeTimer: 0,
    pressTimers: new WeakMap(),
    pointerFrame: 0,
    pointerX: 0,
    pointerY: 0,
    relationBound: false,
    sparkTimer: 0,
    reduced: false,
    orbit: null,
    orbitRaf: 0,
    brownianRaf: 0,
    factionTags: [],
    goo: null,
    mountTimer: 0
  };

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeBubbles() {
    if (state.bubbles || state.reduced) return;
    const layer = document.createElement('div');
    layer.className = 'candy-bubbles';
    layer.setAttribute('aria-hidden', 'true');
    const count = window.innerWidth < 700 ? 10 : 18;
    for (let i = 0; i < count; i += 1) {
      const bubble = document.createElement('i');
      const size = randomBetween(8, 28);
      bubble.style.left = `${randomBetween(2, 96)}vw`;
      bubble.style.bottom = `${randomBetween(-10, 18)}vh`;
      bubble.style.width = `${size}px`;
      bubble.style.height = `${size}px`;
      bubble.style.animationDelay = `${randomBetween(-14, 0)}s`;
      bubble.style.animationDuration = `${randomBetween(11, 20)}s`;
      bubble.style.opacity = `${randomBetween(0.25, 0.62)}`;
      layer.appendChild(bubble);
    }
    document.body.appendChild(layer);
    state.bubbles = layer;
  }

  function installGooFilter() {
    if (state.goo || document.getElementById('candy-goo-svg')) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.id = 'candy-goo-svg';
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.innerHTML = `
      <defs>
        <filter id="candy-goo" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur"/>
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" result="goo"/>
          <feBlend in="SourceGraphic" in2="goo"/>
        </filter>
      </defs>`;
    document.body.appendChild(svg);
    state.goo = svg;
  }

  function decorateInteractive() {
    const cards = Array.from(document.querySelectorAll(CARD_SELECTOR));
    cards.forEach((card, index) => {
      if (!card.dataset.candyRot) {
        card.dataset.candyRot = '1';
        card.style.setProperty('--candy-rot', `${randomBetween(-0.75, 0.75).toFixed(2)}deg`);
      }
      if (!card.querySelector(':scope > .candy-refract')) {
        const refract = document.createElement('span');
        refract.className = 'candy-refract';
        refract.setAttribute('aria-hidden', 'true');
        card.appendChild(refract);
      }
      card.classList.add('candy-tilt-card');
    });
    document.querySelectorAll('.section-actions').forEach((group) => group.classList.add('candy-goo'));
    installGooFilter();
  }

  function onRefractMove(event) {
    if (state.reduced) return;
    const card = event.target.closest?.(CARD_SELECTOR);
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
    card.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
  }


  function setPointerLight(x, y) {
    state.pointerX = x;
    state.pointerY = y;
    if (state.pointerFrame) return;
    state.pointerFrame = window.requestAnimationFrame(() => {
      state.pointerFrame = 0;
      if (!state.mounted) return;
      document.documentElement.style.setProperty('--candy-mx', `${(state.pointerX / window.innerWidth) * 100}%`);
      document.documentElement.style.setProperty('--candy-my', `${(state.pointerY / window.innerHeight) * 100}%`);
    });
  }

  function onPointerMove(event) {
    setPointerLight(event.clientX, event.clientY);
  }

  function pressTarget(target) {
    return target.closest?.('.archive-card, .record, .chrono-card, .mission-card, .faction-card, .document-card, .detail-section, .stack-card, .btn, button, .text-link');
  }

  function onPointerDown(event) {
    const target = pressTarget(event.target);
    if (!target) return;
    target.classList.add('is-jelly-pressed');
    window.clearTimeout(state.pressTimers.get(target));
    state.pressTimers.set(target, window.setTimeout(() => {
      target.classList.remove('is-jelly-pressed');
    }, 260));
  }

  function onPointerUp(event) {
    const target = pressTarget(event.target);
    if (!target) return;
    window.clearTimeout(state.pressTimers.get(target));
    target.classList.remove('is-jelly-pressed');
  }

  function setupTimeline() {
    state.timelineObserver?.disconnect();
    state.timelineObserver = null;
    if (state.reduced) return;
    const cards = Array.from(document.querySelectorAll('.chrono-card, .timeline-card'));
    if (!cards.length) return;
    state.timelineObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-lit');
        const node = entry.target.closest('.chrono-row')?.querySelector('.chrono-node');
        node?.classList.add('is-lit');
        state.timelineObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -18% 0px', threshold: 0.25 });
    cards.forEach((card) => state.timelineObserver.observe(card));
  }

  function setupOrbit() {
    state.orbit?.remove();
    state.orbit = null;
    const rows = document.querySelector('.chrono-rows');
    if (!rows) return;
    const rect = rows.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.classList.add('candy-orbit');
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const path = `M 28 0 C ${width * 0.28} ${height * 0.16}, ${width * 0.02} ${height * 0.34}, ${width * 0.2} ${height * 0.5} S ${width * 0.3} ${height * 0.8}, 28 ${height}`;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML = `
      <defs>
        <linearGradient id="candy-orbit-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#00f5d4"/>
          <stop offset=".5" stop-color="#9d4edd"/>
          <stop offset="1" stop-color="#ff7eb3"/>
        </linearGradient>
      </defs>
      <path class="orbit-glow" d="${path}"/>
      <path d="${path}"/>`;
    rows.insertBefore(svg, rows.firstChild);
    state.orbit = svg;
    updateParallax();
  }

  function updateParallax() {
    if (!state.mounted || state.reduced) return;
    const nodes = document.querySelectorAll('.chrono-node');
    const center = window.innerHeight / 2;
    nodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > window.innerHeight + 100) return;
      const offset = Math.max(-11, Math.min(11, (rect.top - center) * -0.045));
      node.style.setProperty('--candy-parallax', `${offset.toFixed(2)}px`);
    });
  }

  function onScrollParallax() {
    if (state.orbitRaf) return;
    state.orbitRaf = window.requestAnimationFrame(() => {
      state.orbitRaf = 0;
      updateParallax();
      updateCopyParallax();
    });
  }

  function setupBrownian() {
    window.cancelAnimationFrame(state.brownianRaf);
    state.brownianRaf = 0;
    state.factionTags = [];
    if (state.reduced) return;
    document.querySelectorAll('.faction-card .tag-row span').forEach((tag) => {
      state.factionTags.push({
        node: tag,
        x: 0,
        y: 0,
        vx: randomBetween(-0.16, 0.16),
        vy: randomBetween(-0.09, 0.09)
      });
    });
    if (!state.factionTags.length) return;
    let last = 0;
    const step = (now) => {
      if (!state.mounted) return;
      state.brownianRaf = window.requestAnimationFrame(step);
      if (now - last < 42) return;
      last = now;
      state.factionTags.forEach((tag) => {
        if (!tag.node.isConnected) return;
        tag.x += tag.vx;
        tag.y += tag.vy;
        if (tag.x > 8 || tag.x < -8) tag.vx *= -1;
        if (tag.y > 4 || tag.y < -4) tag.vy *= -1;
        tag.x = Math.max(-8, Math.min(8, tag.x));
        tag.y = Math.max(-4, Math.min(4, tag.y));
        tag.node.style.translate = `${tag.x.toFixed(2)}px ${tag.y.toFixed(2)}px`;
      });
    };
    state.brownianRaf = window.requestAnimationFrame(step);
  }

  function decorateDossier() {
    const sheet = document.querySelector('.dossier-sheet');
    if (!sheet) return;
    let left = sheet.querySelector(':scope > .candy-col-left');
    let center = sheet.querySelector(':scope > .candy-col-center');
    let right = sheet.querySelector(':scope > .candy-col-right');
    if (!left || !center || !right) {
      const leftCol = document.createElement('div');
      leftCol.className = 'candy-col-left';
      const centerCol = document.createElement('div');
      centerCol.className = 'candy-col-center';
      const rightCol = document.createElement('div');
      rightCol.className = 'candy-col-right';
      const anchor = sheet.querySelector(':scope > .sheet-head') || sheet.firstElementChild;
      if (anchor) {
        anchor.after(leftCol);
        leftCol.after(centerCol);
        centerCol.after(rightCol);
      } else {
        sheet.append(leftCol, centerCol, rightCol);
      }
      left = leftCol;
      center = centerCol;
      right = rightCol;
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
    splitCandyName();
  }

  function splitCandyName() {
    if (state.reduced) return;
    const name = document.querySelector('.dossier-cover .dossier-name');
    if (!name || name.dataset.candySplit === '1') return;
    const text = name.textContent.trim();
    if (!text) return;
    name.dataset.candyName = text;
    name.dataset.candySplit = '1';
    name.setAttribute('aria-label', text);
    name.textContent = '';
    Array.from(text).forEach((char, index) => {
      if (char === ' ') {
        const space = document.createElement('span');
        space.className = 'candy-space';
        space.setAttribute('aria-hidden', 'true');
        name.appendChild(space);
        return;
      }
      const span = document.createElement('span');
      span.className = 'candy-char';
      span.setAttribute('aria-hidden', 'true');
      span.style.setProperty('--i', String(index));
      span.textContent = char;
      name.appendChild(span);
    });
  }

  function onTiltMove(event) {
    if (state.reduced) return;
    const card = event.target.closest?.('.candy-tilt-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--tilt-x', `${(-y * 4.5).toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${(x * 4.5).toFixed(2)}deg`);
    card.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
    card.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
  }

  function onTiltLeave(event) {
    const card = event.target.closest?.('.candy-tilt-card');
    if (!card) return;
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
  }

  function updateCopyParallax() {
    if (!state.mounted || state.reduced) return;
    const center = window.innerHeight / 2;
    document.querySelectorAll('.dossier-sheet .prose').forEach((copy) => {
      const rect = copy.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const offset = Math.max(-4, Math.min(4, (rect.top - center) * 0.012));
      copy.style.setProperty('--candy-copy-y', `${offset.toFixed(2)}px`);
    });
  }


  function onFactionMove(event) {
    if (state.reduced) return;
    const card = event.target.closest?.('.faction-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--tilt-x', `${(-y * 7).toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${(x * 8).toFixed(2)}deg`);
  }

  function onFactionLeave(event) {
    const card = event.target.closest?.('.faction-card');
    if (!card) return;
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
  }

  function onOpenDossier(event) {
    const button = event.target.closest?.('[data-action="open-dossier"]');
    if (!button) return;
    window.setTimeout(refresh, 160);
    window.setTimeout(refresh, 460);
  }


  function onMissionClick(event) {
    const button = event.target.closest?.('[data-action="try-mission"]');
    if (!button) return;
    const card = button.closest('.mission-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--ripple-x', `${event.clientX - rect.left}px`);
    card.style.setProperty('--ripple-y', `${event.clientY - rect.top}px`);
    card.classList.add('is-ripple', 'is-torn');
    window.setTimeout(() => {
      card.classList.remove('is-ripple');
      card.classList.remove('is-torn');
    }, 900);
  }

  function burstConfetti(x, y, count) {
    if (state.reduced) return;
    const total = count || 24;
    for (let i = 0; i < total; i += 1) {
      const piece = document.createElement('i');
      piece.className = 'candy-confetti';
      piece.style.left = `${x}px`;
      piece.style.top = `${y}px`;
      const angle = randomBetween(0, Math.PI * 2);
      const distance = randomBetween(35, 150);
      piece.style.setProperty('--cx', `${Math.cos(angle) * distance}px`);
      piece.style.setProperty('--cy', `${Math.sin(angle) * distance + randomBetween(30, 120)}px`);
      piece.style.setProperty('--cr', `${randomBetween(-360, 360)}deg`);
      piece.style.background = ['#ff7eb3', '#00f5d4', '#9d4edd', '#ffe14d'][i % 4];
      piece.style.animationDelay = `${randomBetween(0, 90)}ms`;
      document.body.appendChild(piece);
      window.setTimeout(() => piece.remove(), 1300);
    }
  }

  function onRedactedClick(event) {
    const field = event.target.closest?.('.redacted-field');
    if (!field) return;
    burstConfetti(event.clientX, event.clientY, 18);
  }

  function spawnSparks(anchor) {
    if (state.reduced) return;
    const rect = anchor.getBoundingClientRect();
    for (let i = 0; i < 8; i += 1) {
      const spark = document.createElement('i');
      spark.className = 'candy-spark';
      spark.style.left = `${rect.left + rect.width / 2}px`;
      spark.style.top = `${rect.top + rect.height / 2}px`;
      spark.style.setProperty('--sx', `${randomBetween(-70, 70)}px`);
      spark.style.setProperty('--sy', `${randomBetween(-90, -24)}px`);
      spark.style.background = i % 3 === 0 ? '#00f5d4' : i % 3 === 1 ? '#9d4edd' : '#ff7eb3';
      spark.style.animationDelay = `${i * 24}ms`;
      document.body.appendChild(spark);
      window.setTimeout(() => spark.remove(), 900);
    }
  }

  function onUnlockClick(event) {
    const seal = event.target.closest?.('[data-unlock-level]');
    if (!seal) return;
    spawnSparks(seal.querySelector('.unlock-wax') || seal);
    burstConfetti(event.clientX, event.clientY, 30);
  }

  function ensureRelationGradient(svg) {
    if (!svg || svg.querySelector('#candy-edge-gradient')) return;
    const ns = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(ns, 'defs');
    const gradient = document.createElementNS(ns, 'linearGradient');
    gradient.setAttribute('id', 'candy-edge-gradient');
    gradient.setAttribute('x1', '0%');
    gradient.setAttribute('y1', '0%');
    gradient.setAttribute('x2', '100%');
    gradient.setAttribute('y2', '100%');
    [['0%', '#ff7eb3'], ['48%', '#9d4edd'], ['100%', '#00f5d4']].forEach(([offset, color]) => {
      const stop = document.createElementNS(ns, 'stop');
      stop.setAttribute('offset', offset);
      stop.setAttribute('stop-color', color);
      gradient.appendChild(stop);
    });
    defs.appendChild(gradient);
    svg.insertBefore(defs, svg.firstChild);
    svg.querySelectorAll('.relationship-edge').forEach((edge) => {
      edge.style.stroke = 'url(#candy-edge-gradient)';
    });
  }

  function setRelationFocus(graph, id) {
    graph.classList.toggle('has-candy-focus', Boolean(id));
    graph.querySelectorAll('.graph-node[data-character-id]').forEach((node) => {
      node.classList.toggle('is-candy-dim', Boolean(id) && node.dataset.characterId !== id);
    });
    graph.querySelectorAll('.relationship-edge').forEach((edge) => {
      const active = Boolean(id) && (edge.dataset.relationshipA === id || edge.dataset.relationshipB === id);
      edge.classList.toggle('is-candy-active', active);
    });
  }

  function onGraphOver(event) {
    const graph = event.target.closest?.('.relationship-graph');
    if (!graph) return;
    const node = event.target.closest?.('.graph-node[data-character-id]');
    if (!node) return;
    setRelationFocus(graph, node.dataset.characterId);
  }

  function onGraphOut(event) {
    const graph = event.target.closest?.('.relationship-graph');
    if (!graph) return;
    const related = event.relatedTarget && graph.contains(event.relatedTarget) ? event.relatedTarget.closest?.('.graph-node[data-character-id]') : null;
    if (related) {
      setRelationFocus(graph, related.dataset.characterId);
      return;
    }
    setRelationFocus(graph, '');
  }

  function onGraphMove(event) {
    const graph = event.target.closest?.('.relationship-graph');
    if (!graph || state.reduced) return;
    const rect = graph.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    graph.querySelectorAll('.graph-node[data-character-id]').forEach((node) => {
      const nodeRect = node.getBoundingClientRect();
      const x = nodeRect.left - rect.left + nodeRect.width / 2;
      const y = nodeRect.top - rect.top + nodeRect.height / 2;
      const dx = x - mx;
      const dy = y - my;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (!dist || dist > 140) {
        node.style.setProperty('--repel-x', '0px');
        node.style.setProperty('--repel-y', '0px');
        return;
      }
      const force = (1 - dist / 140) * 14;
      node.style.setProperty('--repel-x', `${(dx / dist) * force}px`);
      node.style.setProperty('--repel-y', `${(dy / dist) * force}px`);
    });
  }

  function onGraphLeave(event) {
    const graph = event.target.closest?.('.relationship-graph');
    if (!graph) return;
    graph.querySelectorAll('.graph-node[data-character-id]').forEach((node) => {
      node.style.setProperty('--repel-x', '0px');
      node.style.setProperty('--repel-y', '0px');
    });
  }

  function onGraphClick(event) {
    const graph = event.target.closest?.('.relationship-graph');
    if (!graph) return;
    const node = event.target.closest?.('.graph-node[data-character-id]');
    if (!node) return;
    const rect = graph.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    const ring = document.createElement('span');
    ring.className = 'candy-pulse-ring';
    ring.style.left = `${nodeRect.left - rect.left + nodeRect.width / 2 - 10}px`;
    ring.style.top = `${nodeRect.top - rect.top + nodeRect.height / 2 - 10}px`;
    graph.appendChild(ring);
    window.setTimeout(() => ring.remove(), 950);
    graph.querySelectorAll('.graph-node[data-character-id]').forEach((item) => {
      item.classList.remove('is-pulsed');
      void item.offsetWidth;
      item.classList.add('is-pulsed');
      window.setTimeout(() => item.classList.remove('is-pulsed'), 850);
    });
  }

  function setupRelations() {
    const graph = document.querySelector('.relationship-graph');
    if (!graph) return;
    ensureRelationGradient(graph.querySelector('.relationship-edges'));
    if (!graph.dataset.candyBound) {
      graph.dataset.candyBound = '1';
      graph.addEventListener('pointerover', onGraphOver);
      graph.addEventListener('pointerout', onGraphOut);
      graph.addEventListener('pointermove', onGraphMove);
      graph.addEventListener('pointerleave', onGraphLeave);
      graph.addEventListener('click', onGraphClick);
    }
  }

  function onToggle(event) {
    const details = event.target;
    if (!details.matches?.('.geo-galaxy, .geo-planet')) return;
    if (!details.open) return;
    details.classList.remove('is-candy-burst');
    void details.offsetWidth;
    details.classList.add('is-candy-burst');
    window.setTimeout(() => details.classList.remove('is-candy-burst'), 720);
  }

  function onResize() {
    window.clearTimeout(state.resizeTimer);
    state.resizeTimer = window.setTimeout(() => {
      if (!state.mounted) return;
      setupOrbit();
      setupRelations();
    }, 140);
  }


  function refresh() {
    if (!state.mounted) return;
    makeBubbles();
    decorateDossier();
    decorateInteractive();
    setupTimeline();
    setupOrbit();
    setupBrownian();
    setupRelations();
  }

  function observeApp() {
    state.appObserver?.disconnect();
    const app = document.getElementById('app');
    if (!app) return;
    state.appObserver = new MutationObserver(() => {
      window.clearTimeout(state.refreshTimer);
      state.refreshTimer = window.setTimeout(refresh, 90);
    });
    state.appObserver.observe(app, { childList: true, subtree: false });
  }

  function mount() {
    if (document.documentElement.dataset.theme !== 'candy' || state.mounted) return;
    state.mounted = true;
    state.reduced = reducedMotion();
    makeBubbles();
    observeApp();
    refresh();
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointermove', onRefractMove, { passive: true });
    document.addEventListener('pointermove', onTiltMove, { passive: true });
    document.addEventListener('pointerout', onTiltLeave, { passive: true });
    window.addEventListener('scroll', onScrollParallax, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointerover', onFactionMove, { passive: true });
    document.addEventListener('pointerout', onFactionLeave, { passive: true });
    document.addEventListener('click', onMissionClick, true);
    document.addEventListener('click', onUnlockClick, true);
    document.addEventListener('click', onRedactedClick, true);
    document.addEventListener('click', onOpenDossier, true);
    document.addEventListener('toggle', onToggle, true);
    window.addEventListener('resize', onResize, { passive: true });
    window.clearTimeout(state.mountTimer);
    state.mountTimer = window.setTimeout(refresh, 260);
  }

  function unmount() {
    if (!state.mounted) return;
    state.mounted = false;
    window.clearTimeout(state.refreshTimer);
    window.clearTimeout(state.resizeTimer);
    window.clearTimeout(state.mountTimer);
    window.cancelAnimationFrame(state.pointerFrame);
    state.pointerFrame = 0;
    state.timelineObserver?.disconnect();
    state.appObserver?.disconnect();
    state.timelineObserver = null;
    state.appObserver = null;
    window.cancelAnimationFrame(state.orbitRaf);
    window.cancelAnimationFrame(state.brownianRaf);
    state.orbitRaf = 0;
    state.brownianRaf = 0;
    state.orbit?.remove();
    state.orbit = null;
    state.factionTags.forEach((tag) => { tag.node.style.translate = ''; });
    state.factionTags = [];
    state.goo?.remove();
    state.goo = null;
    state.bubbles?.remove();
    state.bubbles = null;
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointermove', onRefractMove);
    document.removeEventListener('pointermove', onTiltMove);
    document.removeEventListener('pointerout', onTiltLeave);
    window.removeEventListener('scroll', onScrollParallax);
    document.removeEventListener('pointerdown', onPointerDown);
    document.removeEventListener('pointerup', onPointerUp);
    document.removeEventListener('pointerover', onFactionMove);
    document.removeEventListener('pointerout', onFactionLeave);
    document.removeEventListener('click', onMissionClick, true);
    document.removeEventListener('click', onUnlockClick, true);
    document.removeEventListener('click', onRedactedClick, true);
    document.removeEventListener('click', onOpenDossier, true);
    document.removeEventListener('toggle', onToggle, true);
    window.removeEventListener('resize', onResize);
    document.querySelectorAll('.is-jelly-pressed, .is-ripple, .is-lit, .is-candy-active, .is-candy-dim, .is-candy-burst, .is-torn, .is-pulsed').forEach((node) => node.classList.remove('is-jelly-pressed', 'is-ripple', 'is-lit', 'is-candy-active', 'is-candy-dim', 'is-candy-burst', 'is-torn', 'is-pulsed'));
    document.querySelectorAll('.candy-spark, .candy-confetti, .candy-pulse-ring, .candy-orbit, .candy-refract').forEach((node) => node.remove());
    document.querySelectorAll('.candy-goo').forEach((node) => node.classList.remove('candy-goo'));
    document.querySelectorAll('.dossier-sheet > .candy-col-left, .dossier-sheet > .candy-col-center, .dossier-sheet > .candy-col-right').forEach((column) => {
      const sheet = column.parentElement;
      if (!sheet) return;
      while (column.firstChild) sheet.insertBefore(column.firstChild, column);
      column.remove();
    });
    document.querySelectorAll('.dossier-name[data-candy-split="1"]').forEach((name) => {
      if (name.dataset.candyName) name.textContent = name.dataset.candyName;
      delete name.dataset.candySplit;
      delete name.dataset.candyName;
    });
    document.querySelectorAll('.relationship-graph').forEach((graph) => graph.classList.remove('has-candy-focus'));
    document.querySelectorAll('.graph-node').forEach((node) => {
      node.style.removeProperty('--repel-x');
      node.style.removeProperty('--repel-y');
    });
  }

  window.CandyTheme = { mount, unmount, refresh, get mounted() { return state.mounted; } };

  if (document.documentElement.dataset.theme === 'candy') mount();
})();
