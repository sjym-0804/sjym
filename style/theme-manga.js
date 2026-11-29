/* ==========================================================================
   黑白漫章 · manga 动态层
   分镜拍桌入场、页面翻页、黑白冲击、详情三栏归组。
   ========================================================================== */

(function () {
  'use strict';

  const PANEL_SELECTOR = [
    '.archive-card', '.record', '.chrono-card', '.mission-card',
    '.document-card', '.faction-card', '.galaxy-card', '.data-card',
    '.stack-card', '.term-entry', '.overview-block', '.detail-section',
    '.profile-layout', '.dossier-cover', '.interviewer-bag', '.archive-purpose'
  ].join(', ');
  const state = {
    mounted: false,
    appObserver: null,
    refreshTimer: 0,
    mountTimer: 0,
    turnTimer: 0,
    flashTimer: 0,
    reduced: false
  };

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function decoratePanels() {
    const panels = Array.from(document.querySelectorAll(PANEL_SELECTOR)).filter((panel) => !panel.closest('.editor-drawer'));
    panels.forEach((panel, index) => {
      if (!panel.classList.contains('manga-panel')) {
        panel.classList.add('manga-panel');
        panel.style.setProperty('--manga-index', String(Math.min(index, 8)));
        panel.style.setProperty('--manga-rest-rot', index % 2 ? '0.45deg' : '-0.35deg');
      }
    });
  }

  function decorateDossier() {
    const sheet = document.querySelector('.dossier-sheet');
    if (!sheet) return;
    let left = sheet.querySelector(':scope > .manga-col-left');
    let center = sheet.querySelector(':scope > .manga-col-center');
    let right = sheet.querySelector(':scope > .manga-col-right');
    if (!left || !center || !right) {
      const leftCol = document.createElement('div');
      leftCol.className = 'manga-col-left';
      const centerCol = document.createElement('div');
      centerCol.className = 'manga-col-center';
      const rightCol = document.createElement('div');
      rightCol.className = 'manga-col-right';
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
  }

  function flashScreen() {
    if (state.reduced) return;
    document.querySelector('.manga-flash')?.remove();
    const flash = document.createElement('span');
    flash.className = 'manga-flash';
    flash.setAttribute('aria-hidden', 'true');
    document.body.appendChild(flash);
    window.clearTimeout(state.flashTimer);
    state.flashTimer = window.setTimeout(() => flash.remove(), 280);
  }

  function turnPage() {
    if (state.reduced) return;
    const book = document.querySelector('.book');
    if (!book) return;
    book.classList.remove('manga-page-turn');
    void book.offsetWidth;
    book.classList.add('manga-page-turn');
    window.clearTimeout(state.turnTimer);
    state.turnTimer = window.setTimeout(() => book.classList.remove('manga-page-turn'), 620);
  }

  function onImpactClick(event) {
    if (!state.mounted) return;
    const impact = event.target.closest?.('[data-unlock-level], [data-action="try-interviewer"], [data-action="open-dossier"], [data-action="data-export-full"]');
    if (!impact) return;
    flashScreen();
    if (impact.matches('[data-action="open-dossier"]')) turnPage();
  }

  function onRedactedClick(event) {
    if (!state.mounted) return;
    const field = event.target.closest?.('[data-secret-key], .redacted-field');
    if (!field) return;
    field.classList.add('is-erasing');
    window.setTimeout(() => field.classList.remove('is-erasing'), 420);
  }

  function onOpenDossier(event) {
    const button = event.target.closest?.('[data-action="open-dossier"]');
    if (!button) return;
    window.setTimeout(refresh, 160);
    window.setTimeout(refresh, 460);
  }

  function refresh() {
    if (!state.mounted) return;
    decorateDossier();
    decoratePanels();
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
    if (document.documentElement.dataset.theme !== 'manga' || state.mounted) return;
    state.mounted = true;
    state.reduced = reducedMotion();
    observeApp();
    document.addEventListener('click', onImpactClick, true);
    document.addEventListener('click', onRedactedClick, true);
    document.addEventListener('click', onOpenDossier, true);
    refresh();
    window.clearTimeout(state.mountTimer);
    state.mountTimer = window.setTimeout(refresh, 260);
  }

  function unmount() {
    if (!state.mounted) return;
    state.mounted = false;
    window.clearTimeout(state.refreshTimer);
    window.clearTimeout(state.mountTimer);
    window.clearTimeout(state.turnTimer);
    window.clearTimeout(state.flashTimer);
    state.appObserver?.disconnect();
    state.appObserver = null;
    document.removeEventListener('click', onImpactClick, true);
    document.removeEventListener('click', onRedactedClick, true);
    document.removeEventListener('click', onOpenDossier, true);
    document.querySelectorAll('.dossier-sheet > .manga-col-left, .dossier-sheet > .manga-col-center, .dossier-sheet > .manga-col-right').forEach((column) => {
      const sheet = column.parentElement;
      if (!sheet) return;
      while (column.firstChild) sheet.insertBefore(column.firstChild, column);
      column.remove();
    });
    document.querySelectorAll('.manga-flash').forEach((node) => node.remove());
    document.querySelectorAll('.manga-panel, .manga-page-turn, .is-erasing').forEach((node) => node.classList.remove('manga-panel', 'manga-page-turn', 'is-erasing'));
  }

  window.MangaTheme = { mount, unmount, refresh, get mounted() { return state.mounted; } };

  if (document.documentElement.dataset.theme === 'manga') mount();
})();
