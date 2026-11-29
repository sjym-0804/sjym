/*
 * 非常规职业组面试手记 · 应用主程序
 * ------------------------------------------------------------
 * 数据模型 / localStorage / hash 路由 / 页面渲染 / 交叉引用
 * 编辑抽屉与数据管理动作位于 editor.js。
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'unconventional-archive-world-v2';
  const EDIT_MODE_KEY = 'unconventional-archive-edit-mode';
  const UNLOCK_STORAGE_KEY = 'unconventional-archive-unlock-progress-v1';
  const LAST_EXPORT_KEY = 'unconventional-archive-last-export-v1';
  const SEED_MIGRATION_KEY = 'unconventional-archive-seed-migration-v1';
  const DISPLAY_KEY = 'unconventional-archive-display-v1';
  const FONT_KEY = 'unconventional-archive-fonts-v1';
  const HUD_KEY = 'unconventional-archive-hud-v1';
  const FEATURED_KEY = 'unconventional-archive-featured-characters-v1';
  const CHARACTER_STACK_KEY = 'unconventional-archive-character-stack-v1';

  const DEFAULT_HUD_SETTINGS = {
    bgBrightness: 100,
    panelOpacity: 80
  };

  const DEFAULT_DISPLAY_SETTINGS = {
    fontScale: 100,
    lineHeight: 1.8,
    contentWidth: 78
  };

  const FONT_AREAS = ['global', 'heading', 'body', 'archive', 'timeline', 'newspaper', 'document', 'ui'];

  const FONT_AREA_LABELS = {
    global: '全局',
    heading: '标题',
    body: '正文',
    archive: '档案正文',
    timeline: '编年史',
    newspaper: '报纸',
    document: '文献',
    ui: '界面'
  };

  const DEFAULT_FONT_SETTINGS = {
    global: { family: '', sizeScale: 100 },
    heading: { family: '' },
    body: { family: '' },
    archive: { family: '' },
    timeline: { family: '' },
    newspaper: { family: '' },
    document: { family: '' },
    ui: { family: '' }
  };

  const FONT_STACKS = {
    default: '',
    cinzel: "'Cinzel', 'Times New Roman', 'Songti SC', 'STSong', 'SimSun', serif",
    garamond: "'EB Garamond', 'Cormorant Garamond', 'Times New Roman', 'Songti SC', 'STSong', 'SimSun', serif",
    imfell: "'IM Fell English', 'EB Garamond', 'Times New Roman', 'Songti SC', 'STSong', serif",
    playfair: "'Playfair Display', 'Times New Roman', 'Songti SC', 'STSong', 'SimSun', serif",
    songti: "'Source Han Serif SC', 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif",
    kaiti: "'Kaiti SC', 'KaiTi', 'STKaiti', 'Kaiti TC', 'Noto Serif SC', serif",
    sans: "system-ui, -apple-system, 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', sans-serif"
  };

  const FONT_OPTIONS = [
    { value: 'default', label: '默认（欧式档案字体链）' },
    { value: 'cinzel', label: 'Cinzel' },
    { value: 'garamond', label: 'EB Garamond' },
    { value: 'imfell', label: 'IM Fell English' },
    { value: 'playfair', label: 'Playfair Display' },
    { value: 'songti', label: '思源宋体 / 宋体' },
    { value: 'kaiti', label: '楷体' },
    { value: 'sans', label: '系统无衬线' },
    { value: 'custom', label: '自定义…' }
  ];

  const DEFAULT_LOCAL_FONTS = [
    { id: 'ArchiveKangxi', family: 'ArchiveKangxi', label: '康熙字典体', file: 'ArchiveKangxi.woff2', weight: '400', style: 'normal' },
    { id: 'ArchiveJinghuaOldSong', family: 'ArchiveJinghuaOldSong', label: '京华老宋体', file: 'ArchiveJinghuaOldSong.woff2', weight: '400', style: 'normal' },
    { id: 'ArchiveZhaohuaTitleA', family: 'ArchiveZhaohuaTitleA', label: '朝华标题A', file: 'ArchiveZhaohuaTitleA.woff2', weight: '400', style: 'normal' },
    { id: 'ArchiveHuiwenMing', family: 'ArchiveHuiwenMing', label: '汇文明朝体', file: 'ArchiveHuiwenMing.woff2', weight: '400', style: 'normal' }
  ];

  const COLLECTIONS = {
    characters: { prefix: 'char', detail: 'character', list: 'characters', label: '人物', titleKey: 'name' },
    events: { prefix: 'event', detail: 'event', list: 'timeline', label: '事件', titleKey: 'title' },
    factions: { prefix: 'faction', detail: 'faction', list: 'factions', label: '势力', titleKey: 'name' },
    galaxies: { prefix: 'galaxy', detail: 'galaxy', list: 'galaxies', label: '星系', titleKey: 'name' },
    planets: { prefix: 'planet', detail: 'planet', list: 'galaxies', label: '星球', titleKey: 'name' },
    locations: { prefix: 'loc', detail: 'location', list: 'galaxies', label: '地点', titleKey: 'name' },
    terms: { prefix: 'term', detail: null, list: 'terms', label: '术语', titleKey: 'term' },
    documents: { prefix: 'doc', detail: 'document', list: 'documents', label: '文献', titleKey: 'title' },
    missions: { prefix: 'mission', detail: 'mission', list: 'missions', label: '任务', titleKey: 'taskName' }
  };
  const COLLECTION_KEYS = Object.keys(COLLECTIONS);
  const UST_PRECISIONS = ['day', 'month', 'year', 'approx', 'unknown'];
  const UST_PRECISION_LABELS = {
    day: '精确到日',
    month: '精确到月',
    year: '仅年份',
    approx: '约数',
    unknown: '年代不详'
  };
  const GALAXY_CODE_RE = /^[A-Z]\d{3}$/;
  const PLANET_CODE_RE = /^[a-z]\d{3,4}$/;
  const DOCUMENT_TYPES = {
    '信件': { type: '信件', latin: 'LETTER', seal: '封', className: 'letter' },
    '公告': { type: '公告', latin: 'NOTICE', seal: '告', className: 'notice' },
    '日记': { type: '日记', latin: 'DIARY', seal: '记', className: 'diary' },
    '通缉令': { type: '通缉令', latin: 'WANTED', seal: '缉', className: 'wanted' },
    '报纸': { type: '报纸', latin: 'NEWSPAPER', seal: '报', className: 'newspaper' },
    '特殊档案': { type: '特殊档案', latin: 'SPECIAL', seal: '秘', className: 'special' }
  };
  const DOCUMENT_TYPE_ORDER = ['信件', '公告', '日记', '通缉令', '报纸', '特殊档案'];
  const RELATION_TYPES = {
    '血缘': { type: '血缘', className: 'blood', color: '#7a2b36', dash: '', width: 2.2, order: 0 },
    '师生': { type: '师生', className: 'mentor', color: '#9a7837', dash: '9 5', width: 1.8, order: 1 },
    '宿敌': { type: '宿敌', className: 'rival', color: '#3d4753', dash: '2 4 9 4', width: 1.9, order: 2 },
    '朋友': { type: '朋友', className: 'friend', color: '#4f6b52', dash: '1 5', width: 2, order: 3 }
  };
  const RELATION_TYPE_ORDER = ['血缘', '师生', '宿敌', '朋友'];
  const DEFAULT_RELATION_TYPES = [
    { id: 'rel-blood', name: '血缘', color: '#7b2d26', lineStyle: 'solid' },
    { id: 'rel-mentor', name: '师徒', color: '#b08d57', lineStyle: 'dashed' },
    { id: 'rel-rival', name: '宿敌', color: '#2f4538', lineStyle: 'dotted' },
    { id: 'rel-ally', name: '盟友', color: '#4a5a7a', lineStyle: 'solid' }
  ];
  const RELATION_LINE_DASH = { solid: '', dashed: '9 5', dotted: '2 4' };
  const RELATION_LEGACY_COLORS = ['#7a2b36', '#9a7837', '#3d4753', '#4f6b52', '#5b4a72', '#2f6b6a'];
  const SECRET_FIELD_KEYS = ['trueName', 'extra', 'gender', 'appearance', 'age', 'origin', 'ability', 'location', 'affiliation'];
  const SECRET_FIELD_LABELS = {
    trueName: '个人名称',
    extra: '绝密附注',
    gender: '性别',
    appearance: '外貌',
    age: '年龄',
    origin: '来历',
    ability: '能力',
    location: '所在地',
    affiliation: '所属机构'
  };
  const TYPE_GLYPH = {
    characters: '◈',
    events: '✦',
    factions: '⚜',
    galaxies: '✧',
    planets: '◉',
    locations: '⌖',
    terms: '❧',
    documents: '✉',
    missions: '⌖'
  };
  const FACTION_ACCENTS = ['#4f6b52', '#596170', '#7a2b36', '#8a6a2f', '#5b4a72'];

  const ICONS = {
    quill: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 3.5c-4.8 1-8.4 4-10.3 8.2L7.2 16l-2.1.8-.7 2.4 2.4-.7.8-2.1 4.3-1.5c4.2-1.9 7.2-5.5 8.2-10.3l-5.4 5.4-1.5-1.5L19 3.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 19 15.6 8.4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    edit: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m4 20 4.2-1 10-10a2.4 2.4 0 0 0-3.4-3.4l-10 10L4 20Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m13.5 6.8 3.4 3.4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    trash: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M9 7V4.5h6V7m-8.5 0 .8 13h9.4l.8-13M10 10.5v6M14 10.5v6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    plus: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4v16M4 12h16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    download: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 19.5h16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    upload: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 17V5m0 0 4.5 4.5M12 5 7.5 9.5M4 19.5h16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    seal: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 15.6 6.8 21l5.2-2 5.2 2-1.2-5.4M9.6 10l1.6 1.6 3.2-3.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15m0 0-5-5m5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 5 14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
  };

  const state = {
    world: null,
    editMode: false,
    route: { name: 'home' },
    index: { byId: new Map() },
    openDossiers: new Set(),
    openDocuments: new Set(),
    timelineOrder: 'asc',
    timelineFilters: { galaxyId: '', planetId: '', tags: [], from: '', to: '', keyword: '' },
    documentFilters: { category: 'all', tag: '', from: '', to: '', keyword: '', sort: 'time' },
    missionFilters: { executorId: '', galaxyId: '', status: '', from: '', to: '', keyword: '' },
    relationFilter: '',
    storageOk: true,
    lastStampAt: 0,
    saveTimer: null,
    lastExportAt: '',
    displaySettings: { ...DEFAULT_DISPLAY_SETTINGS },
    fontSettings: clone(DEFAULT_FONT_SETTINGS),
    hudSettings: { ...DEFAULT_HUD_SETTINGS },
    localFonts: clone(DEFAULT_LOCAL_FONTS),
    featuredIds: [],
    characterStack: true,
    initialized: false
  };

  let els = {};
  let activeTermTrigger = null;
  let termShowTimer = null;
  let termHideTimer = null;
  let termOpenSource = null;
  let termOpenedAt = 0;
  let suppressTermFocus = false;

  /* ------------------------------------------------------------------ */
  /* 基础工具                                                            */
  /* ------------------------------------------------------------------ */

  function clone(value) {
    if (typeof value === 'undefined') return value;
    if (typeof structuredClone === 'function') {
      try { return structuredClone(value); } catch (_) { /* fall through */ }
    }
    return JSON.parse(JSON.stringify(value));
  }

  function asString(value) {
    return typeof value === 'string' ? value : (value === null || typeof value === 'undefined' ? '' : String(value));
  }

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function strArray(value) {
    return asArray(value).filter((item) => typeof item === 'string' || typeof item === 'number').map(String);
  }

  function unique(list) {
    return Array.from(new Set(list));
  }

  function esc(value) {
    return asString(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);
  }

  function escapeRegExp(value) {
    return asString(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function pad3(value) {
    return String(value).padStart(3, '0');
  }

  function safeColor(value, fallback) {
    const color = asString(value).trim();
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color) ? color : (fallback || '#6d1f2b');
  }

  function roman(number) {
    return ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][number - 1] || String(number);
  }

  function formatClock(date) {
    return [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad2).join(':');
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return asString(value) || '未记录';
    return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function secretValue(key) {
    const profile = state.world && state.world.secretProfile ? state.world.secretProfile : {};
    return asString(profile[key]);
  }

  function renderRedacted(key, options) {
    const opts = options || {};
    const label = opts.label || SECRET_FIELD_LABELS[key] || '绝密字段';
    const mask = opts.mask || '■■■■■';
    return `<button type="button" class="redacted-field ${opts.className || ''}" data-secret-key="${esc(key)}" aria-expanded="false" aria-label="${esc(label)}：绝密。悬停或聚焦短暂解密。">
      <span class="redacted-bars" aria-hidden="true">${esc(mask)}</span>
      <span class="redacted-value" hidden></span>
      <span class="redacted-tag">绝密</span>
      <span class="redacted-hint" hidden>再次点击封存</span>
    </button>`;
  }

  function redactedBars(mask) {
    return `<span class="redacted-bars redacted-bars--static" aria-hidden="true">${esc(mask || '■■■■')}</span>`;
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  function truncate(value, max) {
    const text = asString(value).replace(/\s+/g, ' ').trim();
    const limit = max || 120;
    return text.length > limit ? `${text.slice(0, limit).trimEnd()}…` : text;
  }

  function formatText(value) {
    const text = asString(value);
    if (!text.trim()) return '';
    return text.split(/\n{2,}/).map((block) => `<p>${esc(block).replace(/\n/g, '<br>')}</p>`).join('');
  }

  function highlightProfile(value, words) {
    const text = asString(value);
    if (!text.trim()) return '';
    const patterns = unique(strArray(words).map(esc).filter(Boolean)).sort((a, b) => b.length - a.length);
    if (!patterns.length) return formatText(text);
    let regex;
    try {
      regex = new RegExp(`(${patterns.map(escapeRegExp).join('|')})`, 'gi');
    } catch (_) {
      return formatText(text);
    }
    return esc(text).split(/\n{2,}/).map((paragraph) => {
      const marked = paragraph.replace(regex, '<span class="highlight-red shake-text">$1</span>');
      return `<p>${marked.replace(/\n/g, '<br>')}</p>`;
    }).join('');
  }

  function tagList(tags) {
    const list = strArray(tags);
    if (!list.length) return '<span class="not-recorded-inline">未记录</span>';
    return list.map((tag) => `<span class="tag tag-link" data-tag="${esc(tag)}" role="link" tabindex="0" title="查看标签聚合：${esc(tag)}">${esc(tag)}</span>`).join('');
  }

  function notRecorded(text) {
    return `<p class="not-recorded">${esc(text || '档案中尚无此项记录。')}</p>`;
  }

  function statCard(label, count, href) {
    return `<a class="hero-stat" href="${href}"><b>${count}</b><span>${esc(label)}</span></a>`;
  }

  function storageBytes() {
    try {
      return new TextEncoder().encode(JSON.stringify(state.world)).length;
    } catch (_) {
      return 0;
    }
  }

  /* ------------------------------------------------------------------ */
  /* 数据规范化                                                          */
  /* ------------------------------------------------------------------ */

  function emptyWorld() {
    return {
      meta: {
        worldName: '非常规职业组面试手记',
        tagline: '凡不可归入常轨者，皆于此间留档。',
        version: '2.0.0',
        updatedAt: new Date().toISOString()
      },
      overview: { title: '世界总览', subtitle: '等待补写的卷首', sections: [] },
      secretProfile: emptySecretProfile(),
      relationTypes: DEFAULT_RELATION_TYPES.map((type) => ({ ...type })),
      characters: [],
      events: [],
      factions: [],
      galaxies: [],
      planets: [],
      locations: [],
      terms: [],
      documents: [],
      missions: []
    };
  }

  function toOptionalInt(value, min, max) {
    if (value === null || typeof value === 'undefined' || value === '') return null;
    const number = Number(value);
    if (!Number.isInteger(number)) return null;
    if (typeof min === 'number' && number < min) return null;
    if (typeof max === 'number' && number > max) return null;
    return number;
  }

  function toUSTYear(value) {
    if (value === null || typeof value === 'undefined' || value === '') return 0;
    const number = Number(value);
    return Number.isInteger(number) ? number : 0;
  }

  function inferPrecision(item, fallback) {
    if (item && item.datePrecision && UST_PRECISIONS.includes(item.datePrecision)) return item.datePrecision;
    if (item && item.ustMonth && item.ustDay) return 'day';
    if (item && item.ustMonth) return 'month';
    if (item && item.ustYear) return 'year';
    return fallback || 'unknown';
  }

  function isValidGalaxyCode(code) {
    return GALAXY_CODE_RE.test(asString(code).trim());
  }

  function isValidPlanetCode(code) {
    return PLANET_CODE_RE.test(asString(code).trim());
  }

  function suggestGalaxyCode(letter, start, end) {
    const prefix = (asString(letter).match(/[A-Za-z]/) || ['M'])[0].toUpperCase();
    const existing = state.world.galaxies
      .map((galaxy) => asString(galaxy.code))
      .filter((code) => code.startsWith(prefix))
      .map((code) => parseInt(code.slice(1), 10))
      .filter((number) => Number.isInteger(number));
    const defaultStart = existing.length ? Math.max(...existing) + 1 : 1;
    const hasStart = start !== undefined && start !== null && start !== '';
    const from = Math.max(1, hasStart ? (parseInt(start, 10) || 1) : defaultStart);
    const to = Math.min(999, parseInt(end, 10) || 999);
    const used = new Set(state.world.galaxies.map((galaxy) => galaxy.code));
    for (let number = from; number <= to; number += 1) {
      const code = `${prefix}${String(number).padStart(3, '0')}`;
      if (!used.has(code)) return code;
    }
    return '';
  }

  function suggestPlanetCode(galaxyId, letter, start, end) {
    const prefix = (asString(letter).match(/[a-z]/i) || ['b'])[0].toLowerCase();
    const pool = galaxyId
      ? state.world.planets.filter((planet) => planet.galaxyId === galaxyId)
      : state.world.planets;
    const existing = pool
      .map((planet) => asString(planet.code))
      .filter((code) => code.startsWith(prefix))
      .map((code) => parseInt(code.slice(1), 10))
      .filter((number) => Number.isInteger(number));
    const defaultStart = existing.length ? Math.max(...existing) + 1 : 1;
    const hasStart = start !== undefined && start !== null && start !== '';
    const from = Math.max(1, hasStart ? (parseInt(start, 10) || 1) : defaultStart);
    const to = Math.min(9999, parseInt(end, 10) || 9999);
    const used = new Set(pool.map((planet) => planet.code));
    for (let number = from; number <= to; number += 1) {
      const digits = number > 999 ? String(number).padStart(4, '0') : String(number).padStart(3, '0');
      const code = `${prefix}${digits}`;
      if (!used.has(code)) return code;
    }
    return '';
  }

  function normalizeRelationshipType(value) {
    const text = asString(value).trim();
    return RELATION_TYPES[text] ? text : '朋友';
  }

  function normalizeRelationTypeRow(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const lineStyle = ['solid', 'dashed', 'dotted'].includes(asString(item.lineStyle)) ? asString(item.lineStyle) : 'solid';
    return {
      id: asString(item.id) || `rel-type-${pad3(index + 1)}`,
      name: asString(item.name) || `未命名关系 ${index + 1}`,
      color: safeColor(item.color) || RELATION_LEGACY_COLORS[index % RELATION_LEGACY_COLORS.length],
      lineStyle
    };
  }

  function normalizeRelationTypes(raw, characters) {
    const provided = Array.isArray(raw);
    const list = provided ? raw.map(normalizeRelationTypeRow) : DEFAULT_RELATION_TYPES.map((type) => ({ ...type }));
    const seenIds = new Set();
    list.forEach((type) => {
      let id = type.id;
      let suffix = 2;
      while (seenIds.has(id)) { id = `${type.id}-${suffix}`; suffix += 1; }
      type.id = id;
      seenIds.add(id);
    });
    asArray(characters).forEach((character) => {
      asArray(character && character.relationships).forEach((relation) => {
        const typeId = asString(relation && relation.typeId);
        const typeName = asString(relation && relation.type);
        if (typeId && list.some((type) => type.id === typeId)) return;
        if (typeName && list.some((type) => type.name === typeName || type.id === typeName)) return;
        if (!typeName || typeName === '未分类关系' || typeName === '未分类') return;
        if (!typeName && !typeId) return;
        const id = `rel-legacy-${list.length + 1}`;
        list.push({
          id,
          name: typeName || '未分类关系',
          color: RELATION_LEGACY_COLORS[list.length % RELATION_LEGACY_COLORS.length],
          lineStyle: 'solid'
        });
      });
    });
    return list;
  }

  function normalizeRelationshipRows(character, relationTypes) {
    return asArray(character.relationships).map((relation, index) => {
      const raw = relation && typeof relation === 'object' ? relation : {};
      const typeId = asString(raw.typeId);
      const typeName = asString(raw.type);
      const type = relationTypes.find((item) => item.id === typeId)
        || relationTypes.find((item) => item.name === typeName || item.id === typeName)
        || null;
      return {
        id: asString(raw.id) || `rel-${character.id}-${index + 1}`,
        sourceId: asString(raw.sourceId) || character.id,
        targetId: asString(raw.targetId),
        typeId: type ? type.id : '',
        type: type ? type.name : '未分类关系',
        note: asString(raw.note)
      };
    }).filter((relation) => relation.targetId);
  }

  function relationshipTypeList() {
    return Array.isArray(state.world && state.world.relationTypes)
      ? state.world.relationTypes
      : DEFAULT_RELATION_TYPES;
  }

  function relationshipTypeById(id) {
    return relationshipTypeList().find((type) => type.id === id) || null;
  }

  function relationshipTypeMeta(value) {
    const key = asString(value);
    const found = relationshipTypeById(key) || relationshipTypeList().find((type) => type.name === key);
    if (found) {
      return {
        id: found.id,
        type: found.name,
        name: found.name,
        color: found.color,
        lineStyle: found.lineStyle,
        dash: RELATION_LINE_DASH[found.lineStyle] || '',
        width: 2,
        className: 'custom',
        order: relationshipTypeList().indexOf(found)
      };
    }
    return {
      id: '',
      type: '未分类关系',
      name: '未分类关系',
      color: '#6f665b',
      lineStyle: 'dotted',
      dash: '2 5',
      width: 1.6,
      className: 'uncategorized',
      order: 999
    };
  }

  const UNLOCK_LABELS = ['第一阶段', '第二阶段', '第三阶段', '第四阶段'];

  function normalizeUnlockStages(raw) {
    const rows = asArray(raw);
    return UNLOCK_LABELS.map((fallbackLabel, index) => {
      const level = index + 1;
      const found = rows.find((row) => Number(row && row.level) === level) || {};
      return {
        level,
        label: asString(found.label) || fallbackLabel,
        text: asString(found.text)
      };
    });
  }

  function normalizeSoulPainting(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    return {
      title: asString(item.title),
      painter: asString(item.painter),
      note: asString(item.note)
    };
  }

  function normalizeExclusiveGame(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const progress = Number(item.progress);
    return {
      title: asString(item.title),
      designer: asString(item.designer),
      progress: Number.isFinite(progress) ? Math.max(0, Math.min(100, Math.round(progress))) : 0,
      note: asString(item.note)
    };
  }

  function normalizeIfIdentities(raw) {
    return asArray(raw).map((row) => ({
      route: asString(row && row.route),
      identity: asString(row && row.identity),
      description: asString(row && row.description)
    })).filter((row) => row.route || row.identity || row.description);
  }

  function normalizeSkills(raw) {
    return asArray(raw).map((row) => ({
      name: asString(row && row.name),
      description: asString(row && row.description)
    })).filter((row) => row.name || row.description);
  }

  function emptySecretProfile() {
    return {
      codename: 'M004',
      trueName: '',
      position: '面试官',
      clearance: '最高',
      extra: '',
      gender: '',
      appearance: '',
      age: '',
      origin: '',
      ability: '',
      location: '',
      affiliation: ''
    };
  }

  function normalizeSecretProfile(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    return {
      codename: asString(item.codename) || 'M004',
      trueName: asString(item.trueName),
      position: asString(item.position) || '面试官',
      clearance: asString(item.clearance) || '最高',
      extra: asString(item.extra),
      gender: asString(item.gender),
      appearance: asString(item.appearance),
      age: asString(item.age),
      origin: asString(item.origin),
      ability: asString(item.ability),
      location: asString(item.location),
      affiliation: asString(item.affiliation)
    };
  }

  function isRedactedSecretProfile(profile) {
    return Boolean(profile && SECRET_FIELD_KEYS.some((key) => asString(profile[key]) === '[REDACTED]'));
  }

  function redactedWorld(world) {
    const copy = clone(world || state.world);
    copy.secretProfile = normalizeSecretProfile(copy.secretProfile);
    SECRET_FIELD_KEYS.forEach((key) => { copy.secretProfile[key] = '[REDACTED]'; });
    copy.missions = asArray(copy.missions).map((mission) => {
      if (!mission || !mission.classified) return mission;
      return {
        ...mission,
        content: '[REDACTED]',
        process: '[REDACTED]',
        result: '[REDACTED]',
        reward: '[REDACTED]'
      };
    });
    copy.documents = asArray(copy.documents).map((doc) => {
      if (!doc || !doc.classified) return doc;
      return {
        ...doc,
        body: '[REDACTED]',
        uncertaintyNote: '[REDACTED]',
        summary: doc.summary ? '[REDACTED]' : ''
      };
    });
    return copy;
  }

  function normalizeCharacter(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    return {
      id: asString(item.id) || `char-${pad3(index + 1)}`,
      archiveNo: asString(item.archiveNo) || pad3(index + 1),
      name: asString(item.name),
      title: asString(item.title),
      gender: asString(item.gender),
      age: asString(item.age),
      hobbies: strArray(item.hobbies),
      personalityTags: strArray(item.personalityTags),
      activationQuote: asString(item.activationQuote),
      profile: asString(item.profile),
      story: strArray(item.story),
      characterTerms: asArray(item.characterTerms).map((row) => ({
        term: asString(row && row.term),
        definition: asString(row && row.definition)
      })).filter((row) => row.term || row.definition),
      appearance: asString(item.appearance),
      unlockStages: normalizeUnlockStages(item.unlockStages),
      soulPainting: normalizeSoulPainting(item.soulPainting),
      exclusiveGame: normalizeExclusiveGame(item.exclusiveGame),
      ifIdentities: normalizeIfIdentities(item.ifIdentities),
      past: asString(item.past),
      skills: normalizeSkills(item.skills),
      highlightWords: strArray(item.highlightWords),
      relatedFactions: strArray(item.relatedFactions),
      relationships: asArray(item.relationships).map((relation) => ({
        id: asString(relation && relation.id),
        sourceId: asString(relation && relation.sourceId) || asString(item.id),
        targetId: asString(relation && relation.targetId),
        typeId: asString(relation && relation.typeId),
        type: asString(relation && relation.type),
        note: asString(relation && relation.note)
      })).filter((relation) => relation.targetId),
      tags: strArray(item.tags),
      locationId: asString(item.locationId),
      locationNote: asString(item.locationNote),
      accentColor: asString(item.accentColor) || '#6d1f2b',
      sealText: asString(item.sealText) || '档',
      stampText: asString(item.stampText) || '已归档'
    };
  }

  function normalizeEvent(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const precision = inferPrecision(item, 'unknown');
    let ustYear = toUSTYear(item.ustYear);
    let ustMonth = toOptionalInt(item.ustMonth, 1, 12);
    let ustDay = toOptionalInt(item.ustDay, 1, 31);
    if (precision === 'unknown' || !ustYear) {
      ustYear = 0;
      ustMonth = null;
      ustDay = null;
    }
    if (!ustMonth) ustDay = null;
    let ustYearEnd = toOptionalInt(item.ustYearEnd, 0, 9999);
    let ustMonthEnd = toOptionalInt(item.ustMonthEnd, 1, 12);
    let ustDayEnd = toOptionalInt(item.ustDayEnd, 1, 31);
    if (!ustYearEnd) {
      ustYearEnd = null;
      ustMonthEnd = null;
      ustDayEnd = null;
    } else {
      if (!ustMonthEnd) ustDayEnd = null;
    }
    const rawLocation = item.location && typeof item.location === 'object' ? item.location : {};
    return {
      id: asString(item.id) || `event-${pad3(index + 1)}`,
      title: asString(item.title),
      summary: asString(item.summary),
      detail: asString(item.detail),
      ustYear,
      ustMonth,
      ustDay,
      datePrecision: precision,
      dateNote: asString(item.dateNote),
      ustYearEnd,
      ustMonthEnd,
      ustDayEnd,
      location: {
        galaxyId: asString(rawLocation.galaxyId || item.galaxyId),
        planetId: asString(rawLocation.planetId || item.planetId),
        locationId: asString(rawLocation.locationId || item.locationId)
      },
      locationNote: asString(item.locationNote || rawLocation.note),
      relatedCharacters: strArray(item.relatedCharacters),
      relatedFactions: strArray(item.relatedFactions),
      tags: strArray(item.tags)
    };
  }

  function normalizeFaction(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    return {
      id: asString(item.id) || `faction-${pad3(index + 1)}`,
      name: asString(item.name),
      emblem: asString(item.emblem),
      motto: asString(item.motto),
      description: asString(item.description),
      leader: asString(item.leader),
      members: strArray(item.members),
      allies: strArray(item.allies),
      rivals: strArray(item.rivals),
      tags: strArray(item.tags)
    };
  }

  function normalizeGalaxy(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const code = asString(item.code).trim();
    return {
      id: asString(item.id) || `galaxy-${pad3(index + 1)}`,
      code,
      alias: asString(item.alias),
      name: asString(item.name),
      description: asString(item.description),
      tags: strArray(item.tags),
      invalid: Boolean(item.invalid) || !GALAXY_CODE_RE.test(code)
    };
  }

  function normalizePlanet(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const code = asString(item.code).trim();
    return {
      id: asString(item.id) || `planet-${pad3(index + 1)}`,
      code,
      name: asString(item.name),
      galaxyId: asString(item.galaxyId),
      type: asString(item.type),
      description: asString(item.description),
      relatedEvents: strArray(item.relatedEvents),
      tags: strArray(item.tags),
      invalid: Boolean(item.invalid) || !PLANET_CODE_RE.test(code)
    };
  }

  function normalizeLocation(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    return {
      id: asString(item.id) || `loc-${pad3(index + 1)}`,
      code: asString(item.code) || `LOC-${pad3(index + 1)}`,
      name: asString(item.name),
      planetId: asString(item.planetId),
      type: asString(item.type) || '其他',
      description: asString(item.description),
      relatedEvents: strArray(item.relatedEvents),
      relatedFactions: strArray(item.relatedFactions),
      relatedMissions: strArray(item.relatedMissions),
      tags: strArray(item.tags)
    };
  }

  function normalizeTerm(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    return {
      id: asString(item.id) || `term-${pad3(index + 1)}`,
      term: asString(item.term),
      category: asString(item.category) || '未分类',
      definition: asString(item.definition),
      relatedEntries: strArray(item.relatedEntries)
    };
  }

  function normalizeDocumentType(value) {
    const text = asString(value).trim();
    if (text === '书信') return '信件';
    if (text === '公文' || text === '布告' || text === '告示') return '公告';
    if (text === 'newspaper' || text === '报纸') return '报纸';
    if (text === 'special' || text === '特殊档案' || text === '特殊') return '特殊档案';
    return DOCUMENT_TYPES[text] ? text : '信件';
  }

  function parseUSTYear(value) {
    const match = asString(value).match(/UST\s*(\d{1,4})/i);
    return match ? Number(match[1]) : 0;
  }

  function docTypeMeta(value) {
    return DOCUMENT_TYPES[normalizeDocumentType(value)] || DOCUMENT_TYPES['信件'];
  }

  const DOCUMENT_CODE_PREFIX = {
    '信件': 'LT', '公告': 'NT', '日记': 'DR', '通缉令': 'WT', '报纸': 'NP', '特殊档案': 'SP'
  };

  function defaultDocumentCode(type, index) {
    const prefix = DOCUMENT_CODE_PREFIX[normalizeDocumentType(type)] || 'XX';
    return `DOC-${prefix}-${pad3(index || 1)}`;
  }

  function nextDocumentCode(type) {
    const normalized = normalizeDocumentType(type);
    const prefix = DOCUMENT_CODE_PREFIX[normalized] || 'XX';
    const pattern = new RegExp(`^DOC-${prefix}-(\\d+)$`, 'i');
    const max = asArray(state.world && state.world.documents).reduce((highest, doc) => {
      const match = asString(doc.code).match(pattern);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    return `DOC-${prefix}-${pad3(max + 1)}`;
  }

  function normalizeNewspaperBlock(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const blockType = ['headline', 'article', 'image', 'quote', 'notice', 'ad', 'divider'].includes(asString(item.blockType))
      ? asString(item.blockType) : 'article';
    return {
      blockType,
      title: asString(item.title),
      subtitle: asString(item.subtitle),
      body: asString(item.body),
      images: normalizeDocumentImages(item.images),
      order: Number.isFinite(Number(item.order)) ? Number(item.order) : index + 1
    };
  }

  function normalizeNewspaperSections(raw) {
    return asArray(raw).map((section, index) => {
      const item = section && typeof section === 'object' ? section : {};
      const layout = ['full', 'two-column', 'sidebar'].includes(asString(item.layout)) ? asString(item.layout) : 'full';
      return {
        sectionName: asString(item.sectionName) || `第 ${index + 1} 版`,
        layout,
        order: Number.isFinite(Number(item.order)) ? Number(item.order) : index + 1,
        blocks: asArray(item.blocks).map(normalizeNewspaperBlock).sort((a, b) => a.order - b.order)
      };
    }).sort((a, b) => a.order - b.order);
  }

  function normalizeDocumentImages(raw) {
    return asArray(raw).map((image) => {
      const item = image && typeof image === 'object' ? image : {};
      const align = ['full', 'left', 'right'].includes(asString(item.align)) ? asString(item.align) : 'full';
      return {
        src: asString(item.src),
        caption: asString(item.caption),
        align
      };
    }).filter((image) => image.src || image.caption);
  }

  function normalizeBodySections(raw) {
    return asArray(raw).map((section) => {
      const item = section && typeof section === 'object' ? section : {};
      return {
        heading: asString(item.heading),
        content: asString(item.content)
      };
    }).filter((section) => section.heading || section.content);
  }

  function normalizeDocument(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const type = normalizeDocumentType(item.type);
    const ustYear = toOptionalInt(item.ustYear, 1, 9999) || parseUSTYear(item.dateLabel) || parseUSTYear(item.issueLabel) || null;
    const maybePrecision = asString(item.datePrecision);
    const datePrecision = UST_PRECISIONS.includes(maybePrecision)
      ? maybePrecision
      : (ustYear ? 'day' : 'unknown');
    return {
      id: asString(item.id) || `doc-${pad3(index + 1)}`,
      title: asString(item.title) || asString(item.headline) || asString(item.newspaperName) || '无题文献',
      type,
      code: asString(item.code) || defaultDocumentCode(type, index + 1),
      locationId: asString(item.locationId),
      locationNote: asString(item.locationNote),
      from: asString(item.from),
      to: asString(item.to),
      dateLabel: asString(item.dateLabel) || asString(item.issueLabel) || (ustYear ? `UST ${ustYear}` : '年代不详'),
      ustYear,
      ustMonth: toOptionalInt(item.ustMonth, 1, 12),
      ustDay: toOptionalInt(item.ustDay, 1, 31),
      datePrecision,
      body: asString(item.body),
      summary: asString(item.summary),
      uncertaintyNote: asString(item.uncertaintyNote),
      newspaperName: asString(item.newspaperName),
      issueLabel: asString(item.issueLabel),
      edition: asString(item.edition),
      headline: asString(item.headline),
      subheadline: asString(item.subheadline),
      mastheadNote: asString(item.mastheadNote),
      sections: normalizeNewspaperSections(item.sections),
      bodySections: normalizeBodySections(item.bodySections),
      images: normalizeDocumentImages(item.images),
      classified: Boolean(item.classified),
      tags: strArray(item.tags),
      relatedCharacters: strArray(item.relatedCharacters),
      relatedEvents: strArray(item.relatedEvents),
      relatedPlanets: strArray(item.relatedPlanets)
    };
  }

  function documentYear(doc) {
    if (!doc) return 0;
    return Number(doc.ustYear) || parseUSTYear(doc.dateLabel) || 0;
  }

  function documentSortValue(doc) {
    const year = documentYear(doc);
    if (!year) return 0;
    const month = Number(doc.ustMonth) || 0;
    const day = Number(doc.ustDay) || 0;
    return year * 10000 + month * 100 + day;
  }

  function documentSummary(doc) {
    if (!doc) return '';
    if (doc.summary) return doc.summary;
    if (doc.type === '报纸') {
      const first = asArray(doc.bodySections).find((section) => section.content);
      return first ? first.content : (doc.subheadline || doc.headline || '');
    }
    return doc.body || '';
  }

  function documentTitle(doc) {
    if (!doc) return '无题文献';
    return doc.title || doc.headline || doc.newspaperName || '无题文献';
  }

  function normalizeMission(raw, index) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const maybePrecision = asString(item.datePrecision);
    return {
      id: asString(item.id) || `mission-${pad3(index + 1)}`,
      taskName: asString(item.taskName) || '未命名任务',
      galaxyId: asString(item.galaxyId),
      planetId: asString(item.planetId),
      locationId: asString(item.locationId),
      locationNote: asString(item.locationNote),
      executorIds: strArray(item.executorIds),
      content: asString(item.content),
      process: asString(item.process),
      result: asString(item.result),
      reward: asString(item.reward),
      classified: Boolean(item.classified),
      classifiedHint: asString(item.classifiedHint) || '权限不足 · 本任务档案封存中',
      ustYear: toOptionalInt(item.ustYear, 1, 9999),
      ustMonth: toOptionalInt(item.ustMonth, 1, 12),
      ustDay: toOptionalInt(item.ustDay, 1, 31),
      datePrecision: UST_PRECISIONS.includes(maybePrecision) ? maybePrecision : (item.ustYear ? 'day' : 'unknown'),
      relatedEvents: strArray(item.relatedEvents),
      tags: strArray(item.tags)
    };
  }

  function normalizeWorld(raw) {
    const source = raw && typeof raw === 'object' && raw.world && typeof raw.world === 'object' ? raw.world : raw;
    const input = source && typeof source === 'object' ? source : {};
    const base = emptyWorld();
    const meta = input.meta && typeof input.meta === 'object' ? input.meta : {};
    const overview = input.overview && typeof input.overview === 'object' ? input.overview : {};

    const world = {
      meta: {
        worldName: asString(meta.worldName) || base.meta.worldName,
        tagline: asString(meta.tagline) || base.meta.tagline,
        version: asString(meta.version) || base.meta.version,
        updatedAt: asString(meta.updatedAt) || base.meta.updatedAt
      },
      overview: {
        title: asString(overview.title) || base.overview.title,
        subtitle: asString(overview.subtitle),
        sections: asArray(overview.sections).map((section) => ({
          heading: asString(section && section.heading),
          body: asString(section && section.body)
        })).filter((section) => section.heading || section.body)
      },
      secretProfile: normalizeSecretProfile(input.secretProfile),
      relationTypes: [],
      characters: asArray(input.characters).map(normalizeCharacter),
      events: asArray(input.events).map(normalizeEvent),
      factions: asArray(input.factions).map(normalizeFaction),
      galaxies: asArray(input.galaxies).map(normalizeGalaxy),
      planets: asArray(input.planets).map(normalizePlanet),
      locations: asArray(input.locations).map(normalizeLocation),
      terms: asArray(input.terms).map(normalizeTerm),
      documents: asArray(input.documents).map(normalizeDocument),
      missions: asArray(input.missions).map(normalizeMission)
    };

    world.relationTypes = normalizeRelationTypes(input.relationTypes, world.characters);
    world.characters = world.characters.map((character) => ({
      ...character,
      relationships: normalizeRelationshipRows(character, world.relationTypes)
    }));

    COLLECTION_KEYS.forEach((type) => {
      const seen = new Set();
      world[type] = world[type].map((item) => {
        let id = item.id;
        if (!id) id = `${COLLECTIONS[type].prefix}-${pad3(world[type].length + 1)}`;
        if (seen.has(id)) {
          let suffix = 2;
          while (seen.has(`${id}-${suffix}`)) suffix += 1;
          id = `${id}-${suffix}`;
        }
        seen.add(id);
        return { ...item, id };
      });
    });

    return world;
  }

  function worldCounts(world) {
    const counts = {};
    let total = 0;
    COLLECTION_KEYS.forEach((type) => {
      counts[type] = asArray(world[type]).length;
      total += counts[type];
    });
    counts.total = total;
    counts.relationships = asArray(world.characters).reduce((sum, character) => sum + asArray(character.relationships).length, 0);
    return counts;
  }

  function mergeWorlds(base, incoming) {
    const output = normalizeWorld(clone(base));
    COLLECTION_KEYS.forEach((type) => {
      const map = new Map(output[type].map((item) => [item.id, item]));
      asArray(incoming[type]).forEach((item) => map.set(item.id, item));
      output[type] = Array.from(map.values());
    });
    if (incoming.secretProfile && !isRedactedSecretProfile(incoming.secretProfile)) {
      output.secretProfile = normalizeSecretProfile(incoming.secretProfile);
    }
    if (Array.isArray(incoming.relationTypes)) output.relationTypes = incoming.relationTypes;
    return normalizeWorld(output);
  }

  function migrateSeedDocuments(world) {
    const seed = window.ARCHIVE_SEED_WORLD;
    if (!seed || !Array.isArray(seed.documents) || !Array.isArray(world.documents)) return world;
    const docs = world.documents;
    const oldSeedOnly = docs.length === 2
      && docs.every((doc) => doc.id === 'doc-001' || doc.id === 'doc-002')
      && docs.find((doc) => doc.id === 'doc-001')?.title === '致下一位拆封者'
      && docs.find((doc) => doc.id === 'doc-002')?.title === '关于编号 004 的封存申请';
    if (!oldSeedOnly) return world;
    ['doc-003', 'doc-004'].forEach((id) => {
      if (docs.some((doc) => doc.id === id)) return;
      const seedDoc = seed.documents.find((doc) => doc.id === id);
      if (seedDoc) docs.push(normalizeDocument(seedDoc, docs.length));
    });
    return world;
  }

  function migrateSeedRelationships(world) {
    const seed = window.ARCHIVE_SEED_WORLD;
    if (!seed || !Array.isArray(seed.characters)) return false;
    let changed = false;
    seed.characters.forEach((seedCharacter) => {
      const target = world.characters.find((character) => character.id === seedCharacter.id && character.name === seedCharacter.name);
      if (!target || target.relationships.length || !Array.isArray(seedCharacter.relationships)) return;
      const valid = seedCharacter.relationships
        .filter((relation) => world.characters.some((character) => character.id === relation.targetId))
        .map((relation) => ({
          targetId: asString(relation.targetId),
          type: normalizeRelationshipType(relation.type),
          note: asString(relation.note)
        }));
      if (valid.length) {
        target.relationships = valid;
        changed = true;
      }
    });
    return changed;
  }

  /* 当网页内置世界更新时，把新增人物、关系类型、事件等补进旧 localStorage。
     已存在的同 ID 条目保持用户版本，不覆盖编辑结果。 */
  function migrateSeedAdditions(world) {
    const seed = window.ARCHIVE_SEED_WORLD;
    if (!seed || !seed.meta || !world) return false;
    const revision = asString(seed.meta.updatedAt) || asString(seed.meta.version);
    if (!revision) return false;
    try {
      if (window.localStorage.getItem(SEED_MIGRATION_KEY) === revision) return false;
    } catch (_) {
      return false;
    }

    const seeded = normalizeWorld(clone(seed));
    let changed = false;
    if (seed.meta.updatedAt && world.meta.updatedAt !== seed.meta.updatedAt) {
      world.meta.updatedAt = seed.meta.updatedAt;
      world.meta.version = asString(seed.meta.version) || world.meta.version;
      changed = true;
    }
    seeded.relationTypes.forEach((relationType) => {
      if (!relationType.id || world.relationTypes.some((item) => item.id === relationType.id)) return;
      world.relationTypes.push(clone(relationType));
      changed = true;
    });
    ['characters', 'events', 'factions', 'galaxies', 'planets', 'locations', 'terms', 'documents', 'missions'].forEach((key) => {
      const incoming = asArray(seeded[key]);
      incoming.forEach((item) => {
        if (!item || !item.id || world[key].some((existing) => existing.id === item.id)) return;
        world[key].push(clone(item));
        changed = true;
      });
    });
    const overview = seeded.overview && Array.isArray(seeded.overview.sections) ? seeded.overview.sections : [];
    const existingTitles = new Set((world.overview.sections || []).map((section) => asString(section.heading) || asString(section.title)));
    overview.forEach((section) => {
      if (!section) return;
      const heading = asString(section.heading) || asString(section.title);
      if (existingTitles.has(heading)) return;
      world.overview.sections.push(clone(section));
      existingTitles.add(heading);
      changed = true;
    });

    try {
      window.localStorage.setItem(SEED_MIGRATION_KEY, revision);
    } catch (_) {
      /* 标记写入失败时，下一次仍可重试；不影响当前页面。 */
    }
    return changed;
  }

  /* 旧版「地域」档案升级为「星系 + 星球」。
     只处理尚无 galaxies / planets 的旧存档，保留人物、事件、文献与术语。 */
  function migrateLegacyWorld(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { world: raw, changed: false };
    const source = raw.world && typeof raw.world === 'object' ? raw.world : raw;
    const hasNewGeography = (Array.isArray(source.galaxies) && source.galaxies.length)
      || (Array.isArray(source.planets) && source.planets.length);
    if (hasNewGeography || !Array.isArray(source.locations) || !source.locations.length) {
      return { world: raw, changed: false };
    }

    const world = clone(source);
    const locationMap = new Map();
    world.galaxies = [{
      id: 'galaxy-001',
      code: 'M207',
      alias: '幻音',
      name: '幻音星系',
      description: '旧档升级时建立的核心星域。原「地域」条目已转写为这一星系中的星球。',
      tags: ['旧档升级', '核心星域']
    }];
    world.planets = world.locations.map((location, index) => {
      const oldId = asString(location.id);
      const planetId = `planet-${pad3(index + 1)}`;
      if (oldId) locationMap.set(oldId, planetId);
      return {
        id: planetId,
        code: `b${String(42 + index).padStart(3, '0')}`,
        name: asString(location.name) || `未命名星球 ${index + 1}`,
        galaxyId: 'galaxy-001',
        type: asString(location.type) || '未分类星球',
        description: asString(location.description),
        relatedEvents: strArray(location.relatedEvents),
        tags: strArray(location.tags)
      };
    });
    delete world.locations;

    world.events = asArray(world.events).map((event) => {
      const item = event && typeof event === 'object' ? event : {};
      const oldYear = parseInt(item.year, 10) || 0;
      const ustYear = oldYear >= 1000 && oldYear < 2000
        ? 4800 + oldYear - 1000
        : (oldYear >= 4000 ? oldYear : 0);
      const oldLocations = strArray(item.relatedLocations);
      const planetId = oldLocations.map((id) => locationMap.get(id)).find(Boolean) || '';
      return {
        ...item,
        ustYear,
        ustMonth: null,
        ustDay: null,
        datePrecision: ustYear ? 'year' : 'unknown',
        dateNote: ustYear ? '' : '旧档纪年未详',
        location: { galaxyId: ustYear ? 'galaxy-001' : '', planetId },
        relatedCharacters: strArray(item.relatedCharacters),
        relatedFactions: strArray(item.relatedFactions),
        tags: strArray(item.tags)
      };
    });

    world.terms = asArray(world.terms).map((term) => ({
      ...(term && typeof term === 'object' ? term : {}),
      relatedEntries: strArray(term && term.relatedEntries).map((id) => locationMap.get(id) || id)
    }));

    world.documents = asArray(world.documents).map((doc) => {
      const item = doc && typeof doc === 'object' ? doc : {};
      const relatedPlanets = strArray(item.relatedPlanets).concat(
        strArray(item.relatedLocations).map((id) => locationMap.get(id)).filter(Boolean)
      );
      return {
        ...item,
        dateLabel: /^UST\b/.test(asString(item.dateLabel)) ? item.dateLabel : 'UST 年代不详',
        relatedPlanets: Array.from(new Set(relatedPlanets))
      };
    });

    if (world.meta && typeof world.meta === 'object') world.meta.version = '2.0.0';
    return { world, changed: true };
  }

  function validateUnlockStructure(source) {
    const warnings = [];
    asArray(source.characters).forEach((character, index) => {
      if (!character || !Object.prototype.hasOwnProperty.call(character, 'unlockStages')) return;
      const name = asString(character.name) || asString(character.id) || `第 ${index + 1} 位人物`;
      const stages = character.unlockStages;
      if (!Array.isArray(stages)) {
        warnings.push(`${name}：unlockStages 必须是数组，已跳过。`);
        return;
      }
      const levels = stages.map((stage) => Number(stage && stage.level));
      const valid = stages.length === 4
        && levels.every((level) => Number.isInteger(level) && level >= 1 && level <= 4)
        && new Set(levels).size === 4;
      if (!valid) warnings.push(`${name}：unlockStages 必须包含 1–4 级各一条，已跳过不合规阶段。`);
    });
    return warnings;
  }

  function validateWorldFields(source) {
    const errors = [];
    const fail = (path, message) => {
      if (errors.length < 12) errors.push(`${path}：${message}`);
    };
    const isRecord = (value) => value && typeof value === 'object' && !Array.isArray(value);
    const stringField = (item, key, path) => {
      const value = item[key];
      if (value !== undefined && value !== null && typeof value !== 'string') fail(`${path}.${key}`, '应为文本');
    };
    const numberField = (item, key, path) => {
      const value = item[key];
      if (value !== undefined && value !== null && value !== '' && typeof value !== 'number') fail(`${path}.${key}`, '应为数字');
    };
    const boolField = (item, key, path) => {
      const value = item[key];
      if (value !== undefined && value !== null && typeof value !== 'boolean') fail(`${path}.${key}`, '应为 true / false');
    };
    const arrayField = (item, key, path) => {
      const value = item[key];
      if (value !== undefined && !Array.isArray(value)) fail(`${path}.${key}`, '应为数组');
    };
    const primitiveArrayField = (item, key, path) => {
      const value = item[key];
      if (value === undefined) return;
      if (!Array.isArray(value)) { fail(`${path}.${key}`, '应为数组'); return; }
      if (value.some((entry) => typeof entry !== 'string' && typeof entry !== 'number')) fail(`${path}.${key}`, '只能包含文本或数字');
    };
    const objectField = (item, key, path) => {
      const value = item[key];
      if (value !== undefined && value !== null && !isRecord(value)) fail(`${path}.${key}`, '应为对象');
    };
    const imageArrayField = (item, key, path) => {
      const value = item[key];
      if (value === undefined) return;
      if (!Array.isArray(value)) { fail(`${path}.${key}`, '应为数组'); return; }
      value.forEach((image, index) => {
        if (!isRecord(image)) { fail(`${path}.${key}[${index}]`, '应为对象'); return; }
        ['src', 'caption', 'align'].forEach((field) => {
          if (image[field] !== undefined && image[field] !== null && typeof image[field] !== 'string') {
            fail(`${path}.${key}[${index}].${field}`, '应为文本');
          }
        });
      });
    };
    const sectionArrayField = (item, key, path) => {
      const value = item[key];
      if (value === undefined) return;
      if (!Array.isArray(value)) { fail(`${path}.${key}`, '应为数组'); return; }
      value.forEach((section, index) => {
        if (!isRecord(section)) { fail(`${path}.${key}[${index}]`, '应为对象'); return; }
        ['heading', 'content'].forEach((field) => {
          if (section[field] !== undefined && section[field] !== null && typeof section[field] !== 'string') {
            fail(`${path}.${key}[${index}].${field}`, '应为文本');
          }
        });
      });
    };

    if (source.meta !== undefined && source.meta !== null && !isRecord(source.meta)) fail('meta', '应为对象');
    if (source.overview !== undefined && source.overview !== null && !isRecord(source.overview)) fail('overview', '应为对象');
    if (source.secretProfile !== undefined && source.secretProfile !== null && !isRecord(source.secretProfile)) fail('secretProfile', '应为对象');
    if (isRecord(source.secretProfile)) {
      SECRET_FIELD_KEYS.forEach((key) => stringField(source.secretProfile, key, 'secretProfile'));
    }
    if (source.relationTypes !== undefined) {
      if (!Array.isArray(source.relationTypes)) fail('relationTypes', '应为数组');
      else source.relationTypes.forEach((type, index) => {
        if (!isRecord(type)) { fail(`relationTypes[${index}]`, '应为对象'); return; }
        ['id', 'name', 'lineStyle'].forEach((field) => stringField(type, field, `relationTypes[${index}]`));
        stringField(type, 'color', `relationTypes[${index}]`);
      });
    }
    if (isRecord(source.overview) && source.overview.sections !== undefined) {
      if (!Array.isArray(source.overview.sections)) fail('overview.sections', '应为数组');
      else source.overview.sections.forEach((section, index) => {
        if (!isRecord(section)) fail(`overview.sections[${index}]`, '应为对象');
      });
    }

    const collectionLabels = {
      characters: '人物', events: '事件', factions: '势力', galaxies: '星系',
      planets: '星球', locations: '地点', terms: '术语', documents: '文献', missions: '任务'
    };
    Object.entries(collectionLabels).forEach(([key, label]) => {
      const value = source[key];
      if (value === undefined) return;
      if (!Array.isArray(value)) {
        fail(key, `应为数组（${label}列表）`);
        return;
      }
      value.forEach((item, index) => {
        const path = `${key}[${index}]`;
        if (!isRecord(item)) {
          fail(path, '应为对象');
          return;
        }
        const id = item.id;
        if (id !== undefined && id !== null && typeof id !== 'string' && typeof id !== 'number') fail(`${path}.id`, '应为文本或数字');

        if (key === 'characters') {
          ['name', 'title', 'gender', 'age', 'activationQuote', 'profile', 'appearance', 'past', 'accentColor', 'sealText', 'stampText', 'locationId', 'locationNote'].forEach((field) => stringField(item, field, path));
          ['hobbies', 'personalityTags', 'story', 'highlightWords', 'relatedFactions', 'tags'].forEach((field) => primitiveArrayField(item, field, path));
          ['characterTerms', 'relationships', 'skills', 'ifIdentities'].forEach((field) => arrayField(item, field, path));
          objectField(item, 'soulPainting', path);
          objectField(item, 'exclusiveGame', path);
          if (isRecord(item.exclusiveGame)) numberField(item.exclusiveGame, 'progress', `${path}.exclusiveGame`);
        }

        if (key === 'events') {
          ['title', 'summary', 'detail', 'dateNote', 'datePrecision', 'locationNote'].forEach((field) => stringField(item, field, path));
          ['relatedCharacters', 'relatedFactions', 'tags'].forEach((field) => primitiveArrayField(item, field, path));
          ['ustYear', 'ustMonth', 'ustDay', 'ustYearEnd', 'ustMonthEnd', 'ustDayEnd'].forEach((field) => numberField(item, field, path));
          objectField(item, 'location', path);
          if (isRecord(item.location)) ['galaxyId', 'planetId', 'locationId'].forEach((field) => stringField(item.location, field, `${path}.location`));
        }

        if (key === 'factions') {
          ['name', 'emblem', 'motto', 'leader', 'description'].forEach((field) => stringField(item, field, path));
          ['members', 'allies', 'rivals', 'tags'].forEach((field) => primitiveArrayField(item, field, path));
        }

        if (key === 'galaxies') {
          ['code', 'alias', 'name', 'description'].forEach((field) => stringField(item, field, path));
          primitiveArrayField(item, 'tags', path);
        }

        if (key === 'planets') {
          ['code', 'name', 'galaxyId', 'type', 'description'].forEach((field) => stringField(item, field, path));
          ['tags', 'relatedEvents'].forEach((field) => primitiveArrayField(item, field, path));
        }

        if (key === 'locations') {
          ['id', 'code', 'name', 'planetId', 'type', 'description'].forEach((field) => stringField(item, field, path));
          ['relatedEvents', 'relatedFactions', 'relatedMissions', 'tags'].forEach((field) => primitiveArrayField(item, field, path));
        }

        if (key === 'terms') {
          ['term', 'category', 'definition'].forEach((field) => stringField(item, field, path));
          primitiveArrayField(item, 'relatedEntries', path);
        }

        if (key === 'documents') {
          ['title', 'type', 'from', 'to', 'dateLabel', 'body', 'summary', 'uncertaintyNote', 'newspaperName', 'issueLabel', 'edition', 'headline', 'subheadline', 'datePrecision', 'code', 'locationId', 'locationNote', 'mastheadNote'].forEach((field) => stringField(item, field, path));
          ['tags', 'relatedCharacters', 'relatedEvents', 'relatedPlanets'].forEach((field) => primitiveArrayField(item, field, path));
          ['ustYear', 'ustMonth', 'ustDay'].forEach((field) => numberField(item, field, path));
          boolField(item, 'classified', path);
          imageArrayField(item, 'images', path);
          sectionArrayField(item, 'bodySections', path);
          arrayField(item, 'sections', path);
        }

        if (key === 'missions') {
          ['taskName', 'galaxyId', 'planetId', 'locationId', 'locationNote', 'content', 'process', 'result', 'reward', 'classifiedHint', 'datePrecision'].forEach((field) => stringField(item, field, path));
          ['executorIds', 'relatedEvents', 'tags'].forEach((field) => primitiveArrayField(item, field, path));
          ['ustYear', 'ustMonth', 'ustDay'].forEach((field) => numberField(item, field, path));
          boolField(item, 'classified', path);
        }
      });
    });

    return errors;
  }

  function inspectImport(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('JSON 根节点必须是一个对象。');
    }
    const source = raw.world && typeof raw.world === 'object' ? raw.world : raw;
    const known = ['meta', 'overview', 'secretProfile', 'relationTypes', 'characters', 'events', 'factions', 'galaxies', 'planets', 'locations', 'terms', 'documents', 'missions'];
    if (!known.some((key) => Object.prototype.hasOwnProperty.call(source, key))) {
      throw new Error('没有找到 world 档案结构字段（characters / events / factions …）。');
    }
    const fieldErrors = validateWorldFields(source);
    if (fieldErrors.length) {
      const extra = fieldErrors.length > 6 ? `；另有 ${fieldErrors.length - 6} 处字段异常` : '';
      throw new Error(`字段校验失败：${fieldErrors.slice(0, 6).join('；')}${extra}`);
    }
    const migrated = migrateLegacyWorld(source);
    const world = normalizeWorld(migrated.world);
    const redacted = isRedactedSecretProfile(source.secretProfile);
    const unlockWarnings = validateUnlockStructure(source);
    const counts = worldCounts(world);
    if (counts.total === 0 && !world.overview.sections.length) {
      throw new Error('导入文件里没有任何可读取的档案内容。');
    }
    return { world, counts, redacted, unlockWarnings };
  }

  /* ------------------------------------------------------------------ */
  /* localStorage                                                        */
  /* ------------------------------------------------------------------ */

  function storageAvailable() {
    try {
      const probe = '__archive_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (_) {
      return false;
    }
  }

  function persistWorld(world) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(world));
      state.storageOk = true;
      return true;
    } catch (_) {
      state.storageOk = false;
      return false;
    }
  }

  function readLastExportAt() {
    try {
      const raw = window.localStorage.getItem(LAST_EXPORT_KEY);
      if (!raw) return '';
      const date = new Date(raw);
      return Number.isNaN(date.getTime()) ? '' : date.toISOString();
    } catch (_) {
      return state.lastExportAt || '';
    }
  }

  function numberInRange(value, fallback, min, max) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  }

  function normalizeDisplaySettings(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    return {
      fontScale: Math.round(numberInRange(source.fontScale, DEFAULT_DISPLAY_SETTINGS.fontScale, 80, 140) / 5) * 5,
      lineHeight: Math.round(numberInRange(source.lineHeight, DEFAULT_DISPLAY_SETTINGS.lineHeight, 1.5, 2.2) * 10) / 10,
      contentWidth: Math.round(numberInRange(source.contentWidth, DEFAULT_DISPLAY_SETTINGS.contentWidth, 60, 95))
    };
  }

  function sanitizeFontFamily(value) {
    return String(value || '').replace(/[;{}\\!<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
  }

  function normalizeFontSettings(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const output = clone(DEFAULT_FONT_SETTINGS);
    FONT_AREAS.forEach((area) => {
      const item = source[area] && typeof source[area] === 'object' ? source[area] : {};
      let family = sanitizeFontFamily(item.family);
      if (family && family !== 'default' && Object.prototype.hasOwnProperty.call(FONT_STACKS, family)) {
        family = FONT_STACKS[family];
      }
      output[area] = { ...output[area], family };
    });
    output.global.sizeScale = Math.round(numberInRange(source.global && source.global.sizeScale, 100, 80, 140) / 5) * 5;
    return output;
  }

  function readDisplaySettings() {
    try {
      const raw = window.localStorage.getItem(DISPLAY_KEY);
      return raw ? normalizeDisplaySettings(JSON.parse(raw)) : { ...DEFAULT_DISPLAY_SETTINGS };
    } catch (_) {
      return { ...DEFAULT_DISPLAY_SETTINGS };
    }
  }

  function readFontSettings() {
    try {
      const raw = window.localStorage.getItem(FONT_KEY);
      return raw ? normalizeFontSettings(JSON.parse(raw)) : clone(DEFAULT_FONT_SETTINGS);
    } catch (_) {
      return clone(DEFAULT_FONT_SETTINGS);
    }
  }

  function normalizeHudSettings(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    return {
      bgBrightness: Math.round(numberInRange(source.bgBrightness, DEFAULT_HUD_SETTINGS.bgBrightness, 50, 150) / 5) * 5,
      panelOpacity: Math.round(numberInRange(source.panelOpacity, DEFAULT_HUD_SETTINGS.panelOpacity, 0, 100))
    };
  }

  function readHudSettings() {
    try {
      const raw = window.localStorage.getItem(HUD_KEY);
      return raw ? normalizeHudSettings(JSON.parse(raw)) : { ...DEFAULT_HUD_SETTINGS };
    } catch (_) {
      return { ...DEFAULT_HUD_SETTINGS };
    }
  }

  function readFeaturedIds() {
    try {
      const raw = window.localStorage.getItem(FEATURED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map((id) => String(id || '')).filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function saveFeaturedIds(ids) {
    state.featuredIds = Array.from(new Set(ids.filter(Boolean))).slice(0, 3);
    try {
      window.localStorage.setItem(FEATURED_KEY, JSON.stringify(state.featuredIds));
    } catch (_) {
      /* storage unavailable */
    }
  }

  function readCharacterStack() {
    try {
      const raw = window.localStorage.getItem(CHARACTER_STACK_KEY);
      return raw === null ? true : raw === '1';
    } catch (_) {
      return true;
    }
  }

  function saveCharacterStack(enabled) {
    state.characterStack = Boolean(enabled);
    try {
      window.localStorage.setItem(CHARACTER_STACK_KEY, state.characterStack ? '1' : '0');
    } catch (_) {
      /* storage unavailable */
    }
  }

  function archiveNumber(character) {
    const source = `${character && character.archiveNo || ''} ${character && character.id || ''}`;
    const match = source.match(/\d+/);
    return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
  }

  function charactersByArchiveNo(list) {
    return asArray(list).slice().sort((a, b) => {
      const numberDiff = archiveNumber(a) - archiveNumber(b);
      if (numberDiff) return numberDiff;
      return String(a && a.name || '').localeCompare(String(b && b.name || ''), 'zh-Hans-CN');
    });
  }

  function characterPileSize() {
    const theme = document.documentElement.dataset.theme;
    if (theme === 'hud' || theme === 'pixel') return 8;
    return 10;
  }

  function featuredCharacters(allCharacters) {
    const sorted = charactersByArchiveNo(allCharacters || state.world.characters);
    const byId = new Map(sorted.map((character) => [character.id, character]));
    const picked = [];
    state.featuredIds.forEach((id) => {
      const character = byId.get(id);
      if (character && !picked.some((item) => item.id === character.id)) picked.push(character);
    });
    sorted.forEach((character) => {
      if (picked.length < 3 && !picked.some((item) => item.id === character.id)) picked.push(character);
    });
    return picked.slice(0, 3);
  }

  function saveHudSettings() {
    try { window.localStorage.setItem(HUD_KEY, JSON.stringify(state.hudSettings)); } catch (_) { /* storage unavailable */ }
  }

  function applyHudSettings() {
    if (typeof document === 'undefined') return;
    const hud = state.hudSettings || DEFAULT_HUD_SETTINGS;
    const root = document.documentElement;
    root.style.setProperty('--hud-bg-brightness', String(hud.bgBrightness / 100));
    root.style.setProperty('--hud-panel-opacity', String(hud.panelOpacity / 100));
  }

  function localFontStack(font) {
    const family = sanitizeFontFamily(font && font.family);
    return family ? `'${family.replace(/'/g, '')}', 'Songti SC', 'STSong', 'SimSun', serif` : '';
  }

  function normalizeLocalFonts(raw) {
    const source = raw && Array.isArray(raw.fonts) ? raw.fonts : [];
    const fonts = source.map((item, index) => {
      const file = String(item && item.file || '').trim();
      if (!/^[A-Za-z0-9._-]+\.woff2$/i.test(file)) return null;
      const family = sanitizeFontFamily(item && item.family);
      if (!family) return null;
      return {
        id: String(item.id || family || `local-font-${index + 1}`),
        family,
        label: String(item.label || family),
        file,
        weight: /^(normal|[1-9]00)$/.test(String(item.weight || '')) ? String(item.weight) : '400',
        style: ['normal', 'italic', 'oblique'].includes(String(item.style || '')) ? String(item.style) : 'normal'
      };
    }).filter(Boolean);
    return fonts.length ? fonts : clone(DEFAULT_LOCAL_FONTS);
  }

  function injectLocalFontFaces() {
    if (typeof document === 'undefined') return;
    let style = document.getElementById('local-font-faces');
    if (!style) {
      style = document.createElement('style');
      style.id = 'local-font-faces';
      document.head.appendChild(style);
    }
    style.textContent = state.localFonts.map((font) => {
      const file = font.file.replace(/'/g, '');
      return `@font-face { font-family: '${font.family.replace(/'/g, '')}'; src: url('./fonts/${file}') format('woff2'); font-weight: ${font.weight}; font-style: ${font.style}; font-display: swap; }`;
    }).join('\n');
  }

  async function loadLocalFonts() {
    try {
      const response = await fetch(new URL('fonts/fonts.json', document.baseURI).href, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.localFonts = normalizeLocalFonts(await response.json());
    } catch (error) {
      console.warn('[本地字体] 无法读取 fonts/fonts.json，使用占位字体配置。', error);
      state.localFonts = clone(DEFAULT_LOCAL_FONTS);
    }
    injectLocalFontFaces();
    const dialog = document.getElementById('displaySettingsDialog');
    if (dialog && dialog.open) renderDisplaySettingsPanel();
  }

  function saveDisplaySettings() {
    try { window.localStorage.setItem(DISPLAY_KEY, JSON.stringify(state.displaySettings)); } catch (_) { /* storage unavailable */ }
  }

  function saveFontSettings() {
    try { window.localStorage.setItem(FONT_KEY, JSON.stringify(state.fontSettings)); } catch (_) { /* storage unavailable */ }
  }

  function fontFamilyForArea(area) {
    const own = state.fontSettings[area] && state.fontSettings[area].family;
    const globalFamily = state.fontSettings.global && state.fontSettings.global.family;
    const selected = own || (area === 'global' ? '' : globalFamily);
    if (!selected || selected === 'default') return '';
    const local = (state.localFonts || []).find((font) => font.family === selected || localFontStack(font) === selected);
    return local ? localFontStack(local) : selected;
  }

  function applyFontUniformity() {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const hasCustom = FONT_AREAS.some((area) => Boolean(state.fontSettings[area] && state.fontSettings[area].family));
    let style = document.getElementById('font-uniformity-style');
    if (!hasCustom) {
      root.removeAttribute('data-font-custom');
      if (style) style.textContent = '';
      return;
    }
    root.setAttribute('data-font-custom', 'true');
    if (!style) {
      style = document.createElement('style');
      style.id = 'font-uniformity-style';
      document.head.appendChild(style);
    }
    style.textContent = `
      html[data-font-custom="true"] body,
      html[data-font-custom="true"] body *:not(code):not(pre):not(kbd):not(samp) {
        font-family: var(--font-body) !important;
      }
      html[data-font-custom="true"] body *::before,
      html[data-font-custom="true"] body *::after {
        font-family: var(--font-ui) !important;
      }
      html[data-font-custom="true"] h1,
      html[data-font-custom="true"] h2,
      html[data-font-custom="true"] h3,
      html[data-font-custom="true"] h4,
      html[data-font-custom="true"] h5,
      html[data-font-custom="true"] h6,
      html[data-font-custom="true"] .page-title,
      html[data-font-custom="true"] .section-title,
      html[data-font-custom="true"] .detail-heading,
      html[data-font-custom="true"] .card-name,
      html[data-font-custom="true"] .archive-card-name,
      html[data-font-custom="true"] .dossier-name,
      html[data-font-custom="true"] .event-title,
      html[data-font-custom="true"] .faction-name,
      html[data-font-custom="true"] .galaxy-detail-name,
      html[data-font-custom="true"] .planet-name,
      html[data-font-custom="true"] .location-name,
      html[data-font-custom="true"] .document-title,
      html[data-font-custom="true"] .newspaper-name,
      html[data-font-custom="true"] .special-title,
      html[data-font-custom="true"] .mission-title,
      html[data-font-custom="true"] .interviewer-title,
      html[data-font-custom="true"] .archive-purpose-title {
        font-family: var(--font-heading) !important;
      }
      html[data-font-custom="true"] .kicker,
      html[data-font-custom="true"] .btn,
      html[data-font-custom="true"] button,
      html[data-font-custom="true"] .nav-tab,
      html[data-font-custom="true"] .nav-link,
      html[data-font-custom="true"] .stamp-chip,
      html[data-font-custom="true"] .tag,
      html[data-font-custom="true"] .section-actions,
      html[data-font-custom="true"] label,
      html[data-font-custom="true"] input,
      html[data-font-custom="true"] textarea,
      html[data-font-custom="true"] select,
      html[data-font-custom="true"] .font-area-row,
      html[data-font-custom="true"] .display-dialog-shell {
        font-family: var(--font-ui) !important;
      }
      html[data-font-custom="true"] .prose,
      html[data-font-custom="true"] .record-prose,
      html[data-font-custom="true"] .archive-prose,
      html[data-font-custom="true"] .character-profile,
      html[data-font-custom="true"] .character-past,
      html[data-font-custom="true"] .story-copy,
      html[data-font-custom="true"] .story-text,
      html[data-font-custom="true"] .profile-main,
      html[data-font-custom="true"] .archive-chapter-frame {
        font-family: var(--font-archive) !important;
      }
      html[data-font-custom="true"] .chrono-card,
      html[data-font-custom="true"] .chrono-card *,
      html[data-font-custom="true"] .chrono-year-head,
      html[data-font-custom="true"] .chrono-year-head * {
        font-family: var(--font-timeline) !important;
      }
      html[data-font-custom="true"] .newspaper-sheet,
      html[data-font-custom="true"] .newspaper-sheet * {
        font-family: var(--font-newspaper) !important;
      }
      html[data-font-custom="true"] .document-letter,
      html[data-font-custom="true"] .document-letter *,
      html[data-font-custom="true"] .document-flat,
      html[data-font-custom="true"] .document-flat *,
      html[data-font-custom="true"] .mission-sheet,
      html[data-font-custom="true"] .mission-sheet *,
      html[data-font-custom="true"] code,
      html[data-font-custom="true"] pre,
      html[data-font-custom="true"] kbd,
      html[data-font-custom="true"] samp {
        font-family: var(--font-document) !important;
      }
    `;
  }

  function applyDisplaySettings() {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const display = state.displaySettings;
    const globalScale = (state.fontSettings.global && Number(state.fontSettings.global.sizeScale) || 100) / 100;
    root.style.setProperty('--user-font-scale', String((display.fontScale / 100) * globalScale));
    root.style.setProperty('--user-line-height', String(display.lineHeight));
    root.style.setProperty('--user-content-width', `${display.contentWidth}ch`);
    FONT_AREAS.forEach((area) => {
      const family = fontFamilyForArea(area);
      if (family) root.style.setProperty(`--font-${area}`, family);
      else root.style.removeProperty(`--font-${area}`);
    });
    const bodyFamily = fontFamilyForArea('body');
    if (bodyFamily) root.style.setProperty('--font-body', bodyFamily);
    else root.style.removeProperty('--font-body');
    applyFontUniformity();
  }

  function fontSettingsForExport() {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      fontSettings: clone(state.fontSettings),
      displaySettings: clone(state.displaySettings)
    };
  }

  function exportFontConfig() {
    const blob = new Blob([JSON.stringify(fontSettingsForExport(), null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'font-settings.json';
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('字体配置已导出为 font-settings.json。', 'ok');
  }

  async function importFontConfig(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = parsed && parsed.fontSettings ? parsed.fontSettings : parsed;
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) throw new Error('fontSettings 应为对象');
      state.fontSettings = normalizeFontSettings(incoming);
      if (parsed && parsed.displaySettings) state.displaySettings = normalizeDisplaySettings(parsed.displaySettings);
      saveFontSettings();
      saveDisplaySettings();
      applyDisplaySettings();
      renderDisplaySettingsPanel();
      notify('字体配置已导入。', 'ok');
    } catch (error) {
      notify(`字体配置导入失败：${error.message || '文件格式不正确'}`, 'error');
    }
  }

  function resetFontSettings() {
    state.fontSettings = clone(DEFAULT_FONT_SETTINGS);
    saveFontSettings();
    applyDisplaySettings();
    renderDisplaySettingsPanel();
    notify('字体已恢复默认。', 'ok');
  }

  function currentThemeId() {
    return (document.documentElement.dataset.theme || 'classic').trim() || 'classic';
  }

  function themeCardsMarkup() {
    const themes = Array.isArray(window.THEMES) ? window.THEMES : [{ id: 'classic', name: '经典档案', description: '原有欧式档案风格', preview: ['#1b1410', '#f2e6cd', '#6d1f2b'] }];
    const active = currentThemeId();
    return themes.map((theme) => {
      const preview = Array.isArray(theme.preview) ? theme.preview : ['#1b1410', '#f2e6cd', '#6d1f2b'];
      return `<button type="button" class="theme-card ${theme.id === active ? 'is-active' : ''}" data-theme-choice="${esc(theme.id)}" aria-pressed="${theme.id === active}">
        <span class="theme-swatch" aria-hidden="true">${preview.slice(0, 3).map((color, index) => `<i style="background:${esc(color)}" class="theme-swatch-${index + 1}"></i>`).join('')}</span>
        <span class="theme-copy"><b>${esc(theme.name || theme.id)}</b><small>${esc(theme.description || '')}</small></span>
        <span class="theme-active-label">${theme.id === active ? 'ACTIVE' : 'SELECT'}</span>
      </button>`;
    }).join('');
  }

  function themeSectionMarkup() {
    const hud = state.hudSettings || DEFAULT_HUD_SETTINGS;
    return `<section class="display-section display-section--theme">
      <div class="section-head"><div><p class="kicker">UI STYLE · 界面风格</p><h3 class="section-title">UI 风格</h3></div><span class="stamp-chip">${esc((window.THEMES || []).length || 1)} 个主题</span></div>
      <div class="theme-card-list">${themeCardsMarkup()}</div>
      <div class="hud-tuning" ${currentThemeId() === 'hud' ? '' : 'hidden'}>
        <div class="hud-tuning-head"><span>HUD TUNING</span><span class="hud-tuning-live">LIVE</span></div>
        <label class="display-range hud-range"><span>全局背景亮度 <b data-hud-value="bgBrightness">${hud.bgBrightness}%</b></span><input type="range" min="50" max="150" step="5" value="${hud.bgBrightness}" data-hud-setting="bgBrightness"></label>
        <label class="display-range hud-range"><span>面板透明度 <b data-hud-value="panelOpacity">${hud.panelOpacity}%</b></span><input type="range" min="0" max="100" step="5" value="${hud.panelOpacity}" data-hud-setting="panelOpacity"></label>
        <p class="field-hint">亮度只作用于 HUD 背景层；面板透明度作用于卡片玻璃层，文字保持终端亮度。</p>
      </div>
      <div class="theme-section-foot">
        <p class="field-hint">主题只改变视觉参数，不会重置已保存的字号与分区字体。</p>
        <button type="button" class="btn btn-ghost" data-theme-reset>恢复默认主题</button>
      </div>
    </section>`;
  }

  function displaySettingsMarkup() {
    const display = state.displaySettings;
    const fontRows = FONT_AREAS.map((area) => {
      const current = state.fontSettings[area] ? state.fontSettings[area].family : '';
      const matched = Object.entries(FONT_STACKS).find(([key, stack]) => key !== 'default' && stack === current);
      const localMatch = (state.localFonts || []).find((font) => localFontStack(font) === current || font.family === current);
      const optionValue = localMatch ? `local:${localMatch.id}` : (matched ? matched[0] : (current ? 'custom' : 'default'));
      const localOptions = (state.localFonts || []).map((font) => `<option value="local:${esc(font.id)}" ${optionValue === `local:${font.id}` ? 'selected' : ''}>${esc(font.label)}</option>`).join('');
      const options = FONT_OPTIONS.map((option) => `<option value="${option.value}" ${option.value === optionValue ? 'selected' : ''}>${esc(option.label)}</option>`).join('')
        + (localOptions ? `<optgroup label="自定义上传字体">${localOptions}</optgroup>` : '');
      return `<div class="font-area-row" data-font-area-row="${area}">
        <label class="font-area-label"><span>${esc(FONT_AREA_LABELS[area])}</span><select data-font-area="${area}" aria-label="${esc(FONT_AREA_LABELS[area])}字体">${options}</select></label>
        <input class="font-custom-input" data-font-custom-input="${area}" type="text" value="${optionValue === 'custom' ? esc(current) : ''}" placeholder="例如：'Source Han Serif SC', serif" ${optionValue === 'custom' ? '' : 'hidden'} aria-label="${esc(FONT_AREA_LABELS[area])}自定义字体">
      </div>`;
    }).join('');
    return `<div class="display-dialog-shell">
      <header class="display-dialog-head">
        <div><p class="kicker">READING DESK · 阅读桌</p><h2 id="displaySettingsTitle">阅读舒适度与字体</h2><p>调整只影响当前浏览器，并会保存在本地。</p></div>
        <button type="button" class="drawer-close" data-display-close aria-label="关闭阅读设置">${ICONS.close}</button>
      </header>
      <div class="display-dialog-body">
        ${themeSectionMarkup()}
        <section class="display-section">
          <div class="section-head"><div><p class="kicker">READING COMFORT</p><h3 class="section-title">阅读舒适度</h3></div></div>
          <label class="display-range"><span>全局字号 <b data-display-value="fontScale">${display.fontScale}%</b></span><input type="range" min="80" max="140" step="5" value="${display.fontScale}" data-display-setting="fontScale"></label>
          <label class="display-range"><span>行高 <b data-display-value="lineHeight">${display.lineHeight.toFixed(1)}</b></span><input type="range" min="1.5" max="2.2" step="0.1" value="${display.lineHeight}" data-display-setting="lineHeight"></label>
          <label class="display-range"><span>阅读区宽度 <b data-display-value="contentWidth">${display.contentWidth}ch</b></span><input type="range" min="60" max="95" step="1" value="${display.contentWidth}" data-display-setting="contentWidth"></label>
        </section>
        <section class="display-section">
          <div class="section-head"><div><p class="kicker">TYPE FACES · 分区字体</p><h3 class="section-title">分区字体</h3></div></div>
          <div class="font-area-list">${fontRows}</div>
          <p class="field-hint">留空使用默认欧式字体链；所有选项均带有本地宋体 / 衬线降级，网络字体不可用时文字仍可见。</p>
        </section>
      </div>
      <footer class="display-dialog-foot">
        <p class="display-status" data-display-status role="status"></p>
        <div class="display-dialog-actions">
          <button type="button" class="btn btn-ghost" data-fonts-reset>恢复默认字体</button>
          <button type="button" class="btn btn-ghost" data-fonts-export>导出字体配置</button>
          <button type="button" class="btn btn-ghost" data-fonts-import-trigger>导入字体配置</button>
          <input type="file" accept="application/json,.json" data-fonts-import hidden>
          <button type="button" class="btn btn-primary" data-display-close>完成</button>
        </div>
      </footer>
    </div>`;
  }

  function renderDisplaySettingsPanel() {
    const dialog = document.getElementById('displaySettingsDialog');
    if (!dialog) return;
    dialog.innerHTML = displaySettingsMarkup();
  }

  function openDisplaySettings() {
    const dialog = document.getElementById('displaySettingsDialog');
    if (!dialog) return;
    renderDisplaySettingsPanel();
    if (!dialog.open) dialog.showModal();
  }

  function bindDisplaySettings() {
    const dialog = document.getElementById('displaySettingsDialog');
    if (!dialog) return;
    document.addEventListener('click', (event) => {
      if (event.target.closest('[data-action="open-display-settings"]')) {
        event.preventDefault();
        openDisplaySettings();
      }
    });
    dialog.addEventListener('click', async (event) => {
      if (event.target === dialog || event.target.closest('[data-display-close]')) {
        dialog.close();
        return;
      }
      const themeChoice = event.target.closest('[data-theme-choice]');
      if (themeChoice) {
        event.preventDefault();
        try {
          await window.ThemeSystem?.applyTheme(themeChoice.dataset.themeChoice);
          renderDisplaySettingsPanel();
        } catch (error) {
          console.error('[主题] 切换失败', error);
          renderDisplaySettingsPanel();
          notify('主题切换失败，已保留当前主题。', 'error');
        }
        return;
      }
      if (event.target.closest('[data-theme-reset]')) {
        event.preventDefault();
        try {
          await window.ThemeSystem?.applyTheme('classic');
          renderDisplaySettingsPanel();
        } catch (error) {
          console.error('[主题] 恢复默认失败', error);
          renderDisplaySettingsPanel();
          notify('恢复默认主题失败。', 'error');
        }
        return;
      }
      if (event.target.closest('[data-fonts-reset]')) { resetFontSettings(); return; }
      if (event.target.closest('[data-fonts-export]')) { exportFontConfig(); return; }
      const importTrigger = event.target.closest('[data-fonts-import-trigger]');
      if (importTrigger) { dialog.querySelector('[data-fonts-import]')?.click(); return; }
    });
    dialog.addEventListener('input', (event) => {
      const hudSetting = event.target.closest('[data-hud-setting]');
      if (hudSetting) {
        const key = hudSetting.dataset.hudSetting;
        state.hudSettings[key] = Number(hudSetting.value);
        const value = dialog.querySelector(`[data-hud-value="${key}"]`);
        if (value) value.textContent = `${Math.round(state.hudSettings[key])}%`;
        saveHudSettings();
        applyHudSettings();
        return;
      }
      const setting = event.target.closest('[data-display-setting]');
      if (setting) {
        const key = setting.dataset.displaySetting;
        state.displaySettings[key] = Number(setting.value);
        const value = dialog.querySelector(`[data-display-value="${key}"]`);
        if (value) value.textContent = key === 'fontScale' ? `${Math.round(state.displaySettings[key])}%` : key === 'lineHeight' ? Number(state.displaySettings[key]).toFixed(1) : `${Math.round(state.displaySettings[key])}ch`;
        saveDisplaySettings();
        applyDisplaySettings();
        return;
      }
      const custom = event.target.closest('[data-font-custom-input]');
      if (custom) {
        const area = custom.dataset.fontCustomInput;
        state.fontSettings[area].family = sanitizeFontFamily(custom.value);
        saveFontSettings();
        applyDisplaySettings();
      }
    });
    dialog.addEventListener('change', async (event) => {
      const importFile = event.target.closest('[data-fonts-import]');
      if (importFile) { await importFontConfig(importFile.files && importFile.files[0]); return; }
      const select = event.target.closest('[data-font-area]');
      if (!select) return;
      const area = select.dataset.fontArea;
      const choice = select.value;
      const custom = dialog.querySelector(`[data-font-custom-input="${area}"]`);
      if (choice === 'custom') {
        if (custom) { custom.hidden = false; custom.focus(); }
        return;
      }
      if (custom) custom.hidden = true;
      if (choice.startsWith('local:')) {
        const local = (state.localFonts || []).find((font) => `local:${font.id}` === choice);
        state.fontSettings[area].family = local ? localFontStack(local) : '';
      } else {
        state.fontSettings[area].family = choice === 'default' ? '' : FONT_STACKS[choice] || '';
      }
      saveFontSettings();
      applyDisplaySettings();
    });
  }

  function formatSavedAt(value) {
    if (!value) return '尚未保存';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '尚未保存';
    return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
  }

  function updateBackupReminder() {
    const banner = document.getElementById('backupReminder');
    const text = document.getElementById('backupReminderText');
    if (!banner || !text || !state.world) return;
    const counts = worldCounts(state.world);
    if (!counts.total) {
      banner.hidden = true;
      return;
    }
    const lastExport = state.lastExportAt || readLastExportAt();
    if (!lastExport) {
      banner.hidden = false;
      text.textContent = '尚未导出过备份。档案只保存在当前浏览器，建议现在导出一份 JSON。';
      return;
    }
    const saved = new Date(lastExport);
    if (Number.isNaN(saved.getTime())) {
      banner.hidden = true;
      return;
    }
    const days = Math.floor((Date.now() - saved.getTime()) / 86400000);
    if (days >= 7) {
      banner.hidden = false;
      text.textContent = `距上次导出已 ${days} 天。档案只保存在当前浏览器，建议现在导出一份 JSON。`;
    } else {
      banner.hidden = true;
    }
  }

  function markExported(date) {
    const value = (date || new Date()).toISOString();
    state.lastExportAt = value;
    try {
      window.localStorage.setItem(LAST_EXPORT_KEY, value);
    } catch (_) {
      /* 本地存储不可用时，至少在当前页面隐藏提醒 */
    }
    updateBackupReminder();
    return value;
  }

  function loadWorld() {
    if (!state.storageOk) {
      return normalizeWorld(clone(window.ARCHIVE_SEED_WORLD || emptyWorld()));
    }
    let raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (_) {
      state.storageOk = false;
    }
    if (!raw) {
      const seeded = normalizeWorld(clone(window.ARCHIVE_SEED_WORLD || emptyWorld()));
      persistWorld(seeded);
      return seeded;
    }
    try {
      const parsed = JSON.parse(raw);
      const migration = migrateLegacyWorld(parsed);
      const source = migration.world;
      const rawCharacters = asArray(source.characters);
      const hasSecretProfile = Object.prototype.hasOwnProperty.call(source, 'secretProfile');
      const hasRelationshipField = rawCharacters.some((character) => (
        character
        && typeof character === 'object'
        && Object.prototype.hasOwnProperty.call(character, 'relationships')
      ));
      const normalized = normalizeWorld(source);
      if (!hasSecretProfile && window.ARCHIVE_SEED_WORLD && window.ARCHIVE_SEED_WORLD.secretProfile) {
        normalized.secretProfile = normalizeSecretProfile(window.ARCHIVE_SEED_WORLD.secretProfile);
      }
      const beforeDocs = normalized.documents.length;
      migrateSeedDocuments(normalized);
      const relationshipsAdded = hasRelationshipField ? false : migrateSeedRelationships(normalized);
      const seedAdditions = migrateSeedAdditions(normalized);
      if (migration.changed || !hasSecretProfile || normalized.documents.length !== beforeDocs || relationshipsAdded || seedAdditions) persistWorld(normalized);
      return normalized;
    } catch (_) {
      const seeded = normalizeWorld(clone(window.ARCHIVE_SEED_WORLD || emptyWorld()));
      persistWorld(seeded);
      return seeded;
    }
  }

  function loadEditMode() {
    try {
      return window.localStorage.getItem(EDIT_MODE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function persistEditMode() {
    try {
      window.localStorage.setItem(EDIT_MODE_KEY, state.editMode ? '1' : '0');
    } catch (_) {
      /* 忽略：编辑模式偏好不是关键数据 */
    }
  }

  function readUnlockProgress() {
    try {
      const raw = window.localStorage.getItem(UNLOCK_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeUnlockProgress(map) {
    try {
      window.localStorage.setItem(UNLOCK_STORAGE_KEY, JSON.stringify(map));
    } catch (_) {
      /* 本地存储不可用时仍保留当前页面的内存状态 */
    }
  }

  function maxUnlockedFor(characterId) {
    const value = Number(readUnlockProgress()[characterId]);
    return Number.isFinite(value) ? Math.max(0, Math.min(4, Math.round(value))) : 0;
  }

  function setUnlockProgress(characterId, level) {
    const map = readUnlockProgress();
    map[characterId] = Math.max(0, Math.min(4, Math.round(level)));
    writeUnlockProgress(map);
    return map[characterId];
  }

  function resetUnlockProgress(characterId) {
    const map = readUnlockProgress();
    delete map[characterId];
    writeUnlockProgress(map);
  }

  /* ------------------------------------------------------------------ */
  /* 索引、ID 与交叉引用                                                 */
  /* ------------------------------------------------------------------ */

  function buildIndex() {
    const byId = new Map();
    COLLECTION_KEYS.forEach((type) => {
      asArray(state.world[type]).forEach((item) => {
        byId.set(item.id, { type, item });
      });
    });
    return { byId };
  }

  function findEntity(id) {
    if (!id) return null;
    return state.index.byId.get(id) || null;
  }

  function entityTitle(type, item) {
    const config = COLLECTIONS[type];
    if (!config || !item) return '';
    return asString(item[config.titleKey]);
  }

  function entityRoute(type, id) {
    const config = COLLECTIONS[type];
    if (!config) return '#/home';
    if (!config.detail) return `#/${config.list}`;
    return `#/${config.detail}/${encodeURIComponent(id)}`;
  }

  function nextId(type) {
    const config = COLLECTIONS[type];
    if (!config) throw new Error(`未知档案类型：${type}`);
    const max = asArray(state.world[type]).reduce((highest, item) => {
      const match = asString(item.id).match(/(\d+)$/);
      return match ? Math.max(highest, parseInt(match[1], 10)) : highest;
    }, 0);
    return `${config.prefix}-${pad3(max + 1)}`;
  }

  function countReferences(id) {
    let count = 0;
    COLLECTION_KEYS.forEach((type) => {
      asArray(state.world[type]).forEach((item) => {
        Object.keys(item).forEach((key) => {
          const value = item[key];
          if (Array.isArray(value) && value.includes(id)) count += 1;
        });
      });
    });
    return count;
  }

  function galaxyById(id) {
    return state.world.galaxies.find((galaxy) => galaxy.id === id) || null;
  }

  function planetById(id) {
    return state.world.planets.find((planet) => planet.id === id) || null;
  }

  function locationById(id) {
    return state.world.locations.find((location) => location.id === id) || null;
  }

  function locationsForPlanet(planetId) {
    return state.world.locations.filter((location) => location.planetId === planetId);
  }

  function locationPathParts(locationId, planetId, galaxyId) {
    const location = locationById(locationId);
    const planet = planetById(planetId || (location && location.planetId));
    const galaxy = galaxyById(galaxyId || (planet && planet.galaxyId));
    return { location, planet, galaxy };
  }

  function locationPathText(locationId, planetId, galaxyId, long) {
    const { location, planet, galaxy } = locationPathParts(locationId, planetId, galaxyId);
    const parts = [];
    if (galaxy) parts.push(long ? `${galaxy.name || galaxy.alias} ${galaxy.code}` : `${galaxy.alias || galaxy.name} ${galaxy.code}`);
    if (planet) parts.push(planet.name || planet.code);
    if (location) parts.push(location.name);
    return parts.length ? parts.join(' · ') : '地点未载';
  }

  function locationPathLinks(locationId, planetId, galaxyId, note) {
    const { location, planet, galaxy } = locationPathParts(locationId, planetId, galaxyId);
    const parts = [];
    if (galaxy) parts.push(`<a class="location-link" href="${entityRoute('galaxies', galaxy.id)}">${esc(galaxy.alias || galaxy.name)} ${esc(galaxy.code)}</a>`);
    if (planet) parts.push(`<a class="location-link" href="${entityRoute('planets', planet.id)}">${esc(planet.name || planet.code)}</a>`);
    if (location) parts.push(`<a class="location-link" href="${entityRoute('locations', location.id)}">${esc(location.name)}</a>`);
    if (note) parts.push(`<span>${esc(note)}</span>`);
    return parts.length ? parts.join('<span class="dot"> · </span>') : '<span class="not-recorded-inline">地点未载</span>';
  }

  function eventLocationText(event, long) {
    const loc = event && event.location ? event.location : {};
    return locationPathText(loc.locationId, loc.planetId, loc.galaxyId, long);
  }

  function eventLocationLinks(event) {
    const loc = event && event.location ? event.location : {};
    return locationPathLinks(loc.locationId, loc.planetId, loc.galaxyId, event && event.locationNote ? event.locationNote : '');
  }

  function planetsForGalaxy(id) {
    return state.world.planets.filter((planet) => planet.galaxyId === id);
  }

  function galaxyDisplayName(galaxy, long) {
    if (!galaxy) return '未登记星系';
    const base = galaxy.alias || galaxy.name || '未名';
    if (long) return `${galaxy.name || `${base}星系`} ${galaxy.code}`;
    return `${base} ${galaxy.code}`;
  }

  function planetDisplayName(planet) {
    if (!planet) return '未登记星球';
    return `${planet.code} · ${planet.name || '未命名'}`;
  }

  function eventTimeKey(event) {
    if (!event || event.datePrecision === 'unknown' || !event.ustYear) return Infinity;
    return event.ustYear * 10000 + (event.ustMonth || 0) * 100 + (event.ustDay || 0);
  }

  function sortEvents(list, order) {
    const direction = order === 'desc' ? -1 : 1;
    return [...asArray(list)].sort((a, b) => {
      const keyA = eventTimeKey(a);
      const keyB = eventTimeKey(b);
      const unknownA = keyA === Infinity;
      const unknownB = keyB === Infinity;
      if (unknownA !== unknownB) return unknownA ? 1 : -1;
      if (unknownA && unknownB) return asString(a.title).localeCompare(asString(b.title), 'zh-Hans-CN');
      if (keyA !== keyB) return (keyA - keyB) * direction;
      return asString(a.title).localeCompare(asString(b.title), 'zh-Hans-CN');
    });
  }

  function formatUSTPoint(year, month, day, precision) {
    const y = String(year).padStart(4, '0');
    if ((precision === 'day') && month && day) return `UST ${y}.${pad2(month)}.${pad2(day)}`;
    if ((precision === 'day' || precision === 'month') && month) return `UST ${y}.${pad2(month)}`;
    return `UST ${y}`;
  }

  function formatUST(event) {
    if (!event || event.datePrecision === 'unknown' || !event.ustYear) {
      return event && event.dateNote ? `UST 年代不详 · ${event.dateNote}` : 'UST 年代不详';
    }
    const precision = event.datePrecision === 'approx'
      ? (event.ustMonth && event.ustDay ? 'day' : event.ustMonth ? 'month' : 'year')
      : (event.datePrecision || 'year');
    const start = formatUSTPoint(event.ustYear, event.ustMonth, event.ustDay, precision);
    let output = start;
    if (event.ustYearEnd) {
      const end = formatUSTPoint(event.ustYearEnd, event.ustMonthEnd, event.ustDayEnd, precision);
      output += ` — ${end}`;
    }
    if (event.dateNote) output += ` · ${event.dateNote}`;
    return output;
  }

  function eventsForCharacter(id) {
    return sortEvents(state.world.events.filter((event) => event.relatedCharacters.includes(id)), 'asc');
  }

  function factionsForCharacter(id) {
    const character = state.world.characters.find((item) => item.id === id);
    if (!character) return [];
    const relations = new Map();
    character.relatedFactions.forEach((factionId) => relations.set(factionId, '关联'));
    state.world.factions.forEach((faction) => {
      if (faction.members.includes(id)) {
        relations.set(faction.id, relations.has(faction.id) ? '成员 · 关联' : '成员');
      }
    });
    return Array.from(relations.entries()).map(([factionId, relation]) => ({ id: factionId, relation }));
  }

  function charactersForEvent(event) {
    return Array.from(new Set(event.relatedCharacters));
  }

  function charactersForFaction(id) {
    const faction = state.world.factions.find((item) => item.id === id);
    if (!faction) return [];
    const ids = new Set(faction.members);
    state.world.characters.forEach((character) => {
      if (character.relatedFactions.includes(id)) ids.add(character.id);
    });
    return Array.from(ids);
  }

  function eventsForFaction(id) {
    return sortEvents(state.world.events.filter((event) => event.relatedFactions.includes(id)), 'asc');
  }

  function eventsForGalaxy(id) {
    return sortEvents(state.world.events.filter((event) => event.location.galaxyId === id), 'asc');
  }

  function eventsForPlanet(id) {
    return sortEvents(state.world.events.filter((event) => event.location.planetId === id), 'asc');
  }

  function charactersForPlanet(id) {
    const ids = new Set();
    eventsForPlanet(id).forEach((event) => {
      event.relatedCharacters.forEach((characterId) => ids.add(characterId));
    });
    return Array.from(ids);
  }

  function factionsForPlanet(id) {
    const ids = new Set();
    eventsForPlanet(id).forEach((event) => {
      event.relatedFactions.forEach((factionId) => ids.add(factionId));
    });
    return Array.from(ids);
  }

  function documentsForCharacter(id) {
    return state.world.documents.filter((doc) => doc.relatedCharacters.includes(id));
  }

  function documentsForEvent(id) {
    return state.world.documents.filter((doc) => doc.relatedEvents.includes(id));
  }

  function documentsForPlanet(id) {
    return state.world.documents.filter((doc) => doc.relatedPlanets.includes(id));
  }

  function relationshipLineSample(meta, className) {
    const dash = meta.dash ? ` stroke-dasharray="${meta.dash}"` : '';
    return `<svg class="${className || 'relationship-line-sample'}" viewBox="0 0 44 10" aria-hidden="true" focusable="false"><line x1="2" y1="5" x2="42" y2="5" stroke="${meta.color}" stroke-width="${meta.width}"${dash} stroke-linecap="round"></line></svg>`;
  }

  function relationshipTypeBadge(type) {
    const meta = relationshipTypeMeta(type);
    return `<span class="relationship-type relationship-type--${meta.className}"><i class="relationship-color-dot" style="background:${meta.color}" aria-hidden="true"></i>${relationshipLineSample(meta)}<b>${esc(meta.type)}</b></span>`;
  }

  function relationshipPersonLink(personId, className) {
    const found = state.index.byId.get(personId);
    if (found && found.type === 'characters') {
      return `<a class="${className || 'relationship-person'}" href="${entityRoute('characters', personId)}">${esc(found.item.name)}</a>`;
    }
    return `<span class="ref-broken">${esc(personId)} · 已佚</span>`;
  }

  function relationshipEntriesForCharacter(id) {
    const character = state.world.characters.find((item) => item.id === id);
    if (!character) return [];
    const entries = [];
    const seen = new Set();
    character.relationships.forEach((relation) => {
      if (!relation.targetId || relation.targetId === id) return;
        entries.push({
          personId: relation.targetId,
          typeId: relation.typeId,
          type: relationshipTypeMeta(relation.typeId).type,
          note: relation.note,
          direction: 'out'
        });
        seen.add(`${relation.targetId}|${relation.typeId || 'uncategorized'}`);
    });
    state.world.characters.forEach((other) => {
      if (other.id === id) return;
      other.relationships.forEach((relation) => {
        if (relation.targetId !== id) return;
        const typeId = relation.typeId;
        const key = `${other.id}|${typeId || 'uncategorized'}`;
        if (seen.has(key)) return;
        entries.push({
          personId: other.id,
          typeId,
          type: relationshipTypeMeta(typeId).type,
          note: relation.note,
          direction: 'in'
        });
      });
    });
    return entries.sort((a, b) => {
      const typeDiff = relationshipTypeMeta(a.typeId).order - relationshipTypeMeta(b.typeId).order;
      if (typeDiff) return typeDiff;
      const targetA = state.index.byId.get(a.personId);
      const targetB = state.index.byId.get(b.personId);
      return asString(targetA && targetA.item.name).localeCompare(asString(targetB && targetB.item.name), 'zh-Hans-CN');
    });
  }

  function allRelationshipEdges() {
    const edgeMap = new Map();
    state.world.characters.forEach((character) => {
      character.relationships.forEach((relation) => {
        if (!relation.targetId || relation.targetId === character.id) return;
        const target = state.index.byId.get(relation.targetId);
        if (!target || target.type !== 'characters') return;
        const ids = [character.id, relation.targetId].sort();
        const typeId = relation.typeId;
        const key = `${ids[0]}|${ids[1]}|${typeId || 'uncategorized'}`;
        if (!edgeMap.has(key)) {
          edgeMap.set(key, { a: ids[0], b: ids[1], typeId, type: relationshipTypeMeta(typeId).type, notes: [] });
        }
        if (relation.note) {
          const edge = edgeMap.get(key);
          if (!edge.notes.includes(relation.note)) edge.notes.push(relation.note);
        }
      });
    });
    return Array.from(edgeMap.values()).sort((a, b) => {
      const pairA = `${a.a}|${a.b}`;
      const pairB = `${b.a}|${b.b}`;
      if (pairA !== pairB) return pairA.localeCompare(pairB);
      return relationshipTypeMeta(a.typeId).order - relationshipTypeMeta(b.typeId).order;
    });
  }

  /* ------------------------------------------------------------------ */
  /* 片段渲染                                                            */
  /* ------------------------------------------------------------------ */

  function page(content, className) {
    return `<div class="page ${className || ''}">${content}</div>`;
  }

  function safeSection(label, renderFn) {
    try {
      return renderFn();
    } catch (error) {
      console.error(`[档案渲染] ${label} 失败`, error);
      return `<div class="render-error" role="alert"><b>此部分渲染失败，请检查数据</b><span>${esc(label)}</span></div>`;
    }
  }

  function renderFailurePage(label, error) {
    return page(`
      ${pageHeader({ index: '!', kicker: 'RENDER ERROR · 渲染异常', title: '此页暂时无法展开' })}
      <div class="render-error render-error--page" role="alert">
        <b>此部分渲染失败，请检查数据</b>
        <p>${esc(label)} 渲染时发生错误。其他页面仍可正常访问。</p>
        <p><a class="text-link" href="#/data">前往数据管理</a></p>
      </div>
    `, 'page--error');
  }

  function pageHeader(options) {
    const opts = options || {};
    return `<header class="page-head">
      <div class="page-head-main">
        <p class="kicker"><span class="kicker-roman">${esc(opts.index || '')}</span><span>${esc(opts.kicker || '')}</span></p>
        <h2 class="page-title" data-page-title tabindex="-1">${esc(opts.title || '')}</h2>
        ${opts.lede ? `<p class="page-lede">${esc(opts.lede)}</p>` : ''}
      </div>
      ${opts.actions ? `<div class="page-head-actions">${opts.actions}</div>` : ''}
    </header>`;
  }

  function sectionHead(title, note, actions) {
    return `<div class="section-head">
      <div>
        <h3 class="section-title">${esc(title)}</h3>
        ${note ? `<p class="section-note">${esc(note)}</p>` : ''}
      </div>
      ${actions ? `<div class="section-actions">${actions}</div>` : ''}
    </div>`;
  }

  function addButton(type, label) {
    return `<button type="button" class="btn btn-wax-add editing-only" data-action="open-editor" data-entity="${type}" data-id="">
      <span class="wax-add" aria-hidden="true">＋</span><span>${esc(label)}</span>
    </button>`;
  }

  function editOverviewButton() {
    return `<button type="button" class="btn btn-ghost editing-only" data-action="open-editor" data-entity="overview" data-id="overview">
      ${ICONS.quill}<span>编辑卷首</span>
    </button>`;
  }

  function editActions(type, id, label) {
    return `<div class="edit-actions editing-only">
      <button type="button" class="edit-btn" data-action="open-editor" data-entity="${type}" data-id="${esc(id)}" aria-label="编辑：${esc(label)}">
        ${ICONS.quill}<span>编辑</span>
      </button>
      <button type="button" class="edit-btn edit-btn--danger" data-action="delete-entity" data-entity="${type}" data-id="${esc(id)}" aria-label="删除：${esc(label)}">
        ${ICONS.trash}<span>删除</span>
      </button>
    </div>`;
  }

  function corners() {
    return '<span class="edit-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  }

  function renderSuperiorSignature() {
    return `<div class="superior-signature" aria-label="上级签署：面试官，签名绝密">
      <span class="superior-label">上级签署</span>
      <span class="signature-redacted" aria-hidden="true">■■■■</span>
      <span class="signature-name">面试官</span>
      <span class="signature-wax" aria-hidden="true">M</span>
      <span class="signature-note">绝密</span>
    </div>`;
  }

  function archiveChapter(title, kicker, content, options) {
    const opts = options || {};
    const id = `chapter-${opts.key || title}`;
    return `<section class="archive-chapter ${opts.className || ''}" ${opts.attrs || ''} aria-labelledby="${esc(id)}">
      <div class="archive-chapter-head">
        <div><p class="kicker">${esc(kicker)}</p><h3 class="archive-chapter-title" id="${esc(id)}">${esc(title)}</h3></div>
        <span class="archive-chapter-rule" aria-hidden="true"></span>
        ${opts.aside || ''}
      </div>
      <div class="archive-chapter-frame">${content}</div>
    </section>`;
  }

  function renderAppearance(character) {
    const text = character.appearance;
    const copy = text
      ? `<div class="prose archive-prose">${formatText(text)}</div>`
      : notRecorded('档案未载。');
    return archiveChapter('外貌', 'APPEARANCE · 外貌', `<div class="appearance-layout">
      <div class="appearance-copy">${copy}</div>
      <aside class="sketch-frame" aria-label="人物素描占位">
        <span class="sketch-feather" aria-hidden="true">${ICONS.quill}</span>
        <span>画像暂缺</span>
        <small>PORTRAIT PENDING</small>
      </aside>
    </div>`, { key: `appearance-${character.id}`, className: 'appearance-chapter' });
  }

  function renderUnlockStages(character) {
    const storedMax = maxUnlockedFor(character.id);
    const edit = state.editMode;
    const stages = character.unlockStages;
    const stageHtml = stages.map((stage) => {
      const level = stage.level;
      const label = stage.label || UNLOCK_LABELS[level - 1];
      const body = `<div class="prose unlock-body" ${edit || level <= storedMax ? '' : 'hidden'}>${stage.text ? formatText(stage.text) : '<p>档案未载。</p>'}</div>`;
      if (edit) {
        return `<article class="unlock-stage is-unlocked is-editing-stage" data-unlock-stage="${level}">
          <div class="unlock-stage-head"><span class="unlock-stage-label">${esc(label)}</span><span class="unlock-stage-state">编辑模式 · 可读</span></div>
          ${body}
        </article>`;
      }
      if (level <= storedMax) {
        return `<article class="unlock-stage is-unlocked" data-unlock-stage="${level}">
          <div class="unlock-stage-head"><span class="unlock-stage-label">${esc(label)}</span><span class="unlock-stage-state">已解密</span></div>
          ${body}
        </article>`;
      }
      const canOpen = level === storedMax + 1;
      return `<article class="unlock-stage ${canOpen ? 'is-next' : 'is-locked'}" data-unlock-stage="${level}">
        <div class="unlock-stage-head"><span class="unlock-stage-label">${esc(label)}</span><span class="unlock-stage-state">未解密</span></div>
        <button type="button" class="unlock-seal" data-unlock-level="${level}" ${canOpen ? '' : 'disabled'} aria-expanded="false">
          <span class="unlock-wax" aria-hidden="true">封</span>
          <span class="unlock-seal-copy"><b>${esc(label)} · 未解密</b><small>${canOpen ? '点击拆封解密' : '需先解密上一阶段'}</small></span>
        </button>
        ${body}
      </article>`;
    }).join('');
    const aside = `<div class="unlock-head-side"><span class="unlock-progress" data-unlock-progress>${storedMax}/4</span><span class="four-stage-sign">签署：面试官（绝密）</span></div>`;
    const content = `${stages.every((stage) => !stage.text) ? '<p class="not-recorded-inline unlock-missing-note">四阶段文字尚未载入，档案未载。</p>' : ''}
      <div class="unlock-list">${stageHtml}</div>
      <div class="unlock-foot">
        <span>${edit ? '编辑模式 · 四阶段全部可读' : `已解密 ${storedMax} / 4`}</span>
        ${edit ? '' : `<button type="button" class="btn btn-ghost unlock-reset" data-reset-unlocks ${storedMax ? '' : 'disabled'}>重置解密进度</button>`}
      </div>`;
    return archiveChapter('初始档案解锁', 'INITIAL FILE · 解密条目', content, {
      key: `unlock-${character.id}`,
      className: 'unlock-chapter',
      aside,
      attrs: `data-unlock-section data-character-id="${esc(character.id)}" data-unlock-edit="${edit ? '1' : '0'}"`
    });
  }

  function renderSoulPainting(character) {
    const painting = character.soulPainting || {};
    const title = painting.title || '档案未载';
    const painter = painting.painter || '档案未载';
    return archiveChapter('灵魂画作', 'SOUL PAINTING · 画作', `<div class="soul-painting-card">
      <div class="painting-frame">
        <span class="frame-corner frame-corner--tl" aria-hidden="true">✦</span>
        <span class="frame-corner frame-corner--tr" aria-hidden="true">✦</span>
        <span class="frame-corner frame-corner--bl" aria-hidden="true">✦</span>
        <span class="frame-corner frame-corner--br" aria-hidden="true">✦</span>
        <div class="painting-canvas" aria-hidden="true"><span>SOUL<br>PAINTING</span></div>
      </div>
      <div class="painting-caption">
        <p class="painting-title">《${esc(title)}》</p>
        <p class="painting-painter">落款 · ${esc(painter)}</p>
        ${painting.note ? `<p class="painting-note">${esc(painting.note)}</p>` : ''}
      </div>
    </div>`, { key: `painting-${character.id}`, className: 'painting-chapter' });
  }

  function renderExclusiveGame(character) {
    const game = character.exclusiveGame || {};
    const progress = Math.max(0, Math.min(100, Number(game.progress) || 0));
    return archiveChapter('专属游戏', 'EXCLUSIVE GAME · 专属游戏', `<div class="exclusive-game-card ${progress >= 90 ? 'is-high' : ''}">
      <div class="game-head">
        <p class="game-title">【${esc(game.title || '档案未载')}】</p>
        <span class="game-designer">制作者 · ${esc(game.designer || '档案未载')}</span>
      </div>
      ${game.note ? `<p class="game-note">${esc(game.note)}</p>` : ''}
      <div class="game-progress-line">
        <div class="game-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-label="游戏进度"><span style="width:${progress}%"></span></div>
        <b>${progress}%</b>
      </div>
    </div>`, { key: `game-${character.id}`, className: 'game-chapter' });
  }

  function renderIfIdentities(character) {
    const identities = character.ifIdentities;
    return archiveChapter('恋爱手记 · IF 线身份', 'IF NOTEBOOK · 恋爱手记', identities.length ? `<div class="if-note-list">${identities.map((identity, index) => `<article class="if-note" style="--note-tilt:${(index % 3 - 1) * 1.4}deg">
      <span class="if-route">${esc(identity.route || 'IF-—')}</span>
      <h4>${esc(identity.identity || '身份未载')}</h4>
      <p>${esc(identity.description || '档案未载。')}</p>
    </article>`).join('')}</div>` : notRecorded('档案未载。'), { key: `if-${character.id}`, className: 'if-chapter' });
  }

  function renderPast(character) {
    if (!character.past) {
      return archiveChapter('角色过往', 'PAST · 机密附件', notRecorded('档案未载。'), { key: `past-${character.id}`, className: 'past-chapter' });
    }
    return archiveChapter('角色过往', 'PAST · 机密附件', `<div class="past-attachment">
      <span class="confidential-watermark confidential-watermark--past" aria-hidden="true">真实故事线</span>
      <details class="past-details">
        <summary>展开真实故事线</summary>
        <div class="prose archive-prose">${formatText(character.past)}</div>
      </details>
    </div>`, { key: `past-${character.id}`, className: 'past-chapter' });
  }

  function renderSkills(character) {
    const skills = character.skills;
    return archiveChapter('技能', 'SKILLS · 档案索引', skills.length ? `<div class="skill-grid">${skills.map((skill) => `<article class="skill-card">
      <h4 class="skill-name shake-text">${esc(skill.name || '档案未载')}</h4>
      <p>${esc(skill.description || '档案未载。')}</p>
    </article>`).join('')}</div>` : notRecorded('档案未载。'), { key: `skills-${character.id}`, className: 'skills-chapter' });
  }

  function renderArchivePurpose() {
    return `<section class="archive-purpose" aria-labelledby="archive-purpose-title">
      <div class="archive-purpose-head">
        <p class="kicker">INTERNAL CIRCULATION · 内部传阅</p>
        <span class="stamp-chip">马甲档案库</span>
      </div>
      <h3 class="archive-purpose-title" id="archive-purpose-title">非常规职业组 · 马甲档案库</h3>
      <p>非常规职业组隶属于「时空管理局 · 宇宙维护小组 · 多躯壳驾驭跨世界维护组」。本档案库只记载核心成员 M004 名下各马甲的面试记录、职业档案与仍未被解释的事；所有条目按马甲编号归档，不按面试官的行踪排列。</p>
      <p class="archive-purpose-note">内部传阅：凡涉及面试官的段落，一律以绝密涂黑条封存。阅后请将档案归还原位，不要替未解密的部分补写说明。</p>
      <p class="archive-purpose-secret"><span>绝密条目 · M004 个人名称</span>${renderRedacted('trueName')}</p>
    </section>`;
  }

  function renderCardExtras(character) {
    const painting = character.soulPainting && character.soulPainting.title ? character.soulPainting.title : '档案未载';
    const game = character.exclusiveGame && character.exclusiveGame.title ? character.exclusiveGame.title : '档案未载';
    const progress = character.exclusiveGame ? Math.max(0, Math.min(100, Number(character.exclusiveGame.progress) || 0)) : 0;
    const unlocked = maxUnlockedFor(character.id);
    return `<div class="card-extra-badges">
      <span class="card-extra"><span class="extra-label">画作</span><b>《${esc(painting)}》</b></span>
      <span class="card-extra"><span class="extra-label">游戏</span><b>【${esc(game)}】</b><span class="mini-progress" aria-hidden="true"><i style="width:${progress}%"></i></span><small>${progress}%</small></span>
      <span class="card-extra"><span class="extra-label">解密</span><b>${unlocked}/4</b></span>
    </div>`;
  }

  function renderInterviewerArchive() {
    const profile = state.world.secretProfile || normalizeSecretProfile(null);
    const codename = profile.codename || 'M004';
    const position = profile.position || '面试官';
    const clearance = profile.clearance || '最高';
    const fields = ['trueName', 'gender', 'appearance', 'age', 'origin', 'ability', 'location', 'affiliation', 'extra'];
    return `<section class="interviewer-archive" aria-labelledby="interviewer-archive-title">
      <div class="interviewer-bag">
        <span class="archive-strap archive-strap--one" aria-hidden="true"></span>
        <span class="archive-strap archive-strap--two" aria-hidden="true"></span>
        <div class="interviewer-seal" aria-hidden="true">
          <div class="wax-seal wax-seal--lg"><span>${esc(codename)}</span></div>
        </div>
        <div class="interviewer-copy">
          <p class="kicker">SEALED DOSSIER · 绝密档案</p>
          <div class="interviewer-title-row">
            <h3 class="interviewer-title" id="interviewer-archive-title">面试官档案</h3>
            <span class="stamp-chip">前置代号 ${esc(codename)}</span>
          </div>
          <p class="interviewer-lede">这一份档案不进入公开索引。封条交叉封死，火漆完整；除前置代号、职位与权限外，其余字段均以绝密涂黑条保管。</p>
          <dl class="interviewer-visible">
            <div><dt>职位</dt><dd>${esc(position)}</dd></div>
            <div><dt>权限</dt><dd>${esc(clearance)}</dd></div>
          </dl>
          <div class="secret-grid">
            ${fields.map((key) => `<div class="secret-row"><span class="secret-label">${esc(SECRET_FIELD_LABELS[key] || key)}</span>${renderRedacted(key, { label: SECRET_FIELD_LABELS[key] || key })}</div>`).join('')}
          </div>
          <p class="secret-foot">悬停或键盘聚焦可短暂解密，0.8 秒后自动封存；移动端点击切换。刷新页面后，所有绝密字段重新封存。</p>
          <div class="interviewer-actions">
            <button type="button" class="btn btn-primary interviewer-open" data-action="try-interviewer">尝试拆封</button>
            <button type="button" class="btn btn-ghost editing-only" data-action="open-editor" data-entity="secret" data-id="secret">${ICONS.quill}<span>编辑绝密档案</span></button>
          </div>
        </div>
        ${corners()}
      </div>
    </section>`;
  }

  function emptyState(title, text, actions) {
    return `<div class="empty-state">
      <div class="empty-seal" aria-hidden="true">空</div>
      <h3>${esc(title)}</h3>
      <p>${esc(text)}</p>
      ${actions ? `<div class="empty-actions">${actions}</div>` : ''}
    </div>`;
  }

  function fleurDivider() {
    return '<div class="fleur-divider" aria-hidden="true"><span></span><b>❦</b><span></span></div>';
  }

  function breadcrumb(items) {
    const all = items[0] && items[0].href === '#/home'
      ? items
      : [{ label: '卷首', href: '#/home' }, ...items];
    return `<nav class="breadcrumb" aria-label="当前位置">${all.map((item, index) => {
      const last = index === all.length - 1;
      const content = last ? `<span aria-current="page">${esc(item.label)}</span>` : `<a href="${item.href}">${esc(item.label)}</a>`;
      return `${index ? '<span class="crumb-sep" aria-hidden="true">/</span>' : ''}${content}`;
    }).join('')}</nav>`;
  }

  function detailContextConfig(type) {
    const configs = {
      characters: { label: '人物档案', href: '#/characters', list: () => charactersByArchiveNo(state.world.characters) },
      events: { label: '编年史', href: '#/timeline', list: () => sortEvents(state.world.events, state.timelineOrder) },
      factions: { label: '势力与组织', href: '#/factions', list: () => state.world.factions },
      galaxies: { label: '地域与地理', href: '#/galaxies', list: () => state.world.galaxies },
      planets: { label: '地域与地理', href: '#/galaxies', list: () => state.world.planets },
      locations: { label: '地域与地理', href: '#/galaxies', list: () => state.world.locations },
      documents: { label: '文献与手记', href: '#/documents', list: () => state.world.documents },
      missions: { label: '任务执行', href: '#/missions', list: () => state.world.missions }
    };
    return configs[type] || null;
  }

  function detailContextLabel(type, item) {
    if (!item) return '';
    if (type === 'characters') return `NO. ${item.archiveNo || '—'} · ${item.name || '未命名'}`;
    if (type === 'events') return item.title || '未命名事件';
    if (type === 'factions') return item.name || '未命名势力';
    if (type === 'galaxies') return `${item.code || '—'} · ${item.name || '未命名星系'}`;
    if (type === 'planets') return `${item.code || '—'} · ${item.name || '未命名星球'}`;
    if (type === 'locations') return `${item.code || 'LOC'} · ${item.name || '未命名地点'}`;
    if (type === 'documents') return item.title || item.code || '未命名文献';
    if (type === 'missions') return item.classified ? `${item.id} · 封存` : (item.taskName || '未命名任务');
    return '';
  }

  function enhanceDetailContext() {
    const nav = document.querySelector('.breadcrumb');
    const typeMap = {
      character: 'characters', event: 'events', faction: 'factions',
      galaxy: 'galaxies', planet: 'planets', location: 'locations',
      document: 'documents', mission: 'missions'
    };
    const type = typeMap[state.route.name];
    if (!nav || !type) return;
    const config = detailContextConfig(type);
    if (!config) return;
    const item = state.world[type].find((entry) => entry.id === state.route.id);
    if (!item) return;
    const list = config.list();
    const index = list.findIndex((entry) => entry.id === item.id);
    const prev = index > 0 ? list[index - 1] : null;
    const next = index >= 0 && index < list.length - 1 ? list[index + 1] : null;
    const prevLink = prev ? `<a class="context-step" href="${entityRoute(type, prev.id)}"><span aria-hidden="true">←</span> 上一份</a>` : '<span class="context-step is-disabled">← 上一份</span>';
    const nextLink = next ? `<a class="context-step" href="${entityRoute(type, next.id)}">下一份 <span aria-hidden="true">→</span></a>` : '<span class="context-step is-disabled">下一份 →</span>';
    const context = document.createElement('div');
    context.className = 'detail-context-nav';
    context.innerHTML = `
      <a class="context-back" href="${config.href}"><span aria-hidden="true">←</span> 返回${esc(config.label)}</a>
      <span class="context-current">${esc(detailContextLabel(type, item))}</span>
      <span class="context-steps">${prevLink}${nextLink}</span>`;
    nav.insertAdjacentElement('afterend', context);
  }

  function termTrigger(term, definition, className, extraAttributes) {
    return `<button type="button" class="${className || 'term-chip'}" data-term-trigger data-term="${esc(term)}" data-definition="${esc(definition || '此词条尚无释义。')}" aria-expanded="false" aria-controls="termTooltip" ${extraAttributes || ''}>${esc(term)}</button>`;
  }

  function refChip(type, id, relation) {
    const found = state.index.byId.get(id);
    if (!found) {
      return `<span class="ref-broken" title="关联档案未找到：${esc(id)}">${esc(id)} · 已佚</span>`;
    }
    if (found.type === 'terms') {
      return termTrigger(found.item.term, found.item.definition, 'ref-chip ref-chip--term');
    }
    return `<a class="ref-chip" href="${entityRoute(found.type, found.item.id)}">
      <span class="ref-glyph" aria-hidden="true">${TYPE_GLYPH[found.type] || '◈'}</span>
      <span>${esc(entityTitle(found.type, found.item))}</span>
      ${relation ? `<em>${esc(relation)}</em>` : ''}
    </a>`;
  }

  function refList(ids, relations) {
    const list = asArray(ids);
    if (!list.length) return '';
    return list.map((id) => refChip(null, id, relations ? relations[id] : '')).join('');
  }

  function shieldSVG(name, emblem, accent) {
    const initial = Array.from(asString(name))[0] || '纹';
    return `<div class="shield" style="--accent:${accent}">
      <svg viewBox="0 0 128 150" role="img" aria-label="${esc(name)} 的纹章">
        <path class="shield-outer" d="M64 5 120 24v51c0 33-24 57-56 70C32 132 8 108 8 75V24Z"/>
        <path class="shield-inner" d="M64 17 108 32v42c0 26-18 46-44 58-26-12-44-32-44-58V32Z"/>
        <path class="shield-chevron" d="m29 62 35 20 35-20M29 78l35 20 35-20"/>
        <circle class="shield-roundel" cx="64" cy="42" r="14"/>
        <text x="64" y="49" text-anchor="middle" class="shield-letter">${esc(initial)}</text>
        <path class="shield-star" d="m64 108 3.5 7 7.5 1-5.5 5.3 1.3 7.7-6.8-3.6-6.8 3.6 1.3-7.7-5.5-5.3 7.5-1Z"/>
      </svg>
      <p class="emblem-caption">${esc(emblem || '未记载纹章')}</p>
    </div>`;
  }

  function factionAccent(index) {
    return FACTION_ACCENTS[index % FACTION_ACCENTS.length];
  }

  function renderFeaturedPicker(allCharacters) {
    const selected = featuredCharacters(allCharacters).map((character) => character.id);
    const options = allCharacters.map((character) => ({ id: character.id, label: `NO. ${character.archiveNo || '—'} · ${character.name}` }));
    const slots = [0, 1, 2].map((slot) => {
      const current = selected[slot] || '';
      return `<label class="featured-slot"><span>${slot + 1}</span><select data-featured-slot="${slot}" aria-label="卷首第 ${slot + 1} 张人物卡">${options.map((option) => `<option value="${esc(option.id)}" ${option.id === current ? 'selected' : ''}>${esc(option.label)}</option>`).join('')}</select></label>`;
    }).join('');
    return `<details class="deck-picker">
      <summary>展示设置</summary>
      <div class="deck-picker-panel">
        <p>选择卷首「待拆封的档案」展示的三张人物卡。</p>
        <div class="featured-slots">${slots}</div>
      </div>
    </details>`;
  }

  function renderDeck(characters) {    const poses = characters.length === 1
      ? [[0, 0, 0]]
      : characters.length === 2
        ? [[-100, 22, -4.5], [100, 22, 4.5]]
        : [[-176, 30, -6.5], [0, -6, 1.4], [176, 32, 6.5]];
    return `<div class="deck" data-count="${characters.length}">
      ${characters.map((character, index) => {
        const pose = poses[index] || [0, 0, 0];
        const accent = safeColor(character.accentColor);
        return `<article class="stack-card edit-target" style="--accent:${accent};--tx:${pose[0]}px;--ty:${pose[1]}px;--rot:${pose[2]}deg;--z:${index + 1};" data-entity-id="${esc(character.id)}">
          <a class="card-link" href="${entityRoute('characters', character.id)}" aria-label="拆封人物档案：${esc(character.name)}">
            <div class="card-top">
              <span class="archive-no">NO. ${esc(character.archiveNo)}</span>
              <span class="mini-seal" aria-hidden="true">${esc(character.sealText || '档')}</span>
            </div>
            <p class="card-kicker">CHARACTER FILE</p>
            <h3 class="card-name">${esc(character.name)}</h3>
            <p class="card-title">${esc(character.title)}</p>
            <p class="card-quote">「${esc(character.activationQuote || truncate(character.profile, 70))}」</p>
            <div class="tag-row tag-row--small">${tagList(character.tags.slice(0, 3))}</div>
            ${renderCardExtras(character)}
            <span class="card-sign-badge">${redactedBars('■■■■')} 签署：面试官（绝密）</span>
            <span class="card-open">拆封阅览 <span class="card-arrow" aria-hidden="true">→</span></span>
          </a>
          ${editActions('characters', character.id, character.name)}
          ${corners()}
        </article>`;
      }).join('')}
    </div>`;
  }

  function renderArchiveCard(character, index, pileIndex) {
    const accent = safeColor(character.accentColor);
    const eventCount = eventsForCharacter(character.id).length;
    const pileStyle = Number.isInteger(pileIndex) ? `--pile-index:${pileIndex};` : '';
    return `<article class="archive-card edit-target" style="--accent:${accent};${pileStyle}">
      <a class="archive-card-link" href="${entityRoute('characters', character.id)}">
        <div class="archive-card-top">
          <span class="archive-no">NO. ${esc(character.archiveNo)}</span>
          <span class="mini-seal" aria-hidden="true">${esc(character.sealText || '档')}</span>
        </div>
        <p class="card-kicker">PERSONA · 非常规职业者</p>
        <h3 class="archive-card-name">${esc(character.name)}</h3>
        <p class="archive-card-title">${esc(character.title)}</p>
        <p class="archive-card-quote">「${esc(truncate(character.activationQuote, 60))}」</p>
        <div class="tag-row tag-row--small">${tagList(character.tags.slice(0, 3))}</div>
        ${renderCardExtras(character)}
        <div class="archive-card-foot">
          <span>关联事件 ${eventCount} 则</span>
          <span class="text-link">拆封阅览 <span aria-hidden="true">→</span></span>
        </div>
      </a>
      ${editActions('characters', character.id, character.name)}
      ${corners()}
    </article>`;
  }

  function renderFactionCard(faction, index) {
    const accent = factionAccent(index);
    return `<article class="faction-card edit-target" style="--accent:${accent}">
      <a class="faction-card-link" href="${entityRoute('factions', faction.id)}">
        ${shieldSVG(faction.name, faction.emblem, accent)}
        <div class="faction-card-copy">
          <p class="card-kicker">FACTION · 势力</p>
          <h3>${esc(faction.name)}</h3>
          <p class="faction-motto">「${esc(faction.motto || '无铭')}」</p>
          <p class="faction-desc">${esc(truncate(faction.description, 108))}</p>
          <p class="faction-meta">领袖 · ${esc(faction.leader || '未具名')} <span class="dot">/</span> 成员 ${faction.members.length}</p>
        </div>
      </a>
      ${editActions('factions', faction.id, faction.name)}
      ${corners()}
    </article>`;
  }

  function renderTermEntry(term, targetId) {
    const refs = term.relatedEntries.length
      ? `<div class="term-refs"><span class="term-refs-label">关联档案</span><div class="ref-list">${term.relatedEntries.map((id) => refChip(null, id)).join('')}</div></div>`
      : '';
    return `<article class="term-entry edit-target ${targetId && term.id === targetId ? 'is-target' : ''}" id="term-${esc(term.id)}">
      <div class="term-entry-head">
        <h4>${esc(term.term)}</h4>
        <code>${esc(term.id)}</code>
      </div>
      <p class="term-definition">${esc(term.definition || '此词条尚无释义。')}</p>
      ${refs}
      ${editActions('terms', term.id, term.term)}
      ${corners()}
    </article>`;
  }

  function documentSubjectInfo(doc) {
    const found = asArray(doc.relatedCharacters)
      .map((id) => state.index.byId.get(id))
      .find((entry) => entry && entry.type === 'characters');
    if (found) {
      const character = found.item;
      return {
        id: character.id,
        name: character.name || '未具名者',
        title: character.title || '身份未记',
        initial: Array.from(character.name || '?')[0] || '?',
        accent: safeColor(character.accentColor, '#6d1f2b')
      };
    }
    return { id: null, name: '未具名者', title: '身份未记', initial: '?', accent: '#6d1f2b' };
  }

  function documentPortrait(doc, compact) {
    const subject = documentSubjectInfo(doc);
    return `<div class="wanted-portrait ${compact ? 'wanted-portrait--compact' : ''}" style="--portrait-accent:${subject.accent}">
      <div class="portrait-frame">
        <svg viewBox="0 0 120 150" aria-hidden="true" focusable="false">
          <path d="M60 20c-16 0-27 12-27 30 0 12 6 21 15 26-4 8-12 13-22 17-8 4-13 12-13 22v17h94v-17c0-10-5-18-13-22-10-4-18-9-22-17 9-5 15-14 15-26 0-18-11-30-27-30Z"></path>
        </svg>
        <span class="portrait-initial" aria-hidden="true">${esc(subject.initial)}</span>
      </div>
      <p class="portrait-name">${esc(subject.name)}</p>
      ${compact ? '' : `<p class="portrait-title">${esc(subject.title)}</p>`}
    </div>`;
  }

  function documentRelationSummary(doc) {
    const parts = [];
    if (doc.relatedCharacters.length) parts.push(`人物 ${doc.relatedCharacters.length}`);
    if (doc.relatedEvents.length) parts.push(`事件 ${doc.relatedEvents.length}`);
    if (doc.relatedPlanets.length) parts.push(`星球 ${doc.relatedPlanets.length}`);
    return parts.length ? `关联 ${parts.join(' · ')}` : '未标注关联';
  }

  function documentTypeTag(meta, compact) {
    return `<span class="document-type-tag document-type-tag--${meta.className}">${compact ? '' : '<span class="doc-type-dot" aria-hidden="true">✦</span>'}${esc(meta.type)} · ${esc(meta.latin)}</span>`;
  }

  function renderDocumentRelations(doc) {
    const groups = [];
    if (doc.relatedCharacters.length) {
      groups.push(`<section class="detail-section">
        <h3 class="detail-heading">关联人物</h3>
        <div class="ref-list">${doc.relatedCharacters.map((id) => refChip('characters', id)).join('')}</div>
      </section>`);
    }
    if (doc.relatedEvents.length) {
      groups.push(`<section class="detail-section">
        <h3 class="detail-heading">关联事件</h3>
        <div class="ref-list">${doc.relatedEvents.map((id) => refChip('events', id)).join('')}</div>
      </section>`);
    }
    if (doc.relatedPlanets.length) {
      groups.push(`<section class="detail-section">
        <h3 class="detail-heading">关联星球</h3>
        <div class="ref-list">${doc.relatedPlanets.map((id) => refChip('planets', id)).join('')}</div>
      </section>`);
    }
    if (!groups.length) return notRecorded('此文献尚未关联人物、事件或星球。');
    return `<div class="relation-grid document-relations">${groups.join('')}</div>`;
  }

  function renderDocumentTags(doc) {
    return `<section class="detail-section">
      <h3 class="detail-heading">文献标签</h3>
      <div class="tag-row">${tagList(doc.tags)}</div>
    </section>`;
  }

  function renderDocumentMetaStrip(doc, meta) {
    return `<div class="document-meta-strip">
      <div><span>类型</span><b>${esc(meta.type)}</b></div>
      <div><span>寄件 / 发布</span><b>${esc(doc.from || '未记录')}</b></div>
      <div><span>收件 / 对象</span><b>${esc(doc.to || '未记录')}</b></div>
      <div><span>日期</span><b>${esc(doc.dateLabel || '未记录')}</b></div>
      <div><span>地点</span><b>${locationPathLinks(doc.locationId, '', '', doc.locationNote || '')}</b></div>
    </div>`;
  }

  function renderDocumentFooter(doc, meta) {
    return `<footer class="record-foot">
      <span>文献 ID · <code>${esc(doc.id)}</code></span>
      <span>${esc(meta.type)} · ${esc(doc.dateLabel || '日期未记')}</span>
      <span>文献柜 · 已归档</span>
    </footer>`;
  }

  function renderDocumentBody(doc) {
    return doc.body ? `<div class="prose document-prose">${formatText(doc.body)}</div>` : notRecorded('正文尚未填写。');
  }

  function documentFirstImage(doc) {
    return asArray(doc.images).find((image) => image && image.src) || null;
  }

  function documentThumbMarkup(doc, className) {
    const image = documentFirstImage(doc);
    if (!image) return '';
    return `<figure class="doc-thumb ${className || ''}"><img src="${esc(image.src)}" alt="${esc(image.caption || '文献缩略图')}" loading="lazy"></figure>`;
  }

  function renderDocumentCard(doc, index) {
    const meta = docTypeMeta(doc.type);
    const title = documentTitle(doc);
    const href = entityRoute('documents', doc.id);
    const date = doc.dateLabel || '日期未记';
    const from = doc.from || '未记录';
    const to = doc.to || '未记录';
    const excerpt = truncate(documentSummary(doc), 112);
    const relationSummary = documentRelationSummary(doc);
    const thumb = documentThumbMarkup(doc);
    let content = '';

    if (meta.type === '信件') {
      content = `<div class="doc-letter-card">
        <div class="doc-letter-flap" aria-hidden="true"></div>
        <span class="doc-letter-wax" aria-hidden="true">${esc(meta.seal)}</span>
        <div class="doc-letter-copy">
          <p class="doc-kicker">${esc(meta.latin)} · ${esc(meta.type)}</p>
          <h3>${esc(title)}</h3>
          <p class="doc-correspondence">${esc(from)} <span class="doc-arrow" aria-hidden="true">→</span> ${esc(to)}</p>
          <p class="doc-date">${esc(date)}</p>
          <p class="doc-excerpt">${esc(excerpt || '信纸尚未落笔。')}</p>
          ${thumb}
          <p class="doc-related-count">${esc(relationSummary)}</p>
        </div>
      </div>`;
    } else if (meta.type === '公告') {
      content = `<div class="doc-notice-card">
        <div class="doc-card-top">
          <p class="doc-kicker">${esc(meta.latin)} · ${esc(meta.type)}</p>
          <span class="doc-card-number">NO. ${esc(doc.id.replace(/^doc-/, ''))}</span>
        </div>
        <h3>${esc(title)}</h3>
        <p class="doc-excerpt">${esc(excerpt || '公告正文尚未张贴。')}</p>
        <p class="doc-card-meta"><span>${esc(from)}</span><span>${esc(date)}</span></p>
        ${thumb}
        <p class="doc-related-count">${esc(relationSummary)}</p>
        <span class="doc-wax-mini" aria-hidden="true">${esc(meta.seal)}</span>
      </div>`;
    } else if (meta.type === '日记') {
      content = `<div class="doc-diary-card">
        <div class="doc-card-top">
          <p class="doc-kicker">${esc(meta.latin)} · ${esc(meta.type)}</p>
          <span class="doc-date">${esc(date)}</span>
        </div>
        <h3>${esc(title)}</h3>
        <p class="doc-excerpt">${esc(excerpt || '这一页还没有落笔。')}</p>
        <p class="doc-diary-sign">—— ${esc(from)}</p>
        ${thumb}
        <p class="doc-related-count">${esc(relationSummary)}</p>
        <span class="doc-wax-mini" aria-hidden="true">${esc(meta.seal)}</span>
      </div>`;
    } else if (meta.type === '报纸') {
      const firstImage = documentFirstImage(doc);
      content = `<div class="doc-newspaper-card">
        <div class="doc-newspaper-masthead">
          <span>${esc(doc.newspaperName || '星环晚报')}</span>
          <small>${esc(doc.issueLabel || date)}</small>
        </div>
        <div class="doc-newspaper-rule" aria-hidden="true"></div>
        <h3>${esc(doc.headline || title)}</h3>
        <p class="doc-newspaper-sub">${esc(doc.subheadline || '')}</p>
        <p class="doc-excerpt">${esc(excerpt || '版面尚未排版。')}</p>
        <p class="doc-card-meta"><span>${esc(date)}</span><span>${asArray(doc.bodySections).length} 个版块</span></p>
        ${firstImage ? `<figure class="doc-thumb doc-thumb--newspaper"><img src="${esc(firstImage.src)}" alt="${esc(firstImage.caption || '报纸版面图')}" loading="lazy"></figure>` : '<div class="doc-thumb doc-thumb--empty">版面图暂缺</div>'}
        <span class="doc-wax-mini" aria-hidden="true">${esc(meta.seal)}</span>
      </div>`;
    } else if (meta.type === '特殊档案') {
      content = `<div class="doc-special-card">
        <span class="doc-special-stamp">未归类 · 来源存疑</span>
        <div class="doc-card-top">
          <p class="doc-kicker">${esc(meta.latin)} · ${esc(meta.type)}</p>
          <span class="doc-date">${esc(date)}</span>
        </div>
        <h3>${esc(title)}</h3>
        <p class="doc-excerpt">${esc(excerpt || '档案未载。')}</p>
        ${doc.uncertaintyNote ? `<p class="doc-special-note">旁注：${esc(doc.uncertaintyNote)}</p>` : ''}
        ${thumb}
        <p class="doc-related-count">${esc(relationSummary)}</p>
        <span class="doc-wax-mini" aria-hidden="true">${esc(meta.seal)}</span>
      </div>`;
    } else {
      content = `<div class="doc-wanted-card">
        <div class="doc-card-top">
          <p class="doc-kicker">${esc(meta.latin)} · ${esc(meta.type)}</p>
          <span class="doc-wanted-mark">通缉</span>
        </div>
        ${documentPortrait(doc, true)}
        <h3>${esc(title)}</h3>
        <p class="doc-excerpt">${esc(excerpt || '悬赏正文尚未张贴。')}</p>
        <p class="doc-card-meta"><span>${esc(from)}</span><span>${esc(date)}</span></p>
        ${thumb}
        <p class="doc-related-count">${esc(relationSummary)}</p>
        <span class="doc-wax-mini" aria-hidden="true">${esc(meta.seal)}</span>
      </div>`;
    }

    return `<article class="document-card document-card--${meta.className} edit-target" data-document-card="${esc(doc.id)}">
      <a class="document-card-link" href="${href}" aria-label="查阅${esc(meta.type)}：${esc(title)}">
        <span class="doc-code-badge">${esc(doc.code)}</span>
        ${content}
        <span class="document-open-hint">${meta.type === '信件' ? '拆封阅读' : '阅读全文'} <span aria-hidden="true">→</span></span>
      </a>
      ${editActions('documents', doc.id, title)}
      ${corners()}
    </article>`;
  }

  /* ------------------------------------------------------------------ */
  /* 首页                                                                */
  /* ------------------------------------------------------------------ */

  function renderHome() {
    const world = state.world;
    const counts = worldCounts(world);
    const allCharacters = charactersByArchiveNo(world.characters);
    const characters = featuredCharacters(allCharacters);
    const events = sortEvents(world.events, 'desc').slice(0, 3);
    const sections = world.overview.sections;

    return page(`
      <section class="hero">
        <div class="hero-copy">
          <p class="kicker"><span class="kicker-roman">I</span><span>VOLUME · 卷首</span></p>
          <h2 class="hero-title" data-page-title tabindex="-1">${esc(world.overview.title || '世界总览')}</h2>
          <p class="hero-subtitle">${esc(world.overview.subtitle || world.meta.tagline)}</p>
          <p class="hero-lede">世界由名册维持秩序，而名册的边缘，总有一些写不下去的名字。这里收存他们的面试记录、职业档案与仍未被解释的事。</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#/characters">翻阅人物档案</a>
            <a class="btn btn-ghost" href="#/timeline">进入编年史</a>
          </div>
        </div>
        <aside class="hero-seal-card" aria-label="档案统计">
          <div class="wax-seal wax-seal--lg" aria-hidden="true"><span>藏</span></div>
          <p class="seal-caption">非常规职业组 · 档案室</p>
          <div class="hero-stats">
            ${statCard('人物', counts.characters, '#/characters')}
            ${statCard('事件', counts.events, '#/timeline')}
            ${statCard('势力', counts.factions, '#/factions')}
            ${statCard('星系', counts.galaxies, '#/galaxies')}
            ${statCard('星球', counts.planets, '#/galaxies')}
            ${statCard('地点', counts.locations, '#/galaxies')}
            ${statCard('术语', counts.terms, '#/terms')}
            ${statCard('文献', counts.documents, '#/documents')}
            ${statCard('任务', counts.missions, '#/missions')}
            ${statCard('关系', counts.relationships, '#/relationships')}
          </div>
          <p class="seal-foot">共 ${counts.total} 条记录 · 仅存本地</p>
          <span class="seal-stamp" aria-hidden="true">ARCHIVE</span>
        </aside>
      </section>

      ${renderArchivePurpose()}
      ${renderInterviewerArchive()}

      ${fleurDivider()}

      <section class="overview-section" aria-labelledby="overview-title">
        <div class="section-head">
          <div>
            <p class="kicker">THE WORLD · 世界总览</p>
            <h3 class="section-title" id="overview-title">卷首总览</h3>
          </div>
          <div class="section-actions">${editOverviewButton()}</div>
        </div>
        ${sections.length ? `<div class="overview-grid">${sections.map((section, index) => {
          const wide = index === 0 || (sections.length === 4 && index === 3);
          return `<article class="overview-block ${wide ? 'overview-block--wide' : ''}">
          <span class="overview-folio" aria-hidden="true">${roman(index + 1)}</span>
          <h4>${esc(section.heading || '无题')}</h4>
          <div class="prose ${index === 0 ? 'dropcap' : ''}">${formatText(section.body)}</div>
        </article>`;
        }).join('')}</div>` : emptyState('卷首尚未落笔', '世界总览目前没有内容。开启编辑模式，补写第一则档案。', editOverviewButton())}
      </section>

      <blockquote class="pullquote">
        <span class="pullquote-mark" aria-hidden="true">“</span>
        <p>「常规」只是多数人的习惯，不是世界的边界。</p>
        <cite>—— 第七面试厅墙上，无署名刻字</cite>
      </blockquote>

      <section class="deck-section" aria-labelledby="deck-title">
        <div class="section-head">
          <div>
            <p class="kicker">PERSONAE · 入档人物</p>
            <h3 class="section-title" id="deck-title">待拆封的档案</h3>
            <p class="section-note">悬停或聚焦以抽出一份档案，其余卷宗会暂时后退。</p>
          </div>
          <div class="section-actions">
            <a class="text-link" href="#/characters">全部人物 <span aria-hidden="true">→</span></a>
            ${renderFeaturedPicker(allCharacters)}
            ${addButton('characters', '新增人物')}
          </div>
        </div>
        ${characters.length ? renderDeck(characters) : emptyState('还没有人物档案', '人物档案室仍然空着。开启编辑模式，登记第一位非常规职业者。', addButton('characters', '新增人物'))}
      </section>

      <section class="recent-section" aria-labelledby="recent-title">
        <div class="section-head">
          <div>
            <p class="kicker">CHRONICLE · 近档</p>
            <h3 class="section-title" id="recent-title">编年史近页</h3>
            <p class="section-note">按 UST 时间倒序摘录，完整时间线见编年史。</p>
          </div>
          <div class="section-actions">
            <a class="text-link" href="#/timeline">全部事件 <span aria-hidden="true">→</span></a>
            ${addButton('events', '新增事件')}
          </div>
        </div>
        ${events.length ? `<div class="event-lines">${events.map((event) => `<div class="event-line-row edit-target">
          <a class="event-line" href="${entityRoute('events', event.id)}">
            <span class="event-date">${esc(formatUST(event))}</span>
            <span class="event-line-title">${esc(event.title)}</span>
            <span class="event-era">${esc(eventLocationText(event, false))}</span>
            <span class="event-arrow" aria-hidden="true">→</span>
          </a>
          ${editActions('events', event.id, event.title)}
          ${corners()}
        </div>`).join('')}</div>` : emptyState('编年史尚无记录', '时间轴还在等待第一枚年份钉。', addButton('events', '新增事件'))}
      </section>
    `, 'page--home');
  }

  /* ------------------------------------------------------------------ */
  /* 列表页                                                              */
  /* ------------------------------------------------------------------ */

  function renderCharacterPile(characters, pileIndex, startIndex) {
    const first = characters[0];
    const last = characters[characters.length - 1];
    return `<section class="character-pile" data-character-pile="${pileIndex + 1}">
      <header class="character-pile-head">
        <span class="character-pile-index">STACK ${String(pileIndex + 1).padStart(2, '0')}</span>
        <b>NO. ${esc(first.archiveNo || '—')} – ${esc(last.archiveNo || '—')}</b>
        <small>${characters.length} 份档案 · HOVER TO SPREAD</small>
      </header>
      <div class="character-pile-cards" style="--pile-count:${characters.length}">
        ${characters.map((character, index) => safeSection(`人物 ${character && character.id ? character.id : index}`, () => renderArchiveCard(character, startIndex + index, index))).join('')}
      </div>
    </section>`;
  }

  function renderCharactersPage() {
    const characters = charactersByArchiveNo(state.world.characters);
    const stacked = state.characterStack;
    const pileSize = characterPileSize();
    const piles = [];
    if (stacked) {
      for (let index = 0; index < characters.length; index += pileSize) {
        piles.push(renderCharacterPile(characters.slice(index, index + pileSize), piles.length, index));
      }
    }
    const grid = stacked
      ? `<div class="archive-grid character-archive-grid is-stacked">${piles.join('')}</div>`
      : `<div class="archive-grid">${characters.map((character, index) => safeSection(`人物 ${character && character.id ? character.id : index}`, () => renderArchiveCard(character, index))).join('')}</div>`;
    return page(`
      ${pageHeader({
        index: 'II',
        kicker: 'PERSONAE · 人物档案',
        title: '人物档案',
        lede: `共收录 ${characters.length} 位非常规职业者。人物按档案编号排序；每 ${pileSize} 份可叠成一摞，悬停展开。`,
        actions: `<a class="btn btn-ghost" href="#/relationships">关系总览</a>${addButton('characters', '新增人物')}`
      })}
      <div class="archive-toolbar">
        <span class="stamp-chip">已入档 ${characters.length} 位</span>
        <button type="button" class="btn btn-ghost archive-stack-toggle" data-toggle-character-stack>${stacked ? '改为平铺显示' : '改为堆叠显示'}</button>
        <p>${stacked ? `当前每 ${pileSize} 份为一叠，悬停卡堆自动展开；编号顺序固定。` : '当前为平铺显示，卡片按编号顺序排列。'}</p>
      </div>
      ${characters.length ? grid : emptyState('人物档案室是空的', '这里还没有任何入档者。开启编辑模式，或从数据管理恢复网页现有内容。', addButton('characters', '新增人物'))}
    `, 'page--list');
  }

  function timelineFilterState() {
    return state.timelineFilters;
  }

  function uniqueEventTags(events) {
    return Array.from(new Set(events.flatMap((event) => event.tags))).sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
  }

  function matchesTimelineFilters(event, filters) {
    if (filters.galaxyId && event.location.galaxyId !== filters.galaxyId) return false;
    if (filters.planetId && event.location.planetId !== filters.planetId) return false;
    if (filters.tags.length && !filters.tags.some((tag) => event.tags.includes(tag))) return false;
    const from = parseInt(filters.from, 10) || 0;
    const to = parseInt(filters.to, 10) || 0;
    const unknown = event.datePrecision === 'unknown' || !event.ustYear;
    if (unknown && (from || to)) return false;
    if (!unknown) {
      const start = event.ustYear;
      const end = event.ustYearEnd || start;
      if (from && end < from) return false;
      if (to && start > to) return false;
    }
    const keyword = asString(filters.keyword).trim().toLowerCase();
    if (keyword) {
      const haystack = [event.title, event.summary, event.detail, event.dateNote].join(' ').toLowerCase();
      if (!haystack.includes(keyword)) return false;
    }
    return true;
  }

  function groupEventsByUST(events, order) {
    const known = new Map();
    const unknown = [];
    events.forEach((event) => {
      if (event.datePrecision === 'unknown' || !event.ustYear) unknown.push(event);
      else {
        if (!known.has(event.ustYear)) known.set(event.ustYear, []);
        known.get(event.ustYear).push(event);
      }
    });
    const years = Array.from(known.keys()).sort((a, b) => (order === 'desc' ? b - a : a - b));
    const groups = years.map((year) => ({ year, events: sortEvents(known.get(year), order) }));
    if (unknown.length) groups.push({ year: null, events: sortEvents(unknown, 'asc') });
    return groups;
  }

  function characterAvatarLink(id) {
    const character = state.world.characters.find((item) => item.id === id);
    if (!character) return `<span class="chrono-person chrono-person--missing">${esc(id)} · 已佚</span>`;
    const initial = Array.from(character.name || '?')[0] || '?';
    return `<a class="chrono-person" href="${entityRoute('characters', character.id)}">
      <span class="chrono-avatar" style="--avatar-accent:${safeColor(character.accentColor)}" aria-hidden="true">${esc(initial)}</span>
      <span>${esc(character.name)}</span>
    </a>`;
  }

  function renderEventMiniList(events, emptyText) {
    if (!events.length) return notRecorded(emptyText || '没有相关事件。');
    return `<div class="event-mini-list">${events.map((event) => `<a class="event-mini" href="${entityRoute('events', event.id)}">
      <span class="event-mini-date">${esc(formatUST(event))}</span>
      <span class="event-mini-title">${esc(event.title)}</span>
      <span class="event-mini-arrow" aria-hidden="true">→</span>
    </a>`).join('')}</div>`;
  }

  function renderTimelineEvent(event, index, order) {
    const characters = charactersForEvent(event);
    const location = eventLocationLinks(event, false);
    const eventTags = event.tags.slice(0, 5);
    const search = [event.title, event.summary, event.detail, event.dateNote, ...event.tags].join(' ').toLowerCase();
    const side = index % 2 === 0 ? 'left' : 'right';
    return `<li class="chrono-row chrono-row--${side}" data-chrono-event data-chrono-link="${entityRoute('events', event.id)}" data-event-year="${event.ustYear || 'unknown'}" data-event-galaxy="${esc(event.location.galaxyId)}" data-event-planet="${esc(event.location.planetId)}" data-event-tags="${esc(event.tags.join('|'))}" data-event-start="${event.ustYear || 0}" data-event-end="${event.ustYearEnd || event.ustYear || 0}" data-event-search="${esc(search)}">
      <div class="chrono-node" aria-hidden="true"><span></span></div>
      <article class="chrono-card edit-target" tabindex="0" data-chrono-card aria-label="事件：${esc(event.title)}，${esc(formatUST(event))}">
        <div class="chrono-card-top">
          <span class="chrono-date">${esc(formatUST(event))}</span>
          <span class="chrono-record-no">${esc(event.id.replace('event-', 'EVENT '))}</span>
        </div>
        <h3 class="chrono-title"><a href="${entityRoute('events', event.id)}">${esc(event.title)}</a></h3>
        <p class="chrono-location">${location}</p>
        <p class="chrono-summary">${esc(truncate(event.summary || event.detail, 150))}</p>
        ${eventTags.length ? `<div class="tag-row tag-row--small chrono-tags">${eventTags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join('')}${event.tags.length > eventTags.length ? `<span class="tag tag--quiet">+${event.tags.length - eventTags.length}</span>` : ''}</div>` : ''}
        ${characters.length ? `<div class="chrono-people">${characters.slice(0, 4).map(characterAvatarLink).join('')}${characters.length > 4 ? `<span class="chrono-person-more">+${characters.length - 4}</span>` : ''}</div>` : ''}
        <span class="chrono-open">阅读全档 <span aria-hidden="true">→</span></span>
        ${editActions('events', event.id, event.title)}
        ${corners()}
      </article>
    </li>`;
  }

  function renderTimelineYearGroup(group, order, startIndex) {
    const yearLabel = group.year ? `UST ${group.year}` : '年代不详';
    const yearData = group.year || 'unknown';
    return `<section class="chrono-group" data-chrono-group="${yearData}">
      <header class="chrono-year-head">
        <div class="chrono-year-seal">
          <span class="chrono-year-kicker">${group.year ? 'UNIVERSE STANDARD TIME' : 'UNDATED RECORD'}</span>
          <strong>${esc(yearLabel)}</strong>
          <small>${group.events.length} 则记载</small>
        </div>
        ${group.year && state.editMode ? `<button type="button" class="chrono-year-add editing-only" data-action="open-editor" data-entity="events" data-id="" data-default-year="${group.year}">${ICONS.quill}<span>在该年新增</span></button>` : ''}
      </header>
      <ol class="chrono-rows">${group.events.map((event, index) => safeSection(`事件 ${event && event.id ? event.id : index}`, () => renderTimelineEvent(event, startIndex + index, order))).join('')}</ol>
    </section>`;
  }

  function renderTimelineFilters(events, galaxies, planets) {
    const filters = timelineFilterState();
    const tags = uniqueEventTags(events);
    const galaxyOptions = galaxies.map((galaxy) => `<option value="${esc(galaxy.id)}" ${filters.galaxyId === galaxy.id ? 'selected' : ''}>${esc(galaxy.alias || galaxy.name)} · ${esc(galaxy.code)}</option>`).join('');
    const availablePlanets = filters.galaxyId
      ? planets.filter((planet) => planet.galaxyId === filters.galaxyId)
      : planets;
    const planetOptions = availablePlanets.map((planet) => `<option value="${esc(planet.id)}" ${filters.planetId === planet.id ? 'selected' : ''}>${esc(planet.code)} · ${esc(planet.name)}</option>`).join('');
    const count = events.filter((event) => matchesTimelineFilters(event, filters)).length;
    return `<form class="chrono-filter" id="chronoFilters" aria-label="编年史筛选" onsubmit="return false">
      <div class="chrono-filter-grid">
        <label class="chrono-filter-field"><span>星系</span><select name="galaxyId" data-chrono-filter="galaxyId"><option value="">全部星系</option>${galaxyOptions}</select></label>
        <label class="chrono-filter-field"><span>星球</span><select name="planetId" data-chrono-filter="planetId"><option value="">全部星球</option>${planetOptions}</select></label>
        <label class="chrono-filter-field"><span>起始 UST 年</span><input type="number" min="1" max="9999" inputmode="numeric" name="from" value="${esc(filters.from)}" placeholder="4760" data-chrono-filter="from"></label>
        <label class="chrono-filter-field"><span>终止 UST 年</span><input type="number" min="1" max="9999" inputmode="numeric" name="to" value="${esc(filters.to)}" placeholder="4836" data-chrono-filter="to"></label>
        <label class="chrono-filter-field chrono-filter-keyword"><span>关键词</span><input type="search" name="keyword" value="${esc(filters.keyword)}" placeholder="标题、摘要或正文……" data-chrono-filter="keyword"></label>
      </div>
      <fieldset class="chrono-tag-fieldset">
        <legend>标签多选 <small>任一命中</small></legend>
        <div class="chrono-tag-list">${tags.map((tag) => `<label class="chrono-tag-option"><input type="checkbox" value="${esc(tag)}" ${filters.tags.includes(tag) ? 'checked' : ''} data-chrono-tag><span>${esc(tag)}</span></label>`).join('')}</div>
      </fieldset>
      <div class="chrono-filter-foot">
        <span class="chrono-result-count" data-filter-count>显示 ${count} / ${events.length} 则记载</span>
        <div class="chrono-filter-actions">
          <button type="button" class="btn btn-ghost" data-clear-filters>清除筛选</button>
          <button type="button" class="btn btn-ghost" data-toggle-order aria-label="切换时间排序">排序 · ${state.timelineOrder === 'asc' ? '正序 ↑' : '倒序 ↓'}</button>
        </div>
      </div>
    </form>`;
  }

  function renderTimelinePage() {
    const events = state.world.events;
    const galaxies = state.world.galaxies;
    const planets = state.world.planets;
    const filters = timelineFilterState();
    const groups = groupEventsByUST(events, state.timelineOrder);
    const filteredCount = events.filter((event) => matchesTimelineFilters(event, filters)).length;
    let cardSequence = 0;
    const groupsMarkup = groups.map((group) => {
      const markup = renderTimelineYearGroup(group, state.timelineOrder, cardSequence);
      cardSequence += group.events.length;
      return markup;
    }).join('');
    return page(`
      ${pageHeader({
        index: 'III',
        kicker: 'CHRONICLE · 编年史',
        title: '编年史',
        lede: '宇宙史从早到晚。每一枚年份钉都以 UST 记录；未标明日期的残页，归入时间线末尾的年代不详。',
        actions: addButton('events', '新增事件')
      })}
      ${events.length ? `
        ${renderTimelineFilters(events, galaxies, planets)}
        <div class="chrono-toolbar">
          <div>
            <span class="stamp-chip">UST 时间线</span>
            <span class="chrono-toolbar-note">${state.timelineOrder === 'asc' ? '由早到晚' : '由晚到早'} · 年代不详置于末页</span>
          </div>
          <span class="chrono-toolbar-count">${filteredCount} / ${events.length}</span>
        </div>
        <div class="chrono-timeline" data-chrono-timeline>
          <div class="chrono-axis" aria-hidden="true"></div>
          ${groupsMarkup}
        </div>
        <div class="chrono-empty" data-chrono-empty ${filteredCount ? 'hidden' : ''}>
          <div class="chrono-empty-seal" aria-hidden="true">空</div>
          <p class="kicker">NO RECORD IN THIS SEGMENT</p>
          <h3>此段宇宙史暂无记载</h3>
          <p>换一个星系、放宽年份，或清除筛选后再翻阅。</p>
          <button type="button" class="btn btn-ghost" data-clear-filters>清除筛选</button>
        </div>
      ` : emptyState('编年史尚未开始', '时间轴上还没有任何事件。开启编辑模式，钉下第一枚 UST 年份。', addButton('events', '新增事件'))}
    `, 'page--timeline');
  }

  function readTimelineFilters() {
    const form = document.getElementById('chronoFilters');
    if (!form) return;
    state.timelineFilters.galaxyId = form.querySelector('[name="galaxyId"]')?.value || '';
    state.timelineFilters.planetId = form.querySelector('[name="planetId"]')?.value || '';
    state.timelineFilters.from = form.querySelector('[name="from"]')?.value || '';
    state.timelineFilters.to = form.querySelector('[name="to"]')?.value || '';
    state.timelineFilters.keyword = form.querySelector('[name="keyword"]')?.value || '';
    state.timelineFilters.tags = Array.from(form.querySelectorAll('[data-chrono-tag]:checked')).map((input) => input.value);
  }

  function refreshTimelinePlanetOptions() {
    const form = document.getElementById('chronoFilters');
    if (!form) return;
    const select = form.querySelector('[name="planetId"]');
    if (!select) return;
    const planets = state.timelineFilters.galaxyId
      ? state.world.planets.filter((planet) => planet.galaxyId === state.timelineFilters.galaxyId)
      : state.world.planets;
    const current = state.timelineFilters.planetId;
    select.innerHTML = `<option value="">全部星球</option>${planets.map((planet) => `<option value="${esc(planet.id)}">${esc(planet.code)} · ${esc(planet.name)}</option>`).join('')}`;
    select.value = planets.some((planet) => planet.id === current) ? current : '';
    state.timelineFilters.planetId = select.value;
  }

  function applyTimelineFilters() {
    const timeline = document.querySelector('[data-chrono-timeline]');
    if (!timeline) return;
    const filters = state.timelineFilters;
    const from = parseInt(filters.from, 10) || 0;
    const to = parseInt(filters.to, 10) || 0;
    const keyword = asString(filters.keyword).trim().toLowerCase();
    let visible = 0;

    timeline.querySelectorAll('[data-chrono-event]').forEach((row) => {
      const galaxy = row.dataset.eventGalaxy || '';
      const planet = row.dataset.eventPlanet || '';
      const tags = (row.dataset.eventTags || '').split('|').filter(Boolean);
      const unknown = row.dataset.eventYear === 'unknown' || row.dataset.eventStart === '0';
      const start = parseInt(row.dataset.eventStart, 10) || 0;
      const end = parseInt(row.dataset.eventEnd, 10) || start;
      let match = true;
      if (filters.galaxyId && galaxy !== filters.galaxyId) match = false;
      if (match && filters.planetId && planet !== filters.planetId) match = false;
      if (match && filters.tags.length && !filters.tags.some((tag) => tags.includes(tag))) match = false;
      if (match && unknown && (from || to)) match = false;
      if (match && !unknown) {
        if (from && end < from) match = false;
        if (to && start > to) match = false;
      }
      if (match && keyword && !(row.dataset.eventSearch || '').includes(keyword)) match = false;
      row.hidden = !match;
      if (match) visible += 1;
    });

    document.querySelectorAll('[data-chrono-group]').forEach((group) => {
      const rows = Array.from(group.querySelectorAll('[data-chrono-event]'));
      group.hidden = !rows.some((row) => !row.hidden);
    });

    const empty = document.querySelector('[data-chrono-empty]');
    timeline.hidden = visible === 0;
    if (empty) empty.hidden = visible > 0;
    const count = document.querySelector('[data-filter-count]');
    if (count) count.textContent = `显示 ${visible} / ${state.world.events.length} 则记载`;
    const toolbarCount = document.querySelector('.chrono-toolbar-count');
    if (toolbarCount) toolbarCount.textContent = `${visible} / ${state.world.events.length}`;
  }

  function clearTimelineFilters() {
    state.timelineFilters = { galaxyId: '', planetId: '', tags: [], from: '', to: '', keyword: '' };
    render();
  }

  function toggleTimelineOrder() {
    readTimelineFilters();
    state.timelineOrder = state.timelineOrder === 'asc' ? 'desc' : 'asc';
    render();
  }

  function bindTimelineEvents() {
    document.addEventListener('change', (event) => {
      if (!event.target.closest('#chronoFilters')) return;
      const isGalaxy = event.target.matches('[data-chrono-filter="galaxyId"]');
      readTimelineFilters();
      if (isGalaxy) refreshTimelinePlanetOptions();
      applyTimelineFilters();
    });

    document.addEventListener('input', (event) => {
      if (!event.target.closest('#chronoFilters')) return;
      if (event.target.matches('[data-chrono-filter="keyword"]') || event.target.matches('[data-chrono-filter="from"]') || event.target.matches('[data-chrono-filter="to"]')) {
        readTimelineFilters();
        applyTimelineFilters();
      }
    });

    document.addEventListener('click', (event) => {
      const clear = event.target.closest('[data-clear-filters]');
      if (clear) {
        event.preventDefault();
        clearTimelineFilters();
        return;
      }
      const sort = event.target.closest('[data-toggle-order]');
      if (sort) {
        event.preventDefault();
        toggleTimelineOrder();
        return;
      }
      const row = event.target.closest('[data-chrono-link]');
      if (row && !event.target.closest('a, button, input, label, select')) {
        go(row.dataset.chronoLink);
      }
    });

    document.addEventListener('keydown', (event) => {
      const card = event.target.closest('[data-chrono-card]');
      if (!card || event.target.closest('a, button, input, select, textarea')) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const row = card.closest('[data-chrono-link]');
        if (row) go(row.dataset.chronoLink);
      }
    });
  }

  function renderFactionsPage() {
    const factions = state.world.factions;
    return page(`
      ${pageHeader({
        index: 'IV',
        kicker: 'FACTIONES · 势力与组织',
        title: '势力与组织',
        lede: '纹章、誓词与立场。此处收录在旧城名册之外活动的结社、行会与监管机构。',
        actions: addButton('factions', '新增势力')
      })}
      ${factions.length ? `<div class="faction-grid">${factions.map(renderFactionCard).join('')}</div>` : emptyState('尚未有势力登记', '纹章室还空着。开启编辑模式，为第一方势力绘制盾徽。', addButton('factions', '新增势力'))}
    `, 'page--list');
  }

  function renderPlanetRow(planet) {
    const eventCount = eventsForPlanet(planet.id).length;
    return `<div class="planet-row edit-target ${planet.invalid ? 'is-invalid' : ''}">
      <a class="planet-chip" href="${entityRoute('planets', planet.id)}">
        <span class="planet-code">${esc(planet.code || '未编号')}</span>
        <span class="planet-chip-copy"><b>${esc(planet.name || '未命名星球')}</b><small>${esc(planet.type || '类型未记')} · ${eventCount} 则事件</small></span>
        <span class="planet-chip-arrow" aria-hidden="true">→</span>
      </a>
      ${planet.invalid ? '<span class="draft-badge">编号异常 · 草稿</span>' : ''}
      ${editActions('planets', planet.id, planet.name)}
      ${corners()}
    </div>`;
  }

  function renderGalaxyCard(galaxy) {
    const planets = planetsForGalaxy(galaxy.id);
    const eventCount = eventsForGalaxy(galaxy.id).length;
    return `<article class="galaxy-card edit-target ${galaxy.invalid ? 'is-invalid' : ''}">
      <header class="galaxy-card-head">
        <span class="galaxy-code">${esc(galaxy.code || '—')}</span>
        <div class="galaxy-card-title">
          <p class="kicker">GALAXY · 星系</p>
          <h3><a href="${entityRoute('galaxies', galaxy.id)}">${esc(galaxy.name || galaxy.alias || '未命名星系')}</a></h3>
          <p class="galaxy-alias">${esc(galaxy.alias || '无代称')} <span class="dot">·</span> ${planets.length} 颗星球 <span class="dot">·</span> ${eventCount} 则事件</p>
        </div>
        ${galaxy.invalid ? '<span class="draft-badge">编号异常 · 草稿</span>' : ''}
      </header>
      <p class="galaxy-desc">${esc(truncate(galaxy.description, 150))}</p>
      <div class="planet-strip">${planets.length ? planets.map(renderPlanetRow).join('') : '<p class="not-recorded-inline">此星系尚未登记星球。开启编辑模式，为它添上第一颗。</p>'}</div>
      <div class="tag-row tag-row--small">${tagList(galaxy.tags)}</div>
      <div class="galaxy-card-foot">
        <a class="text-link" href="${entityRoute('galaxies', galaxy.id)}">查看星系档案 <span aria-hidden="true">→</span></a>
      </div>
      ${editActions('galaxies', galaxy.id, galaxy.name)}
      ${corners()}
    </article>`;
  }

  function renderLocationRow(location) {
    return `<a class="geo-location" href="${entityRoute('locations', location.id)}">
      <span class="geo-location-code">${esc(location.code || 'LOC-—')}</span>
      <span class="geo-location-copy"><b>${esc(location.name || '未命名地点')}</b><small>${esc(location.type || '类型未记')}</small></span>
    </a>`;
  }

  function renderPlanetGeoGroup(planet, index) {
    const locations = locationsForPlanet(planet.id);
    return `<details class="geo-planet" ${index === 0 ? 'open' : ''}>
      <summary class="geo-planet-summary">
        <span class="planet-code">${esc(planet.code || '未编号')}</span>
        <span class="geo-summary-copy"><b>${esc(planet.name || '未命名星球')}</b><small>${esc(planet.type || '类型未记')} · ${locations.length} 个地点</small></span>
        <span class="geo-toggle" aria-hidden="true">⌄</span>
      </summary>
      <div class="geo-planet-body">
        ${locations.length ? `<div class="geo-location-list">${locations.map(renderLocationRow).join('')}</div>` : '<p class="geo-empty">该星球下暂未收录地点</p>'}
        ${editActions('planets', planet.id, planet.name)}
      </div>
    </details>`;
  }

  function renderGalaxyGeoGroup(galaxy, index) {
    const planets = planetsForGalaxy(galaxy.id);
    const locationCount = planets.reduce((sum, planet) => sum + locationsForPlanet(planet.id).length, 0);
    return `<details class="geo-galaxy" ${index === 0 ? 'open' : ''}>
      <summary class="geo-galaxy-summary">
        <span class="galaxy-code">${esc(galaxy.code || '—')}</span>
        <span class="geo-summary-copy"><b>${esc(galaxy.name || galaxy.alias || '未命名星系')}</b><small>${esc(galaxy.alias || '无代称')} · ${planets.length} 颗星球 · ${locationCount} 个地点</small></span>
        <span class="geo-toggle" aria-hidden="true">⌄</span>
      </summary>
      <div class="geo-galaxy-body">
        <p class="geo-galaxy-desc">${esc(truncate(galaxy.description, 170))}</p>
        ${planets.length ? planets.map((planet, planetIndex) => renderPlanetGeoGroup(planet, planetIndex)).join('') : '<p class="geo-empty">此星系尚未登记星球</p>'}
        ${editActions('galaxies', galaxy.id, galaxy.name)}
      </div>
    </details>`;
  }

  function renderGalaxiesPage() {
    const galaxies = state.world.galaxies;
    const planets = state.world.planets;
    const locations = state.world.locations;
    const unassigned = planets.filter((planet) => !galaxies.some((galaxy) => galaxy.id === planet.galaxyId));
    return page(`
      ${pageHeader({
        index: 'V',
        kicker: 'GEOGRAPHIA · 星系与星球',
        title: '地域与地理',
        lede: `共 ${galaxies.length} 个星系、${planets.length} 颗星球、${locations.length} 个地点。展开星系查看星球，再展开星球查看地点。`,
        actions: `${addButton('galaxies', '新增星系')}${addButton('planets', '新增星球')}${addButton('locations', '新增地点')}`
      })}
      <div class="galaxy-toolbar">
        <span class="stamp-chip">星系 ${galaxies.length}</span>
        <span class="stamp-chip">星球 ${planets.length}</span>
        <span class="stamp-chip">地点 ${locations.length}</span>
        <p>地点编码可自定义；每个地点必须挂载到一个星球，选定星球后自动带出其所属星系。</p>
      </div>
      ${galaxies.length ? `<div class="geo-tree">${galaxies.map((galaxy, index) => renderGalaxyGeoGroup(galaxy, index)).join('')}${unassigned.length ? `<details class="geo-planet geo-unassigned"><summary class="geo-planet-summary"><span class="planet-code">—</span><span class="geo-summary-copy"><b>未归属星球</b><small>尚未指定星系</small></span></summary><div class="geo-planet-body">${unassigned.map((planet, index) => renderPlanetGeoGroup(planet, index)).join('')}</div></details>` : ''}</div>` : emptyState('星图上还没有标记', '开启编辑模式，建立第一个星系与第一颗星球。', `${addButton('galaxies', '新增星系')}${addButton('planets', '新增星球')}`)}
    `, 'page--list');
  }

  function renderTermsPage(route) {
    const targetId = route && route.term ? route.term : '';
    const terms = state.world.terms;
    const groups = new Map();
    terms.forEach((term) => {
      const key = term.category || '未分类';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(term);
    });

    return page(`
      ${pageHeader({
        index: 'VI',
        kicker: 'LEXICON · 术语词典',
        title: '术语词典',
        lede: '档案中反复出现的制度、仪式与技艺。人物页中的词条可以悬停或点击查看释义。',
        actions: addButton('terms', '新增术语')
      })}
      ${terms.length ? `<div class="lexicon">${Array.from(groups.entries()).map(([category, entries], index) => `<section class="term-group" aria-labelledby="term-group-${index}">
        <div class="term-group-head">
          <span class="term-folio" aria-hidden="true">${roman(index + 1)}</span>
          <h3 id="term-group-${index}">${esc(category)}</h3>
          <span class="term-group-line" aria-hidden="true"></span>
          <span class="term-group-count">${entries.length} 条</span>
        </div>
        <div class="term-list">${entries.map((term) => renderTermEntry(term, targetId)).join('')}</div>
      </section>`).join('')}</div>` : emptyState('词典尚未编纂', '术语页还没有词条。开启编辑模式，收录第一个无法被常规语言解释的词。', addButton('terms', '新增术语'))}
    `, 'page--terms');
  }

  function documentMatchesFilters(doc, filters) {
    const meta = docTypeMeta(doc.type);
    if (filters.category && filters.category !== 'all' && meta.type !== filters.category) return false;
    if (filters.tag && !doc.tags.includes(filters.tag)) return false;
    const year = documentYear(doc);
    if (filters.from && (!year || year < Number(filters.from))) return false;
    if (filters.to && (!year || year > Number(filters.to))) return false;
    const keyword = asString(filters.keyword).trim().toLowerCase();
    if (!keyword) return true;
    const haystack = [
      doc.title,
      doc.newspaperName,
      doc.issueLabel,
      doc.headline,
      doc.subheadline,
      doc.summary,
      doc.body,
      doc.uncertaintyNote,
      doc.from,
      doc.to,
      doc.dateLabel,
      ...doc.tags,
      ...doc.bodySections.map((section) => `${section.heading} ${section.content}`)
    ].join(' ').toLowerCase();
    return haystack.includes(keyword);
  }

  function renderDocumentsPage() {
    const documents = state.world.documents;
    const filters = state.documentFilters;
    const counts = {};
    DOCUMENT_TYPE_ORDER.forEach((type) => { counts[type] = 0; });
    documents.forEach((doc) => { counts[docTypeMeta(doc.type).type] += 1; });
    const tagOptions = unique(documents.flatMap((doc) => doc.tags)).sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
    const filtered = documents.filter((doc) => documentMatchesFilters(doc, filters)).sort((a, b) => {
      if (filters.sort === 'code-asc') return a.code.localeCompare(b.code, 'zh-Hans-CN');
      if (filters.sort === 'code-desc') return b.code.localeCompare(a.code, 'zh-Hans-CN');
      const valueA = documentSortValue(a);
      const valueB = documentSortValue(b);
      if (valueA !== valueB) return valueB - valueA;
      return documentTitle(a).localeCompare(documentTitle(b), 'zh-Hans-CN');
    });
    const categoryCards = [{
      type: 'all',
      label: '全部',
      latin: 'ALL',
      count: documents.length,
      className: 'all'
    }].concat(DOCUMENT_TYPE_ORDER.map((type) => {
      const meta = DOCUMENT_TYPES[type];
      return { type, label: type, latin: meta.latin, count: counts[type], className: meta.className };
    })).map((category) => `<div class="doc-category-card doc-category-card--${category.className} ${filters.category === category.type ? 'is-active' : ''}">
      <button type="button" class="doc-category-main" data-doc-category="${esc(category.type)}">
        <span class="doc-category-latin">${esc(category.latin)}</span>
        <b>${esc(category.label)}</b>
        <em>${category.count}</em>
      </button>
      ${state.editMode && category.type !== 'all' ? `<button type="button" class="doc-category-add" data-doc-add="${esc(category.type)}" aria-label="新增${esc(category.label)}">＋ 新增</button>` : ''}
    </div>`).join('');

    return page(`
      ${pageHeader({
        index: 'VII',
        kicker: 'DOCUMENTA · 文献与手记',
        title: '文献与手记',
        lede: '信件、公告、日记、通缉令、报纸与特殊档案。纸页被分类，故事却没有；它们都在等待一个愿意读完的人。',
        actions: addButton('documents', '新增文献')
      })}
      <div class="doc-category-board" role="tablist" aria-label="文献分类">
        ${categoryCards}
      </div>
      <form class="doc-filter-form" data-doc-filter-form>
        <label class="doc-filter-field doc-filter-field--keyword"><span>关键词</span><input type="search" name="keyword" value="${esc(filters.keyword)}" placeholder="标题、正文、标签……"></label>
        <label class="doc-filter-field"><span>标签</span><select name="tag"><option value="">全部标签</option>${tagOptions.map((tag) => `<option value="${esc(tag)}" ${filters.tag === tag ? 'selected' : ''}>${esc(tag)}</option>`).join('')}</select></label>
        <label class="doc-filter-field doc-filter-field--year"><span>起始年</span><input type="number" name="from" min="1" max="9999" value="${esc(filters.from)}" placeholder="UST 年"></label>
        <label class="doc-filter-field doc-filter-field--year"><span>结束年</span><input type="number" name="to" min="1" max="9999" value="${esc(filters.to)}" placeholder="UST 年"></label>
        <label class="doc-filter-field"><span>排序</span><select name="sort"><option value="time" ${filters.sort === 'time' ? 'selected' : ''}>时间倒序</option><option value="code-asc" ${filters.sort === 'code-asc' ? 'selected' : ''}>编码升序</option><option value="code-desc" ${filters.sort === 'code-desc' ? 'selected' : ''}>编码降序</option></select></label>
        <button type="submit" class="btn btn-primary">筛选</button>
        <button type="button" class="btn btn-ghost" data-doc-clear>清除</button>
      </form>
      <div class="doc-results-head">
        <p><b>${filtered.length}</b> 份文献${filters.category === 'all' ? ' · 全部按 UST 时间倒序混排' : ` · ${esc(filters.category)}分类`}</p>
        <span class="stamp-chip">${filters.category === 'all' ? '全部' : esc(filters.category)}</span>
      </div>
      ${filtered.length ? `<div class="document-wall">${filtered.map((doc, index) => safeSection(`文献 ${doc && doc.id ? doc.id : index}`, () => renderDocumentCard(doc, index))).join('')}</div>` : emptyState('没有匹配的文献', '换一个分类、标签或年份范围，或清除筛选。', '<button type="button" class="btn btn-ghost" data-doc-clear>清除筛选</button>')}
    `, 'page--documents');
  }

  /* ------------------------------------------------------------------ */
  /* 数据管理                                                            */
  /* ------------------------------------------------------------------ */

  function renderDataPage() {
    const world = state.world;
    const counts = worldCounts(world);
    const seedCounts = worldCounts(window.ARCHIVE_SEED_WORLD || emptyWorld());
    const json = JSON.stringify(redactedWorld(world), null, 2);
    const bytes = storageBytes();
    const statItems = [
      ['人物', counts.characters, 'characters'],
      ['事件', counts.events, 'events'],
      ['势力', counts.factions, 'factions'],
      ['星系', counts.galaxies, 'galaxies'],
      ['星球', counts.planets, 'planets'],
      ['地点', counts.locations, 'locations'],
      ['术语', counts.terms, 'terms'],
      ['文献', counts.documents, 'documents'],
      ['任务', counts.missions, 'missions'],
      ['关系', counts.relationships, 'relationships']
    ];

    return page(`
      ${pageHeader({
        index: 'X',
        kicker: 'ARCHIVUM · 数据管理',
        title: '数据管理',
        lede: '所有档案都只写入当前浏览器的 localStorage。请把这份 JSON 当作唯一的纸质备份。'
      })}

      <section class="warning-banner" aria-labelledby="storage-warning-title">
        <div class="warning-mark" aria-hidden="true">!</div>
        <div class="warning-copy">
          <p class="kicker">IMPORTANT · 保管须知</p>
          <h3 id="storage-warning-title">数据仅保存在当前浏览器</h3>
          <p>清除浏览器数据、更换设备、使用无痕模式，或卸载浏览器，都会让整份档案消失。请定期导出 JSON 备份。</p>
        </div>
      </section>

      <div class="stats-grid" aria-label="档案数量统计">
        ${statItems.map(([label, count, type]) => `<div class="stat-card"><span>${esc(label)}</span><b>${count}</b><code>${type}</code></div>`).join('')}
      </div>

      <div class="data-grid">
        <article class="data-card">
          <p class="card-kicker">EXPORT · 导出</p>
          <h3>导出 JSON 备份</h3>
          <p>完整导出包含面试官档案的绝密字段，仅限私人备份；脱敏导出会将绝密字段替换为 <code>[REDACTED]</code>，可以分享。</p>
          <div class="export-actions">
            <button type="button" class="btn btn-primary" data-action="data-export-full">${ICONS.download}<span>完整导出（含绝密）</span></button>
            <button type="button" class="btn btn-ghost" data-action="data-export-redacted">${ICONS.download}<span>脱敏导出（可分享）</span></button>
          </div>
          <p class="field-note export-warning">完整导出文件可能包含绝密明文，请勿在未确认的环境中分享。</p>
        </article>

        <article class="data-card data-card--import">
          <p class="card-kicker">IMPORT · 导入</p>
          <h3>从 JSON 导入档案</h3>
          <p>可覆盖当前档案，或按 ID 合并。合并时保留当前卷首与基础信息，同 ID 条目以导入文件为准。</p>
          <label class="file-drop" for="importFile">
            ${ICONS.upload}
            <span>选择 world.json</span>
            <small id="importFileName">尚未选择文件</small>
          </label>
          <input type="file" id="importFile" class="visually-hidden" accept=".json,application/json">
          <fieldset class="radio-set">
            <legend class="visually-hidden">导入方式</legend>
            <label class="radio-option">
              <input type="radio" name="importMode" value="merge" checked>
              <span><b>合并</b><small>按 ID 叠加，同 ID 覆盖；保留当前卷首</small></span>
            </label>
            <label class="radio-option">
              <input type="radio" name="importMode" value="overwrite">
              <span><b>覆盖</b><small>用导入文件完整替换当前档案</small></span>
            </label>
          </fieldset>
          <button type="button" id="importBtn" class="btn btn-ghost" data-action="data-import" disabled>${ICONS.upload}<span>开始导入</span></button>
          <p id="importStatus" class="import-status" role="status"></p>
        </article>

        <article class="data-card">
          <p class="card-kicker">RESTORE · 恢复</p>
          <h3>恢复网页现有内容</h3>
          <p>用当前网页内置的最新内容恢复档案室：${seedCounts.characters} 位人物、${seedCounts.events} 则 UST 事件、${seedCounts.factions} 方势力、${seedCounts.galaxies} 个星系、${seedCounts.planets} 颗星球。数据会随网页内置档案更新而更新。当前内容会被覆盖，请先导出你没有备份过的内容。</p>
          <button type="button" class="btn btn-ghost" data-action="data-reset">${ICONS.seal}<span>恢复网页现有内容</span></button>
        </article>

        <article class="data-card data-card--danger">
          <p class="card-kicker">PURGE · 清空</p>
          <h3>清空全部数据</h3>
          <p>删除当前浏览器中的全部档案，只保留空白的档案骨架。需要两次确认，第二次需输入「确认清空」。此操作不可撤销。</p>
          <button type="button" class="btn btn-danger-ghost" data-action="data-clear">${ICONS.trash}<span>清空全部数据</span></button>
        </article>
      </div>

      <section class="storage-panel" aria-labelledby="storage-title">
        <div class="section-head">
          <div>
            <p class="kicker">STORAGE · 存储信息</p>
            <h3 class="section-title" id="storage-title">当前存档</h3>
          </div>
          <span class="storage-state ${state.storageOk ? 'is-ok' : 'is-bad'}">${state.storageOk ? '本地存储可用' : '本地存储不可用'}</span>
        </div>
        <dl class="storage-list">
          <div><dt>localStorage key</dt><dd><code>${STORAGE_KEY}</code></dd></div>
          <div><dt>档案版本</dt><dd>${esc(world.meta.version)}</dd></div>
          <div><dt>最近校订</dt><dd>${esc(formatDate(world.meta.updatedAt))}</dd></div>
          <div><dt>上次导出</dt><dd>${esc(state.lastExportAt ? formatSavedAt(state.lastExportAt) : '尚未导出')}</dd></div>
          <div><dt>数据体积</dt><dd>${formatBytes(bytes)}</dd></div>
          <div><dt>记录总数</dt><dd>${counts.total} 条</dd></div>
        </dl>
        ${state.storageOk ? '' : '<p class="storage-error">浏览器拒绝了本地存储。你仍可在本次会话中编辑，但刷新后内容将丢失，请立即导出 JSON。</p>'}
      </section>

      <details class="json-details">
        <summary>查看当前脱敏 JSON 存档（${formatBytes(bytes)}）</summary>
        <pre class="json-preview">${esc(json)}</pre>
      </details>
    `, 'page--data');
  }

  /* ------------------------------------------------------------------ */
  /* 人物详情                                                            */
  /* ------------------------------------------------------------------ */

  function renderCharacterDetail(route) {
    const found = findEntity(route.id);
    if (!found || found.type !== 'characters') return renderNotFound();
    const character = found.item;
    const open = state.openDossiers.has(character.id);
    const events = eventsForCharacter(character.id);
    const factionRelations = factionsForCharacter(character.id);
    const characterMissions = missionsForCharacter(character.id);
    const relatedDocuments = documentsForCharacter(character.id);
    const relationships = relationshipEntriesForCharacter(character.id);
    const relationMap = {};
    factionRelations.forEach((relation) => { relationMap[relation.id] = relation.relation; });
    const accent = safeColor(character.accentColor);
    const hobbies = strArray(character.hobbies);
    const highlights = strArray(character.highlightWords);
    const terms = asArray(character.characterTerms).filter((item) => item.term);

    return page(`
      ${breadcrumb([{ label: '人物档案', href: '#/characters' }, { label: `NO. ${character.archiveNo} · ${character.name}` }])}

      <section class="dossier ${open ? 'is-open' : ''}" data-dossier-id="${esc(character.id)}" style="--accent:${accent}">
        <div class="dossier-cover">
          <div class="dossier-flap" aria-hidden="true"></div>
          <div class="dossier-thread" aria-hidden="true"></div>
          <div class="cover-seal" aria-hidden="true"><div class="wax-seal"><span>${esc(character.sealText || '档')}</span></div></div>

          <div class="cover-content">
            <p class="dossier-eyebrow">UNCONVENTIONAL VOCATION FILE · 非常规职业档案</p>
            <p class="avatar-file-mark avatar-file-mark--cover">M004 马甲档案 <span class="dot">·</span> 编号 ${esc(character.archiveNo)}</p>
            <p class="dossier-no">档案编号 <b>${esc(character.archiveNo)}</b></p>
            <h2 class="dossier-name" data-page-title tabindex="-1">${esc(character.name)}</h2>
            <p class="dossier-title">${esc(character.title)}</p>
            <p class="dossier-sub">${esc(character.gender || '性别未记')} <span class="dot">·</span> ${esc(character.age || '年龄未记')}</p>
          </div>

          <div class="cover-foot">
            <div class="cover-foot-left">
              <span class="sealed-note">${open ? '已拆封 · 火漆完整' : '火漆完好 · 未启封'}</span>
              <span class="cover-date">归入档案 · ${esc(formatDate(state.world.meta.updatedAt))}</span>
            </div>
            <button type="button" class="btn btn-seal dossier-open-btn" data-action="open-dossier" aria-expanded="${open}" aria-controls="dossier-sheet" ${open ? 'hidden' : ''}>
              <span class="seal-btn-mark" aria-hidden="true">封</span>
              <span>拆封阅览</span>
            </button>
          </div>

          ${editActions('characters', character.id, character.name)}
          ${corners()}
        </div>

        <article class="dossier-sheet" id="dossier-sheet" aria-labelledby="dossier-sheet-title" ${open ? '' : 'hidden'}>
          <p class="avatar-file-mark">本档案为 M004 马甲档案 <span class="dot">·</span> 编号 ${esc(character.archiveNo)}</p>
          <div class="sheet-head">
            <div>
              <p class="kicker">ARCHIVE TRANSCRIPT · 档案正文</p>
              <h2 class="sheet-name" id="dossier-sheet-title" data-sheet-title tabindex="-1">${esc(character.name)}</h2>
              <p class="sheet-title">${esc(character.title)} <span class="dot">·</span> NO. ${esc(character.archiveNo)}</p>
            </div>
            <div class="sheet-head-right">
              <div class="archive-stamp">${esc(character.stampText || '已归档')}<small>FILED</small></div>
              <button type="button" class="sheet-reseal" data-action="close-dossier" ${open ? '' : 'hidden'}>重新封存</button>
              ${editActions('characters', character.id, character.name)}
            </div>
          </div>

          ${renderSuperiorSignature()}

          <div class="meta-grid">
            <div><span>性别</span><b>${esc(character.gender || '未记录')}</b></div>
            <div><span>年龄</span><b>${esc(character.age || '未记录')}</b></div>
            <div><span>档案色</span><b class="color-readout"><i class="swatch" style="background:${accent}"></i>${esc(character.accentColor)}</b></div>
            <div><span>火漆印</span><b>${esc(character.sealText || '档')}</b></div>
          </div>
          <p class="character-location">常驻地点 · ${locationPathLinks(character.locationId, '', '', character.locationNote || '')}</p>

          <p class="hobby-line"><span>爱好</span>${hobbies.length ? hobbies.map((hobby) => `<span class="tag tag--quiet">${esc(hobby)}</span>`).join('') : '<span class="not-recorded-inline">未记录</span>'}</p>

          <blockquote class="quote-block">
            <span class="quote-glyph" aria-hidden="true">“</span>
            <p class="quote-text shake-text">${esc(character.activationQuote || '此人的激活语录尚未被记录。')}</p>
            <cite>—— ${esc(character.name)}，面试记录 · 第 3 页</cite>
          </blockquote>

          <div class="profile-layout">
            <section class="profile-main">
              <h3 class="detail-heading">档案正文</h3>
              ${character.profile ? `<div class="prose dropcap">${highlightProfile(character.profile, highlights)}</div>` : notRecorded('简介尚未填写。')}
            </section>
            <aside class="margin-note">
              <p class="margin-note-kicker">页边批注</p>
              <p>${esc(character.stampText || '已归档')}</p>
              <p>关联事件 ${events.length} 则<br>关联势力 ${factionRelations.length} 个</p>
              <p class="margin-note-sign">—— 面试官</p>
            </aside>
          </div>

          <section class="detail-section">
            <h3 class="detail-heading">性格与偏好</h3>
            <div class="tag-row">${tagList(character.personalityTags)}</div>
            <p class="hobby-copy"><b>常做的事：</b>${hobbies.length ? hobbies.map(esc).join(' · ') : '未记录'}</p>
          </section>

          <section class="detail-section">
            <h3 class="detail-heading">独特故事 <span class="heading-note">从档案中抽出的散页</span></h3>
            ${character.story.length ? `<div class="story-list">${character.story.map((paragraph, index) => `<div class="story-item">
              <span class="story-num" aria-hidden="true">${roman(index + 1)}</span>
              <div class="prose">${formatText(paragraph)}</div>
            </div>`).join('')}</div>` : notRecorded('散页尚未归档。')}
          </section>

          <section class="detail-section">
            <h3 class="detail-heading">人物词条 <span class="heading-note">悬停或点击查看释义 · Esc 关闭</span></h3>
            ${terms.length ? `<div class="term-row">${terms.map((term) => termTrigger(term.term, term.definition, 'term-chip term-chip--large')).join('')}</div>` : notRecorded('尚未为该人物建立词条。')}
          </section>

          ${renderAppearance(character)}
          ${renderUnlockStages(character)}
          ${renderSoulPainting(character)}
          ${renderExclusiveGame(character)}
          ${renderIfIdentities(character)}
          ${renderPast(character)}
          ${renderSkills(character)}

          <section class="detail-section relationship-section">
            <div class="relationship-section-head">
              <h3 class="detail-heading">人物关系 <span class="heading-note">点击姓名跳转</span></h3>
              <div class="relationship-section-links">
                <a class="text-link" href="#/relationships">关系总览 <span aria-hidden="true">→</span></a>
                <button type="button" class="btn btn-ghost editing-only" data-action="open-editor" data-entity="characters" data-id="${esc(character.id)}" data-focus-field="relationships">${ICONS.quill}<span>编辑关系</span></button>
              </div>
            </div>
            <p class="superior-relation">隶属关系：<b>绝密</b>${redactedBars('■■■■')}</p>
            ${relationships.length ? `<div class="relationship-list">${relationships.map((relation) => {
              const meta = relationshipTypeMeta(relation.typeId);
              return `<article class="relationship-entry relationship-entry--${meta.className}">
                <div class="relationship-entry-head">
                  ${relationshipTypeBadge(relation.type)}
                  <span class="relationship-link-mark" aria-hidden="true">—</span>
                  ${relationshipPersonLink(relation.personId)}
                  ${relation.direction === 'in' ? '<span class="relationship-origin">对方档案</span>' : ''}
                </div>
                ${relation.note ? `<p class="relationship-note">${esc(relation.note)}</p>` : ''}
              </article>`;
            }).join('')}</div>` : notRecorded('尚未登记人物关系。')}
          </section>

          <div class="relation-grid">
            <section class="detail-section">
              <h3 class="detail-heading">参与事件</h3>
              ${renderEventMiniList(events, '档案中尚无相关事件。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">参与任务</h3>
              ${renderMissionRefList(characterMissions, '这位马甲尚未登记参与任务。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">关联势力</h3>
              ${factionRelations.length ? `<div class="ref-list">${factionRelations.map((relation) => refChip('factions', relation.id, relation.relation)).join('')}</div>` : notRecorded('此人不属于任何登记势力。')}
            </section>
          </div>

          <section class="detail-section">
            <h3 class="detail-heading">相关文献</h3>
            ${relatedDocuments.length ? `<div class="ref-list">${relatedDocuments.map((doc) => refChip('documents', doc.id)).join('')}</div>` : notRecorded('没有文献直接提及此人物。')}
          </section>

          <section class="detail-section">
            <h3 class="detail-heading">标红关键词</h3>
            ${highlights.length ? `<div class="keyword-row">${highlights.map((word) => `<span class="keyword shake-text">${esc(word)}</span>`).join('')}</div><p class="field-note">这些词会在简介中自动以暗红色标出，悬停可见轻微墨震。</p>` : notRecorded('尚未设置标红关键词。')}
          </section>

          <section class="detail-section">
            <h3 class="detail-heading">档案标签</h3>
            <div class="tag-row">${tagList(character.tags)}</div>
          </section>

          <footer class="sheet-foot">
            <span>档案 ID · <code>${esc(character.id)}</code></span>
            <span>最后校订 · ${esc(formatDate(state.world.meta.updatedAt))}</span>
            <span>非常规职业组 · 火漆 ${esc(character.sealText || '档')}</span>
          </footer>
          ${corners()}
        </article>
      </section>

      <div class="detail-actions">
        <a class="btn btn-ghost" href="#/characters"><span aria-hidden="true">←</span> 返回人物档案</a>
        ${editActions('characters', character.id, character.name)}
      </div>
    `, 'page--detail');
  }

  /* ------------------------------------------------------------------ */
  /* 事件详情                                                            */
  /* ------------------------------------------------------------------ */

  function renderEventDetail(route) {
    const found = findEntity(route.id);
    if (!found || found.type !== 'events') return renderNotFound();
    const event = found.item;
    const characterIds = charactersForEvent(event);
    const factionIds = event.relatedFactions;
    const galaxy = galaxyById(event.location.galaxyId);
    const planet = planetById(event.location.planetId);
    const relatedDocuments = documentsForEvent(event.id);
    const eventMissions = missionsForEvent(event.id);
    const yearLabel = event.ustYear ? String(event.ustYear).padStart(4, '0') : '—';
    const spanStart = event.ustYearEnd
      ? formatUST({ ...event, ustYearEnd: null, ustMonthEnd: null, ustDayEnd: null, dateNote: '' })
      : '';
    const spanEnd = event.ustYearEnd
      ? formatUST({ ...event, ustYear: event.ustYearEnd, ustMonth: event.ustMonthEnd, ustDay: event.ustDayEnd, ustYearEnd: null, ustMonthEnd: null, ustDayEnd: null, dateNote: '' })
      : '';

    return page(`
      ${breadcrumb([{ label: '编年史', href: '#/timeline' }, { label: event.title }])}
      <article class="record record--event edit-target">
        <header class="event-hero">
          <div class="event-hero-main">
            <p class="kicker">CHRONICLE · 事件档案</p>
            <p class="event-ust-line">${esc(formatUST(event))}</p>
            <h2 class="event-title" data-page-title tabindex="-1">${esc(event.title)}</h2>
            <p class="event-location-line">${eventLocationLinks(event, true)}</p>
          </div>
          <div class="event-year-seal" aria-label="UST ${esc(yearLabel)}">
            <span>UST</span>
            <b>${esc(yearLabel)}</b>
            <small>${esc(UST_PRECISION_LABELS[event.datePrecision] || '时间未详')}</small>
          </div>
          ${editActions('events', event.id, event.title)}
          ${corners()}
        </header>

        ${event.ustYearEnd ? `<div class="event-span-note">
          <span class="event-span-mark" aria-hidden="true">↳</span>
          <div><p class="kicker">SPAN · 跨时段记录</p><p>这一事件自 ${esc(spanStart)} 开始，至 ${esc(spanEnd)} 结束。${event.dateNote ? `档案注记：${esc(event.dateNote)}。` : ''}</p></div>
        </div>` : ''}

        <div class="record-body">
          <p class="record-lede">${esc(event.summary || truncate(event.detail, 200))}</p>
          <div class="prose record-prose">${formatText(event.detail)}</div>

          <div class="relation-grid">
            <section class="detail-section">
              <h3 class="detail-heading">相关人物</h3>
              ${characterIds.length ? `<div class="ref-list">${characterIds.map((id) => refChip('characters', id)).join('')}</div>` : notRecorded('此事件没有关联人物。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">相关势力</h3>
              ${factionIds.length ? `<div class="ref-list">${factionIds.map((id) => refChip('factions', id)).join('')}</div>` : notRecorded('此事件没有关联势力。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">地点</h3>
              ${galaxy || planet ? `<div class="ref-list">${galaxy ? refChip('galaxies', galaxy.id) : ''}${planet ? refChip('planets', planet.id) : ''}</div>` : notRecorded('此事件没有登记地点。')}
              ${planet ? `<p class="field-note">${esc(planetDisplayName(planet))}${galaxy ? ` · ${esc(galaxy.name)} ${esc(galaxy.code)}` : ''}</p>` : ''}
            </section>
          </div>

          <section class="detail-section">
            <h3 class="detail-heading">相关文献</h3>
            ${relatedDocuments.length ? `<div class="ref-list">${relatedDocuments.map((doc) => refChip('documents', doc.id)).join('')}</div>` : notRecorded('没有文献记录此事件。')}
          </section>

          <section class="detail-section">
            <h3 class="detail-heading">关联任务</h3>
            ${renderMissionRefList(eventMissions, '此事件尚未关联任务。')}
          </section>

          <section class="detail-section">
            <h3 class="detail-heading">事件标签</h3>
            <div class="tag-row">${tagList(event.tags)}</div>
          </section>
        </div>

        <footer class="record-foot">
          <span>档案 ID · <code>${esc(event.id)}</code></span>
          <span>${esc(formatUST(event))}</span>
          <span>非常规职业组 · 编年处</span>
        </footer>
      </article>
      <div class="detail-actions">
        <a class="btn btn-ghost" href="#/timeline"><span aria-hidden="true">←</span> 返回编年史</a>
        ${editActions('events', event.id, event.title)}
      </div>
    `, 'page--detail');
  }

  /* ------------------------------------------------------------------ */
  /* 势力详情                                                            */
  /* ------------------------------------------------------------------ */

  function renderFactionDetail(route) {
    const found = findEntity(route.id);
    if (!found || found.type !== 'factions') return renderNotFound();
    const faction = found.item;
    const index = state.world.factions.findIndex((item) => item.id === faction.id);
    const accent = factionAccent(index < 0 ? 0 : index);
    const memberIds = charactersForFaction(faction.id);
    const factionEvents = eventsForFaction(faction.id);
    const planetIds = Array.from(new Set(factionEvents.map((event) => event.location.planetId).filter(Boolean)));
    const leaderCharacter = state.world.characters.find((character) => character.name === faction.leader);

    return page(`
      ${breadcrumb([{ label: '势力与组织', href: '#/factions' }, { label: faction.name }])}
      <article class="record record--faction edit-target" style="--accent:${accent}">
        <header class="faction-hero">
          ${shieldSVG(faction.name, faction.emblem, accent)}
          <div class="faction-hero-copy">
            <p class="kicker">FACTION DOSSIER · 势力档案</p>
            <h2 class="faction-name" data-page-title tabindex="-1">${esc(faction.name)}</h2>
            <p class="faction-motto faction-motto--large">「${esc(faction.motto || '无铭')}」</p>
            <p class="emblem-line">纹章 · ${esc(faction.emblem || '未记载')}</p>
            <p class="faction-leader">领袖 · ${leaderCharacter ? `<a href="${entityRoute('characters', leaderCharacter.id)}">${esc(faction.leader)}</a>` : esc(faction.leader || '未具名')}</p>
          </div>
          ${editActions('factions', faction.id, faction.name)}
          ${corners()}
        </header>

        <div class="record-body">
          <div class="prose record-prose">${formatText(faction.description)}</div>

          <div class="relation-grid">
            <section class="detail-section">
              <h3 class="detail-heading">成员</h3>
              ${memberIds.length ? `<div class="ref-list">${memberIds.map((id) => refChip('characters', id)).join('')}</div>` : notRecorded('此势力没有登记成员。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">盟友</h3>
              ${faction.allies.length ? `<div class="ref-list">${faction.allies.map((id) => refChip('factions', id, '盟友')).join('')}</div>` : notRecorded('没有登记盟友。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">对手</h3>
              ${faction.rivals.length ? `<div class="ref-list">${faction.rivals.map((id) => refChip('factions', id, '对手')).join('')}</div>` : notRecorded('没有登记对手。')}
            </section>
          </div>

          <div class="relation-grid">
            <section class="detail-section">
              <h3 class="detail-heading">相关事件</h3>
              ${renderEventMiniList(factionEvents, '没有事件提到此势力。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">活动星球</h3>
              ${planetIds.length ? `<div class="ref-list">${planetIds.map((id) => refChip('planets', id)).join('')}</div>` : notRecorded('没有登记活动星球。')}
            </section>
          </div>

          <section class="detail-section">
            <h3 class="detail-heading">势力标签</h3>
            <div class="tag-row">${tagList(faction.tags)}</div>
          </section>
        </div>

        <footer class="record-foot">
          <span>档案 ID · <code>${esc(faction.id)}</code></span>
          <span>成员 ${memberIds.length} 人 · 盟友 ${faction.allies.length} 方 · 对手 ${faction.rivals.length} 方</span>
          <span>纹章院 · 登记在册</span>
        </footer>
      </article>
      <div class="detail-actions">
        <a class="btn btn-ghost" href="#/factions"><span aria-hidden="true">←</span> 返回势力与组织</a>
        ${editActions('factions', faction.id, faction.name)}
      </div>
    `, 'page--detail');
  }

  /* ------------------------------------------------------------------ */
  /* 星系 / 星球详情                                                     */
  /* ------------------------------------------------------------------ */

  function invalidCodeNotice(entity, kind) {
    if (!entity.invalid) return '';
    return `<div class="invalid-code-notice" role="status">
      <span class="invalid-mark" aria-hidden="true">!</span>
      <div><b>${esc(kind)}编号格式异常</b><p>此条目以草稿形式保留。请检查编号规则：${kind === '星系' ? '1 个大写字母 + 3 位数字，例如 M207' : '1 个小写字母 + 3 或 4 位数字，例如 b042 / b1024'}。</p></div>
    </div>`;
  }

  function renderGalaxyDetail(route) {
    const found = findEntity(route.id);
    if (!found || found.type !== 'galaxies') return renderNotFound();
    const galaxy = found.item;
    const planets = planetsForGalaxy(galaxy.id);
    const events = eventsForGalaxy(galaxy.id);
    const characterIds = Array.from(new Set(events.flatMap((event) => event.relatedCharacters)));
    const factionIds = Array.from(new Set(events.flatMap((event) => event.relatedFactions)));

    return page(`
      ${breadcrumb([{ label: '星系与星球', href: '#/galaxies' }, { label: galaxy.name || galaxy.code }])}
      <article class="record record--galaxy edit-target ${galaxy.invalid ? 'is-invalid' : ''}">
        <header class="galaxy-detail-head">
          <div class="galaxy-code-seal" aria-hidden="true">${esc(galaxy.code || '—')}</div>
          <div class="galaxy-detail-copy">
            <p class="kicker">GALAXY DOSSIER · 星系档案</p>
            <p class="galaxy-detail-code">${esc(galaxy.code || '未编号')} <span class="dot">·</span> ${esc(galaxy.alias || '无代称')}</p>
            <h2 class="galaxy-detail-name" data-page-title tabindex="-1">${esc(galaxy.name || galaxy.alias || '未命名星系')}</h2>
            <p class="galaxy-detail-sub">${planets.length} 颗登记星球 <span class="dot">·</span> ${events.length} 则事件</p>
          </div>
          ${editActions('galaxies', galaxy.id, galaxy.name)}
          ${corners()}
        </header>

        <div class="record-body">
          ${invalidCodeNotice(galaxy, '星系')}
          <div class="prose record-prose">${formatText(galaxy.description || '此星系尚无描述。')}</div>

          <section class="detail-section">
            <h3 class="detail-heading">星系中的星球</h3>
            <div class="planet-strip planet-strip--detail">${planets.length ? planets.map(renderPlanetRow).join('') : notRecorded('此星系尚未登记星球。')}</div>
          </section>

          <div class="relation-grid">
            <section class="detail-section">
              <h3 class="detail-heading">发生于此星系的事件</h3>
              ${renderEventMiniList(events, '没有事件记录在此星系发生。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">活动人物</h3>
              ${characterIds.length ? `<div class="ref-list">${characterIds.map((id) => refChip('characters', id)).join('')}</div>` : notRecorded('没有人物在此星系留下记录。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">相关势力</h3>
              ${factionIds.length ? `<div class="ref-list">${factionIds.map((id) => refChip('factions', id)).join('')}</div>` : notRecorded('没有势力登记与此星系相关。')}
            </section>
          </div>

          <section class="detail-section">
            <h3 class="detail-heading">星系标签</h3>
            <div class="tag-row">${tagList(galaxy.tags)}</div>
          </section>
        </div>

        <footer class="record-foot">
          <span>档案 ID · <code>${esc(galaxy.id)}</code></span>
          <span>${esc(galaxy.code || '未编号')} · ${esc(galaxy.name || '未命名')}</span>
          <span>舆图处 · 星系登记</span>
        </footer>
      </article>
      <div class="detail-actions">
        <a class="btn btn-ghost" href="#/galaxies"><span aria-hidden="true">←</span> 返回星系与星球</a>
        ${editActions('galaxies', galaxy.id, galaxy.name)}
      </div>
    `, 'page--detail');
  }

  function renderPlanetDetail(route) {
    const found = findEntity(route.id);
    if (!found || found.type !== 'planets') return renderNotFound();
    const planet = found.item;
    const galaxy = galaxyById(planet.galaxyId);
    const events = eventsForPlanet(planet.id);
    const characterIds = charactersForPlanet(planet.id);
    const factionIds = factionsForPlanet(planet.id);
    const relatedDocuments = documentsForPlanet(planet.id);
    const locations = locationsForPlanet(planet.id);
    const breadcrumbItems = [{ label: '星系与星球', href: '#/galaxies' }];
    if (galaxy) breadcrumbItems.push({ label: `${galaxy.alias} ${galaxy.code}`, href: entityRoute('galaxies', galaxy.id) });
    breadcrumbItems.push({ label: planet.name || planet.code });

    return page(`
      ${breadcrumb(breadcrumbItems)}
      <article class="record record--planet edit-target ${planet.invalid ? 'is-invalid' : ''}">
        <header class="planet-hero">
          <div class="planet-code-seal" aria-hidden="true">${esc(planet.code || '—')}</div>
          <div class="planet-hero-copy">
            <p class="kicker">PLANET DOSSIER · 星球档案</p>
            <p class="planet-galaxy-line">${galaxy ? `<a href="${entityRoute('galaxies', galaxy.id)}">${esc(galaxy.name)} ${esc(galaxy.code)}</a>` : '未归属星系'}</p>
            <h2 class="planet-name" data-page-title tabindex="-1">${esc(planet.name || '未命名星球')}</h2>
            <p class="planet-type-line">${esc(planet.type || '未分类星球')} <span class="dot">·</span> ${events.length} 则事件</p>
          </div>
          ${editActions('planets', planet.id, planet.name)}
          ${corners()}
        </header>

        <div class="record-body">
          ${invalidCodeNotice(planet, '星球')}
          <div class="prose record-prose">${formatText(planet.description || '此星球尚无描述。')}</div>

          <section class="detail-section">
            <h3 class="detail-heading">星球下的地点</h3>
            ${locations.length ? `<div class="geo-location-list">${locations.map(renderLocationRow).join('')}</div>` : notRecorded('该星球下暂未收录地点')}
          </section>

          <section class="detail-section">
            <h3 class="detail-heading">在此发生的事件</h3>
            ${renderEventMiniList(events, '没有事件记录在此发生。')}
          </section>

          <div class="relation-grid">
            <section class="detail-section">
              <h3 class="detail-heading">曾出现人物</h3>
              ${characterIds.length ? `<div class="ref-list">${characterIds.map((id) => refChip('characters', id)).join('')}</div>` : notRecorded('档案中还没有人物在此出现。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">相关势力</h3>
              ${factionIds.length ? `<div class="ref-list">${factionIds.map((id) => refChip('factions', id)).join('')}</div>` : notRecorded('没有势力登记与此星球相关。')}
            </section>
            <section class="detail-section">
              <h3 class="detail-heading">相关文献</h3>
              ${relatedDocuments.length ? `<div class="ref-list">${relatedDocuments.map((doc) => refChip('documents', doc.id)).join('')}</div>` : notRecorded('没有文献提及此星球。')}
            </section>
          </div>

          <section class="detail-section">
            <h3 class="detail-heading">星球标签</h3>
            <div class="tag-row">${tagList(planet.tags)}</div>
          </section>
        </div>

        <footer class="record-foot">
          <span>档案 ID · <code>${esc(planet.id)}</code></span>
          <span>${esc(planet.code || '未编号')} · ${esc(planet.name || '未命名')}</span>
          <span>舆图处 · 星球登记</span>
        </footer>
      </article>
      <div class="detail-actions">
        <a class="btn btn-ghost" href="#/galaxies"><span aria-hidden="true">←</span> 返回星系与星球</a>
        ${editActions('planets', planet.id, planet.name)}
      </div>
    `, 'page--detail');
  }

  /* ------------------------------------------------------------------ */
  /* 文献详情                                                            */
  /* ------------------------------------------------------------------ */

  function renderLocationDetail(route) {
    const location = locationById(route.id);
    if (!location) return renderNotFound();
    const planet = planetById(location.planetId);
    const galaxy = planet ? galaxyById(planet.galaxyId) : null;
    const events = state.world.events.filter((event) => event.location && event.location.locationId === location.id);
    const missions = state.world.missions.filter((mission) => mission.locationId === location.id);
    const documents = state.world.documents.filter((doc) => doc.locationId === location.id);
    const crumbs = [{ label: '地域与地理', href: '#/galaxies' }];
    if (galaxy) crumbs.push({ label: galaxy.alias || galaxy.name, href: entityRoute('galaxies', galaxy.id) });
    if (planet) crumbs.push({ label: planet.name || planet.code, href: entityRoute('planets', planet.id) });
    crumbs.push({ label: location.name || location.code });
    return page(`
      ${breadcrumb(crumbs)}
      <article class="record record--location edit-target">
        <header class="location-hero">
          <div class="location-code-seal" aria-hidden="true">${esc(location.code || 'LOC')}</div>
          <div class="location-hero-copy">
            <p class="kicker">LOCATION DOSSIER · 地点档案</p>
            <p class="location-path">${galaxy ? `<a href="${entityRoute('galaxies', galaxy.id)}">${esc(galaxy.alias || galaxy.name)} ${esc(galaxy.code)}</a>` : ''}${planet ? ` <span class="dot">›</span> <a href="${entityRoute('planets', planet.id)}">${esc(planet.name || planet.code)}</a>` : ''}</p>
            <h2 class="location-name" data-page-title tabindex="-1">${esc(location.name || '未命名地点')}</h2>
            <p class="location-type-line">${esc(location.type || '其他')} <span class="dot">·</span> ${events.length} 则事件 <span class="dot">·</span> ${missions.length} 项任务</p>
          </div>
          ${editActions('locations', location.id, location.name)}
          ${corners()}
        </header>
        <div class="record-body">
          <div class="prose record-prose">${formatText(location.description || '此地点尚无描述。')}</div>
          <div class="relation-grid">
            <section class="detail-section"><h3 class="detail-heading">在此发生的事件</h3>${renderEventMiniList(events, '没有事件记录在此发生。')}</section>
            <section class="detail-section"><h3 class="detail-heading">在此执行的任务</h3>${renderMissionRefList(missions, '没有任务记录在此执行。')}</section>
            <section class="detail-section"><h3 class="detail-heading">提及此地的文献</h3>${documents.length ? `<div class="ref-list">${documents.map((doc) => refChip('documents', doc.id)).join('')}</div>` : notRecorded('没有文献直接提及此地。')}</section>
          </div>
          <section class="detail-section"><h3 class="detail-heading">地点标签</h3><div class="tag-row">${tagList(location.tags)}</div></section>
        </div>
        <footer class="record-foot"><span>地点 ID · <code>${esc(location.id)}</code></span><span>${esc(location.code || '未编码')} · ${esc(location.name)}</span><span>星图处 · 地点登记</span></footer>
      </article>
      <div class="detail-actions"><a class="btn btn-ghost" href="#/galaxies"><span aria-hidden="true">←</span> 返回地域与地理</a>${editActions('locations', location.id, location.name)}</div>
    `, 'page--detail');
  }

  function renderLetterDocument(doc, meta, open) {
    const title = doc.title || '无题书信';
    const from = doc.from || '未具名寄件人';
    const to = doc.to || '未具名收件人';
    const date = doc.dateLabel || '日期未记';

    return `<section class="document-letter ${open ? 'is-open' : ''}" data-document-id="${esc(doc.id)}">
      <div class="letter-cover edit-target">
        <div class="letter-flap" aria-hidden="true"></div>
        <div class="letter-thread" aria-hidden="true"></div>
        <div class="letter-cover-seal" aria-hidden="true"><div class="wax-seal"><span>${esc(meta.seal)}</span></div></div>

        <div class="letter-cover-copy">
          <p class="doc-kicker">LETTER · 私人信件</p>
          <p class="letter-route">${esc(from)} <span class="doc-arrow" aria-hidden="true">→</span> ${esc(to)}</p>
          <h2 class="letter-cover-title" data-page-title tabindex="-1">${esc(title)}</h2>
          <p class="letter-cover-date">${esc(date)}</p>
          <p class="letter-cover-note">${open ? '已拆封 · 火漆完整' : '火漆完好 · 未启封'}</p>
        </div>

        <div class="letter-cover-foot">
          <span class="letter-cover-index">文献编号 · ${esc(doc.id)}</span>
          <button type="button" class="btn btn-seal document-open-btn" data-action="open-document" aria-expanded="${open}" aria-controls="document-sheet" ${open ? 'hidden' : ''}>
            <span class="seal-btn-mark" aria-hidden="true">封</span>
            <span>拆封阅读</span>
          </button>
        </div>
        ${corners()}
      </div>

      <article class="letter-sheet edit-target" id="document-sheet" aria-labelledby="document-sheet-title" ${open ? '' : 'hidden'}>
        <header class="letter-sheet-head">
          <div>
            <p class="kicker">LETTER · 已启封</p>
            <h2 class="letter-sheet-title" id="document-sheet-title" data-sheet-title tabindex="-1">${esc(title)}</h2>
            <p class="letter-sheet-sub"><span>${esc(from)} 致 ${esc(to)}</span><span>${esc(date)}</span></p>
          </div>
          <div class="letter-sheet-side">
            <div class="archive-stamp">已启封<small>OPENED</small></div>
            <button type="button" class="sheet-reseal" data-action="close-document" ${open ? '' : 'hidden'}>重新封存</button>
          </div>
        </header>

        <div class="letter-paper">
          <p class="letter-salutation">${doc.to ? `${esc(doc.to)}：` : '致：'}</p>
          ${doc.body ? `<div class="prose dropcap letter-prose">${formatText(doc.body)}</div>` : notRecorded('信纸仍是空白。')}
          <p class="letter-signature">${esc(from)}<span>${esc(date)}</span></p>
          <div class="letter-paper-wax" aria-hidden="true"><span>${esc(meta.seal)}</span></div>
        </div>

        ${renderDocumentMetaStrip(doc, meta)}
        ${renderDocumentRelations(doc)}
        ${renderDocumentTags(doc)}
        ${renderDocumentFooter(doc, meta)}
        ${corners()}
      </article>
    </section>`;
  }

  function renderFlatDocument(doc, meta) {
    const title = doc.title || '无题文献';
    const from = doc.from || '未记录';
    const date = doc.dateLabel || '日期未记';
    const commonTail = `${renderDocumentRelations(doc)}
      ${renderDocumentTags(doc)}
      ${renderDocumentFooter(doc, meta)}`;

    if (meta.type === '公告') {
      return `<article class="document-flat document-flat--notice edit-target">
        <div class="notice-scroll">
          <div class="document-flat-top">
            <p class="kicker">NOTICE · 公告</p>
            ${documentTypeTag(meta)}
          </div>
          <h2 class="document-title" data-page-title tabindex="-1">${esc(title)}</h2>
          <p class="document-dateline">${esc(date)}</p>
          ${renderDocumentMetaStrip(doc, meta)}
          ${renderDocumentBody(doc)}
          <p class="notice-sign">${esc(from)} <span>布</span></p>
          ${commonTail}
          <div class="notice-wax" aria-hidden="true"><span>${esc(meta.seal)}</span></div>
          ${corners()}
        </div>
      </article>`;
    }

    if (meta.type === '日记') {
      return `<article class="document-flat document-flat--diary edit-target">
        <div class="diary-page">
          <div class="document-flat-top">
            <p class="kicker">DIARY · 私人日记</p>
            ${documentTypeTag(meta)}
          </div>
          <p class="diary-dateline">${esc(date)}</p>
          <h2 class="document-title" data-page-title tabindex="-1">${esc(title)}</h2>
          ${renderDocumentMetaStrip(doc, meta)}
          ${renderDocumentBody(doc)}
          <p class="diary-sign">${esc(from)}</p>
          ${commonTail}
          <div class="diary-wax" aria-hidden="true"><span>${esc(meta.seal)}</span></div>
          ${corners()}
        </div>
      </article>`;
    }

    const subject = documentSubjectInfo(doc);
    return `<article class="document-flat document-flat--wanted edit-target">
      <div class="wanted-poster">
        <div class="wanted-heading">
          <span class="wanted-word">WANTED</span>
          <span class="wanted-cn">通缉令</span>
        </div>
        ${documentPortrait(doc, false)}
        <h2 class="document-title wanted-title" data-page-title tabindex="-1">${esc(title)}</h2>
        <p class="wanted-subject">${esc(subject.name)}${subject.title !== '身份未记' ? ` · ${esc(subject.title)}` : ''}</p>
        ${renderDocumentMetaStrip(doc, meta)}
        ${renderDocumentBody(doc)}
        <div class="wanted-footer">
          <span>${esc(from)}</span>
          <span>${esc(date)}</span>
          <div class="wanted-wax" aria-hidden="true"><span>${esc(meta.seal)}</span></div>
        </div>
        ${commonTail}
        ${corners()}
      </div>
    </article>`;
  }

  function renderNewspaperImage(image, index) {
    const align = ['full', 'left', 'right'].includes(image.align) ? image.align : 'full';
    const caption = image.caption || '版面图暂缺';
    if (!image.src) {
      return `<div class="news-image news-image--${align} news-image--placeholder" role="img" aria-label="${esc(caption)}">
        <span class="news-placeholder-mark" aria-hidden="true">▧</span>
        <b>版面图暂缺</b>
        <small>${esc(caption)}</small>
      </div>`;
    }
    return `<figure class="news-image news-image--${align}">
      <img src="${esc(image.src)}" alt="${esc(caption || `版面图 ${index + 1}`)}" loading="lazy">
      ${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}
    </figure>`;
  }

  function renderNewsBlock(block, index) {
    const images = asArray(block.images).length ? block.images : [];
    const imageMarkup = images.length
      ? images.map(renderNewspaperImage).join('')
      : (block.blockType === 'image' ? renderNewspaperImage({ src: '', caption: '待补充版面图', align: 'full' }, index) : '');
    if (block.blockType === 'divider') return '<div class="news-divider" aria-hidden="true">✦</div>';
    if (block.blockType === 'quote') {
      return `<blockquote class="news-quote">${block.title ? `<h4>${esc(block.title)}</h4>` : ''}${block.body ? `<div class="prose">${formatText(block.body)}</div>` : ''}</blockquote>`;
    }
    if (block.blockType === 'notice') {
      return `<aside class="news-notice">${block.title ? `<h4>${esc(block.title)}</h4>` : ''}${block.subtitle ? `<p class="news-block-sub">${esc(block.subtitle)}</p>` : ''}${block.body ? `<div class="prose">${formatText(block.body)}</div>` : ''}${imageMarkup}</aside>`;
    }
    if (block.blockType === 'ad') {
      return `<aside class="news-ad">${block.title ? `<h4>${esc(block.title)}</h4>` : ''}${block.subtitle ? `<p class="news-block-sub">${esc(block.subtitle)}</p>` : ''}${block.body ? `<div class="prose">${formatText(block.body)}</div>` : ''}${imageMarkup}</aside>`;
    }
    if (block.blockType === 'headline') {
      return `<div class="news-block news-block--headline">${block.title ? `<h3 class="news-block-headline">${esc(block.title)}</h3>` : ''}${block.subtitle ? `<p class="news-block-sub">${esc(block.subtitle)}</p>` : ''}${imageMarkup}</div>`;
    }
    if (block.blockType === 'image') {
      return `<div class="news-block news-block--image">${block.title ? `<h4>${esc(block.title)}</h4>` : ''}${imageMarkup}</div>`;
    }
    return `<div class="news-block news-block--article">${block.title ? `<h4>${esc(block.title)}</h4>` : ''}${block.subtitle ? `<p class="news-block-sub">${esc(block.subtitle)}</p>` : ''}${block.body ? `<div class="prose news-prose">${formatText(block.body)}</div>` : notRecorded('正文段落未载。')}${imageMarkup}</div>`;
  }

  function renderNewspaperSection(section) {
    const blocks = asArray(section.blocks);
    const asideBlocks = section.layout === 'sidebar' ? blocks.filter((block) => block.blockType === 'notice' || block.blockType === 'ad') : [];
    const mainBlocks = section.layout === 'sidebar' ? blocks.filter((block) => block.blockType !== 'notice' && block.blockType !== 'ad') : blocks;
    return `<section class="np-section np-layout-${section.layout}">
      <div class="np-section-head"><h3>${esc(section.sectionName || '未命名板块')}</h3><span>${esc(section.layout)}</span></div>
      <div class="np-section-body">
        <div class="np-main ${section.layout === 'two-column' ? 'np-columns' : ''}">${mainBlocks.map((block, index) => safeSection(`报纸内容块 ${index + 1}`, () => renderNewsBlock(block, index))).join('') || notRecorded('此板块尚无内容。')}</div>
        ${asideBlocks.length ? `<aside class="np-sidebar">${asideBlocks.map((block, index) => safeSection(`报纸侧栏 ${index + 1}`, () => renderNewsBlock(block, index))).join('')}</aside>` : ''}
      </div>
    </section>`;
  }

  function renderNewspaperDocument(doc) {
    const date = formatUST(doc) || doc.dateLabel || 'UST 年代不详';
    let sections = asArray(doc.sections);
    if (!sections.length) {
      const fallbackImages = asArray(doc.images);
      sections = [{
        sectionName: '旧版版面',
        layout: 'full',
        order: 1,
        blocks: [
          ...(doc.headline ? [{ blockType: 'headline', title: doc.headline, subtitle: doc.subheadline, body: '', images: [], order: 1 }] : []),
          ...asArray(doc.bodySections).map((section, index) => ({ blockType: 'article', title: section.heading, subtitle: '', body: section.content, images: [], order: index + 2 })),
          ...(fallbackImages.length ? [{ blockType: 'image', title: '', subtitle: '', body: '', images: fallbackImages, order: 999 }] : [])
        ]
      }];
    }
    return `<article class="newspaper-sheet edit-target">
      <header class="newspaper-masthead">
        <p class="newspaper-latin">STAR RING · EVENING POST</p>
        <h2 class="newspaper-name" data-page-title tabindex="-1">${esc(doc.newspaperName || '星环晚报')}</h2>
        <div class="newspaper-issue-line">
          <span>${esc(doc.issueLabel || `${date} 期`)}</span>
          <span>${esc(date)}</span>
          <span>${esc(doc.edition || '第 1 版')}</span>
        </div>
        ${doc.mastheadNote ? `<p class="newspaper-masthead-note">${esc(doc.mastheadNote)}</p>` : ''}
      </header>
      <div class="newspaper-double-rule" aria-hidden="true"></div>
      <div class="newspaper-sections">${sections.map(renderNewspaperSection).join('')}</div>
      <footer class="newspaper-foot">
        <span>${esc(doc.newspaperName || '星环晚报')}</span>
        <span>${locationPathText(doc.locationId, '', '', true)}</span>
        <span>${esc(doc.issueLabel || date)}</span>
        <span>文献 ID · ${esc(doc.id)}</span>
      </footer>
      ${renderDocumentRelations(doc)}
      ${renderDocumentTags(doc)}
      ${corners()}
    </article>`;
  }

  function renderSpecialDocument(doc) {
    const date = doc.dateLabel || formatUST(doc) || '年代不详';
    return `<article class="special-sheet edit-target">
      <span class="special-corner-stamp">未归类 · 来源存疑</span>
      <header class="special-head">
        <p class="kicker">SPECIAL ARCHIVE · 特殊档案</p>
        <h2 class="special-title" data-page-title tabindex="-1">${esc(doc.title || '无题特殊档案')}</h2>
        <p class="special-date">${esc(date)}${doc.classified ? ' · <b class="special-classified">绝密字段</b>' : ''}</p>
        <p class="document-location-line">地点 · ${locationPathLinks(doc.locationId, '', '', doc.locationNote || '')}</p>
        ${doc.summary ? `<p class="special-summary">${esc(doc.summary)}</p>` : ''}
      </header>
      <div class="special-paper">
        ${doc.body ? `<div class="prose special-prose">${formatText(doc.body)}</div>` : notRecorded('档案未载。')}
        ${doc.images.length ? `<div class="special-images">${doc.images.map((image, index) => image.src ? `<figure class="special-image"><img src="${esc(image.src)}" alt="${esc(image.caption || `特殊档案图 ${index + 1}`)}" loading="lazy">${image.caption ? `<figcaption>${esc(image.caption)}</figcaption>` : ''}</figure>` : `<div class="special-image special-image--empty">版面图暂缺 · ${esc(image.caption || '待补')}</div>`).join('')}</div>` : ''}
      </div>
      ${doc.uncertaintyNote ? `<aside class="special-margin-note"><span>页边批注</span>${esc(doc.uncertaintyNote)}</aside>` : ''}
      ${renderDocumentRelations(doc)}
      ${renderDocumentTags(doc)}
      ${renderDocumentFooter(doc, docTypeMeta(doc.type))}
      ${corners()}
    </article>`;
  }

  function renderDocumentDetail(route) {
    const found = findEntity(route.id);
    if (!found || found.type !== 'documents') return renderNotFound();
    const doc = found.item;
    const meta = docTypeMeta(doc.type);
    const isLetter = meta.type === '信件';
    const open = isLetter && state.openDocuments.has(doc.id);
    let content;
    if (meta.type === '报纸') content = renderNewspaperDocument(doc);
    else if (meta.type === '特殊档案') content = renderSpecialDocument(doc);
    else content = isLetter ? renderLetterDocument(doc, meta, open) : renderFlatDocument(doc, meta);

    return page(`
      ${breadcrumb([{ label: '文献与手记', href: '#/documents' }, { label: documentTitle(doc) }])}
      <div class="document-detail-toolbar">${editActions('documents', doc.id, documentTitle(doc))}</div>
      <p class="document-code-line"><span>档案编码</span><code>${esc(doc.code)}</code></p>
      ${content}
      <div class="detail-actions">
        <a class="btn btn-ghost" href="#/documents"><span aria-hidden="true">←</span> 返回文献与手记</a>
      </div>
    `, 'page--detail page--document');
  }

  /* ------------------------------------------------------------------ */
  /* 关系总览                                                            */
  /* ------------------------------------------------------------------ */

  function missionStatus(mission) {
    if (!mission) return { key: 'ongoing', label: '进行中' };
    if (mission.classified) return { key: 'sealed', label: '封存' };
    if (asString(mission.result).trim()) return { key: 'done', label: '已完成' };
    return { key: 'ongoing', label: '进行中' };
  }

  function missionYear(mission) {
    return Number(mission && mission.ustYear) || 0;
  }

  function missionLocationLabel(mission, long) {
    if (!mission) return '地点未载';
    return locationPathText(mission.locationId, mission.planetId, mission.galaxyId, long);
  }

  function missionLocationLinks(mission) {
    return locationPathLinks(mission.locationId, mission.planetId, mission.galaxyId, mission.locationNote || '');
  }

  function missionExecutorLinks(mission) {
    const executors = Array.from(new Set(asArray(mission.executorIds))).map((id) => state.world.characters.find((character) => character.id === id)).filter(Boolean);
    return executors.length
      ? executors.map((character) => `<a class="relationship-person" href="${entityRoute('characters', character.id)}">${esc(character.name)}</a>`).join('')
      : '<span class="not-recorded-inline">执行者未载</span>';
  }

  function missionExecutorNames(mission) {
    const names = Array.from(new Set(asArray(mission.executorIds))).map((id) => state.world.characters.find((character) => character.id === id)).filter(Boolean).map((character) => character.name);
    return names.length ? names.map(esc).join(' · ') : '执行者未载';
  }

  function missionsForCharacter(characterId) {
    return state.world.missions.filter((mission) => mission.executorIds.includes(characterId));
  }

  function missionsForEvent(eventId) {
    return state.world.missions.filter((mission) => mission.relatedEvents.includes(eventId));
  }

  function missionMatchesFilters(mission, filters) {
    if (filters.executorId && !mission.executorIds.includes(filters.executorId)) return false;
    if (filters.galaxyId) {
      const planet = state.world.planets.find((item) => item.id === mission.planetId);
      const galaxyId = mission.galaxyId || (planet && planet.galaxyId);
      if (galaxyId !== filters.galaxyId) return false;
    }
    if (filters.status && missionStatus(mission).key !== filters.status) return false;
    const year = missionYear(mission);
    if (filters.from && (!year || year < Number(filters.from))) return false;
    if (filters.to && (!year || year > Number(filters.to))) return false;
    const keyword = asString(filters.keyword).trim().toLowerCase();
    if (!keyword) return true;
    if (mission.classified) return false;
    return [
      mission.taskName,
      mission.content,
      mission.process,
      mission.result,
      mission.reward,
      mission.locationNote,
      mission.classifiedHint,
      ...mission.tags
    ].join(' ').toLowerCase().includes(keyword);
  }

  function renderMissionCard(mission) {
    const status = missionStatus(mission);
    if (mission.classified) {
      return `<article class="mission-card mission-card--sealed edit-target" data-mission-card="${esc(mission.id)}">
        <button type="button" class="mission-sealed-link" data-action="try-mission" data-mission-id="${esc(mission.id)}" aria-label="尝试调阅封存任务">
          <span class="mission-sealed-id">MISSION ID · ${esc(mission.id)}</span>
          <span class="mission-sealed-stamp">封存</span>
          <span class="mission-sealed-bars" aria-hidden="true">■■■■ ■■■■ ■■■■</span>
          <small>权限不足 · 本任务档案封存中</small>
        </button>
        ${editActions('missions', mission.id, mission.classifiedHint)}
        ${corners()}
      </article>`;
    }
    return `<article class="mission-card edit-target" data-mission-card="${esc(mission.id)}">
      <a class="mission-card-link" href="${entityRoute('missions', mission.id)}">
        <div class="mission-card-head">
          <div>
            <p class="kicker">MISSION · 任务执行</p>
            <h3>${esc(mission.taskName || '未命名任务')}</h3>
          </div>
          <span class="mission-status mission-status--${status.key}">${esc(status.label)}</span>
        </div>
        <div class="mission-card-meta">
          <span>${esc(formatUST(mission))}</span>
          <span>${esc(missionLocationLabel(mission, false))}</span>
        </div>
        <p class="mission-card-excerpt">${esc(truncate(mission.content || '任务内容未载。', 150))}</p>
        <div class="tag-row tag-row--small">${tagList(mission.tags.slice(0, 4))}</div>
      </a>
      <div class="mission-card-executors"><span>执行者</span>${missionExecutorLinks(mission)}</div>
      ${editActions('missions', mission.id, mission.taskName)}
      ${corners()}
    </article>`;
  }
  function renderMissionRefList(missions, emptyText) {
    if (!missions.length) return notRecorded(emptyText || '尚无关联任务。');
    return `<div class="mission-ref-list">${missions.map((mission) => {
      if (mission.classified) {
        return `<button type="button" class="mission-ref mission-ref--sealed" data-action="try-mission" data-mission-id="${esc(mission.id)}"><span>${esc(mission.id)}</span><b>封存</b></button>`;
      }
      const status = missionStatus(mission);
      return `<a class="mission-ref" href="${entityRoute('missions', mission.id)}"><span>${esc(mission.taskName)}</span><b class="mission-status mission-status--${status.key}">${esc(status.label)}</b></a>`;
    }).join('')}</div>`;
  }

  function renderMissionsPage() {
    const missions = state.world.missions;
    const filters = state.missionFilters;
    const executors = state.world.characters;
    const filtered = missions.filter((mission) => missionMatchesFilters(mission, filters)).sort((a, b) => {
      const valueA = missionYear(a) * 10000 + (Number(a.ustMonth) || 0) * 100 + (Number(a.ustDay) || 0);
      const valueB = missionYear(b) * 10000 + (Number(b.ustMonth) || 0) * 100 + (Number(b.ustDay) || 0);
      if (valueA !== valueB) return valueB - valueA;
      return asString(a.taskName).localeCompare(asString(b.taskName), 'zh-Hans-CN');
    });
    return page(`
      ${pageHeader({
        index: 'VIII',
        kicker: 'MISSIONES · 任务执行',
        title: '任务执行',
        lede: '面试官仍在时空管理局任职时，由其操控马甲或放任马甲执行的任务记录。任务完成后，执行者未必知道自己执行的是什么。',
        actions: addButton('missions', '新增任务')
      })}
      <form class="mission-filter-form" data-mission-filter-form>
        <label class="doc-filter-field"><span>执行者</span><select name="executorId"><option value="">全部执行者</option>${executors.map((character) => `<option value="${esc(character.id)}" ${filters.executorId === character.id ? 'selected' : ''}>${esc(character.name)} · NO. ${esc(character.archiveNo)}</option>`).join('')}</select></label>
        <label class="doc-filter-field"><span>星系</span><select name="galaxyId"><option value="">全部星系</option>${state.world.galaxies.map((galaxy) => `<option value="${esc(galaxy.id)}" ${filters.galaxyId === galaxy.id ? 'selected' : ''}>${esc(galaxy.alias || galaxy.name)} · ${esc(galaxy.code)}</option>`).join('')}</select></label>
        <label class="doc-filter-field"><span>状态</span><select name="status"><option value="">全部状态</option><option value="done" ${filters.status === 'done' ? 'selected' : ''}>已完成</option><option value="ongoing" ${filters.status === 'ongoing' ? 'selected' : ''}>进行中</option><option value="sealed" ${filters.status === 'sealed' ? 'selected' : ''}>封存</option></select></label>
        <label class="doc-filter-field doc-filter-field--year"><span>起始年</span><input type="number" name="from" min="1" max="9999" value="${esc(filters.from)}" placeholder="UST 年"></label>
        <label class="doc-filter-field doc-filter-field--year"><span>结束年</span><input type="number" name="to" min="1" max="9999" value="${esc(filters.to)}" placeholder="UST 年"></label>
        <label class="doc-filter-field doc-filter-field--keyword"><span>关键词</span><input type="search" name="keyword" value="${esc(filters.keyword)}" placeholder="任务名、正文、标签……"></label>
        <button type="submit" class="btn btn-primary">筛选</button>
        <button type="button" class="btn btn-ghost" data-mission-clear>清除</button>
      </form>
      <div class="mission-results-head">
        <p><b>${filtered.length}</b> 项任务 · 绝密封存任务只显示编号与状态</p>
        <span class="stamp-chip">任务 ${missions.length}</span>
      </div>
      ${filtered.length ? `<div class="mission-list">${filtered.map((mission, index) => safeSection(`任务 ${mission && mission.id ? mission.id : index}`, () => renderMissionCard(mission))).join('')}</div>` : emptyState('没有匹配的任务', '换一个执行者、星系、状态或年份范围，或清除筛选。', '<button type="button" class="btn btn-ghost" data-mission-clear>清除筛选</button>')}
    `, 'page--missions');
  }

  function renderMissionDetail(route) {
    const mission = state.world.missions.find((item) => item.id === route.id);
    if (!mission) return renderNotFound();
    const status = missionStatus(mission);
    const crumbs = breadcrumb([{ label: '任务执行', href: '#/missions' }, { label: mission.classified ? mission.id : mission.taskName }]);
    if (mission.classified) {
      return page(`
        ${crumbs}
        <div class="document-detail-toolbar">${editActions('missions', mission.id, mission.classifiedHint)}</div>
        <article class="mission-sealed-detail">
          <span class="mission-sealed-id">MISSION ID · ${esc(mission.id)}</span>
          <span class="mission-sealed-stamp">封存</span>
          <div class="mission-sealed-bars" aria-hidden="true">■■■■ ■■■■ ■■■■ ■■■■</div>
          <p>${esc(mission.classifiedHint || '权限不足 · 本任务档案封存中')}</p>
          <button type="button" class="btn btn-seal" data-action="try-mission" data-mission-id="${esc(mission.id)}"><span class="seal-btn-mark" aria-hidden="true">封</span><span>尝试调阅</span></button>
          ${corners()}
        </article>
        <div class="detail-actions"><a class="btn btn-ghost" href="#/missions"><span aria-hidden="true">←</span> 返回任务执行</a></div>
      `, 'page--detail page--mission');
    }
    return page(`
      ${crumbs}
      <div class="document-detail-toolbar">${editActions('missions', mission.id, mission.taskName)}</div>
      <article class="mission-sheet">
        <header class="mission-sheet-head">
          <div>
            <p class="kicker">MISSION DOSSIER · 任务档案</p>
            <h2 class="mission-title" data-page-title tabindex="-1">${esc(mission.taskName)}</h2>
            <p class="mission-subline">${esc(formatUST(mission))} <span class="dot">·</span> ${esc(missionLocationLabel(mission, true))}</p>
          </div>
          <span class="mission-status mission-status--${status.key}">${esc(status.label)}</span>
        </header>
        <div class="mission-meta-grid">
          <div><span>任务地点</span><b>${missionLocationLinks(mission)}</b></div>
          <div><span>任务执行者</span><b>${missionExecutorLinks(mission)}</b></div>
          <div><span>任务日期</span><b>${esc(formatUST(mission))}</b></div>
          <div><span>任务编号</span><b><code>${esc(mission.id)}</code></b></div>
        </div>
        <section class="detail-section"><h3 class="detail-heading">任务内容</h3>${mission.content ? `<div class="prose">${formatText(mission.content)}</div>` : notRecorded('档案未载。')}</section>
        <section class="detail-section"><h3 class="detail-heading">任务过程</h3>${mission.process ? `<div class="prose">${formatText(mission.process)}</div>` : notRecorded('档案未载。')}</section>
        <section class="detail-section"><h3 class="detail-heading">任务结果</h3>${mission.result ? `<div class="prose">${formatText(mission.result)}</div>` : notRecorded('档案未载。')}</section>
        <section class="detail-section"><h3 class="detail-heading">任务奖励</h3>${mission.reward ? `<div class="prose">${formatText(mission.reward)}</div>` : notRecorded('档案未载。')}</section>
        <section class="detail-section"><h3 class="detail-heading">关联事件</h3>${mission.relatedEvents.length ? `<div class="ref-list">${mission.relatedEvents.map((id) => refChip('events', id)).join('')}</div>` : notRecorded('此任务尚未关联事件。')}</section>
        <section class="detail-section"><h3 class="detail-heading">任务标签</h3><div class="tag-row">${tagList(mission.tags)}</div></section>
        ${corners()}
      </article>
      <div class="detail-actions"><a class="btn btn-ghost" href="#/missions"><span aria-hidden="true">←</span> 返回任务执行</a></div>
    `, 'page--detail page--mission');
  }

  function relationUsageCount(typeId) {
    return state.world.characters.reduce((sum, character) => sum + character.relationships.filter((relation) => relation.typeId === typeId).length, 0);
  }

  function renderRelationTypePanel() {
    const types = relationshipTypeList();
    return `<section class="relation-type-panel" id="relationTypePanel" hidden>
      <div class="section-head"><div><p class="kicker">RELATION TYPES · 关系类型</p><h3 class="section-title">关系类型管理</h3></div><span class="stamp-chip">${types.length} 类</span></div>
      <div class="relation-type-list">
        ${types.map((type) => `<form class="relation-type-row" data-relation-type-form data-id="${esc(type.id)}">
          <label><span>名称</span><input type="text" data-relation-name value="${esc(type.name)}" required></label>
          <label><span>颜色</span><input type="color" data-relation-color value="${safeColor(type.color)}"></label>
          <label><span>线型</span><select data-relation-line><option value="solid" ${type.lineStyle === 'solid' ? 'selected' : ''}>实线 solid</option><option value="dashed" ${type.lineStyle === 'dashed' ? 'selected' : ''}>虚线 dashed</option><option value="dotted" ${type.lineStyle === 'dotted' ? 'selected' : ''}>点线 dotted</option></select></label>
          <span class="relation-type-usage">${relationUsageCount(type.id)} 条关系</span>
          <button type="submit" class="btn btn-ghost">保存</button>
          <button type="button" class="btn btn-danger-ghost" data-delete-relation-type="${esc(type.id)}">删除</button>
        </form>`).join('')}
        <form class="relation-type-row relation-type-row--new" data-relation-type-form data-new="1">
          <label><span>新类型名称</span><input type="text" data-relation-name placeholder="例如：同僚"></label>
          <label><span>颜色</span><input type="color" data-relation-color value="#7b2d26"></label>
          <label><span>线型</span><select data-relation-line><option value="solid">实线 solid</option><option value="dashed">虚线 dashed</option><option value="dotted">点线 dotted</option></select></label>
          <span class="relation-type-usage">新增</span>
          <button type="submit" class="btn btn-primary">添加类型</button>
        </form>
      </div>
    </section>`;
  }

  function renderRelationshipsPage() {
    const characters = [...state.world.characters].sort((a, b) => {
      const numberA = parseInt(a.archiveNo, 10) || 0;
      const numberB = parseInt(b.archiveNo, 10) || 0;
      if (numberA !== numberB) return numberA - numberB;
      return a.name.localeCompare(b.name, 'zh-Hans-CN');
    });
    const allEdges = allRelationshipEdges();
    const edges = state.relationFilter ? allEdges.filter((edge) => edge.typeId === state.relationFilter) : allEdges;
    const relationTypes = relationshipTypeList();
    const typeCounts = {};
    relationTypes.forEach((type) => { typeCounts[type.id] = 0; });
    allEdges.forEach((edge) => { typeCounts[edge.typeId || 'uncategorized'] = (typeCounts[edge.typeId || 'uncategorized'] || 0) + 1; });

    if (!characters.length) {
      return page(`
        ${pageHeader({
          index: 'IX',
          kicker: 'RELATIONES · 关系总览',
          title: '关系总览',
          lede: '以环形图查看人物之间的血缘、师生、宿敌与朋友关系。',
          actions: '<a class="btn btn-ghost" href="#/characters">人物档案</a>'
        })}
        <button type="button" class="btn btn-ghost" data-action="manage-relation-types">关系类型管理</button>
        ${renderRelationTypePanel()}
        ${emptyState('还没有人物关系', '先登记至少一位人物，再为人物建立关系。', addButton('characters', '新增人物'))}
      `, 'page--relationships');
    }

    const center = { x: 500, y: 320 };
    const radius = characters.length <= 1 ? 0 : characters.length === 2 ? 240 : 210;
    const startAngle = characters.length === 2 ? 0 : -Math.PI / 2;
    const positions = new Map();
    characters.forEach((character, index) => {
      const angle = startAngle + (index / characters.length) * Math.PI * 2;
      positions.set(character.id, {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius
      });
    });

    const pairGroups = new Map();
    edges.forEach((edge) => {
      const key = `${edge.a}|${edge.b}`;
      if (!pairGroups.has(key)) pairGroups.set(key, []);
      pairGroups.get(key).push(edge);
    });

    const edgeMarkup = [];
    pairGroups.forEach((group) => {
      group.forEach((edge, index) => {
        const from = positions.get(edge.a);
        const to = positions.get(edge.b);
        if (!from || !to) return;
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const length = Math.hypot(dx, dy);
        if (!length) return;
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2;
        const normalX = -dy / length;
        const normalY = dx / length;
        const offset = group.length === 1 ? 10 : (index - (group.length - 1) / 2) * 34;
        const controlX = midX + normalX * offset;
        const controlY = midY + normalY * offset;
        const meta = relationshipTypeMeta(edge.typeId);
        const dash = meta.dash ? ` stroke-dasharray="${meta.dash}"` : '';
        const source = state.index.byId.get(edge.a);
        const target = state.index.byId.get(edge.b);
        const sourceName = source ? source.item.name : edge.a;
        const targetName = target ? target.item.name : edge.b;
        const note = edge.notes.length ? edge.notes[0] : '未写备注';
        const title = `${sourceName} — ${targetName} · ${meta.type}：${note}`;
        edgeMarkup.push(`<path class="relationship-edge relationship-edge--${meta.className}" data-relationship-a="${esc(edge.a)}" data-relationship-b="${esc(edge.b)}" d="M ${from.x} ${from.y} Q ${controlX} ${controlY} ${to.x} ${to.y}" fill="none" stroke="${meta.color}" stroke-width="${meta.width}"${dash} stroke-linecap="round" vector-effect="non-scaling-stroke"><title>${esc(title)}</title></path>`);
      });
    });

    const nodeMarkup = characters.map((character) => {
      const position = positions.get(character.id);
      const accent = safeColor(character.accentColor);
      const left = (position.x / 1000) * 100;
      const top = (position.y / 640) * 100;
      return `<a class="graph-node" href="${entityRoute('characters', character.id)}" data-character-id="${esc(character.id)}" style="left:${left.toFixed(2)}%;top:${top.toFixed(2)}%;--node-accent:${accent}" aria-label="查看人物档案：${esc(character.name)}">
        <span class="graph-node-disc">
          <span class="graph-node-no">NO. ${esc(character.archiveNo)}</span>
          <span class="graph-node-name ${character.name.length > 5 ? 'graph-node-name--small' : ''}">${esc(character.name)}</span>
        </span>
      </a>`;
    }).join('');

    const maintainButtons = characters.map((character) => `<button type="button" class="btn btn-ghost" data-action="open-editor" data-entity="characters" data-id="${esc(character.id)}" data-focus-field="relationships">${ICONS.quill}<span>编辑 ${esc(character.name)} 的关系</span></button>`).join('');

    const legend = relationTypes.map((type) => {
      const meta = relationshipTypeMeta(type.id);
      return `<span class="relationship-legend-item relationship-legend-item--${meta.className} ${state.relationFilter === type.id ? 'is-active' : ''}" data-relation-filter="${esc(type.id)}">
        ${relationshipLineSample(meta, 'relationship-legend-line')}
        <b>${esc(type.name)}</b>
        <small>${typeCounts[type.id] || 0} 条</small>
      </span>`;
    }).join('');

    const indexMarkup = edges.length ? `<div class="relationship-index-grid">${edges.map((edge) => {
      const meta = relationshipTypeMeta(edge.typeId);
      return `<article class="relationship-index-item relationship-index-item--${meta.className}">
        <div class="relationship-index-head">
          ${relationshipTypeBadge(edge.typeId)}
          <span class="relationship-index-people">${relationshipPersonLink(edge.a)}<span class="relationship-link-mark" aria-hidden="true">—</span>${relationshipPersonLink(edge.b)}</span>
        </div>
        ${edge.notes.length ? `<p class="relationship-note">${esc(edge.notes[0])}</p>` : '<p class="relationship-note relationship-note--empty">未写备注。</p>'}
      </article>`;
    }).join('')}</div>` : notRecorded('还没有登记任何关系。在编辑模式下打开任意人物档案，即可添加关系。');

    return page(`
      ${pageHeader({
        index: 'IX',
        kicker: 'RELATIONES · 关系总览',
        title: '关系总览',
        lede: '血缘、师生、宿敌与朋友，在旧城的档案里织成一张并不完整的网。点击节点或姓名，可以回到对应的人物档案。',
        actions: '<a class="btn btn-ghost" href="#/characters">人物档案</a>'
      })}
      <button type="button" class="btn btn-ghost" data-action="manage-relation-types">关系类型管理</button>
      ${renderRelationTypePanel()}

      <div class="relationship-toolbar">
        <div class="relationship-legend" aria-label="关系类型图例">${legend}</div>
        <p>线型与颜色代表关系类型；点击图中人物或下方索引中的姓名可跳转。</p>
      </div>

      <div class="relationship-maintain editing-only">
        <div>
          <p class="kicker">EDIT MODE · 关系维护</p>
          <p>关系在人物档案的编辑抽屉中维护。点击下面的人物，可直接定位到关系字段。</p>
        </div>
        <div class="relationship-maintain-actions">${maintainButtons}</div>
      </div>

      <section class="relationship-graph" aria-label="人物关系环形图">
        <div class="relationship-graph-watermark" aria-hidden="true">RELATION MAP</div>
        <svg class="relationship-edges" viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          ${characters.length > 1 ? `<circle class="relationship-guide" cx="${center.x}" cy="${center.y}" r="${radius}" fill="none"></circle>` : ''}
          ${edgeMarkup.join('')}
        </svg>
        ${nodeMarkup}
      </section>
      <p class="relationship-graph-caption">环形布局 · ${characters.length} 位人物 · ${edges.length} 组关系</p>

      <section class="relationship-index" aria-labelledby="relationship-index-title">
        <div class="section-head">
          <div>
            <p class="kicker">RELATION INDEX · 关系索引</p>
            <h3 class="section-title" id="relationship-index-title">关系索引</h3>
          </div>
          <span class="stamp-chip">${edges.length} 组</span>
        </div>
        ${indexMarkup}
      </section>
    `, 'page--relationships');
  }

  const SEARCH_GROUP_ORDER = ['人物', '事件', '势力', '地点', '术语', '文献'];

  function searchTokens(query) {
    return unique(asString(query).trim().toLowerCase().split(/\s+/).filter(Boolean));
  }

  function highlightMatch(value, query) {
    const text = asString(value);
    const tokens = searchTokens(query);
    if (!text || !tokens.length) return esc(text);
    let regex;
    try {
      regex = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
    } catch (_) {
      return esc(text);
    }
    let last = 0;
    let output = '';
    text.replace(regex, (match, _group, offset) => {
      output += esc(text.slice(last, offset));
      output += `<mark class="search-hit">${esc(match)}</mark>`;
      last = offset + match.length;
      return match;
    });
    output += esc(text.slice(last));
    return output;
  }

  function searchSnippet(raw, query, max) {
    const text = asString(raw).replace(/\s+/g, ' ').trim();
    if (!text) return '';
    const limit = max || 160;
    const lower = text.toLowerCase();
    const token = searchTokens(query).find((item) => lower.includes(item));
    const index = token ? lower.indexOf(token) : -1;
    if (index < 0) return truncate(text, limit);
    const start = Math.max(0, index - 42);
    const end = Math.min(text.length, start + limit);
    return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
  }

  function searchableRecord(record) {
    return [record.title, record.subtitle, record.snippet, ...(record.tags || [])].join(' ').toLowerCase();
  }

  function searchAll(query) {
    const q = asString(query).trim().toLowerCase();
    const tokens = searchTokens(q);
    if (!tokens.length) return [];
    const records = [];

    const add = (group, title, subtitle, raw, href, tags, extra) => {
      const haystack = `${title} ${subtitle} ${raw} ${(tags || []).join(' ')}`.toLowerCase();
      if (!tokens.every((token) => haystack.includes(token))) return;
      const titleLower = String(title || '').toLowerCase();
      const tagLower = (tags || []).join(' ').toLowerCase();
      let score = 0;
      tokens.forEach((token) => {
        if (titleLower.includes(token)) score += 12;
        if (tagLower.includes(token)) score += 5;
        if (haystack.includes(token)) score += 2;
      });
      records.push({
        group,
        title: title || '未命名条目',
        subtitle: subtitle || '',
        snippet: searchSnippet(raw, query, 170),
        href,
        tags: tags || [],
        score,
        ...(extra || {})
      });
    };

    state.world.characters.forEach((character) => {
      const raw = [
        character.title,
        character.profile,
        character.story.join(' '),
        character.appearance,
        character.past,
        character.hobbies.join(' '),
        character.personalityTags.join(' '),
        character.skills.map((skill) => `${skill.name} ${skill.description}`).join(' '),
        character.ifIdentities.map((identity) => `${identity.route} ${identity.identity} ${identity.description}`).join(' ')
      ].join(' ');
      add('人物', character.name, `NO. ${character.archiveNo || '—'} · ${character.title || '职业未记'}`, raw, entityRoute('characters', character.id), character.tags);
    });

    state.world.events.forEach((event) => {
      const raw = `${event.summary} ${event.detail} ${event.dateNote || ''}`;
      add('事件', event.title, `${formatUST(event)} · ${eventLocationText(event, false)}`, raw, entityRoute('events', event.id), event.tags);
    });

    state.world.factions.forEach((faction) => {
      const raw = `${faction.motto} ${faction.description}`;
      add('势力', faction.name, faction.motto || '未写誓词', raw, entityRoute('factions', faction.id), faction.tags);
    });

    state.world.galaxies.forEach((galaxy) => {
      add('地点', galaxy.name || galaxy.alias, `${galaxy.alias || '无代称'} · ${galaxy.code || '未编号'}`, galaxy.description, entityRoute('galaxies', galaxy.id), galaxy.tags);
    });

    state.world.planets.forEach((planet) => {
      add('地点', planet.name, `${planet.code || '未编号'} · ${planet.type || '类型未记'}`, planet.description, entityRoute('planets', planet.id), planet.tags);
    });

    state.world.locations.forEach((location) => {
      const planet = planetById(location.planetId);
      add('地点', location.name, `${location.code || '未编码'} · ${planet ? planet.name : '未归属星球'}`, location.description, entityRoute('locations', location.id), location.tags);
    });

    state.world.terms.forEach((term) => {
      add('术语', term.term, term.category || '未分类', term.definition, `#/terms?term=${encodeURIComponent(term.id)}`, [], { termId: term.id });
    });

    state.world.documents.forEach((doc) => {
      const meta = docTypeMeta(doc.type);
      const rawParts = [doc.code, doc.newspaperName, doc.headline, doc.subheadline, doc.body, doc.uncertaintyNote];
      doc.bodySections.forEach((section) => rawParts.push(`${section.heading} ${section.content}`));
      doc.sections.forEach((section) => {
        rawParts.push(section.sectionName);
        section.blocks.forEach((block) => rawParts.push(`${block.title} ${block.subtitle} ${block.body}`));
      });
      if (doc.classified) {
        rawParts.length = 0;
        rawParts.push('绝密字段');
      }
      const raw = `${rawParts.join(' ')} ${doc.from} ${doc.to}`;
      add('文献', documentTitle(doc), `${doc.code} · ${meta.type} · ${doc.dateLabel || formatUST(doc)}`, raw, entityRoute('documents', doc.id), doc.tags, { classified: doc.classified, code: doc.code });
    });

    return records.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.title.localeCompare(b.title, 'zh-Hans-CN');
    });
  }

  function renderSearchResult(record, query) {
    return `<a class="search-result" href="${record.href}">
      <div class="search-result-head">
        <span class="search-result-type">${esc(record.group)}</span>
        <h4>${highlightMatch(record.title, query)}</h4>
      </div>
      ${record.subtitle ? `<p class="search-result-meta">${esc(record.subtitle)}</p>` : ''}
      ${record.snippet ? `<p class="search-result-snippet">${highlightMatch(record.snippet, query)}</p>` : ''}
      <div class="search-result-tags">${tagList(record.tags.slice(0, 4))}</div>
    </a>`;
  }

  function renderSearchPage(route) {
    const query = asString(route.query).trim();
    const results = searchAll(query);
    const groups = new Map();
    results.forEach((record) => {
      if (!groups.has(record.group)) groups.set(record.group, []);
      groups.get(record.group).push(record);
    });
    const groupMarkup = SEARCH_GROUP_ORDER.filter((group) => groups.has(group)).map((group) => `<section class="search-group">
      <div class="search-group-head">
        <h3>${esc(group)}</h3>
        <span>${groups.get(group).length} 条</span>
      </div>
      <div class="search-result-list">${groups.get(group).map((record) => renderSearchResult(record, query)).join('')}</div>
    </section>`).join('');
    return page(`
      ${pageHeader({
        index: '✧',
        kicker: 'QUAERO · 全局检索',
        title: '全局搜索',
        lede: '在人物、事件、势力、地点、术语与文献中检索。结果按档案类别陈列，匹配词以烫金标记。',
        actions: '<a class="btn btn-ghost" href="#/tags">标签聚合</a>'
      })}
      <div class="search-query-line">
        <span>检索词</span>
        <b>${query ? highlightMatch(query, query) : '尚未输入'}</b>
        ${query ? `<span class="search-result-count">${results.length} 条结果</span>` : ''}
      </div>
      ${query ? (results.length ? groupMarkup : emptyState('没有找到匹配档案', '换一个关键词，或从标签聚合页进入。', '<a class="btn btn-ghost" href="#/tags">浏览标签</a>')) : `<section class="search-empty-prompt"><p class="kicker">SEARCH THE ARCHIVE</p><p>在顶部搜索框输入关键词，例如人物名、事件、地点、术语或文献标题。</p>${renderTagCloud()}</section>`}
    `, 'page--search');
  }

  function collectTagIndex() {
    const map = new Map();
    const add = (tag, entry) => {
      const key = asString(tag).trim();
      if (!key) return;
      if (!map.has(key)) map.set(key, new Map());
      map.get(key).set(entry.href, entry);
    };

    state.world.characters.forEach((character) => {
      character.tags.forEach((tag) => add(tag, {
        group: '人物', title: character.name, subtitle: `NO. ${character.archiveNo || '—'} · ${character.title || '职业未记'}`, snippet: searchSnippet(character.profile, tag, 110), href: entityRoute('characters', character.id)
      }));
    });
    state.world.events.forEach((event) => {
      event.tags.forEach((tag) => add(tag, {
        group: '事件', title: event.title, subtitle: formatUST(event), snippet: searchSnippet(event.summary || event.detail, tag, 110), href: entityRoute('events', event.id)
      }));
    });
    state.world.factions.forEach((faction) => {
      faction.tags.forEach((tag) => add(tag, {
        group: '势力', title: faction.name, subtitle: faction.motto || '未写誓词', snippet: searchSnippet(faction.description, tag, 110), href: entityRoute('factions', faction.id)
      }));
    });
    state.world.galaxies.forEach((galaxy) => {
      galaxy.tags.forEach((tag) => add(tag, {
        group: '地点', title: galaxy.name || galaxy.alias, subtitle: `${galaxy.alias || '无代称'} · ${galaxy.code || '未编号'}`, snippet: searchSnippet(galaxy.description, tag, 110), href: entityRoute('galaxies', galaxy.id)
      }));
    });
    state.world.planets.forEach((planet) => {
      planet.tags.forEach((tag) => add(tag, {
        group: '地点', title: planet.name, subtitle: `${planet.code || '未编号'} · ${planet.type || '类型未记'}`, snippet: searchSnippet(planet.description, tag, 110), href: entityRoute('planets', planet.id)
      }));
    });
    state.world.locations.forEach((location) => {
      const planet = planetById(location.planetId);
      location.tags.forEach((tag) => add(tag, {
        group: '地点', title: location.name, subtitle: `${location.code || '未编码'} · ${planet ? planet.name : '未归属星球'}`, snippet: searchSnippet(location.description, tag, 110), href: entityRoute('locations', location.id)
      }));
    });
    state.world.documents.forEach((doc) => {
      const meta = docTypeMeta(doc.type);
      doc.tags.forEach((tag) => add(tag, {
        group: '文献', title: documentTitle(doc), subtitle: `${meta.type} · ${doc.dateLabel || formatUST(doc)}`, snippet: doc.classified ? '绝密字段' : searchSnippet(documentSummary(doc), tag, 110), href: entityRoute('documents', doc.id), classified: doc.classified
      }));
    });
    state.world.missions.forEach((mission) => {
      if (mission.classified) {
        add('封存', {
          group: '任务', title: mission.id, subtitle: '封存', snippet: '权限不足 · 本任务档案封存中', href: entityRoute('missions', mission.id), sealed: true
        });
        return;
      }
      mission.tags.forEach((tag) => add(tag, {
        group: '任务', title: mission.taskName, subtitle: formatUST(mission), snippet: searchSnippet(mission.content, tag, 110), href: entityRoute('missions', mission.id)
      }));
    });
    return map;
  }

  function renderTagCloud() {
    const index = collectTagIndex();
    const tags = Array.from(index.entries()).map(([tag, entries]) => ({ tag, count: entries.size })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-Hans-CN'));
    if (!tags.length) return notRecorded('尚未建立任何标签。');
    return `<div class="tag-cloud">${tags.map(({ tag, count }) => `<span class="tag-cloud-item" data-tag="${esc(tag)}" role="link" tabindex="0"><b>${esc(tag)}</b><small>${count}</small></span>`).join('')}</div>`;
  }

  function renderTagPage(route) {
    const tag = asString(route.tag).trim();
    const index = collectTagIndex();
    if (!tag) {
      return page(`
        ${pageHeader({
          index: '❧',
          kicker: 'SIGNA · 标签聚合',
          title: '标签聚合',
          lede: '点击任意标签，查看全站使用该标签的人物、事件、势力、地点、文献与任务。',
          actions: '<a class="btn btn-ghost" href="#/search?q=">全局搜索</a>'
        })}
        <section class="tag-index-panel">
          <div class="section-head"><div><p class="kicker">ALL SIGNS · 全部标签</p><h3 class="section-title">档案标签索引</h3></div><span class="stamp-chip">${index.size} 个标签</span></div>
          ${renderTagCloud()}
        </section>
      `, 'page--tags');
    }
    const entries = index.get(tag) ? Array.from(index.get(tag).values()) : [];
    const groups = new Map();
    entries.forEach((entry) => {
      if (!groups.has(entry.group)) groups.set(entry.group, []);
      groups.get(entry.group).push(entry);
    });
    const groupMarkup = ['人物', '事件', '势力', '地点', '文献', '任务'].filter((group) => groups.has(group)).map((group) => `<section class="search-group">
      <div class="search-group-head"><h3>${esc(group)}</h3><span>${groups.get(group).length} 条</span></div>
      <div class="search-result-list">${groups.get(group).map((entry) => `<a class="search-result tag-result ${entry.sealed ? 'tag-result--sealed' : ''}" href="${entry.href}">
        <div class="search-result-head"><span class="search-result-type">${esc(group)}</span><h4>${esc(entry.title)}</h4></div>
        ${entry.subtitle ? `<p class="search-result-meta">${esc(entry.subtitle)}</p>` : ''}
        ${entry.snippet ? `<p class="search-result-snippet">${esc(entry.snippet)}</p>` : ''}
      </a>`).join('')}</div>
    </section>`).join('');
    return page(`
      ${pageHeader({
        index: '❧',
        kicker: 'SIGNA · 标签聚合',
        title: `标签 · ${tag}`,
        lede: '使用同一标签的全部档案。点击条目进入对应详情。',
        actions: '<a class="btn btn-ghost" href="#/tags">全部标签</a>'
      })}
      <div class="tag-page-head"><span class="tag-cloud-item tag-cloud-item--active"><b>${esc(tag)}</b><small>${entries.length}</small></span></div>
      ${entries.length ? groupMarkup : emptyState('这个标签还没有关联档案', '返回全部标签，或从其他档案中继续添加标签。', '<a class="btn btn-ghost" href="#/tags">返回全部标签</a>')}
    `, 'page--tags');
  }



  function renderNotFound() {
    return page(`
      <section class="not-found">
        <div class="not-found-seal" aria-hidden="true">佚</div>
        <p class="kicker">404 · ARCHIVE MISSING</p>
        <h2 class="not-found-title" data-page-title tabindex="-1">此页未入档</h2>
        <p class="not-found-copy">你要找的档案可能已经佚失、被火漆封存，或者从未存在。编号 002 至 004 的空位提醒我们：档案并不等于世界。</p>
        <div class="not-found-actions">
          <a class="btn btn-primary" href="#/home">返回卷首</a>
          <a class="btn btn-ghost" href="#/characters">翻阅人物档案</a>
          <a class="btn btn-ghost" href="#/data">数据管理</a>
        </div>
        <div class="not-found-note">“未被记录者，仍在别处活着。”</div>
      </section>
    `, 'page--notfound');
  }

  /* ------------------------------------------------------------------ */
  /* 路由                                                                */
  /* ------------------------------------------------------------------ */

  function parseRoute() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#/')) return { name: 'home' };
    const raw = hash.slice(2);
    const queryIndex = raw.indexOf('?');
    const pathPart = queryIndex >= 0 ? raw.slice(0, queryIndex) : raw;
    const queryPart = queryIndex >= 0 ? raw.slice(queryIndex + 1) : '';
    const params = new URLSearchParams(queryPart);
    const parts = pathPart.split('/').filter(Boolean).map((part) => {
      try { return decodeURIComponent(part); } catch (_) { return part; }
    });
    if (!parts.length) return { name: 'home' };
    const head = parts[0];
    const id = parts[1] || '';
    switch (head) {
      case 'home': return { name: 'home' };
      case 'characters': return { name: 'characters' };
      case 'character': return id ? { name: 'character', id } : { name: 'characters' };
      case 'relationships': return { name: 'relationships' };
      case 'timeline':
      case 'events': return { name: 'timeline' };
      case 'event': return id ? { name: 'event', id } : { name: 'timeline' };
      case 'factions': return { name: 'factions' };
      case 'faction': return id ? { name: 'faction', id } : { name: 'factions' };
      case 'galaxies': return { name: 'galaxies' };
      case 'galaxy': return id ? { name: 'galaxy', id } : { name: 'galaxies' };
      case 'planet': return id ? { name: 'planet', id } : { name: 'galaxies' };
      case 'location': return id ? { name: 'location', id } : { name: 'galaxies' };
      case 'locations': return { name: 'galaxies' };
      case 'terms': return { name: 'terms', term: params.get('term') || '' };
      case 'documents': return { name: 'documents' };
      case 'document': return id ? { name: 'document', id } : { name: 'documents' };
      case 'missions': return { name: 'missions' };
      case 'mission': return id ? { name: 'mission', id } : { name: 'missions' };
      case 'search': return { name: 'search', query: params.get('q') || '' };
      case 'tags': return { name: 'tags', tag: params.get('tag') || '' };
      case 'data': return { name: 'data' };
      default: return { name: 'notfound' };
    }
  }

  function routeSection(route) {
    const map = {
      home: 'home',
      characters: 'characters',
      character: 'characters',
      relationships: 'relationships',
      timeline: 'timeline',
      event: 'timeline',
      factions: 'factions',
      faction: 'factions',
      galaxies: 'galaxies',
      galaxy: 'galaxies',
      planet: 'galaxies',
      location: 'galaxies',
      terms: 'terms',
      documents: 'documents',
      document: 'documents',
      missions: 'missions',
      mission: 'missions',
      search: '',
      tags: '',
      data: 'data'
    };
    return map[route.name] || '';
  }

  function routeDocumentTitle(route) {
    const worldName = state.world.meta.worldName;
    if (route.name === 'home') return `${worldName} · 世界档案`;
    if (route.name === 'characters') return `人物档案 · ${worldName}`;
    if (route.name === 'relationships') return `关系总览 · ${worldName}`;
    if (route.name === 'timeline') return `编年史 · ${worldName}`;
    if (route.name === 'factions') return `势力与组织 · ${worldName}`;
    if (route.name === 'galaxies') return `地域与地理 · ${worldName}`;
    if (route.name === 'terms') return `术语词典 · ${worldName}`;
    if (route.name === 'documents') return `文献与手记 · ${worldName}`;
    if (route.name === 'missions') return `任务执行 · ${worldName}`;
    if (route.name === 'search') return `全局搜索 · ${worldName}`;
    if (route.name === 'tags') return `${route.tag ? `标签 · ${route.tag}` : '标签聚合'} · ${worldName}`;
    if (route.name === 'mission') {
      const mission = state.world.missions.find((item) => item.id === route.id);
      if (mission && mission.classified) return `封存任务 ${mission.id} · ${worldName}`;
      if (mission) return `${mission.taskName} · ${worldName}`;
      return `未入档 · ${worldName}`;
    }
    if (route.name === 'data') return `数据管理 · ${worldName}`;
    if (route.name === 'character' || route.name === 'event' || route.name === 'faction' || route.name === 'galaxy' || route.name === 'planet' || route.name === 'location' || route.name === 'document' || route.name === 'mission') {
      const found = findEntity(route.id);
      if (found) return `${entityTitle(found.type, found.item)} · ${worldName}`;
    }
    return `未入档 · ${worldName}`;
  }

  function renderRoute(route) {
    switch (route.name) {
      case 'home': return renderHome();
      case 'characters': return renderCharactersPage();
      case 'character': return renderCharacterDetail(route);
      case 'relationships': return renderRelationshipsPage();
      case 'timeline': return renderTimelinePage();
      case 'event': return renderEventDetail(route);
      case 'factions': return renderFactionsPage();
      case 'faction': return renderFactionDetail(route);
      case 'galaxies': return renderGalaxiesPage();
      case 'galaxy': return renderGalaxyDetail(route);
      case 'planet': return renderPlanetDetail(route);
      case 'location': return renderLocationDetail(route);
      case 'terms': return renderTermsPage(route);
      case 'documents': return renderDocumentsPage();
      case 'document': return renderDocumentDetail(route);
      case 'missions': return renderMissionsPage();
      case 'mission': return renderMissionDetail(route);
      case 'search': return renderSearchPage(route);
      case 'tags': return renderTagPage(route);
      case 'data': return renderDataPage();
      default: return renderNotFound();
    }
  }

  /* ------------------------------------------------------------------ */
  /* 头部、导航与保存反馈                                                */
  /* ------------------------------------------------------------------ */

  function syncChrome() {
    const world = state.world;
    document.querySelectorAll('[data-bind="worldName"]').forEach((node) => { node.textContent = world.meta.worldName; });
    document.querySelectorAll('[data-bind="tagline"]').forEach((node) => { node.textContent = world.meta.tagline; });
    document.querySelectorAll('[data-bind="version"]').forEach((node) => { node.textContent = world.meta.version; });
    document.querySelectorAll('[data-bind="updatedAt"]').forEach((node) => {
      node.textContent = formatDate(world.meta.updatedAt);
      node.setAttribute('datetime', world.meta.updatedAt);
    });
    document.querySelectorAll('[data-last-saved]').forEach((node) => {
      node.textContent = formatSavedAt(world.meta.updatedAt);
      node.setAttribute('datetime', world.meta.updatedAt || '');
    });

    document.body.classList.toggle('is-editing', state.editMode);
    const toggle = document.getElementById('editToggle');
    if (toggle) toggle.setAttribute('aria-pressed', String(state.editMode));
    const toggleLabel = document.getElementById('editToggleLabel');
    if (toggleLabel) toggleLabel.textContent = state.editMode ? '退出批注' : '编辑模式';
    const banner = document.getElementById('editBanner');
    if (banner) banner.hidden = !state.editMode;

    const section = routeSection(state.route);
    document.querySelectorAll('[data-nav-section]').forEach((link) => {
      const active = link.dataset.navSection === section;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    const searchInput = document.getElementById('globalSearchInput');
    if (searchInput) searchInput.value = state.route.name === 'search' ? asString(state.route.query) : '';

    document.title = routeDocumentTitle(state.route);
    document.querySelectorAll('[data-current-year]').forEach((node) => { node.textContent = String(new Date().getFullYear()); });
    updateBackupReminder();
  }

  function render() {
    state.route = parseRoute();
    state.index = buildIndex();
    if (!els.app) return;
    try {
      els.app.innerHTML = renderRoute(state.route);
    } catch (error) {
      console.error(`[档案渲染] 路由 ${state.route.name} 渲染失败`, error);
      els.app.innerHTML = renderFailurePage(state.route.name, error);
    }
    enhanceDetailContext();
    syncChrome();
    hideTermTooltip();
    if (state.route.name === 'timeline') applyTimelineFilters();
    if (state.route.name === 'terms' && state.route.term) {
      window.requestAnimationFrame(() => {
        const target = document.getElementById(`term-${state.route.term}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    window.requestAnimationFrame(() => {
      document.body.classList.add('is-ready');
    });
  }

  function refresh(options) {
    render();
    if (options && options.focusPageTitle) focusPageTitle();
  }

  function focusPageTitle() {
    const title = document.querySelector('[data-page-title]');
    if (title && typeof title.focus === 'function') title.focus({ preventScroll: true });
  }

  function go(hash) {
    if (!hash) return;
    if (window.location.hash === hash) render();
    else window.location.hash = hash;
  }

  function showSaved(date) {
    const pill = document.getElementById('savePill');
    if (!pill) return;
    const now = date || new Date();
    pill.textContent = `已归档 ${formatClock(now)}`;
    pill.classList.add('is-visible');
    window.clearTimeout(state.saveTimer);
    state.saveTimer = window.setTimeout(() => {
      pill.classList.remove('is-visible');
    }, 4200);
  }

  function showStamp(label) {
    const now = Date.now();
    if (now - state.lastStampAt < 450) return;
    state.lastStampAt = now;
    const layer = document.getElementById('stampLayer');
    if (!layer) return;
    layer.innerHTML = `<div class="archive-stamp-pop"><span>${esc(label || '已归档')}</span><small>ARCHIVED</small></div>`;
    window.setTimeout(() => { layer.innerHTML = ''; }, 1550);
  }

  function notify(message, type) {
    const layer = document.getElementById('toastLayer');
    if (!layer) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast--error' : ''}`;
    toast.innerHTML = `<span class="toast-mark" aria-hidden="true">${type === 'error' ? '!' : '❦'}</span><p>${esc(message)}</p>`;
    layer.appendChild(toast);
    window.requestAnimationFrame(() => toast.classList.add('is-visible'));
    window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => toast.remove(), 320);
    }, 4300);
    while (layer.children.length > 3) layer.firstElementChild.remove();
  }

  async function confirmAction(options) {
    const opts = options || {};
    const dialog = document.getElementById('confirmDialog');
    if (!dialog) return false;
    if (dialog.open) {
      await new Promise((resolve) => {
        const done = () => {
          dialog.removeEventListener('close', done);
          resolve();
        };
        dialog.addEventListener('close', done);
        dialog.close();
      });
    }
    return new Promise((resolve) => {
      let settled = false;
      let closing = false;
      dialog.returnValue = '';
      dialog.innerHTML = `<div class="confirm-inner">
        <div class="confirm-mark ${opts.danger ? 'confirm-mark--danger' : ''}" aria-hidden="true">${opts.danger ? '!' : '❦'}</div>
        <p class="kicker">ARCHIVE NOTICE · 档案告示</p>
        <h2 id="confirmTitle">${esc(opts.title || '请确认')}</h2>
        <p id="confirmDesc" class="confirm-desc">${esc(opts.message || '')}</p>
        ${opts.requireText ? `<label class="confirm-input"><span>请输入「${esc(opts.requireText)}」以确认</span><input id="confirmText" type="text" autocomplete="off" spellcheck="false"></label>` : ''}
        <div class="confirm-actions">
          <button type="button" class="btn btn-ghost" data-confirm-cancel>${esc(opts.cancelLabel || '取消')}</button>
          <button type="button" class="btn ${opts.danger ? 'btn-danger' : 'btn-primary'}" data-confirm-ok ${opts.requireText ? 'disabled' : ''}>${esc(opts.confirmLabel || '确认')}</button>
        </div>
      </div>`;

      const onClose = () => {
        if (settled) return;
        settled = true;
        dialog.removeEventListener('close', onClose);
        resolve(dialog.returnValue === 'confirm');
      };
      const finish = (value) => {
        if (settled || closing) return;
        closing = true;
        dialog.returnValue = value ? 'confirm' : 'cancel';
        dialog.close();
      };
      dialog.addEventListener('close', onClose);
      dialog.querySelector('[data-confirm-cancel]').addEventListener('click', () => finish(false));
      const okButton = dialog.querySelector('[data-confirm-ok]');
      okButton.addEventListener('click', () => {
        if (!okButton.disabled) finish(true);
      });
      if (opts.requireText) {
        const input = dialog.querySelector('#confirmText');
        input.addEventListener('input', () => {
          okButton.disabled = input.value.trim() !== opts.requireText;
        });
        dialog.showModal();
        input.focus();
      } else {
        dialog.showModal();
        okButton.focus();
      }
    });
  }

  function setEditMode(next) {
    state.editMode = Boolean(next);
    persistEditMode();
    syncChrome();
    render();
  }

  function commit(options) {
    const opts = options || {};
    const now = new Date();
    state.world.meta.updatedAt = now.toISOString();
    state.world = normalizeWorld(state.world);
    const ok = persistWorld(state.world);
    state.index = buildIndex();
    render();
    showSaved(now);
    showStamp(opts.stamp || '已归档');
    if (!ok) notify('浏览器本地存储不可用，本次改动只保留在当前页面。请立即导出 JSON。', 'error');
    if (opts.message) notify(opts.message, ok ? 'info' : 'error');
    if (opts.focusPageTitle) focusPageTitle();
    return ok;
  }

  function replaceWorld(nextWorld, options) {
    const opts = options || {};
    state.world = normalizeWorld(nextWorld);
    state.world.meta.updatedAt = new Date().toISOString();
    state.openDossiers.clear();
    state.openDocuments.clear();
    const ok = persistWorld(state.world);
    state.index = buildIndex();
    hideTermTooltip();
    if (opts.navigate && window.location.hash !== opts.navigate) {
      window.location.hash = opts.navigate;
    } else {
      render();
    }
    showSaved(new Date());
    showStamp(opts.stamp || '已归档');
    if (!ok) notify('浏览器本地存储不可用，导入内容只保留在当前页面。请立即导出 JSON。', 'error');
    if (opts.message) notify(opts.message, ok ? 'info' : 'error');
    return ok;
  }

  /* ------------------------------------------------------------------ */
  /* 术语提示                                                            */
  /* ------------------------------------------------------------------ */

  function showTermTooltip(trigger, source) {
    const tooltip = document.getElementById('termTooltip');
    if (!tooltip || !trigger) return;
    window.clearTimeout(termHideTimer);
    window.clearTimeout(termShowTimer);
    if (activeTermTrigger && activeTermTrigger !== trigger) activeTermTrigger.setAttribute('aria-expanded', 'false');
    activeTermTrigger = trigger;
    termOpenSource = source || 'hover';
    termOpenedAt = Date.now();
    trigger.setAttribute('aria-expanded', 'true');
    tooltip.innerHTML = `<button type="button" class="term-tooltip-close" data-term-close aria-label="关闭词条">${ICONS.close}</button>
      <p class="term-tooltip-kicker">LEXICON · 人物词条</p>
      <strong>${esc(trigger.dataset.term)}</strong>
      <p>${esc(trigger.dataset.definition || '此词条尚无释义。')}</p>
      <span class="term-tooltip-hint">Esc 关闭</span>`;
    tooltip.classList.remove('is-visible');
    tooltip.hidden = false;
    positionTermTooltip(trigger, tooltip);
    /* 强制一次重排，让纸片从隐藏状态可靠地淡入，也避免 rAF 与关闭定时器竞态。 */
    void tooltip.offsetWidth;
    tooltip.classList.add('is-visible');
  }

  function positionTermTooltip(trigger, tooltip) {
    const triggerRect = trigger.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const gap = 12;
    let left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - tooltipRect.width - 12));
    let top = triggerRect.bottom + gap;
    if (top + tooltipRect.height > window.innerHeight - 12) {
      top = triggerRect.top - tooltipRect.height - gap;
    }
    if (top < 12) top = 12;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function hideTermTooltip() {
    const tooltip = document.getElementById('termTooltip');
    window.clearTimeout(termShowTimer);
    window.clearTimeout(termHideTimer);
    if (!tooltip) return;
    tooltip.classList.remove('is-visible');
    if (activeTermTrigger) activeTermTrigger.setAttribute('aria-expanded', 'false');
    activeTermTrigger = null;
    termOpenSource = null;
    termOpenedAt = 0;
    if (tooltip.hidden) return;
    termHideTimer = window.setTimeout(() => {
      if (!activeTermTrigger) tooltip.hidden = true;
    }, 180);
  }

  function scheduleTermShow(trigger) {
    window.clearTimeout(termHideTimer);
    window.clearTimeout(termShowTimer);
    termShowTimer = window.setTimeout(() => showTermTooltip(trigger, 'hover'), 130);
  }

  function scheduleTermHide() {
    window.clearTimeout(termShowTimer);
    window.clearTimeout(termHideTimer);
    termHideTimer = window.setTimeout(hideTermTooltip, 220);
  }

  function bindTermEvents() {
    document.addEventListener('click', (event) => {
      const editor = document.getElementById('editorDrawer');
      if (editor && editor.open && editor.contains(event.target)) return;
      const trigger = event.target.closest('[data-term-trigger]');
      if (trigger) {
        event.preventDefault();
        event.stopPropagation();
        const tooltip = document.getElementById('termTooltip');
        const visible = Boolean(tooltip && !tooltip.hidden && tooltip.classList.contains('is-visible'));
        if (activeTermTrigger === trigger && visible) {
          const justOpened = Date.now() - termOpenedAt < 450;
          const keepOpen = termOpenSource === 'hover'
            || termOpenSource === 'focus'
            || justOpened
            || event.detail === 0;
          if (!keepOpen) {
            hideTermTooltip();
            return;
          }
        }
        showTermTooltip(trigger, 'click');
        return;
      }
      const close = event.target.closest('[data-term-close]');
      if (close) {
        const previous = activeTermTrigger;
        hideTermTooltip();
        if (previous) {
          suppressTermFocus = true;
          previous.focus({ preventScroll: true });
          suppressTermFocus = false;
        }
        return;
      }
      if (!event.target.closest('#termTooltip')) hideTermTooltip();
    });

    document.addEventListener('pointerover', (event) => {
      if (event.pointerType === 'touch') return;
      if (event.target.closest('#termTooltip')) {
        window.clearTimeout(termHideTimer);
        return;
      }
      const trigger = event.target.closest('[data-term-trigger]');
      if (trigger) scheduleTermShow(trigger);
    });

    document.addEventListener('pointerout', (event) => {
      if (event.pointerType === 'touch') return;
      const tooltipElement = event.target.closest('#termTooltip');
      if (tooltipElement) {
        const next = event.relatedTarget;
        if (!next || !next.closest || !next.closest('#termTooltip')) scheduleTermHide();
        return;
      }
      const trigger = event.target.closest('[data-term-trigger]');
      if (!trigger) return;
      if (event.relatedTarget && trigger.contains(event.relatedTarget)) return;
      if (event.relatedTarget && event.relatedTarget.closest && event.relatedTarget.closest('#termTooltip')) return;
      scheduleTermHide();
    });

    document.addEventListener('focusin', (event) => {
      const trigger = event.target.closest('[data-term-trigger]');
      if (trigger && !suppressTermFocus) showTermTooltip(trigger, 'focus');
    });

    document.addEventListener('focusout', (event) => {
      const trigger = event.target.closest('[data-term-trigger]');
      if (!trigger) return;
      const next = event.relatedTarget;
      if (next && (trigger.contains(next) || (next.closest && next.closest('#termTooltip')))) return;
      scheduleTermHide();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (activeTermTrigger) {
          const previous = activeTermTrigger;
          hideTermTooltip();
          if (previous) {
            suppressTermFocus = true;
            previous.focus({ preventScroll: true });
            suppressTermFocus = false;
          }
        }
      }
    });

    document.addEventListener('scroll', () => {
      if (activeTermTrigger) hideTermTooltip();
    }, true);

    window.addEventListener('resize', () => {
      if (activeTermTrigger) hideTermTooltip();
    });
  }

  /* ------------------------------------------------------------------ */
  /* 拆封交互                                                            */
  /* ------------------------------------------------------------------ */

  function bindDossierEvents() {
    document.addEventListener('click', (event) => {
      const openButton = event.target.closest('[data-action="open-dossier"]');
      if (openButton) {
        event.preventDefault();
        openDossier(openButton);
        return;
      }
      const closeButton = event.target.closest('[data-action="close-dossier"]');
      if (closeButton) {
        event.preventDefault();
        closeDossier(closeButton);
      }
    });
  }

  function openDossier(button) {
    const dossier = button.closest('.dossier');
    if (!dossier) return;
    const id = dossier.dataset.dossierId;
    const sheet = dossier.querySelector('.dossier-sheet');
    if (!sheet) return;

    state.openDossiers.add(id);
    sheet.hidden = false;
    dossier.classList.add('is-open', 'is-opening');
    button.setAttribute('aria-expanded', 'true');
    button.hidden = true;
    const note = dossier.querySelector('.sealed-note');
    if (note) note.textContent = '已拆封 · 火漆完整';
    const reseal = dossier.querySelector('[data-action="close-dossier"]');
    if (reseal) reseal.hidden = false;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) dossier.classList.remove('is-opening');
    else window.setTimeout(() => dossier.classList.remove('is-opening'), 900);

    window.setTimeout(() => {
      const heading = sheet.querySelector('[data-sheet-title]');
      if (heading) heading.focus({ preventScroll: true });
      const rect = sheet.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.62) {
        sheet.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    }, reduceMotion ? 0 : 420);
  }

  function closeDossier(button) {
    const dossier = button.closest('.dossier');
    if (!dossier) return;
    const id = dossier.dataset.dossierId;
    state.openDossiers.delete(id);
    render();
    const coverButton = document.querySelector('.dossier [data-action="open-dossier"]');
    if (coverButton) {
      coverButton.focus({ preventScroll: true });
      coverButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function bindDocumentListEvents() {
    document.addEventListener('click', (event) => {
      const category = event.target.closest('[data-doc-category]');
      if (category) {
        state.documentFilters.category = category.dataset.docCategory;
        render();
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        return;
      }
      const add = event.target.closest('[data-doc-add]');
      if (add) {
        window.ArchiveEditor.open('documents', null, { defaults: { type: add.dataset.docAdd } });
        return;
      }
      if (event.target.closest('[data-doc-clear]')) {
        state.documentFilters = { category: 'all', tag: '', from: '', to: '', keyword: '', sort: 'time' };
        render();
        return;
      }
    });

    document.addEventListener('submit', (event) => {
      const form = event.target.closest('[data-doc-filter-form]');
      if (!form) return;
      event.preventDefault();
      state.documentFilters.keyword = form.querySelector('[name="keyword"]')?.value.trim() || '';
      state.documentFilters.tag = form.querySelector('[name="tag"]')?.value || '';
      state.documentFilters.from = form.querySelector('[name="from"]')?.value || '';
      state.documentFilters.to = form.querySelector('[name="to"]')?.value || '';
      state.documentFilters.sort = form.querySelector('[name="sort"]')?.value || 'time';
      render();
    });
  }

  function bindMissionEvents() {
    document.addEventListener('click', (event) => {
      const sealed = event.target.closest('[data-action="try-mission"]');
      if (sealed) {
        event.preventDefault();
        notify('权限不足 · 本任务档案封存中', 'error');
        showStamp('权限不足');
        const card = sealed.closest('.mission-card, .mission-sealed-detail');
        if (card) {
          card.classList.remove('is-denied');
          void card.offsetWidth;
          card.classList.add('is-denied');
          window.setTimeout(() => card.classList.remove('is-denied'), 650);
        }
        return;
      }
      if (event.target.closest('[data-mission-clear]')) {
        state.missionFilters = { executorId: '', galaxyId: '', status: '', from: '', to: '', keyword: '' };
        render();
      }
    });

    document.addEventListener('submit', (event) => {
      const form = event.target.closest('[data-mission-filter-form]');
      if (!form) return;
      event.preventDefault();
      state.missionFilters.executorId = form.querySelector('[name="executorId"]')?.value || '';
      state.missionFilters.galaxyId = form.querySelector('[name="galaxyId"]')?.value || '';
      state.missionFilters.status = form.querySelector('[name="status"]')?.value || '';
      state.missionFilters.from = form.querySelector('[name="from"]')?.value || '';
      state.missionFilters.to = form.querySelector('[name="to"]')?.value || '';
      state.missionFilters.keyword = form.querySelector('[name="keyword"]')?.value.trim() || '';
      render();
    });
  }

  function bindSearchAndTagEvents() {
    const form = document.getElementById('globalSearchForm');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const input = document.getElementById('globalSearchInput');
        const query = input ? input.value.trim() : '';
        if (!query) {
          notify('请输入要检索的关键词。', 'error');
          if (input) input.focus();
          return;
        }
        go(`#/search?q=${encodeURIComponent(query)}`);
      });
    }

    document.addEventListener('click', (event) => {
      const editor = document.getElementById('editorDrawer');
      if (editor && editor.open && editor.contains(event.target)) return;
      const tag = event.target.closest('[data-tag]');
      if (!tag) return;
      if (tag.closest('a')) event.preventDefault();
      event.stopPropagation();
      go(`#/tags?tag=${encodeURIComponent(tag.dataset.tag || '')}`);
    });

    document.addEventListener('keydown', (event) => {
      const tag = event.target.closest && event.target.closest('[data-tag]');
      if (!tag) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      go(`#/tags?tag=${encodeURIComponent(tag.dataset.tag || '')}`);
    });
  }

  function bindRelationTypeEvents() {
    document.addEventListener('click', async (event) => {
      const relationFilter = event.target.closest('[data-relation-filter]');
      if (relationFilter) {
        const typeId = relationFilter.dataset.relationFilter;
        state.relationFilter = state.relationFilter === typeId ? '' : typeId;
        render();
        return;
      }
      if (event.target.closest('[data-action="manage-relation-types"]')) {
        const panel = document.getElementById('relationTypePanel');
        if (panel) panel.hidden = !panel.hidden;
        return;
      }
      const deleteButton = event.target.closest('[data-delete-relation-type]');
      if (!deleteButton) return;
      const typeId = deleteButton.dataset.deleteRelationType;
      const type = relationshipTypeById(typeId);
      if (!type) return;
      const count = relationUsageCount(typeId);
      const ok = await confirmAction({
        title: `删除关系类型「${type.name}」？`,
        message: count
          ? `已有 ${count} 条关系使用该类型，删除后这些关系将变为未分类。`
          : '没有关系使用该类型。此操作不可撤销。',
        confirmLabel: '删除类型',
        danger: true
      });
      if (!ok) return;
      state.world.characters.forEach((character) => {
        character.relationships.forEach((relation) => {
          if (relation.typeId === typeId) {
            relation.typeId = '';
            relation.type = '未分类关系';
          }
        });
      });
      state.world.relationTypes = relationshipTypeList().filter((item) => item.id !== typeId);
      commit({ message: `关系类型「${type.name}」已删除。` });
    });

    document.addEventListener('submit', (event) => {
      const form = event.target.closest('[data-relation-type-form]');
      if (!form) return;
      event.preventDefault();
      const name = form.querySelector('[data-relation-name]')?.value.trim() || '';
      const color = form.querySelector('[data-relation-color]')?.value || '#7b2d26';
      const lineStyle = form.querySelector('[data-relation-line]')?.value || 'solid';
      if (!name) {
        notify('关系类型名称不能为空。', 'error');
        return;
      }
      const types = relationshipTypeList();
      if (types.some((type) => type.name === name && type.id !== form.dataset.id)) {
        notify('关系类型名称不能重复。', 'error');
        return;
      }
      if (form.dataset.new === '1') {
        types.push({ id: `rel-custom-${Date.now()}`, name, color: safeColor(color), lineStyle });
      } else {
        const type = types.find((item) => item.id === form.dataset.id);
        if (!type) return;
        type.name = name;
        type.color = safeColor(color);
        type.lineStyle = lineStyle;
        state.world.characters.forEach((character) => {
          character.relationships.forEach((relation) => {
            if (relation.typeId === type.id) relation.type = name;
          });
        });
      }
      state.world.relationTypes = types;
      commit({ message: '关系类型已更新。' });
    });
  }

  function bindDocumentEvents() {
    document.addEventListener('click', (event) => {
      const openButton = event.target.closest('[data-action="open-document"]');
      if (openButton) {
        event.preventDefault();
        openDocument(openButton);
        return;
      }
      const closeButton = event.target.closest('[data-action="close-document"]');
      if (closeButton) {
        event.preventDefault();
        closeDocument(closeButton);
      }
    });
  }

  function openDocument(button) {
    const documentView = button.closest('.document-letter');
    if (!documentView) return;
    const id = documentView.dataset.documentId;
    const sheet = documentView.querySelector('.letter-sheet');
    if (!sheet) return;

    state.openDocuments.add(id);
    sheet.hidden = false;
    documentView.classList.add('is-open', 'is-opening');
    button.setAttribute('aria-expanded', 'true');
    button.hidden = true;
    const note = documentView.querySelector('.letter-cover-note');
    if (note) note.textContent = '已拆封 · 火漆完整';
    const reseal = documentView.querySelector('[data-action="close-document"]');
    if (reseal) reseal.hidden = false;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) documentView.classList.remove('is-opening');
    else window.setTimeout(() => documentView.classList.remove('is-opening'), 900);

    window.setTimeout(() => {
      const heading = sheet.querySelector('[data-sheet-title]');
      if (heading) heading.focus({ preventScroll: true });
      const rect = sheet.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.62) {
        sheet.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    }, reduceMotion ? 0 : 420);
  }

  function closeDocument(button) {
    const documentView = button.closest('.document-letter');
    if (!documentView) return;
    const id = documentView.dataset.documentId;
    state.openDocuments.delete(id);
    render();
    const coverButton = document.querySelector('.document-letter [data-action="open-document"]');
    if (coverButton) {
      coverButton.focus({ preventScroll: true });
      coverButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  /* ------------------------------------------------------------------ */
  /* 初始化与全局事件                                                    */
  /* ------------------------------------------------------------------ */

  const redactionTimers = new Map();

  function hideRedactedField(field) {
    if (!field) return;
    const timer = redactionTimers.get(field);
    if (timer) window.clearTimeout(timer);
    redactionTimers.delete(field);
    field.classList.remove('is-revealed', 'is-missing');
    delete field.dataset.revealSource;
    field.setAttribute('aria-expanded', 'false');
    const valueNode = field.querySelector('.redacted-value');
    const tag = field.querySelector('.redacted-tag');
    const hint = field.querySelector('.redacted-hint');
    if (valueNode) {
      valueNode.textContent = '';
      valueNode.hidden = true;
    }
    if (tag) tag.textContent = '绝密';
    if (hint) hint.hidden = true;
  }

  function showRedactedField(field, source) {
    if (!field) return;
    const key = field.dataset.secretKey || '';
    const value = secretValue(key);
    const missing = !value || value === '[REDACTED]';
    const timer = redactionTimers.get(field);
    if (timer) window.clearTimeout(timer);
    field.classList.add('is-revealed');
    field.dataset.revealSource = source;
    field.classList.toggle('is-missing', missing);
    field.setAttribute('aria-expanded', 'true');
    const valueNode = field.querySelector('.redacted-value');
    const tag = field.querySelector('.redacted-tag');
    const hint = field.querySelector('.redacted-hint');
    if (valueNode) {
      valueNode.textContent = missing ? '绝密信息缺失' : value;
      valueNode.hidden = false;
    }
    if (tag) tag.textContent = missing ? '脱敏' : '绝密';
    if (hint) {
      hint.hidden = source !== 'mobile';
      hint.textContent = '再次点击封存';
    }
    if (source !== 'mobile') {
      redactionTimers.set(field, window.setTimeout(() => hideRedactedField(field), 800));
    }
  }

  function bindUnlockEvents() {
    document.addEventListener('click', async (event) => {
      const reset = event.target.closest('[data-reset-unlocks]');
      if (reset) {
        const section = reset.closest('[data-unlock-section]');
        if (!section) return;
        const characterId = section.dataset.characterId;
        const ok = await confirmAction({
          title: '重置解密进度？',
          message: '这会重新封存该档案的全部四阶段，已解密的文字将再次被涂黑。此操作不可撤销。',
          confirmLabel: '重置进度',
          danger: true
        });
        if (!ok) return;
        const scrollY = window.scrollY;
        resetUnlockProgress(characterId);
        render();
        window.scrollTo({ top: scrollY, left: 0, behavior: 'auto' });
        notify('该档案的四阶段已重新封存。');
        return;
      }

      const seal = event.target.closest('[data-unlock-level]');
      if (!seal) return;
      const section = seal.closest('[data-unlock-section]');
      if (!section || state.editMode) return;
      const characterId = section.dataset.characterId;
      const level = Number(seal.dataset.unlockLevel);
      const current = maxUnlockedFor(characterId);
      if (level !== current + 1) {
        notify('需先解密上一阶段。', 'error');
        return;
      }
      event.preventDefault();
      const stage = seal.closest('[data-unlock-stage]');
      if (stage) stage.classList.add('is-unsealing');
      setUnlockProgress(characterId, level);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const scrollY = window.scrollY;
      window.setTimeout(() => {
        render();
        window.scrollTo({ top: scrollY, left: 0, behavior: 'auto' });
      }, reduced ? 0 : 430);
    });
  }

  function bindRedactionEvents() {    const coarse = () => window.matchMedia('(hover: none), (pointer: coarse)').matches;
    document.addEventListener('pointerover', (event) => {
      if (event.pointerType === 'touch') return;
      const field = event.target.closest('[data-secret-key]');
      if (!field) return;
      showRedactedField(field, 'hover');
    });
    document.addEventListener('pointerout', (event) => {
      const field = event.target.closest('[data-secret-key]');
      if (!field) return;
      if (event.relatedTarget && field.contains(event.relatedTarget)) return;
      hideRedactedField(field);
    });
    document.addEventListener('focusin', (event) => {
      const field = event.target.closest('[data-secret-key]');
      if (!field) return;
      showRedactedField(field, 'focus');
    });
    document.addEventListener('focus', (event) => {
      const field = event.target.closest && event.target.closest('[data-secret-key]');
      if (!field) return;
      showRedactedField(field, 'focus');
    }, true);
    document.addEventListener('focusout', (event) => {
      const field = event.target.closest('[data-secret-key]');
      if (!field) return;
      if (event.relatedTarget && field.contains(event.relatedTarget)) return;
      hideRedactedField(field);
    });
    document.addEventListener('blur', (event) => {
      const field = event.target.closest && event.target.closest('[data-secret-key]');
      if (!field) return;
      hideRedactedField(field);
    }, true);
    document.addEventListener('click', (event) => {
      const field = event.target.closest('[data-secret-key]');
      if (!field) return;
      event.preventDefault();
      if (coarse()) {
        if (field.classList.contains('is-revealed') && field.dataset.revealSource === 'mobile') hideRedactedField(field);
        else showRedactedField(field, 'mobile');
        return;
      }
      showRedactedField(field, 'click');
    });
    document.addEventListener('keydown', (event) => {
      const field = event.target.closest && event.target.closest('[data-secret-key]');
      if (!field) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      showRedactedField(field, 'focus');
    });
    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="try-interviewer"]');
      if (!button) return;
      event.preventDefault();
      notify('权限不足 · 本档案不接受调阅', 'error');
      showStamp('权限不足');
      const bag = button.closest('.interviewer-bag');
      if (bag) {
        bag.classList.remove('is-denied');
        void bag.offsetWidth;
        bag.classList.add('is-denied');
        window.setTimeout(() => bag.classList.remove('is-denied'), 650);
      }
    });
  }

  function bindArchiveLayoutEvents() {
    document.addEventListener('change', (event) => {
      const select = event.target.closest('[data-featured-slot]');
      if (!select) return;
      const all = charactersByArchiveNo(state.world.characters);
      const current = featuredCharacters(all).map((character) => character.id);
      const slot = Number(select.dataset.featuredSlot);
      const id = select.value;
      if (!id || !Number.isInteger(slot)) return;
      const existing = current.indexOf(id);
      if (existing >= 0 && existing !== slot) current[existing] = current[slot];
      current[slot] = id;
      saveFeaturedIds(current);
      render();
      notify('卷首展示人物已更新。', 'ok');
    });
    document.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-toggle-character-stack]');
      if (!toggle) return;
      event.preventDefault();
      saveCharacterStack(!state.characterStack);
      render();
      notify(state.characterStack ? '人物档案已改为堆叠显示。' : '人物档案已改为平铺显示。', 'ok');
    });
  }


  function bindGlobalEvents() {
    window.addEventListener('hashchange', () => {
      render();
      hideTermTooltip();
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
    window.addEventListener('storage', (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        state.world = normalizeWorld(JSON.parse(event.newValue));
        state.index = buildIndex();
        render();
        notify('另一个标签页更新了档案，本页已同步。');
      } catch (_) {
        /* 忽略格式异常的跨标签页数据 */
      }
    });

    document.getElementById('skipLink')?.addEventListener('click', (event) => {
      event.preventDefault();
      const main = document.getElementById('main');
      if (main) {
        main.focus({ preventScroll: true });
        main.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    bindDossierEvents();
    bindDocumentEvents();
    bindDocumentListEvents();
    bindMissionEvents();
    bindTermEvents();
    bindTimelineEvents();
    bindRedactionEvents();
    bindUnlockEvents();
    bindSearchAndTagEvents();
    bindRelationTypeEvents();
    bindArchiveLayoutEvents();
    window.addEventListener('archive-theme-changed', () => {
      if (state.route && state.route.name === 'characters') render();
    });

    document.addEventListener('click', (event) => {
      const editor = document.getElementById('editorDrawer');
      if (editor && editor.open && editor.contains(event.target)) return;
      const link = event.target.closest('a[href^="#/"]');
      if (!link) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      /* 让浏览器正常处理 hash 路由；此监听仅用于关闭浮层。 */
      hideTermTooltip();
    });
  }

  function init() {
    els.app = document.getElementById('app');
    state.storageOk = storageAvailable();
    state.world = loadWorld();
    state.lastExportAt = readLastExportAt();
    state.displaySettings = readDisplaySettings();
    state.fontSettings = readFontSettings();
    state.hudSettings = readHudSettings();
    state.featuredIds = readFeaturedIds();
    state.characterStack = readCharacterStack();
    applyHudSettings();
    applyDisplaySettings();
    loadLocalFonts();
    state.editMode = loadEditMode();
    state.index = buildIndex();
    state.route = parseRoute();

    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/home');
    }

    bindGlobalEvents();
    bindDisplaySettings();
    render();

    if (!state.storageOk) {
      notify('浏览器本地存储不可用。编辑内容无法持久化，请使用数据管理中的导出功能备份。', 'error');
    }
    state.initialized = true;
  }

  const App = {
    STORAGE_KEY,
    EDIT_MODE_KEY,
    DISPLAY_KEY,
    FONT_KEY,
    HUD_KEY,
    get displaySettings() { return state.displaySettings; },
    get fontSettings() { return state.fontSettings; },
    get hudSettings() { return state.hudSettings; },
    applyDisplaySettings,
    applyHudSettings,
    openDisplaySettings,
    COLLECTIONS,
    COLLECTION_KEYS,
    DOCUMENT_TYPES,
    DOCUMENT_TYPE_ORDER,
    RELATION_TYPES,
    RELATION_TYPE_ORDER,
    relationshipTypeList,
    relationshipTypeMeta,
    relationshipTypeById,
    relationUsageCount,
    ICONS,
    get world() { return state.world; },
    get editMode() { return state.editMode; },
    get storageOk() { return state.storageOk; },
    isEditing() { return state.editMode; },
    setEditMode,
    refresh,
    render,
    syncChrome,
    go,
    parseRoute,
    findEntity,
    entityTitle,
    entityRoute,
    nextId,
    countReferences,
    worldCounts,
    normalizeWorld,
    mergeWorlds,
    inspectImport,
    commit,
    replaceWorld,
    notify,
    confirm: confirmAction,
    showSaved,
    showStamp,
    markExported,
    focusPageTitle,
    formatUST,
    isValidGalaxyCode,
    isValidPlanetCode,
    suggestGalaxyCode,
    suggestPlanetCode,
    defaultDocumentCode,
    nextDocumentCode,
    redactedWorld,
    isRedactedSecretProfile,
    normalizeSecretProfile,
    SECRET_FIELD_KEYS,
    UST_PRECISIONS,
    UST_PRECISION_LABELS,
    getSeedWorld() {
      return normalizeWorld(clone(window.ARCHIVE_SEED_WORLD || emptyWorld()));
    },
    createEmptyWorld() {
      return normalizeWorld(emptyWorld());
    },
    getStorageBytes: storageBytes
  };

  window.formatUST = formatUST;
  window.suggestGalaxyCode = suggestGalaxyCode;
  window.suggestPlanetCode = suggestPlanetCode;

  window.ArchiveApp = App;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
