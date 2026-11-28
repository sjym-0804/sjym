/* ==========================================================================
   经典档案主题 · 物理层
   --------------------------------------------------------------------------
   仅在 html[data-theme="classic"] 下挂载。
   纸尘、纸张倾倒、打字机、盖章、牛皮纸夹与索引卡翻面均在这里完成。
   ========================================================================== */

(function () {
  'use strict';

  const CARD_SELECTOR = [
    '.archive-card', '.record', '.timeline-card', '.chrono-card',
    '.document-card', '.mission-card', '.faction-card', '.galaxy-card',
    '.data-card', '.term-entry', '.stack-card', '.interviewer-bag', '.archive-purpose'
  ].join(', ');
  const state = {
    mounted: false,
    canvas: null,
    ctx: null,
    raf: 0,
    lastFrame: 0,
    dust: [],
    observer: null,
    typeObserver: null,
    appObserver: null,
    refreshTimer: 0,
    typing: [],
    typingFrame: 0,
    stampTimer: 0,
    pullTimer: 0,
    width: 0,
    height: 0,
    reduced: false
  };

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function createDustCanvas() {
    if (state.canvas) return;
    state.canvas = document.createElement('canvas');
    state.canvas.className = 'classic-dust';
    state.canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(state.canvas);
    state.ctx = state.canvas.getContext('2d', { alpha: true });
    resizeDust();
  }

  function makeDust() {
    const count = state.width < 700 ? 16 : 30;
    state.dust = Array.from({ length: count }, () => ({
      x: Math.random() * state.width,
      y: Math.random() * state.height,
      r: randomBetween(0.6, 2.4),
      driftX: randomBetween(-0.035, 0.035),
      driftY: randomBetween(-0.08, -0.015),
      alpha: randomBetween(0.08, 0.2),
      squash: randomBetween(0.5, 1.5),
      seed: Math.random() * Math.PI * 2
    }));
  }

  function resizeDust() {
    if (!state.canvas || !state.ctx) return;
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    state.canvas.width = Math.round(state.width * dpr);
    state.canvas.height = Math.round(state.height * dpr);
    state.canvas.style.width = `${state.width}px`;
    state.canvas.style.height = `${state.height}px`;
    state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeDust();
  }

  function drawDust(now) {
    if (!state.mounted || !state.ctx) return;
    state.raf = window.requestAnimationFrame(drawDust);
    if (document.hidden || state.reduced) return;
    if (now - state.lastFrame < 36) return;
    state.lastFrame = now;
    const ctx = state.ctx;
    ctx.clearRect(0, 0, state.width, state.height);
    ctx.filter = 'blur(2px)';
    state.dust.forEach((speck) => {
      speck.x += speck.driftX;
      speck.y += speck.driftY;
      if (speck.y < -8) {
        speck.y = state.height + 8;
        speck.x = Math.random() * state.width;
      }
      if (speck.x < -8) speck.x = state.width + 8;
      if (speck.x > state.width + 8) speck.x = -8;
      const points = 6;
      ctx.beginPath();
      for (let i = 0; i < points; i += 1) {
        const angle = (i / points) * Math.PI * 2 + speck.seed;
        const radius = speck.r * (0.65 + (i % 3) * 0.22);
        const px = speck.x + Math.cos(angle) * radius;
        const py = speck.y + Math.sin(angle) * radius * speck.squash;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(101, 76, 51, ${speck.alpha})`;
      ctx.fill();
    });
    ctx.filter = 'none';
  }

  function startDust() {
    if (!state.canvas || state.reduced) return;
    window.cancelAnimationFrame(state.raf);
    state.lastFrame = 0;
    state.raf = window.requestAnimationFrame(drawDust);
  }

  function stopDust() {
    window.cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  function decoratePapers() {
    const cards = Array.from(document.querySelectorAll(CARD_SELECTOR)).filter((card) => card.closest('.editor-drawer') === null);
    cards.forEach((card, index) => {
      if (!card.style.getPropertyValue('--classic-tilt')) {
        const tilt = randomBetween(-1.5, 0.5).toFixed(2);
        card.style.setProperty('--classic-tilt', `${tilt}deg`);
      }
      card.style.setProperty('--classic-delay', `${Math.min(index, 8) * 0.07}s`);
      card.classList.add('is-classic-fall');
    });
    document.querySelectorAll('.term-entry').forEach((entry) => decorateTerm(entry));
  }

  function decorateTerm(entry) {
    if (entry.querySelector(':scope > .classic-index-back')) return;
    const title = entry.querySelector('.term-entry-head h4, .term-entry-head b, h4');
    const definition = entry.querySelector('.term-definition');
    if (!definition) return;
    const back = document.createElement('div');
    back.className = 'classic-index-back';
    back.innerHTML = `<b>${title ? title.textContent.trim() : '索引卡'}</b><p></p>`;
    back.querySelector('p').textContent = definition.textContent.trim();
    entry.appendChild(back);
  }

  function decorateDossier() {
    const sheet = document.querySelector('.dossier-sheet');
    if (!sheet) return;
    let left = sheet.querySelector(':scope > .classic-col-left');
    let right = sheet.querySelector(':scope > .classic-col-right');
    if (!left || !right) {
      const leftCol = document.createElement('div');
      leftCol.className = 'classic-col-left';
      const rightCol = document.createElement('div');
      rightCol.className = 'classic-col-right';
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
    const leftSelector = '.superior-signature, .meta-grid, .character-location, .hobby-line, .quote-block, .soul-painting-card, .painting-chapter, .game-chapter, .if-chapter, .past-chapter, .skills-chapter';
    const rightSelector = '.profile-layout, .detail-section:not(.relationship-section), .appearance-chapter';
    Array.from(sheet.children).forEach((child) => {
      if (child === left || child === right || child.classList.contains('edit-corners')) return;
      if (child.matches(leftSelector)) left.appendChild(child);
      else if (child.matches(rightSelector)) right.appendChild(child);
    });
    const panels = Array.from(sheet.querySelectorAll('.classic-col-left > *, .classic-col-right > *, :scope > .unlock-chapter, :scope > .relationship-section, :scope > .relation-grid'));
    panels.forEach((panel, index) => {
      panel.classList.add('classic-panel');
      panel.style.setProperty('--classic-tilt', `${randomBetween(-1.5, 0.5).toFixed(2)}deg`);
      panel.style.setProperty('--classic-delay', `${Math.min(index, 8) * 0.07}s`);
    });
  }

  function onUnlockWax(event) {
    if (!state.mounted || state.reduced) return;
    const seal = event.target.closest?.('[data-unlock-level]');
    if (!seal) return;
    const wax = seal.querySelector('.unlock-wax');
    const stage = seal.closest('.unlock-stage');
    if (!wax || !stage) return;
    const rect = wax.getBoundingClientRect();
    for (let index = 0; index < 5; index += 1) {
      const fragment = document.createElement('span');
      fragment.className = 'classic-wax-fragment';
      fragment.style.left = `${rect.left + rect.width / 2}px`;
      fragment.style.top = `${rect.top + rect.height / 2}px`;
      fragment.style.setProperty('--wax-x', `${randomBetween(-48, 48)}px`);
      fragment.style.setProperty('--wax-y', `${randomBetween(18, 70)}px`);
      fragment.style.setProperty('--wax-r', `${randomBetween(-90, 90)}deg`);
      document.body.appendChild(fragment);
      window.setTimeout(() => fragment.remove(), 680);
    }
  }

  function setupInkReveal() {
    state.typeObserver?.disconnect();
    state.typeObserver = null;
    if (state.reduced) return;
    const paragraphs = Array.from(document.querySelectorAll('.prose p, .record-prose p, .archive-prose p')).filter((p) => p.textContent.trim().length > 60);
    state.typeObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-classic-ink');
        state.typeObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    paragraphs.forEach((p) => state.typeObserver.observe(p));
  }

  function createStamp(event) {
    if (!state.mounted) return;
    const stamp = document.createElement('span');
    stamp.className = 'classic-stamp';
    stamp.style.left = `${event.clientX}px`;
    stamp.style.top = `${event.clientY}px`;
    document.body.appendChild(stamp);
    const book = document.querySelector('.book');
    book?.classList.add('is-classic-shaking');
    window.clearTimeout(state.stampTimer);
    state.stampTimer = window.setTimeout(() => {
      stamp.remove();
      book?.classList.remove('is-classic-shaking');
    }, 760);
  }

  function onSaveClick(event) {
    if (!state.mounted) return;
    const button = event.target.closest?.('#saveEntityBtn, [data-action="save-entity"]');
    if (!button) return;
    createStamp(event);
  }

  function onTermClick(event) {
    if (!state.mounted) return;
    const entry = event.target.closest?.('.term-entry');
    if (!entry || event.target.closest('a, button, input, textarea, select')) return;
    if (!entry.querySelector(':scope > .classic-index-back')) return;
    entry.classList.toggle('is-classic-flipped');
  }

  function onFactionPointerDown(event) {
    if (!state.mounted) return;
    const card = event.target.closest?.('.faction-card');
    if (!card) return;
    card.classList.add('is-classic-pulled');
    window.clearTimeout(state.pullTimer);
    state.pullTimer = window.setTimeout(() => card.classList.remove('is-classic-pulled'), 620);
  }

  function onVisibility() {
    if (document.hidden) stopDust();
    else startDust();
  }

  function refresh() {
    if (!state.mounted) return;
    decoratePapers();
    decorateDossier();
    setupInkReveal();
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

  function mount() {
    if (document.documentElement.dataset.theme !== 'classic') return;
    if (state.mounted) return;
    state.mounted = true;
    state.reduced = prefersReducedMotion();
    createDustCanvas();
    if (!state.reduced) startDust();
    window.addEventListener('resize', resizeDust, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('click', onSaveClick, true);
    document.addEventListener('click', onTermClick);
    document.addEventListener('click', onUnlockWax, true);
    document.addEventListener('pointerdown', onFactionPointerDown, { passive: true });
    observeApp();
    refresh();
  }

  function unmount() {
    if (!state.mounted) return;
    state.mounted = false;
    stopDust();
    window.cancelAnimationFrame(state.typingFrame);
    state.typingFrame = 0;
    state.typing.forEach((entry) => {
      window.clearInterval(entry.timer);
      entry.nodes.forEach((item) => { item.node.nodeValue = item.text; });
      entry.element.classList.remove('is-classic-typing');
    });
    state.typing = [];
    window.clearTimeout(state.refreshTimer);
    window.clearTimeout(state.stampTimer);
    window.clearTimeout(state.pullTimer);
    state.observer?.disconnect();
    state.typeObserver?.disconnect();
    state.appObserver?.disconnect();
    state.observer = null;
    state.typeObserver = null;
    state.appObserver = null;
    window.removeEventListener('resize', resizeDust);
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('click', onSaveClick, true);
    document.removeEventListener('click', onTermClick);
    document.removeEventListener('click', onUnlockWax, true);
    document.removeEventListener('pointerdown', onFactionPointerDown);
    state.canvas?.remove();
    state.canvas = null;
    state.ctx = null;
    document.querySelectorAll('.classic-stamp, .classic-index-back, .classic-wax-fragment').forEach((node) => node.remove());
    document.querySelectorAll('.classic-panel').forEach((node) => node.classList.remove('classic-panel'));
    document.querySelectorAll('.dossier-sheet > .classic-col-left, .dossier-sheet > .classic-col-right').forEach((column) => {
      const sheet = column.parentElement;
      if (!sheet) return;
      while (column.firstChild) sheet.insertBefore(column.firstChild, column);
      column.remove();
    });
    document.querySelectorAll('.is-classic-fall, .is-classic-flipped, .is-classic-pulled, .is-classic-shaking, .is-classic-ink').forEach((node) => node.classList.remove('is-classic-fall', 'is-classic-flipped', 'is-classic-pulled', 'is-classic-shaking', 'is-classic-ink'));
  }

  window.ClassicTheme = { mount, unmount, refresh, get mounted() { return state.mounted; } };

  if (document.documentElement.dataset.theme === 'classic') mount();
})();
