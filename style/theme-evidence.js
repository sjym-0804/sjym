/* ==========================================================================
   刑侦悬疑 · evidence 动态层
   证据板散落、图钉/胶带、红色线索、放大镜、手电筒、印章与幻灯片。
   只在 html[data-theme="evidence"] 下运行。
   ========================================================================== */

(function () {
  'use strict';

  const CARD_SELECTOR = [
    '.archive-card', '.timeline-card', '.chrono-card', '.document-card',
    '.mission-card', '.faction-card', '.galaxy-card', '.data-card',
    '.term-entry', '.overview-block', '.detail-section', '.profile-layout',
    '.appearance-chapter', '.past-chapter', '.if-chapter', '.hero-seal-card'
  ].join(', ');
  const STRING_CONTAINER_SELECTOR = '.chrono-timeline, .relationship-graph';
  const ZOOM_SELECTOR = '.soul-painting-card, .archive-card, .document-card, .chrono-card, .dossier-cover .prose, .dossier-sheet .prose, .photo-frame';

  const state = {
    mounted: false,
    reduced: false,
    appObserver: null,
    resizeObserver: null,
    refreshTimer: 0,
    markObserver: null,
    marks: new WeakSet(),
    stringSvg: null,
    stringPaths: [],
    hoveredCard: null,
    lens: null,
    lensClone: null,
    lensSource: null,
    flashlight: null,
    pointerX: 0,
    pointerY: 0,
    lensX: 0,
    lensY: 0,
    raf: 0,
    drag: null,
    dragMoved: false,
    projectorTimer: 0,
    stampTimer: 0,
    evidenceStack: null,
    evidencePaths: [],
    evidenceZoomTimer: 0
  };

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function setVars(node, vars) {
    Object.keys(vars).forEach((key) => node.style.setProperty(key, vars[key]));
  }

  /* ------------------------------------------------------------------ */
  /* 人物线索板                                                          */
  /* ------------------------------------------------------------------ */

  function evidenceBoardCards() {
    const grid = document.querySelector('.character-archive-grid.is-stacked');
    if (!grid) return { grid: null, cards: [] };
    return { grid, cards: Array.from(grid.querySelectorAll('.archive-card')) };
  }

  function evidenceVariant(index) {
    return ['clipping', 'photo', 'file'][index % 3];
  }

  function clearEvidenceBoards() {
    window.clearTimeout(state.evidenceZoomTimer);
    document.querySelectorAll('.evidence-zoom-backdrop, .evidence-zoom-card').forEach((node) => node.remove());
    state.evidenceZoomTimer = 0;
    state.evidencePaths = [];
    document.querySelectorAll('.evidence-board .archive-card').forEach((card) => {
      card.classList.remove(
        'evidence-board-card',
        'evidence-card--clipping',
        'evidence-card--photo',
        'evidence-card--file'
      );
      const origin = card._evidenceOrigin;
      if (origin?.parent?.isConnected) {
        origin.parent.insertBefore(card, origin.next || null);
      }
      card.style.removeProperty('--ev-left');
      card.style.removeProperty('--ev-top');
      card.style.removeProperty('--ev-rot-board');
      card.style.removeProperty('--ev-z');
      delete card.dataset.evidenceVariant;
      delete card.dataset.evidenceRotation;
      delete card.dataset.evidenceStringBound;
      delete card._evidenceOrigin;
    });
    if (state.evidenceStack) state.evidenceStack.remove();
    state.evidenceStack = null;
    document.querySelectorAll('.character-archive-grid.evidence-board-origin').forEach((grid) => {
      grid.classList.remove('evidence-board-origin');
      grid.style.removeProperty('display');
      delete grid.dataset.evidenceBoard;
    });
  }

  function evidenceBoardPoint(card, inner) {
    const cardRect = card.getBoundingClientRect();
    const innerRect = inner.getBoundingClientRect();
    return {
      x: cardRect.left - innerRect.left + cardRect.width / 2,
      y: cardRect.top - innerRect.top + 10
    };
  }

  function tautEvidencePath(path, taut) {
    const x1 = Number(path.dataset.x1);
    const y1 = Number(path.dataset.y1);
    const x2 = Number(path.dataset.x2);
    const y2 = Number(path.dataset.y2);
    const sag = Number(path.dataset.sag || 24);
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const controlY = midY + (taut ? 1.5 : sag);
    path.setAttribute('d', `M ${x1} ${y1} Q ${midX} ${controlY} ${x2} ${y2}`);
    path.classList.toggle('is-taut', taut);
  }

  function drawEvidenceStrings(board) {
    const inner = board.querySelector('.evidence-board-inner');
    if (!inner) return;
    const cards = Array.from(inner.querySelectorAll('.archive-card'));
    const oldSvg = inner.querySelector('.evidence-board-string-layer');
    oldSvg?.remove();
    const width = Math.max(1, inner.clientWidth);
    const height = Math.max(1, inner.clientHeight);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'evidence-board-string-layer');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('aria-hidden', 'true');
    const points = cards.map((card) => evidenceBoardPoint(card, inner));
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
      [0, 3], [1, 4], [2, 5]
    ].filter(([from, to]) => points[from] && points[to]);
    const paths = [];
    edges.forEach(([from, to], index) => {
      const a = points[from];
      const b = points[to];
      const distance = Math.hypot(b.x - a.x, b.y - a.y);
      const sag = Math.max(14, Math.min(56, distance * randomBetween(0.08, 0.14)));
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'evidence-board-string');
      path.dataset.from = String(from);
      path.dataset.to = String(to);
      path.dataset.x1 = String(a.x);
      path.dataset.y1 = String(a.y);
      path.dataset.x2 = String(b.x);
      path.dataset.y2 = String(b.y);
      path.dataset.sag = String(sag);
      tautEvidencePath(path, false);
      svg.appendChild(path);
      paths.push(path);

      if (index % 2 === 0) {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('class', 'evidence-board-blood-dot');
        dot.setAttribute('cx', String((a.x + b.x) / 2 + randomBetween(-8, 8)));
        dot.setAttribute('cy', String((a.y + b.y) / 2 + sag * 0.55));
        dot.setAttribute('r', String(randomBetween(1.1, 2.4)));
        svg.appendChild(dot);
      }
    });
    inner.prepend(svg);
    board._evidencePaths = paths;

    cards.forEach((card, index) => {
      if (card.dataset.evidenceStringBound === '1') return;
      card.dataset.evidenceStringBound = '1';
      const loosen = () => {
        (board._evidencePaths || []).forEach((path) => tautEvidencePath(path, false));
      };
      const tighten = () => {
        (board._evidencePaths || []).forEach((path) => {
          tautEvidencePath(path, Number(path.dataset.from) === index || Number(path.dataset.to) === index);
        });
      };
      card.addEventListener('pointerenter', tighten);
      card.addEventListener('pointerleave', loosen);
      card.addEventListener('focus', tighten);
      card.addEventListener('blur', loosen);
    });
  }

  function refreshEvidenceStrings() {
    document.querySelectorAll('.evidence-board').forEach((board) => drawEvidenceStrings(board));
  }

  function zoomEvidenceCard(card, href) {
    if (state.reduced) {
      window.location.hash = href;
      return;
    }
    document.querySelectorAll('.evidence-zoom-backdrop, .evidence-zoom-card').forEach((node) => node.remove());
    const rect = card.getBoundingClientRect();
    const backdrop = document.createElement('div');
    backdrop.className = 'evidence-zoom-backdrop';
    document.body.appendChild(backdrop);
    const ghost = card.cloneNode(true);
    ghost.className = `evidence-zoom-card evidence-zoom-card--${card.dataset.evidenceVariant || 'file'}`;
    ghost.style.left = `${rect.left}px`;
    ghost.style.top = `${rect.top}px`;
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.transform = `rotate(${card.dataset.evidenceRotation || '0deg'})`;
    document.body.appendChild(ghost);
    window.requestAnimationFrame(() => {
      ghost.classList.add('is-zoomed');
      backdrop.classList.add('is-visible');
    });
    state.evidenceZoomTimer = window.setTimeout(() => {
      window.location.hash = href;
      window.setTimeout(() => {
        ghost.remove();
        backdrop.remove();
        state.evidenceZoomTimer = 0;
      }, 180);
    }, 460);
  }

  function onEvidenceBoardClick(event) {
    if (!state.mounted) return;
    const card = event.target.closest?.('.evidence-board .archive-card');
    if (!card) return;
    if (event.target.closest('.edit-actions, .edit-btn, [data-action="open-editor"], [data-action="delete-entity"]')) return;
    const link = card.querySelector('.archive-card-link');
    if (!link) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    zoomEvidenceCard(card, link.getAttribute('href') || '#/characters');
  }

  function decorateEvidenceBoards() {
    const { grid, cards } = evidenceBoardCards();
    if (!grid) {
      clearEvidenceBoards();
      return;
    }
    if (grid.dataset.evidenceBoard === '1' && state.evidenceStack) return;
    if (!cards.length) {
      clearEvidenceBoards();
      return;
    }

    clearEvidenceBoards();
    grid.classList.add('evidence-board-origin');
    grid.style.setProperty('display', 'none', 'important');
    grid.dataset.evidenceBoard = '1';

    const stack = document.createElement('div');
    stack.className = 'evidence-board-stack';
    const mobile = window.innerWidth <= 900;
    const columns = mobile ? 2 : 3;
    const boardHeight = mobile ? 880 : 760;

    for (let start = 0; start < cards.length; start += 6) {
      const group = cards.slice(start, start + 6);
      const board = document.createElement('section');
      board.className = 'evidence-board';
      board.setAttribute('aria-label', `人物线索板 · 第 ${Math.floor(start / 6) + 1} 组`);
      const inner = document.createElement('div');
      inner.className = 'evidence-board-inner';
      inner.style.setProperty('--ev-board-h', `${boardHeight}px`);
      inner.style.setProperty('--ev-card-w', mobile ? '40%' : '18%');
      inner.style.setProperty('--ev-card-h', mobile ? '24%' : '27.5%');

      const label = document.createElement('span');
      label.className = 'evidence-board-label';
      label.textContent = `CASE BOARD // GROUP ${String(Math.floor(start / 6) + 1).padStart(2, '0')} // 6 ITEMS`;
      inner.appendChild(label);

      const rows = Math.ceil(group.length / columns);
      group.forEach((card, localIndex) => {
        const column = localIndex % columns;
        const row = Math.floor(localIndex / columns);
        const columnCenters = columns === 2 ? [27, 73] : [20, 48, 76];
        const rowCenters = rows === 1 ? [50] : (rows === 2 ? [30, 66] : [19, 50, 81]);
        const baseX = columnCenters[column] ?? ((column + 0.5) / columns) * 100;
        const baseY = rowCenters[row] ?? ((row + 0.5) / rows) * 100;
        const cardWidth = mobile ? 40 : 18;
        const cardHeight = mobile ? 24 : 27.5;
        const left = clamp(baseX - cardWidth / 2 + randomBetween(-7.2, 7.2), 2.5, 100 - cardWidth - 2.5);
        const top = clamp(baseY - cardHeight / 2 + randomBetween(-5.8, 5.8), 4, 100 - cardHeight - 4);
        const rotation = randomBetween(-12, 12);
        const variant = evidenceVariant(localIndex + start);
        card.classList.add('evidence-board-card', `evidence-card--${variant}`);
        card.dataset.evidenceVariant = variant;
        card.dataset.evidenceRotation = `${rotation.toFixed(2)}deg`;
        card._evidenceOrigin = { parent: card.parentElement, next: card.nextSibling };
        card.style.setProperty('--ev-left', `${left.toFixed(2)}%`);
        card.style.setProperty('--ev-top', `${top.toFixed(2)}%`);
        card.style.setProperty('--ev-rot-board', `${rotation.toFixed(2)}deg`);
        card.style.setProperty('--ev-z', String(2 + Math.floor(Math.random() * 6)));
        if (!card.querySelector('.evidence-board-pin')) {
          const pin = document.createElement('span');
          pin.className = 'evidence-board-pin';
          pin.setAttribute('aria-hidden', 'true');
          card.appendChild(pin);
        }
        inner.appendChild(card);
      });
      board.appendChild(inner);
      stack.appendChild(board);
      window.requestAnimationFrame(() => drawEvidenceStrings(board));
    }

    state.evidenceStack = stack;
    grid.after(stack);
    window.requestAnimationFrame(() => {
      stack.querySelectorAll('.evidence-board').forEach((board) => drawEvidenceStrings(board));
    });
  }

  /* ------------------------------------------------------------------ */
  /* 散落 / 拖拽                                                         */
  /* ------------------------------------------------------------------ */

  function scatterCards() {
    document.querySelectorAll(CARD_SELECTOR).forEach((card, index) => {
      if (card.closest('.editor-drawer') || card.dataset.evScatter === '1') return;
      card.dataset.evScatter = '1';
      card.style.setProperty('--ev-rot', `${randomBetween(-7.5, 7.5).toFixed(2)}deg`);
      card.style.setProperty('--ev-x', `${randomBetween(-5, 5).toFixed(1)}px`);
      card.style.setProperty('--ev-y', `${randomBetween(-4, 4).toFixed(1)}px`);
      card.style.setProperty('--ev-z', String(2 + (index % 12)));
    });
  }

  function onPointerDown(event) {
    if (state.reduced || event.pointerType !== 'mouse' || event.button !== 0) return;
    const card = event.target.closest?.(CARD_SELECTOR);
    if (!card || card.closest('.editor-drawer')) return;
    if (event.target.closest('a, button, input, textarea, select, .prose, [role="button"]')) return;
    state.drag = {
      card,
      startX: event.clientX,
      startY: event.clientY,
      x: parseFloat(card.style.getPropertyValue('--ev-x')) || 0,
      y: parseFloat(card.style.getPropertyValue('--ev-y')) || 0
    };
    state.dragMoved = false;
    card.classList.add('is-evidence-dragging');
    card.setPointerCapture?.(event.pointerId);
  }

  function onDragMove(event) {
    if (!state.drag) return;
    const dx = event.clientX - state.drag.startX;
    const dy = event.clientY - state.drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 5) state.dragMoved = true;
    state.drag.card.style.setProperty('--ev-x', `${state.drag.x + dx}px`);
    state.drag.card.style.setProperty('--ev-y', `${state.drag.y + dy}px`);
  }

  function onPointerUp() {
    if (!state.drag) return;
    const card = state.drag.card;
    card.classList.remove('is-evidence-dragging');
    state.drag = null;
    window.setTimeout(() => { state.dragMoved = false; }, 40);
  }

  function suppressDraggedClick(event) {
    if (!state.dragMoved) return;
    event.preventDefault();
    event.stopPropagation();
    state.dragMoved = false;
  }

  /* ------------------------------------------------------------------ */
  /* 详情三栏                                                             */
  /* ------------------------------------------------------------------ */

  function decorateDossier() {
    const sheet = document.querySelector('.dossier-sheet');
    if (!sheet) return;
    let left = sheet.querySelector(':scope > .evidence-col-left');
    let center = sheet.querySelector(':scope > .evidence-col-center');
    let right = sheet.querySelector(':scope > .evidence-col-right');
    if (!left || !center || !right) {
      left = document.createElement('div');
      left.className = 'evidence-col-left';
      center = document.createElement('div');
      center.className = 'evidence-col-center';
      right = document.createElement('div');
      right.className = 'evidence-col-right';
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
  /* 红笔圈注                                                             */
  /* ------------------------------------------------------------------ */

  function markClues() {
    document.querySelectorAll('.highlight-red').forEach((mark) => {
      if (state.marks.has(mark) || mark.closest('.editor-drawer')) return;
      state.marks.add(mark);
      mark.classList.add('evidence-mark');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'evidence-mark-circle');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M 6 57 C 8 17, 88 8, 95 48 C 100 86, 23 96, 5 63 C 1 54, 3 43, 7 34');
      path.setAttribute('pathLength', '1');
      svg.appendChild(path);
      mark.appendChild(svg);
      if (state.markObserver) state.markObserver.observe(mark);
      else mark.classList.add('is-circled');
    });
  }

  /* ------------------------------------------------------------------ */
  /* 红线 / 红绳                                                         */
  /* ------------------------------------------------------------------ */

  function containerCards(container) {
    if (container.matches('.relationship-graph')) {
      return Array.from(container.querySelectorAll('.graph-node')).filter((node) => node.getClientRects().length);
    }
    return Array.from(container.querySelectorAll('.chrono-card')).filter((node) => node.getClientRects().length);
  }

  function clearStrings() {
    document.querySelectorAll('.evidence-string-layer').forEach((layer) => layer.remove());
    state.stringSvg = null;
    state.stringPaths = [];
  }

  function drawStrings() {
    clearStrings();
    const containers = Array.from(document.querySelectorAll(STRING_CONTAINER_SELECTOR)).filter((container) => container.querySelector('.chrono-card, .graph-node'));
    containers.forEach((container) => {
      const cards = containerCards(container);
      if (cards.length < 2) return;
      const base = container.getBoundingClientRect();
      if (!base.width || !base.height) return;
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'evidence-string-layer');
      svg.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`);
      svg.setAttribute('aria-hidden', 'true');
      const points = cards.map((card, index) => {
        card.dataset.evStringIndex = String(index);
        const rect = card.getBoundingClientRect();
        return {
          x: rect.left - base.left + rect.width / 2,
          y: rect.top - base.top + rect.height / 2
        };
      });
      points.forEach((from, index) => {
        const to = points[index + 1];
        if (!to) return;
        const sag = 18 + Math.abs(from.x - to.x) * 0.035;
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('class', 'evidence-string');
        path.setAttribute('d', `M ${from.x} ${from.y} C ${from.x + (to.x - from.x) * 0.3} ${from.y + sag}, ${from.x + (to.x - from.x) * 0.7} ${to.y + sag}, ${to.x} ${to.y}`);
        path.dataset.from = String(index);
        path.dataset.to = String(index + 1);
        path.dataset.base = path.getAttribute('d');
        path.dataset.taut = `M ${from.x} ${from.y} C ${from.x + (to.x - from.x) * 0.35} ${from.y + 4}, ${from.x + (to.x - from.x) * 0.65} ${to.y + 4}, ${to.x} ${to.y}`;
        svg.appendChild(path);
        state.stringPaths.push(path);
      });
      container.appendChild(svg);
    });
  }

  function bindStringHover() {
    document.querySelectorAll('.chrono-card, .graph-node').forEach((card, index) => {
      if (card.dataset.evStringBound === '1') return;
      card.dataset.evStringBound = '1';
      card.addEventListener('pointerenter', () => {
        const cardIndex = Number(card.dataset.evStringIndex || index);
        state.stringPaths.forEach((path) => {
          const active = Number(path.dataset.from) === cardIndex || Number(path.dataset.to) === cardIndex;
          path.classList.toggle('is-taut', active);
          if (active && path.dataset.taut) path.setAttribute('d', path.dataset.taut);
        });
      });
      card.addEventListener('pointerleave', () => {
        state.stringPaths.forEach((path) => {
          path.classList.remove('is-taut');
          if (path.dataset.base) path.setAttribute('d', path.dataset.base);
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* 放大镜 / 手电筒                                                     */
  /* ------------------------------------------------------------------ */

  function createLens() {
    if (state.lens) return;
    const lens = document.createElement('div');
    lens.className = 'evidence-lens';
    lens.setAttribute('aria-hidden', 'true');
    const clone = document.createElement('div');
    clone.className = 'evidence-lens-clone';
    lens.appendChild(clone);
    document.body.appendChild(lens);
    state.lens = lens;
    state.lensClone = clone;
  }

  function setLensSource(target) {
    if (!state.lensClone || state.reduced) return;
    const source = target.closest?.(ZOOM_SELECTOR);
    if (!source) return;
    if (state.lensSource === source && state.lensClone.firstChild) return;
    state.lensSource = source;
    state.lensClone.textContent = '';
    try {
      const clone = source.cloneNode(true);
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      clone.querySelectorAll('a, button, input, select, textarea').forEach((node) => {
        node.setAttribute('tabindex', '-1');
        node.setAttribute('aria-hidden', 'true');
      });
      clone.classList.add('evidence-lens-source');
      clone.style.width = `${source.getBoundingClientRect().width}px`;
      clone.style.height = `${source.getBoundingClientRect().height}px`;
      state.lensClone.appendChild(clone);
    } catch (_) {
      state.lensClone.textContent = '';
    }
  }

  function positionLens(event) {
    if (!state.lens) return;
    const target = event.target.closest?.(ZOOM_SELECTOR);
    if (!target || state.reduced || window.matchMedia('(hover: none)').matches) {
      state.lens.classList.remove('is-visible');
      state.lensSource = null;
      return;
    }
    const rect = target.getBoundingClientRect();
    const x = event.clientX;
    const y = event.clientY;
    const rx = clamp((x - rect.left) / Math.max(rect.width, 1), 0, 1);
    const ry = clamp((y - rect.top) / Math.max(rect.height, 1), 0, 1);
    setLensSource(target);
    const inner = state.lensClone?.firstElementChild;
    if (inner) {
      const lensSize = 154;
      const scale = 1.42;
      const left = lensSize / 2 - rx * rect.width * scale;
      const top = lensSize / 2 - ry * rect.height * scale;
      inner.style.left = `${left}px`;
      inner.style.top = `${top}px`;
      inner.style.transform = `scale(${scale})`;
    }
    state.lens.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    state.lens.classList.add('is-visible');
  }

  function onScenePointerMove(event) {
    state.pointerX = event.clientX;
    state.pointerY = event.clientY;
    if (!state.raf) {
      state.raf = window.requestAnimationFrame(() => {
        state.raf = 0;
        if (state.flashlight) {
          state.flashlight.style.setProperty('--ev-x', `${state.pointerX}px`);
          state.flashlight.style.setProperty('--ev-y', `${state.pointerY}px`);
        }
        if (state.lens) positionLens(event);
      });
    }
  }

  function onPointerLeave() {
    if (state.lens) state.lens.classList.remove('is-visible');
    state.lensSource = null;
  }

  /* ------------------------------------------------------------------ */
  /* 印章 / 幻灯机                                                       */
  /* ------------------------------------------------------------------ */

  function stampAt(x, y, label) {
    if (state.reduced) return;
    document.querySelector('.evidence-stamp')?.remove();
    const stamp = document.createElement('span');
    stamp.className = 'evidence-stamp';
    stamp.textContent = label || '已解密';
    stamp.style.left = `${x}px`;
    stamp.style.top = `${y}px`;
    document.body.appendChild(stamp);
    requestAnimationFrame(() => stamp.classList.add('is-stamped'));
    window.clearTimeout(state.stampTimer);
    state.stampTimer = window.setTimeout(() => stamp.remove(), 620);
    const book = document.querySelector('.book');
    if (book) {
      book.classList.remove('is-shaking');
      void book.offsetWidth;
      book.classList.add('is-shaking');
      window.setTimeout(() => book.classList.remove('is-shaking'), 340);
    }
  }

  function onFactionClick(event) {
    if (!state.mounted) return;
    const card = event.target.closest?.('.faction-card');
    if (!card || event.target.closest('a, button')) return;
    card.classList.toggle('is-opened');
  }

  function onImpactClick(event) {
    if (!state.mounted) return;
    const unlock = event.target.closest?.('[data-unlock-level]');
    const save = event.target.closest?.('[data-action="data-export-full"], [data-action="data-export"]');
    if (!unlock && !save) return;
    stampAt(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2, unlock ? '已解密' : '已归档');
  }

  function showProjector() {
    if (!state.mounted || state.reduced) return;
    document.querySelector('.evidence-projector')?.remove();
    const overlay = document.createElement('span');
    overlay.className = 'evidence-projector';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);
    window.clearTimeout(state.projectorTimer);
    state.projectorTimer = window.setTimeout(() => overlay.remove(), 380);
  }

  /* ------------------------------------------------------------------ */
  /* 初始化 / 清理                                                       */
  /* ------------------------------------------------------------------ */

  function refresh() {
    if (!state.mounted || document.documentElement.dataset.theme !== 'evidence') return;
    decorateDossier();
    decorateEvidenceBoards();
    scatterCards();
    markClues();
    drawStrings();
    bindStringHover();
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
    if (document.documentElement.dataset.theme !== 'evidence' || state.mounted) return;
    state.mounted = true;
    state.reduced = reducedMotion();
    createLens();
    const flashlight = document.createElement('div');
    flashlight.className = 'evidence-flashlight';
    document.body.appendChild(flashlight);
    state.flashlight = flashlight;
    if (window.IntersectionObserver && !state.markObserver) {
      state.markObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-circled');
            state.markObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    }
    document.addEventListener('pointermove', onScenePointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointermove', onDragMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('click', onImpactClick, true);
    document.addEventListener('click', onFactionClick);
    document.addEventListener('click', suppressDraggedClick, true);
    document.addEventListener('click', onEvidenceBoardClick, true);
    window.addEventListener('hashchange', showProjector);
    window.addEventListener('resize', scheduleStrings);
    observeApp();
    refresh();
    window.setTimeout(refresh, 260);
  }

  function scheduleStrings() {
    if (!state.mounted) return;
    if (state.raf) return;
    state.raf = window.requestAnimationFrame(() => {
      state.raf = 0;
      drawStrings();
      bindStringHover();
      refreshEvidenceStrings();
    });
  }

  function unmount() {
    if (!state.mounted) return;
    state.mounted = false;
    window.clearTimeout(state.refreshTimer);
    window.clearTimeout(state.projectorTimer);
    window.clearTimeout(state.stampTimer);
    state.appObserver?.disconnect();
    state.appObserver = null;
    state.markObserver?.disconnect();
    state.markObserver = null;
    document.removeEventListener('pointermove', onScenePointerMove);
    document.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('pointerdown', onPointerDown);
    document.removeEventListener('pointermove', onDragMove);
    document.removeEventListener('pointerup', onPointerUp);
    document.removeEventListener('click', onImpactClick, true);
    document.removeEventListener('click', onFactionClick);
    document.removeEventListener('click', suppressDraggedClick, true);
    document.removeEventListener('click', onEvidenceBoardClick, true);
    window.removeEventListener('hashchange', showProjector);
    window.removeEventListener('resize', scheduleStrings);
    clearEvidenceBoards();
    state.lens?.remove();
    state.lens = null;
    state.lensClone = null;
    state.lensSource = null;
    state.flashlight?.remove();
    state.flashlight = null;
    clearStrings();
    document.querySelectorAll('.evidence-projector, .evidence-stamp').forEach((node) => node.remove());
    document.querySelectorAll('.dossier-sheet > .evidence-col-left, .dossier-sheet > .evidence-col-center, .dossier-sheet > .evidence-col-right').forEach((column) => {
      const sheet = column.parentElement;
      if (!sheet) return;
      while (column.firstChild) sheet.insertBefore(column.firstChild, column);
      column.remove();
    });
    document.querySelectorAll('.evidence-mark-circle').forEach((node) => node.remove());
    document.querySelectorAll('.evidence-mark').forEach((node) => node.classList.remove('evidence-mark', 'is-circled'));
    state.marks = new WeakSet();
    document.querySelectorAll(CARD_SELECTOR).forEach((node) => {
      node.classList.remove('is-evidence-dragging');
      node.style.removeProperty('--ev-rot');
      node.style.removeProperty('--ev-x');
      node.style.removeProperty('--ev-y');
      node.style.removeProperty('--ev-z');
      delete node.dataset.evScatter;
      delete node.dataset.evStringBound;
    });
  }

  window.EvidenceTheme = { mount, unmount, refresh, get mounted() { return state.mounted; } };

  if (document.documentElement.dataset.theme === 'evidence') mount();
})();
