/* ==========================================================================
   UI 风格主题注册与切换
   --------------------------------------------------------------------------
   主题之间是平行关系：每个主题只负责自己的 CSS 变量和少量装饰规则。
   切换主题不会触碰 localStorage 中的字号、字体和档案数据。
   ========================================================================== */

window.THEMES = [
  {
    id: 'classic',
    name: '经典档案',
    file: 'style/theme-classic.css',
    script: 'style/theme-classic.js',
    description: '原有欧式档案风格 · 羊皮纸、火漆与装订线',
    preview: ['#1b1410', '#f2e6cd', '#6d1f2b']
  },
  {
    id: 'hud',
    name: '战术终端',
    file: 'style/theme-hud.css',
    script: 'style/theme-hud.js',
    description: '深色战术 HUD · 磨砂玻璃、工业切角与低亮数据流',
    preview: ['#080b0d', '#11171b', '#ff6b00']
  },
  {
    id: 'pixel',
    name: '像素街机',
    file: 'style/theme-pixel.css',
    script: 'style/theme-pixel.js',
    description: 'Y2K 像素街机 · 硬切色块、阶梯边框与逐帧抖动',
    preview: ['#1a0b2e', '#2d1654', '#ff00a0']
  },
  {
    id: 'candy',
    name: '甜酷果冻',
    file: 'style/theme-candy.css',
    script: 'style/theme-candy.js',
    description: '二次元果冻玻璃 · 糖果渐变、3D 弹性与流光',
    preview: ['#1a1926', '#ff7eb3', '#00f5d4']
  },
  {
    id: 'manga',
    name: '黑白漫章',
    file: 'style/theme-manga.css',
    script: 'style/theme-manga.js',
    description: '纯黑白漫画原稿 · 网点纸、分镜拼合与墨线纸叠',
    preview: ['#e5e5e5', '#ffffff', '#000000']
  },
  {
    id: 'evidence',
    name: '刑侦悬疑',
    file: 'style/theme-evidence.css',
    script: 'style/theme-evidence.js',
    description: '警局案件分析板 · 旧报纸、证物袋、线索红与放大镜',
    preview: ['#171512', '#d4cbb3', '#b31b1b']
  },
  {
    id: 'abyss',
    name: '深渊低语',
    file: 'style/theme-abyss.css',
    script: 'style/theme-abyss.js',
    description: '深海血肉 · 非欧几何、竖瞳凝视与 SAN 理智异变',
    preview: ['#050505', '#3b0a0a', '#00ffcc']
  }
];

(function () {
  'use strict';

  const STORAGE_KEY = 'ui-theme';
  const CACHE_VERSION = '20261128-42';
  const DEFAULT_THEME = 'classic';
  const loadedScripts = new Set();
  let currentThemeId = DEFAULT_THEME;
  let switching = null;
  let transitionTimer = 0;

  function themes() {
    return Array.isArray(window.THEMES) ? window.THEMES : [];
  }

  function getStoredTheme() {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return themes().some((theme) => theme.id === value) ? value : DEFAULT_THEME;
    } catch (_) {
      return DEFAULT_THEME;
    }
  }

  function saveTheme(id) {
    try { window.localStorage.setItem(STORAGE_KEY, id); } catch (_) { /* storage unavailable */ }
  }

  function themeById(id) {
    return themes().find((theme) => theme.id === id) || null;
  }

  function current() {
    return themeById(currentThemeId) || themeById(DEFAULT_THEME);
  }

  function themeLinks() {
    return Array.from(document.querySelectorAll('link[data-ui-theme]'));
  }

  function ensureStylesheet(theme) {
    const existing = themeLinks().find((link) => link.dataset.uiTheme === theme.id);
    if (existing) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `${theme.file}?v=${CACHE_VERSION}`;
      link.dataset.uiTheme = theme.id;
      link.onload = () => resolve();
      link.onerror = () => {
        link.remove();
        reject(new Error(`主题样式加载失败：${theme.file}`));
      };
      document.head.appendChild(link);
    });
  }

  function removeOtherStyles(themeId) {
    themeLinks().forEach((link) => {
      if (link.dataset.uiTheme !== themeId) link.remove();
    });
  }

  function loadScript(theme) {
    if (!theme.script) return Promise.resolve();
    if (window.HUDTheme && theme.id === 'hud') {
      loadedScripts.add(theme.id);
      return Promise.resolve();
    }
    if (window.ClassicTheme && theme.id === 'classic') {
      loadedScripts.add(theme.id);
      return Promise.resolve();
    }
    if (window.PixelTheme && theme.id === 'pixel') {
      loadedScripts.add(theme.id);
      return Promise.resolve();
    }
    if (window.CandyTheme && theme.id === 'candy') {
      loadedScripts.add(theme.id);
      return Promise.resolve();
    }
    if (window.MangaTheme && theme.id === 'manga') {
      loadedScripts.add(theme.id);
      return Promise.resolve();
    }
    if (window.EvidenceTheme && theme.id === 'evidence') {
      loadedScripts.add(theme.id);
      return Promise.resolve();
    }
    if (window.AbyssTheme && theme.id === 'abyss') {
      loadedScripts.add(theme.id);
      return Promise.resolve();
    }
    if (loadedScripts.has(theme.id)) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${theme.script}?v=${CACHE_VERSION}`;
      script.dataset.uiThemeScript = theme.id;
      script.onload = () => {
        loadedScripts.add(theme.id);
        resolve();
      };
      script.onerror = () => {
        script.remove();
        reject(new Error(`主题脚本加载失败：${theme.script}`));
      };
      document.body.appendChild(script);
    });
  }

  async function applyTheme(id, options) {
    const opts = options || {};
    const requested = themeById(id) || themeById(DEFAULT_THEME);
    if (!requested) throw new Error('没有可用主题');
    if (switching) await switching;
    if (!opts.force && requested.id === currentThemeId && document.documentElement.dataset.theme === requested.id) {
      return current();
    }
    switching = (async () => {
      const previous = currentThemeId;
      document.documentElement.classList.add('theme-switching');
      window.clearTimeout(transitionTimer);
      transitionTimer = window.setTimeout(() => {
        document.documentElement.classList.remove('theme-switching');
      }, 320);
      try {
        document.documentElement.dataset.theme = requested.id;
        if (requested.id !== 'classic') removeOtherStyles(requested.id);
        await ensureStylesheet(requested);
        removeOtherStyles(requested.id);
        currentThemeId = requested.id;
        if (opts.persist !== false) saveTheme(requested.id);
        if (requested.script) {
          await loadScript(requested);
          if (requested.id === 'hud') {
            window.ClassicTheme?.unmount?.();
            window.PixelTheme?.unmount?.();
            window.CandyTheme?.unmount?.();
            window.MangaTheme?.unmount?.();
            window.EvidenceTheme?.unmount?.();
            window.AbyssTheme?.unmount?.();
            window.HUDTheme?.mount?.();
          } else if (requested.id === 'classic') {
            window.HUDTheme?.unmount?.();
            window.PixelTheme?.unmount?.();
            window.CandyTheme?.unmount?.();
            window.MangaTheme?.unmount?.();
            window.EvidenceTheme?.unmount?.();
            window.AbyssTheme?.unmount?.();
            window.ClassicTheme?.mount?.();
          } else if (requested.id === 'pixel') {
            window.HUDTheme?.unmount?.();
            window.ClassicTheme?.unmount?.();
            window.CandyTheme?.unmount?.();
            window.MangaTheme?.unmount?.();
            window.EvidenceTheme?.unmount?.();
            window.AbyssTheme?.unmount?.();
            window.PixelTheme?.mount?.();
          } else if (requested.id === 'candy') {
            window.HUDTheme?.unmount?.();
            window.ClassicTheme?.unmount?.();
            window.PixelTheme?.unmount?.();
            window.MangaTheme?.unmount?.();
            window.EvidenceTheme?.unmount?.();
            window.AbyssTheme?.unmount?.();
            window.CandyTheme?.mount?.();
          } else if (requested.id === 'manga') {
            window.HUDTheme?.unmount?.();
            window.ClassicTheme?.unmount?.();
            window.PixelTheme?.unmount?.();
            window.CandyTheme?.unmount?.();
            window.EvidenceTheme?.unmount?.();
            window.AbyssTheme?.unmount?.();
            window.MangaTheme?.mount?.();
          } else if (requested.id === 'evidence') {
            window.HUDTheme?.unmount?.();
            window.ClassicTheme?.unmount?.();
            window.PixelTheme?.unmount?.();
            window.CandyTheme?.unmount?.();
            window.MangaTheme?.unmount?.();
            window.AbyssTheme?.unmount?.();
            window.EvidenceTheme?.mount?.();
          } else if (requested.id === 'abyss') {
            window.HUDTheme?.unmount?.();
            window.ClassicTheme?.unmount?.();
            window.PixelTheme?.unmount?.();
            window.CandyTheme?.unmount?.();
            window.MangaTheme?.unmount?.();
            window.EvidenceTheme?.unmount?.();
            window.AbyssTheme?.mount?.();
          }
        } else {
          window.HUDTheme?.unmount?.();
          window.ClassicTheme?.unmount?.();
          window.PixelTheme?.unmount?.();
          window.CandyTheme?.unmount?.();
          window.MangaTheme?.unmount?.();
          window.EvidenceTheme?.unmount?.();
          window.AbyssTheme?.unmount?.();
        }
        window.dispatchEvent(new CustomEvent('archive-theme-changed', { detail: { theme: requested.id } }));
        return requested;
      } catch (error) {
        console.error('[主题] 加载失败，回退到 classic。', error);
        if (requested.id !== DEFAULT_THEME) {
          document.documentElement.dataset.theme = DEFAULT_THEME;
          removeOtherStyles(DEFAULT_THEME);
          try {
            await ensureStylesheet(themeById(DEFAULT_THEME));
            removeOtherStyles(DEFAULT_THEME);
            currentThemeId = DEFAULT_THEME;
            if (opts.persist !== false) saveTheme(DEFAULT_THEME);
            window.HUDTheme?.unmount?.();
            window.PixelTheme?.unmount?.();
            window.CandyTheme?.unmount?.();
            window.MangaTheme?.unmount?.();
            window.ClassicTheme?.mount?.();
          } catch (fallbackError) {
            console.error('[主题] classic 主题也未能加载。', fallbackError);
          }
        }
        throw error;
      } finally {
        switching = null;
      }
    })();
    return switching;
  }

  function init() {
    const stored = getStoredTheme();
    currentThemeId = DEFAULT_THEME;
    document.documentElement.dataset.theme = DEFAULT_THEME;
    if (stored === DEFAULT_THEME) {
      return Promise.resolve(themeById(DEFAULT_THEME));
    }
    return applyTheme(stored, { persist: false, force: true }).catch(() => themeById(DEFAULT_THEME));
  }

  window.ThemeSystem = {
    STORAGE_KEY,
    themes,
    current,
    themeById,
    init,
    applyTheme,
    getStoredTheme
  };

  init();
})();
