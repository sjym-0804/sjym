/*
 * 非常规职业组面试手记 · 编辑与数据管理
 * ------------------------------------------------------------
 * 编辑模式开关 / 右侧抽屉动态表单 / 新增、编辑、删除
 * JSON 导入导出 / 恢复示例 / 二次确认清空
 */
(function () {
  'use strict';

  const App = window.ArchiveApp;
  if (!App) {
    console.error('[archive] ArchiveApp 尚未加载，编辑模块无法启动。');
    return;
  }

  const TYPE_LABELS = {
    overview: '卷首',
    secret: '面试官档案',
    characters: '人物',
    events: '事件',
    factions: '势力',
    galaxies: '星系',
    planets: '星球',
    locations: '地点',
    terms: '术语',
    documents: '文档',
    missions: '任务'
  };

  const SOURCE_LABELS = {
    characters: '人物',
    events: '事件',
    factions: '势力',
    galaxies: '星系',
    planets: '星球',
    locations: '地点',
    missions: '任务',
    terms: '术语'
  };

  const FIELDS = {
    overview: [
      { key: 'worldName', label: '档案名 / 世界名', type: 'text', required: true, hint: '显示在页眉、页脚与浏览器标题中。' },
      { key: 'tagline', label: '卷首题词', type: 'text', hint: '写在档案名下方的一行题词。' },
      { key: 'version', label: '档案版本', type: 'text', placeholder: '1.0.0' },
      { key: 'title', label: '总览标题', type: 'text', required: true },
      { key: 'subtitle', label: '总览副标题', type: 'text' },
      {
        key: 'sections',
        label: '卷首小节',
        type: 'pairs',
        addLabel: '添加小节',
        hint: '每个小节由标题与正文组成。正文中的空行会保留为段落间隔。',
        fields: [
          { key: 'heading', label: '小节标题', placeholder: '一 · 世界基底' },
          { key: 'body', label: '正文', multiline: true, rows: 4, placeholder: '这一节的正文……' }
        ]
      }
    ],
    secret: [
      { key: 'codename', label: '前置代号', type: 'text', required: true, placeholder: 'M004', hint: '卷首页唯一外露的编号。' },
      { key: 'trueName', label: '个人名称', type: 'text', placeholder: '阅读模式永不明文展示', hint: '编辑模式可修改；阅读模式以绝密涂黑条呈现。' },
      { key: 'position', label: '职位', type: 'text', placeholder: '面试官' },
      { key: 'clearance', label: '权限', type: 'text', placeholder: '最高' },
      { key: 'extra', label: '绝密附注', type: 'textarea', rows: 4, hint: '其他绝密字段可自由扩展；阅读模式同样封存。' },
      { key: 'gender', label: '性别（绝密）', type: 'text' },
      { key: 'appearance', label: '外貌（绝密）', type: 'text' },
      { key: 'age', label: '年龄（绝密）', type: 'text' },
      { key: 'origin', label: '来历（绝密）', type: 'text' },
      { key: 'ability', label: '能力（绝密）', type: 'text' },
      { key: 'location', label: '所在地（绝密）', type: 'text' },
      { key: 'affiliation', label: '所属机构细节（绝密）', type: 'text' }
    ],
    characters: [
      { key: 'archiveNo', label: '档案编号', type: 'text', placeholder: '007', hint: '留空会在保存时自动补足下一个编号。' },
      { key: 'name', label: '姓名 / 称谓', type: 'text', required: true },
      { key: 'title', label: '职业称号', type: 'text', placeholder: '例如：生命的收藏者' },
      { key: 'gender', label: '性别', type: 'text' },
      { key: 'age', label: '年龄', type: 'text' },
      { key: 'hobbies', label: '爱好', type: 'tags', hint: '用逗号、顿号或换行分隔。' },
      { key: 'personalityTags', label: '性格标签', type: 'tags' },
      { key: 'activationQuote', label: '激活语录', type: 'textarea', rows: 2, hint: '会以斜体大字显示在档案正文前，悬停有墨震效果。' },
      { key: 'profile', label: '个人简介', type: 'textarea', rows: 9, hint: '建议 300–600 字。highlightWords 中的词会自动标成暗红。' },
      { key: 'story', label: '角色过往 / 故事段落', type: 'paragraphs', addLabel: '添加段落', hint: '每段会成为一张独立的散页，适合放小说片段或访谈记录。' },
      { key: 'appearance', label: '外貌', type: 'textarea', rows: 5, hint: '支持多段，使用空行分段。' },
      { key: 'unlockStages', label: '初始档案解锁（四阶段）', type: 'unlockStages', hint: '固定四个阶段，按顺序解锁；编辑模式下全部可读可改。' },
      {
        key: 'soulPainting',
        label: '灵魂画作',
        type: 'soulPainting',
        hint: '画作名称、灵魂画师与可选说明。'
      },
      {
        key: 'exclusiveGame',
        label: '专属游戏',
        type: 'exclusiveGame',
        hint: '游戏名称、设计者、0–100 进度与可选说明。'
      },
      {
        key: 'ifIdentities',
        label: '恋爱手记 · IF 线身份',
        type: 'pairs',
        addLabel: '添加 IF 线身份',
        hint: '每行一条 IF 线身份；路线、身份名与简述。',
        fields: [
          { key: 'route', label: 'IF 线', placeholder: 'IF-01' },
          { key: 'identity', label: '身份名', placeholder: '温室访客' },
          { key: 'description', label: '简述', multiline: true, rows: 2, placeholder: '这条 IF 线里的身份简述……' }
        ]
      },
      { key: 'past', label: '角色过往（真实故事线）', type: 'textarea', rows: 8, hint: '与“独特故事”区分；用于成为马甲之前的真实经历，支持空行分段。' },
      {
        key: 'skills',
        label: '技能',
        type: 'pairs',
        addLabel: '添加技能',
        hint: '每行一项技能；名称与描述。',
        fields: [
          { key: 'name', label: '技能名称', placeholder: '命名术' },
          { key: 'description', label: '技能描述', multiline: true, rows: 2, placeholder: '这项技能在档案中的用途……' }
        ]
      },
      {
        key: 'characterTerms',
        label: '人物词条',
        type: 'pairs',
        addLabel: '添加人物词条',
        hint: '在人物详情页可悬停或点击查看释义。',
        fields: [
          { key: 'term', label: '词条', placeholder: '例如：安格斯' },
          { key: 'definition', label: '释义', multiline: true, rows: 2, placeholder: '这个词条在档案中的含义……' }
        ]
      },
      { key: 'highlightWords', label: '标红关键词', type: 'tags', hint: '自动在简介中包裹为暗红色，不写死 HTML。' },
      { key: 'relatedFactions', label: '关联势力', type: 'multiselect', source: 'factions' },
      { key: 'locationId', label: '常驻地点', type: 'select', source: 'locations', hint: '可选；指向地域中的地点档案。' },
      { key: 'locationNote', label: '地点补充说明', type: 'text', placeholder: '例如：温室第四排长桌' },
      { key: 'relationships', label: '人物关系', type: 'relations', addLabel: '添加关系', hint: '每条关系由目标人物、关系类型与备注组成。关系会同步显示在关系总览图中。' },
      { key: 'tags', label: '档案标签', type: 'tags' },
      { key: 'accentColor', label: '档案强调色', type: 'color', hint: '用于火漆、边角与强调线。' },
      { key: 'sealText', label: '火漆印文字', type: 'text', maxlength: 2, hint: '建议 1–2 个字。' },
      { key: 'stampText', label: '归档印文', type: 'text', placeholder: '已阅 · 封存' }
    ],
    events: [
      { key: 'title', label: '事件标题', type: 'text', required: true },
      { key: 'summary', label: '事件摘要', type: 'textarea', rows: 3, hint: '显示在时间线卡片与事件页顶部；建议 2–3 行。' },
      { key: 'detail', label: '事件正文', type: 'textarea', rows: 9 },
      { key: 'ustYear', label: 'UST 起始年', type: 'number', min: 1, max: 9999, placeholder: '4821', hint: '四位年份，用于时间线排序。datePrecision 为 unknown 时可留空。' },
      { key: 'ustMonth', label: '起始月', type: 'number', min: 1, max: 12, placeholder: '3' },
      { key: 'ustDay', label: '起始日', type: 'number', min: 1, max: 31, placeholder: '17' },
      {
        key: 'datePrecision',
        label: '日期精度',
        type: 'select',
        options: [
          { value: 'day', label: '精确到日 · UST YYYY.MM.DD' },
          { value: 'month', label: '精确到月 · UST YYYY.MM' },
          { value: 'year', label: '仅年份 · UST YYYY' },
          { value: 'approx', label: '约数 · 显示日期注记' },
          { value: 'unknown', label: '年代不详 · 置于时间线末尾' }
        ],
        hint: '决定 formatUST 的输出格式；approx 会依据年月日显示，并附上日期注记。'
      },
      { key: 'dateNote', label: '日期注记', type: 'text', placeholder: '约 / 前后 / 传说中', hint: '会附加在 UST 时间之后，例如「UST 4795 · 约」。' },
      { key: 'ustYearEnd', label: '跨时段 · 结束年', type: 'number', min: 0, max: 9999, placeholder: '4802', hint: '留空表示单点事件；填写后显示为「UST 起始 — UST 结束」。' },
      { key: 'ustMonthEnd', label: '跨时段 · 结束月', type: 'number', min: 1, max: 12, placeholder: '2' },
      { key: 'ustDayEnd', label: '跨时段 · 结束日', type: 'number', min: 1, max: 31, placeholder: '11' },
      { key: 'location', label: '事件地点', type: 'eventLocation', hint: '星系、星球与地点三级联动；可只到星球或星系。' },
      { key: 'locationNote', label: '地点补充说明', type: 'text', placeholder: '例如：旧城东区第三盏路灯下' },
      { key: 'relatedCharacters', label: '关联人物', type: 'multiselect', source: 'characters', hint: '人物页会自动从事件反查「参与事件」。' },
      { key: 'relatedFactions', label: '关联势力', type: 'multiselect', source: 'factions' },
      { key: 'tags', label: '事件标签', type: 'tags' }
    ],
    factions: [
      { key: 'name', label: '势力名称', type: 'text', required: true },
      { key: 'emblem', label: '纹章描述', type: 'text', placeholder: '银叶与玻璃球' },
      { key: 'motto', label: '誓词', type: 'text', placeholder: '有名者，皆可活。' },
      { key: 'leader', label: '领袖', type: 'text' },
      { key: 'description', label: '势力描述', type: 'textarea', rows: 7 },
      { key: 'members', label: '成员', type: 'multiselect', source: 'characters' },
      { key: 'allies', label: '盟友', type: 'multiselect', source: 'factions' },
      { key: 'rivals', label: '对手', type: 'multiselect', source: 'factions' },
      { key: 'tags', label: '势力标签', type: 'tags' }
    ],
    galaxies: [
      { key: 'code', label: '星系编号', type: 'galaxyCode', hint: '格式：1 个大写字母 + 3 位数字，例如 M207。' },
      { key: 'alias', label: '代称', type: 'text', placeholder: '幻音' },
      { key: 'name', label: '完整称呼', type: 'text', placeholder: '幻音星系', required: true },
      { key: 'description', label: '星系描述', type: 'textarea', rows: 7 },
      { key: 'tags', label: '星系标签', type: 'tags' },
      { key: 'forceDraft', label: '编号不符合标准时，强制保存为草稿', type: 'checkbox', hint: '勾选后仍会保存，并在界面以暗红虚线标记。' }
    ],
    planets: [
      { key: 'code', label: '星球编号', type: 'planetCode', hint: '格式：1 个小写字母 + 3 或 4 位数字，例如 b042 / b1024。' },
      { key: 'name', label: '星球名称', type: 'text', placeholder: '无钟之城', required: true },
      { key: 'galaxyId', label: '所属星系', type: 'select', source: 'galaxies', required: true, hint: '星球必须归属于一个星系。' },
      { key: 'type', label: '星球类型', type: 'text', placeholder: '城邦星球 / 墓园星球 / 港口星球' },
      { key: 'description', label: '星球描述', type: 'textarea', rows: 7 },
      { key: 'tags', label: '星球标签', type: 'tags' },
      { key: 'forceDraft', label: '编号不符合标准时，强制保存为草稿', type: 'checkbox', hint: '勾选后仍会保存，并在界面以暗红虚线标记。' }
    ],
    locations: [
      { key: 'code', label: '地点编码', type: 'text', placeholder: 'LOC-b042-01', hint: '可自定义；建议使用 LOC-星球编号-序号。' },
      { key: 'name', label: '地点名称', type: 'text', placeholder: '第七面试厅', required: true },
      { key: 'locationPlanet', label: '所属星球', type: 'locationPlanet', hint: '选定星球后自动带出其所属星系；不可跨星系挂载。' },
      { key: 'type', label: '地点类型', type: 'select', options: ['城市', '遗迹', '设施', '自然地貌', '其他'] },
      { key: 'description', label: '地点描述', type: 'textarea', rows: 8 },
      { key: 'relatedEvents', label: '关联事件', type: 'multiselect', source: 'events' },
      { key: 'relatedFactions', label: '关联势力', type: 'multiselect', source: 'factions' },
      { key: 'relatedMissions', label: '关联任务', type: 'multiselect', source: 'missions' },
      { key: 'tags', label: '地点标签', type: 'tags' }
    ],
    terms: [
      { key: 'term', label: '术语名称', type: 'text', required: true },
      { key: 'category', label: '分类', type: 'text', placeholder: '制度 / 档案 / 技艺 / 仪式' },
      { key: 'definition', label: '释义', type: 'textarea', rows: 5 },
      { key: 'relatedEntries', label: '关联档案', type: 'multiselect', source: 'all', hint: '可关联人物、事件、势力、星系、星球、术语或其他术语。' }
    ],
    documents: [
      { key: 'title', label: '文献标题', type: 'text', required: true },
      { key: 'type', label: '文献类型', type: 'select', options: ['信件', '公告', '日记', '通缉令', '报纸', '特殊档案'], hint: '类型决定展示方式：信封、卷轴、日记页、通缉令、报纸版式或特殊档案。' },
      { key: 'code', label: '文献编码', type: 'text', required: true, placeholder: 'DOC-NP-001', hint: '全站唯一，可编辑；重复编码会被阻止保存。' },
      { key: 'locationId', label: '关联地点', type: 'select', source: 'locations', hint: '可选；显示三级地点路径。' },
      { key: 'locationNote', label: '地点补充说明', type: 'text', placeholder: '例如：档案馆地下七层' },
      { key: 'from', label: '寄件 / 发布者', type: 'text', placeholder: '例如：常轨议会 · 分类处' },
      { key: 'to', label: '收件 / 对象', type: 'text', placeholder: '例如：全城治安岗' },
      { key: 'dateLabel', label: '日期标签', type: 'text', placeholder: 'UST 4821.12.02', hint: '请使用 UST 格式，例如 UST 4821.12.02。' },
      { key: 'ustYear', label: 'UST 年', type: 'number', min: 1, max: 9999, placeholder: '3066', hint: '用于年份筛选与时间排序；年代不详可留空。' },
      { key: 'ustMonth', label: 'UST 月', type: 'number', min: 1, max: 12, placeholder: '8' },
      { key: 'ustDay', label: 'UST 日', type: 'number', min: 1, max: 31, placeholder: '4' },
      {
        key: 'datePrecision',
        label: '日期精度',
        type: 'select',
        options: [
          { value: 'day', label: '精确到日' },
          { value: 'month', label: '精确到月' },
          { value: 'year', label: '仅年份' },
          { value: 'approx', label: '约数' },
          { value: 'unknown', label: '年代不详' }
        ]
      },
      { key: 'body', label: '正文（信件 / 公告 / 日记 / 通缉令 / 特殊档案）', type: 'textarea', rows: 10, hint: '信件会在拆封后显示；其余类型直接展示正文。报纸使用下方「报纸版块」与「版面图片」。' },
      { key: 'summary', label: '特殊档案摘要', type: 'textarea', rows: 2, hint: '一句话摘要；特殊档案卡片与详情页顶部使用。' },
      { key: 'uncertaintyNote', label: '特殊档案 · 不确定性说明', type: 'text', placeholder: '来源不明 / 无法确认记录者', hint: '以页边批注样式显示；可留空。' },
      { key: 'classified', label: '特殊档案标记为绝密字段', type: 'checkbox', hint: '开启后，脱敏导出会将正文、摘要与不确定性说明替换为 [REDACTED]。' },
      { key: 'newspaperName', label: '报纸名称', type: 'text', placeholder: '星环晚报' },
      { key: 'issueLabel', label: '报纸期号', type: 'text', placeholder: 'UST 3066.08.04 期' },
      { key: 'edition', label: '版次', type: 'text', placeholder: '第 1 版' },
      { key: 'mastheadNote', label: '报头刊语 / 版次说明', type: 'text', placeholder: '第 1 版 · 今日纸页略有潮气' },
      { key: 'headline', label: '报纸头条（旧版兼容）', type: 'text', placeholder: '头条标题' },
      { key: 'subheadline', label: '报纸副标题（旧版兼容）', type: 'text', placeholder: '副标题' },
      { key: 'sections', label: '报纸板块', type: 'newspaperSections', hint: '板块可增删、重命名与上下移动；板块内内容块同样可排序。' },
      { key: 'images', label: '特殊档案图片', type: 'documentImages', hint: '报纸图片请在板块内容块中维护；此字段用于特殊档案。' },
      { key: 'relatedCharacters', label: '关联人物', type: 'multiselect', source: 'characters', hint: '通缉令会用第一位关联人物生成肖像占位。' },
      { key: 'relatedEvents', label: '关联事件', type: 'multiselect', source: 'events' },
      { key: 'relatedPlanets', label: '关联星球', type: 'multiselect', source: 'planets' },
      { key: 'tags', label: '文献标签', type: 'tags' }
    ],
    missions: [
      { key: 'taskName', label: '任务名称', type: 'text', required: true, placeholder: '温室失温事件' },
      { key: 'missionLocation', label: '任务地点', type: 'missionLocation', hint: '星系与星球联动；可只选择星系。' },
      { key: 'locationId', label: '精确地点', type: 'select', source: 'locations', hint: '可选；指向地点档案，形成完整三级路径。' },
      { key: 'locationNote', label: '地点补充说明', type: 'text', placeholder: '例如：雾森温室第四排长桌' },
      { key: 'executorIds', label: '任务执行者', type: 'multiselect', source: 'characters', hint: '可以多选；执行者会反查「参与任务」。' },
      { key: 'content', label: '任务内容', type: 'textarea', rows: 5, hint: '任务要求与目标；绝密封存任务不会在阅读模式展示。' },
      { key: 'process', label: '任务过程', type: 'textarea', rows: 5 },
      { key: 'result', label: '任务结果', type: 'textarea', rows: 4, hint: '填写后状态自动标记为「已完成」；留空显示「进行中」。' },
      { key: 'reward', label: '任务奖励', type: 'textarea', rows: 3 },
      { key: 'classified', label: '绝密封存', type: 'checkbox', hint: '开启后阅读模式一律以封条呈现，列表只显示任务编号与「封存」。' },
      { key: 'classifiedHint', label: '封存提示', type: 'text', placeholder: '权限不足 · 本任务档案封存中', hint: '封存状态下显示的拒绝提示。' },
      { key: 'ustYear', label: 'UST 年', type: 'number', min: 1, max: 9999, placeholder: '4821' },
      { key: 'ustMonth', label: 'UST 月', type: 'number', min: 1, max: 12, placeholder: '11' },
      { key: 'ustDay', label: 'UST 日', type: 'number', min: 1, max: 31, placeholder: '3' },
      {
        key: 'datePrecision',
        label: '日期精度',
        type: 'select',
        options: [
          { value: 'day', label: '精确到日' },
          { value: 'month', label: '精确到月' },
          { value: 'year', label: '仅年份' },
          { value: 'approx', label: '约数' },
          { value: 'unknown', label: '年代不详' }
        ]
      },
      { key: 'relatedEvents', label: '关联事件', type: 'multiselect', source: 'events', hint: '事件页会反查「关联任务」。' },
      { key: 'tags', label: '任务标签', type: 'tags' }
    ]
  };

  let current = null;
  let pendingImport = null;
  let drawer = null;

  /* ------------------------------------------------------------------ */
  /* 工具                                                                */
  /* ------------------------------------------------------------------ */

  function esc(value) {
    return String(value === null || typeof value === 'undefined' ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);
  }

  function clone(value) {
    if (typeof structuredClone === 'function') {
      try { return structuredClone(value); } catch (_) { /* fall through */ }
    }
    return JSON.parse(JSON.stringify(value));
  }

  function parseTags(value) {
    return Array.from(new Set(String(value || '').split(/[,，、;；\n]+/).map((tag) => tag.trim()).filter(Boolean)));
  }

  function hexColor(value, fallback) {
    const text = String(value || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(text)) return text.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(text)) return `#${text.slice(1).split('').map((char) => char + char).join('')}`.toLowerCase();
    return fallback || '#6d1f2b';
  }

  function titleOf(type, item) {
    if (!item) return '';
    if (type === 'secret') return item.codename || 'M004';
    if (type === 'characters') return item.name;
    if (type === 'events') return item.title;
    if (type === 'galaxies' || type === 'planets' || type === 'locations') return item.name || item.code;
    if (type === 'missions') return item.taskName || item.id;
    if (type === 'terms') return item.term;
    return item.title || item.name || '';
  }

  function optionSub(type, item) {
    if (type === 'characters') return `NO. ${item.archiveNo || '—'} · ${item.title || '职业未记'}`;
    if (type === 'events') return `${App.formatUST(item)}${item.dateNote ? ` · ${item.dateNote}` : ''}`;
    if (type === 'factions') return item.motto || `${item.members.length} 位成员`;
    if (type === 'galaxies') return `${item.code || '未编号'} · ${item.alias || '无代称'}`;
    if (type === 'planets') return `${item.code || '未编号'} · ${item.type || '类型未记'}`;
    if (type === 'locations') return `${item.code || '未编码'} · ${item.type || '类型未记'}`;
    if (type === 'missions') return `${App.formatUST(item)} · ${item.classified ? '封存' : '任务'}`;
    if (type === 'terms') return item.category || '未分类';
    return '';
  }

  function nextArchiveNo() {
    const max = App.world.characters.reduce((highest, character) => {
      const value = parseInt(character.archiveNo, 10);
      return Number.isFinite(value) ? Math.max(highest, value) : highest;
    }, 0);
    return String(max + 1).padStart(3, '0');
  }

  function defaultsFor(type) {
    if (type === 'secret') {
      return { ...clone(App.world.secretProfile) };
    }
    if (type === 'characters') {
      return {
        archiveNo: nextArchiveNo(),
        hobbies: [],
        personalityTags: [],
        story: [],
        appearance: '',
        unlockStages: [1, 2, 3, 4].map((level) => ({ level, label: `第${['一', '二', '三', '四'][level - 1]}阶段`, text: '' })),
        soulPainting: { title: '', painter: '', note: '' },
        exclusiveGame: { title: '', designer: '', progress: 0, note: '' },
        ifIdentities: [],
        past: '',
        skills: [],
        characterTerms: [],
        highlightWords: [],
        relatedFactions: [],
        relationships: [],
        tags: [],
        accentColor: '#6d1f2b',
        sealText: '档',
        stampText: '已归档'
      };
    }
    if (type === 'events') {
      return {
        summary: '',
        detail: '',
        ustYear: '',
        ustMonth: '',
        ustDay: '',
        datePrecision: 'day',
        dateNote: '',
        ustYearEnd: '',
        ustMonthEnd: '',
        ustDayEnd: '',
        location: { galaxyId: '', planetId: '' },
        relatedCharacters: [],
        relatedFactions: [],
        tags: []
      };
    }
    if (type === 'factions') {
      return { members: [], allies: [], rivals: [], tags: [] };
    }
    if (type === 'galaxies') {
      return {
        code: App.suggestGalaxyCode('M') || '',
        alias: '',
        name: '',
        description: '',
        tags: [],
        forceDraft: false
      };
    }
    if (type === 'planets') {
      const galaxyId = App.world.galaxies[0] ? App.world.galaxies[0].id : '';
      return {
        code: App.suggestPlanetCode(galaxyId, 'b') || '',
        name: '',
        galaxyId,
        type: '',
        description: '',
        tags: [],
        forceDraft: false
      };
    }
    if (type === 'locations') {
      const planet = App.world.planets[0] || null;
      const planetId = planet ? planet.id : '';
      const count = App.world.locations.filter((location) => location.planetId === planetId).length;
      return {
        code: planet ? `LOC-${planet.code}-${String(count + 1).padStart(2, '0')}` : 'LOC-—',
        name: '',
        planetId,
        type: '其他',
        description: '',
        relatedEvents: [],
        relatedFactions: [],
        relatedMissions: [],
        tags: []
      };
    }
    if (type === 'terms') {
      return { category: '未分类', relatedEntries: [] };
    }
    if (type === 'documents') {
      return {
        type: '信件',
        code: App.nextDocumentCode ? App.nextDocumentCode('信件') : 'DOC-LT-001',
        locationId: '',
        from: '',
        to: '',
        dateLabel: '',
        ustYear: '',
        ustMonth: '',
        ustDay: '',
        datePrecision: 'day',
        body: '',
        summary: '',
        uncertaintyNote: '',
        classified: false,
        newspaperName: '',
        issueLabel: '',
        edition: '',
        headline: '',
        subheadline: '',
        mastheadNote: '',
        sections: [],
        bodySections: [],
        images: [],
        relatedCharacters: [],
        relatedEvents: [],
        relatedPlanets: [],
        tags: []
      };
    }
    if (type === 'missions') {
      return {
        galaxyId: '',
        planetId: '',
        locationNote: '',
        executorIds: [],
        content: '',
        process: '',
        result: '',
        reward: '',
        classified: false,
        classifiedHint: '权限不足 · 本任务档案封存中',
        ustYear: '',
        ustMonth: '',
        ustDay: '',
        datePrecision: 'day',
        relatedEvents: [],
        tags: []
      };
    }
    return {};
  }

  function valuesForOverview() {
    return {
      worldName: App.world.meta.worldName,
      tagline: App.world.meta.tagline,
      version: App.world.meta.version,
      title: App.world.overview.title,
      subtitle: App.world.overview.subtitle,
      sections: clone(App.world.overview.sections)
    };
  }

  function entityLabel(type) {
    return TYPE_LABELS[type] || '档案';
  }

  function getField(type, key) {
    return (FIELDS[type] || []).find((field) => field.key === key);
  }

  function documentImageRow(image, index) {
    const item = image && typeof image === 'object' ? image : {};
    const src = String(item.src || '');
    const align = ['full', 'left', 'right'].includes(item.align) ? item.align : 'full';
    return `<div class="doc-image-row" data-doc-image-row>
      <div class="doc-image-preview ${src ? 'has-image' : ''}" data-doc-image-preview>${src ? `<img src="${esc(src)}" alt="版面图预览">` : '<span>版面图</span>'}</div>
      <div class="doc-image-fields">
        <label class="object-field"><span>图片 URL 或 base64</span><input type="text" data-doc-image-src value="${esc(src)}" placeholder="https://… 或上传后自动填入"></label>
        <label class="object-field"><span>图注</span><input type="text" data-doc-image-caption value="${esc(item.caption || '')}" placeholder="待补充版面图"></label>
        <div class="doc-image-row-foot">
          <label class="object-field object-field--compact"><span>排版</span><select data-doc-image-align><option value="full" ${align === 'full' ? 'selected' : ''}>通栏 full</option><option value="left" ${align === 'left' ? 'selected' : ''}>左环绕 left</option><option value="right" ${align === 'right' ? 'selected' : ''}>右环绕 right</option></select></label>
          <label class="file-inline"><span>上传本地图片</span><input type="file" accept="image/*" data-doc-image-file></label>
          <button type="button" class="row-remove" data-remove-doc-image aria-label="移除这张图片">×</button>
        </div>
      </div>
    </div>`;
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//i.test(file.type)) {
        reject(new Error('请选择图片文件。'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('图片读取失败。'));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error('图片解析失败。'));
        image.onload = () => {
          const maxSide = 1400;
          const ratio = Math.min(1, maxSide / Math.max(image.width, image.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.width * ratio));
          canvas.height = Math.max(1, Math.round(image.height * ratio));
          const context = canvas.getContext('2d');
          if (!context) { reject(new Error('浏览器无法处理这张图片。')); return; }
          context.fillStyle = '#f3e8cc';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        image.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function updateDocumentImagePreview(row) {
    if (!row) return;
    const src = row.querySelector('[data-doc-image-src]')?.value.trim() || '';
    const preview = row.querySelector('[data-doc-image-preview]');
    if (!preview) return;
    preview.classList.toggle('has-image', Boolean(src));
    preview.innerHTML = src ? `<img src="${esc(src)}" alt="版面图预览">` : '<span>版面图</span>';
  }

  function documentImagesField(field, value) {    const rows = Array.isArray(value) && value.length ? value : [{ src: '', caption: '', align: 'full' }];
    return `<div class="form-field form-field--document-images" data-field-wrap="${field.key}">
      <span class="field-label">${esc(field.label)}</span>
      ${field.hint ? `<p class="field-hint">${esc(field.hint)}</p>` : ''}
      <p class="field-note image-storage-note">图片将存入浏览器本地，建议单张小于 500KB；数据请定期导出备份。</p>
      <div class="doc-image-list" data-doc-images>${rows.map(documentImageRow).join('')}</div>
      <button type="button" class="row-add" data-add-doc-image>＋ 添加版面图片</button>
      <p class="field-error" data-error-for="${field.key}"></p>
    </div>`;
  }

  function locationPlanetField(field) {
    const planetId = current && current.values ? String(current.values.planetId || '') : '';
    const planet = App.world.planets.find((item) => item.id === planetId);
    const galaxyId = planet ? planet.galaxyId : '';
    const planets = App.world.planets.filter((item) => !galaxyId || item.galaxyId === galaxyId);
    return `<div class="form-field form-field--location" data-field-wrap="${field.key}">
      <span class="field-label">${esc(field.label)}</span>
      ${field.hint ? `<p class="field-hint">${esc(field.hint)}</p>` : ''}
      <div class="location-selects">
        <label class="location-select"><span>星系</span><select data-location-galaxy><option value="">— 选择星系 —</option>${App.world.galaxies.map((galaxy) => `<option value="${esc(galaxy.id)}" ${galaxy.id === galaxyId ? 'selected' : ''}>${esc(galaxy.alias || galaxy.name)} · ${esc(galaxy.code)}</option>`).join('')}</select></label>
        <label class="location-select"><span>星球</span><select data-location-planet>${planets.map((item) => `<option value="${esc(item.id)}" ${item.id === planetId ? 'selected' : ''}>${esc(item.code)} · ${esc(item.name)}</option>`).join('')}</select></label>
      </div>
      <p class="field-error" data-error-for="${field.key}"></p>
    </div>`;
  }

  function newspaperBlockRow(block) {
    const item = block && typeof block === 'object' ? block : {};
    const blockType = ['headline', 'article', 'image', 'quote', 'notice', 'ad', 'divider'].includes(item.blockType) ? item.blockType : 'article';
    const images = Array.isArray(item.images) && item.images.length ? item.images : [{}];
    return `<div class="np-block" data-np-block>
      <div class="np-block-head">
        <label><span>内容块类型</span><select data-np-block-type>${['headline', 'article', 'image', 'quote', 'notice', 'ad', 'divider'].map((type) => `<option value="${type}" ${type === blockType ? 'selected' : ''}>${type}</option>`).join('')}</select></label>
        <span class="np-block-tools"><button type="button" data-np-move="up" aria-label="上移内容块">↑</button><button type="button" data-np-move="down" aria-label="下移内容块">↓</button><button type="button" data-np-remove-block aria-label="删除内容块">×</button></span>
      </div>
      <label><span>标题</span><input type="text" data-np-block-title value="${esc(item.title || '')}"></label>
      <label><span>副标题</span><input type="text" data-np-block-subtitle value="${esc(item.subtitle || '')}"></label>
      <label><span>正文</span><textarea rows="4" data-np-block-body>${esc(item.body || '')}</textarea></label>
      <div class="np-block-images"><span>图片</span><div class="doc-image-list" data-np-block-images>${images.map(documentImageRow).join('')}</div><button type="button" class="row-add" data-add-np-block-image>＋ 添加图片</button></div>
    </div>`;
  }

  function newspaperSectionRow(section) {
    const item = section && typeof section === 'object' ? section : {};
    const layout = ['full', 'two-column', 'sidebar'].includes(item.layout) ? item.layout : 'full';
    const blocks = Array.isArray(item.blocks) && item.blocks.length ? item.blocks : [{}];
    return `<div class="np-section-editor" data-np-section>
      <div class="np-section-editor-head">
        <input type="text" data-np-section-name value="${esc(item.sectionName || '')}" placeholder="板块名称，如：头版">
        <select data-np-section-layout><option value="full" ${layout === 'full' ? 'selected' : ''}>通栏 full</option><option value="two-column" ${layout === 'two-column' ? 'selected' : ''}>两栏 two-column</option><option value="sidebar" ${layout === 'sidebar' ? 'selected' : ''}>侧栏 sidebar</option></select>
        <span class="np-block-tools"><button type="button" data-np-move="up" aria-label="上移板块">↑</button><button type="button" data-np-move="down" aria-label="下移板块">↓</button><button type="button" data-np-remove-section aria-label="删除板块">×</button></span>
      </div>
      <div class="np-block-list" data-np-blocks>${blocks.map(newspaperBlockRow).join('')}</div>
      <button type="button" class="row-add" data-add-np-block>＋ 添加内容块</button>
    </div>`;
  }

  function newspaperSectionsField(field, value) {
    const sections = Array.isArray(value) && value.length ? value : [{ sectionName: '头版', layout: 'full', blocks: [{}] }];
    return `<div class="form-field form-field--newspaper" data-field-wrap="${field.key}">
      <span class="field-label">${esc(field.label)}</span>
      ${field.hint ? `<p class="field-hint">${esc(field.hint)}</p>` : ''}
      <div class="np-section-list" data-np-sections>${sections.map(newspaperSectionRow).join('')}</div>
      <button type="button" class="row-add" data-add-np-section>＋ 添加板块</button>
      <p class="field-error" data-error-for="${field.key}"></p>
    </div>`;
  }

  function collectNewspaperSections(form) {
    return Array.from(form.querySelectorAll('[data-np-section]')).map((section, sectionIndex) => ({
      sectionName: section.querySelector('[data-np-section-name]')?.value.trim() || '',
      layout: section.querySelector('[data-np-section-layout]')?.value || 'full',
      order: sectionIndex + 1,
      blocks: Array.from(section.querySelectorAll('[data-np-block]')).map((block, blockIndex) => ({
        blockType: block.querySelector('[data-np-block-type]')?.value || 'article',
        title: block.querySelector('[data-np-block-title]')?.value.trim() || '',
        subtitle: block.querySelector('[data-np-block-subtitle]')?.value.trim() || '',
        body: block.querySelector('[data-np-block-body]')?.value.trim() || '',
        images: Array.from(block.querySelectorAll('[data-doc-image-row]')).map((row) => ({
          src: row.querySelector('[data-doc-image-src]')?.value.trim() || '',
          caption: row.querySelector('[data-doc-image-caption]')?.value.trim() || '',
          align: row.querySelector('[data-doc-image-align]')?.value || 'full'
        })).filter((image) => image.src || image.caption),
        order: blockIndex + 1
      })).filter((block) => block.blockType === 'divider' || block.title || block.body || block.images.length)
    })).filter((section) => section.sectionName || section.blocks.length);
  }

  function missionLocationField(field) {
    const galaxyId = current && current.values ? String(current.values.galaxyId || '') : '';
    const planetId = current && current.values ? String(current.values.planetId || '') : '';
    const planets = App.world.planets.filter((planet) => !galaxyId || planet.galaxyId === galaxyId);
    return `<div class="form-field form-field--location" data-field-wrap="${field.key}">
      <span class="field-label">${esc(field.label)}</span>
      ${field.hint ? `<p class="field-hint">${esc(field.hint)}</p>` : ''}
      <div class="location-selects">
        <label class="location-select"><span>星系</span><select data-mission-galaxy><option value="">— 选择星系 —</option>${App.world.galaxies.map((galaxy) => `<option value="${esc(galaxy.id)}" ${galaxy.id === galaxyId ? 'selected' : ''}>${esc(galaxy.alias || galaxy.name)} · ${esc(galaxy.code)}</option>`).join('')}</select></label>
        <label class="location-select"><span>星球</span><select data-mission-planet><option value="">星系级任务（不指定星球）</option>${planets.map((planet) => `<option value="${esc(planet.id)}" ${planet.id === planetId ? 'selected' : ''}>${esc(planet.code)} · ${esc(planet.name)}</option>`).join('')}</select></label>
      </div>
      <p class="field-error" data-error-for="${field.key}"></p>
    </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* 表单渲染                                                            */
  /* ------------------------------------------------------------------ */

  function renderField(field, value) {
    const hintId = `hint-${field.key}`;
    const errorId = `error-${field.key}`;
    const describedBy = field.hint ? `${hintId} ${errorId}` : errorId;
    const required = Boolean(field.required);
    const requiredMark = required ? '<span class="req" aria-hidden="true">*</span>' : '';
    const grouped = field.type === 'pairs' || field.type === 'paragraphs' || field.type === 'relations'
      || field.type === 'eventLocation' || field.type === 'galaxyCode' || field.type === 'planetCode'
      || field.type === 'unlockStages' || field.type === 'soulPainting' || field.type === 'exclusiveGame'
      || field.type === 'documentImages' || field.type === 'missionLocation'
      || field.type === 'locationPlanet' || field.type === 'newspaperSections';
    const label = grouped
      ? `<span class="field-label">${esc(field.label)}${requiredMark}</span>`
      : `<label class="field-label" for="field-${field.key}">${esc(field.label)}${requiredMark}</label>`;
    const hint = field.hint ? `<p class="field-hint" id="${hintId}">${esc(field.hint)}</p>` : '';
    const error = `<p class="field-error" id="${errorId}" data-error-for="${field.key}"></p>`;

    if (field.type === 'relations') {
      const rows = Array.isArray(value) && value.length ? value : [{}];
      return `<div class="form-field form-field--rows" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="relation-rows" data-relations="${field.key}">
          ${rows.map((row) => relationRow(field, row)).join('')}
        </div>
        <button type="button" class="row-add" data-add-relation="${field.key}">＋ ${esc(field.addLabel || '添加关系')}</button>
        ${error}
      </div>`;
    }

    if (field.type === 'multiselect') {
      let multiMarkup = '';
      try {
        multiMarkup = renderMultiselect(field, Array.isArray(value) ? value : []);
      } catch (error) {
        console.error(`[关联选择器] 字段 ${field.key} 渲染失败`, error);
        multiMarkup = '<p class="no-options form-render-error">此部分渲染失败，请检查数据</p>';
      }
      return `<fieldset class="form-field form-field--multiselect" data-field-wrap="${field.key}" aria-describedby="${describedBy}">
        <legend class="field-label">${esc(field.label)}${requiredMark}</legend>
        ${hint}
        <div class="multi-list">${multiMarkup}</div>
        ${error}
      </fieldset>`;
    }

    if (field.type === 'tags') {
      const text = Array.isArray(value) ? value.join('，') : '';
      return `<div class="form-field" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <textarea id="field-${field.key}" name="${field.key}" rows="3" aria-describedby="${describedBy}">${esc(text)}</textarea>
        ${error}
      </div>`;
    }

    if (field.type === 'number') {
      return `<div class="form-field" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <input id="field-${field.key}" name="${field.key}" type="number" inputmode="numeric" value="${esc(value)}" min="${field.min || ''}" max="${field.max || ''}" step="1" placeholder="${esc(field.placeholder || '')}" aria-describedby="${describedBy}" ${required ? 'aria-required="true"' : ''}>
        ${error}
      </div>`;
    }

    if (field.type === 'checkbox') {
      return `<div class="form-field form-field--checkbox" data-field-wrap="${field.key}">
        <label class="checkbox-control" for="field-${field.key}">
          <input id="field-${field.key}" name="${field.key}" type="checkbox" ${value ? 'checked' : ''} aria-describedby="${describedBy}">
          <span>${esc(field.label)}</span>
        </label>
        ${hint}
        ${error}
      </div>`;
    }

    if (field.type === 'galaxyCode' || field.type === 'planetCode') {
      return `<div class="form-field" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="code-control">
          <input id="field-${field.key}" name="${field.key}" type="text" value="${esc(value)}" placeholder="${field.type === 'galaxyCode' ? 'M207' : 'b042'}" autocomplete="off" spellcheck="false" aria-describedby="${describedBy}">
          <button type="button" class="code-suggest" data-suggest-code="${field.type === 'galaxyCode' ? 'galaxy' : 'planet'}">建议编号</button>
        </div>
        ${error}
      </div>`;
    }

    if (field.type === 'eventLocation') {
      const location = value && typeof value === 'object' ? value : {};
      const galaxyId = String(location.galaxyId || '');
      const planetId = String(location.planetId || '');
      const galaxyOptions = App.world.galaxies.map((galaxy) => `<option value="${esc(galaxy.id)}" ${galaxy.id === galaxyId ? 'selected' : ''}>${esc(galaxy.alias || galaxy.name)} · ${esc(galaxy.code)}</option>`).join('');
      const planets = App.world.planets.filter((planet) => !galaxyId || planet.galaxyId === galaxyId);
      const planetOptions = planets.map((planet) => `<option value="${esc(planet.id)}" ${planet.id === planetId ? 'selected' : ''}>${esc(planet.code)} · ${esc(planet.name)}</option>`).join('');
      const locationId = String(location.locationId || '');
      const locationOptions = App.world.locations.filter((item) => !planetId || item.planetId === planetId).map((item) => `<option value="${esc(item.id)}" ${item.id === locationId ? 'selected' : ''}>${esc(item.code)} · ${esc(item.name)}</option>`).join('');
      const quickGalaxyOptions = App.world.galaxies.map((galaxy) => `<option value="${esc(galaxy.id)}" ${galaxy.id === galaxyId ? 'selected' : ''}>${esc(galaxy.alias || galaxy.name)} · ${esc(galaxy.code)}</option>`).join('');
      return `<div class="form-field form-field--location" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="location-selects">
          <label class="location-select"><span>星系</span><select data-location-galaxy aria-label="事件所属星系"><option value="">— 选择星系 —</option>${galaxyOptions}</select></label>
          <label class="location-select"><span>星球</span><select data-location-planet aria-label="事件所属星球"><option value="">星系级事件（不指定星球）</option>${planetOptions}</select></label>
          <label class="location-select"><span>地点</span><select data-location-id aria-label="事件所属地点"><option value="">星球级地点（不指定地点）</option>${locationOptions}</select></label>
        </div>
        <details class="quick-create">
          <summary>＋ 新建星系 / 星球</summary>
          <div class="quick-create-grid">
            <label><span>类型</span><select data-quick-kind><option value="galaxy">星系</option><option value="planet">星球</option></select></label>
            <label><span>编号</span><input type="text" data-quick-code placeholder="M208 / b044" autocomplete="off" spellcheck="false"></label>
            <label><span>名称</span><input type="text" data-quick-name placeholder="名称" autocomplete="off"></label>
            <label><span>代称（星系）</span><input type="text" data-quick-alias placeholder="代称" autocomplete="off"></label>
            <label><span>所属星系（星球）</span><select data-quick-galaxy><option value="">— 选择星系 —</option>${quickGalaxyOptions}</select></label>
            <button type="button" class="btn btn-ghost" data-quick-create>建立并选中</button>
          </div>
          <p class="field-error" data-quick-error></p>
        </details>
        ${error}
      </div>`;
    }

    if (field.type === 'unlockStages') {
      const rows = Array.isArray(value) ? value : [];
      const levels = [1, 2, 3, 4];
      return `<div class="form-field form-field--unlock" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="unlock-form-list">
          ${levels.map((level) => {
            const row = rows.find((item) => Number(item.level) === level) || {};
            return `<div class="unlock-form-row" data-unlock-form-row="${level}">
              <div class="unlock-form-head"><span>第${['一', '二', '三', '四'][level - 1]}阶段</span><button type="button" class="text-link" data-clear-unlock-stage="${level}">清空本阶段</button></div>
              <textarea rows="3" data-unlock-text="${level}" placeholder="第${['一', '二', '三', '四'][level - 1]}阶段的解锁文字……">${esc(row.text || '')}</textarea>
            </div>`;
          }).join('')}
        </div>
        <button type="button" class="row-add" data-clear-unlock-all>清空全部阶段</button>
        ${error}
      </div>`;
    }

    if (field.type === 'soulPainting') {
      const painting = value && typeof value === 'object' ? value : {};
      return `<div class="form-field" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="object-grid">
          <label class="object-field"><span>画作名称</span><input type="text" data-soul-field="title" value="${esc(painting.title || '')}" placeholder="烛光晚餐"></label>
          <label class="object-field"><span>灵魂画师</span><input type="text" data-soul-field="painter" value="${esc(painting.painter || '')}" placeholder="灵魂画师"></label>
          <label class="object-field object-field--wide"><span>画作说明</span><textarea rows="3" data-soul-field="note" placeholder="画面描述或可选说明……">${esc(painting.note || '')}</textarea></label>
        </div>
        ${error}
      </div>`;
    }

    if (field.type === 'exclusiveGame') {
      const game = value && typeof value === 'object' ? value : {};
      const progress = Math.max(0, Math.min(100, Number(game.progress) || 0));
      return `<div class="form-field" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="object-grid">
          <label class="object-field"><span>游戏名称</span><input type="text" data-game-field="title" value="${esc(game.title || '')}" placeholder="冰原生存模拟器"></label>
          <label class="object-field"><span>游戏设计师</span><input type="text" data-game-field="designer" value="${esc(game.designer || '')}" placeholder="游戏设计师"></label>
          <label class="object-field object-field--wide"><span>游戏简介</span><textarea rows="3" data-game-field="note" placeholder="游戏简介或可选说明……">${esc(game.note || '')}</textarea></label>
          <div class="object-field object-field--wide game-progress-form">
            <span>进度</span>
            <div class="progress-form-row">
              <input type="range" min="0" max="100" step="1" value="${progress}" data-game-progress-range aria-label="游戏进度滑块">
              <input type="number" min="0" max="100" step="1" value="${progress}" data-game-progress-number aria-label="游戏进度数字">
              <b data-game-progress-output>${progress}%</b>
            </div>
          </div>
        </div>
        ${error}
      </div>`;
    }

    if (field.type === 'textarea') {
      return `<div class="form-field" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <textarea id="field-${field.key}" name="${field.key}" rows="${field.rows || 5}" aria-describedby="${describedBy}" ${required ? 'aria-required="true"' : ''}>${esc(value)}</textarea>
        ${error}
      </div>`;
    }

    if (field.type === 'select') {
      const currentValue = String(value === null || typeof value === 'undefined' ? '' : value);
      const rawOptions = field.source
        ? (App.world[field.source] || []).map((item) => ({
          value: item.id,
          label: `${titleOf(field.source, item)}${field.source === 'galaxies' ? ` · ${item.code}` : ''}`
        }))
        : (field.options || []);
      const options = rawOptions.map((option) => {
        const optionValue = typeof option === 'string' ? option : option.value;
        const optionLabel = typeof option === 'string' ? option : option.label;
        return `<option value="${esc(optionValue)}" ${optionValue === currentValue ? 'selected' : ''}>${esc(optionLabel)}</option>`;
      }).join('');
      return `<div class="form-field" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <select id="field-${field.key}" name="${field.key}" aria-describedby="${describedBy}" ${required ? 'aria-required="true"' : ''}>${options}</select>
        ${error}
      </div>`;
    }

    if (field.type === 'color') {
      const color = hexColor(value);
      return `<div class="form-field" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="color-control" style="--swatch:${color}">
          <input id="field-${field.key}" name="${field.key}" type="color" value="${color}" aria-describedby="${describedBy}">
          <code data-color-output>${color}</code>
        </div>
        ${error}
      </div>`;
    }

    if (field.type === 'paragraphs') {
      const paragraphs = Array.isArray(value) && value.length ? value : [''];
      return `<div class="form-field form-field--rows" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="paragraph-rows" data-paragraphs="${field.key}">
          ${paragraphs.map((paragraph, index) => paragraphRow(field, paragraph, index)).join('')}
        </div>
        <button type="button" class="row-add" data-add-para="${field.key}">＋ ${esc(field.addLabel || '添加段落')}</button>
        ${error}
      </div>`;
    }

    if (field.type === 'documentImages') {
      return documentImagesField(field, value);
    }

    if (field.type === 'missionLocation') {
      return missionLocationField(field);
    }

    if (field.type === 'locationPlanet') {
      return locationPlanetField(field);
    }

    if (field.type === 'newspaperSections') {
      return newspaperSectionsField(field, value);
    }

    if (field.type === 'pairs') {
      const rows = Array.isArray(value) && value.length ? value : [{}];
      return `<div class="form-field form-field--rows" data-field-wrap="${field.key}">
        ${label}
        ${hint}
        <div class="pair-rows" data-pairs="${field.key}">
          ${rows.map((row) => pairRow(field, row)).join('')}
        </div>
        <button type="button" class="row-add" data-add-pair="${field.key}">＋ ${esc(field.addLabel || '添加一行')}</button>
        ${error}
      </div>`;
    }

    const maxlength = field.maxlength ? ` maxlength="${Number(field.maxlength)}"` : '';
    return `<div class="form-field" data-field-wrap="${field.key}">
      ${label}
      ${hint}
      <input id="field-${field.key}" name="${field.key}" type="text" value="${esc(value)}" placeholder="${esc(field.placeholder || '')}" aria-describedby="${describedBy}" ${required ? 'aria-required="true"' : ''}${maxlength}>
      ${error}
    </div>`;
  }

  function relationTargetOptions(selectedId) {
    const currentId = current && current.type === 'characters' ? current.id : null;
    const characters = (App.world.characters || []).filter((character) => character.id !== currentId);
    const options = characters.map((character) => ({
      value: character.id,
      label: `${character.name || '未命名'} · NO. ${character.archiveNo || '—'}`
    }));
    if (selectedId && !options.some((option) => option.value === selectedId)) {
      options.unshift({ value: selectedId, label: `${selectedId}（已佚）` });
    }
    return options;
  }

  function relationRow(field, row) {
    const data = row && typeof row === 'object' ? row : {};
    const selectedTarget = String(data.targetId || '');
    const relationTypes = App.relationshipTypeList ? App.relationshipTypeList() : [];
    const selectedType = String(data.typeId || '') || (relationTypes.find((type) => type.name === data.type)?.id || '');
    const targetOptions = relationTargetOptions(selectedTarget);
    const targetHtml = [
      `<option value="">— 选择人物 —</option>`,
      ...targetOptions.map((option) => `<option value="${esc(option.value)}" ${option.value === selectedTarget ? 'selected' : ''}>${esc(option.label)}</option>`)
    ].join('');
    const typeHtml = relationTypes.map((type) => `<option value="${esc(type.id)}" ${type.id === selectedType ? 'selected' : ''}>${esc(type.name)}</option>`).join('');
    return `<div class="relation-row" data-relation-row>
      <div class="relation-row-grid">
        <label class="relation-field">
          <span>目标人物</span>
          <select data-relation-field="targetId" aria-label="关系目标人物">${targetHtml}</select>
        </label>
        <label class="relation-field">
          <span>关系类型</span>
          <select data-relation-field="typeId" aria-label="关系类型">${typeHtml}</select>
        </label>
        <label class="relation-field relation-field--note">
          <span>备注</span>
          <input type="text" data-relation-field="note" value="${esc(data.note || '')}" placeholder="这段关系的一个注脚……" aria-label="关系备注">
        </label>
      </div>
      <button type="button" class="row-remove" data-remove-row aria-label="移除这条关系">×</button>
    </div>`;
  }

  function paragraphRow(field, value, index) {
    return `<div class="paragraph-row" data-para-row>
      <span class="paragraph-index" aria-hidden="true">${index + 1}</span>
      <textarea rows="4" data-para-input aria-label="第 ${index + 1} 段" placeholder="第 ${index + 1} 段正文……">${esc(value)}</textarea>
      <button type="button" class="row-remove" data-remove-row aria-label="移除这一段落">×</button>
    </div>`;
  }

  function pairRow(field, row) {
    const data = row && typeof row === 'object' ? row : {};
    const inputs = field.fields.map((sub) => {
      const value = data[sub.key] || '';
      if (sub.multiline) {
        return `<label class="pair-field pair-field--wide">
          <span>${esc(sub.label)}</span>
          <textarea data-pair-field="${sub.key}" rows="${sub.rows || 3}" placeholder="${esc(sub.placeholder || '')}" aria-label="${esc(sub.label)}">${esc(value)}</textarea>
        </label>`;
      }
      return `<label class="pair-field">
        <span>${esc(sub.label)}</span>
        <input type="text" data-pair-field="${sub.key}" value="${esc(value)}" placeholder="${esc(sub.placeholder || '')}" aria-label="${esc(sub.label)}">
      </label>`;
    }).join('');
    return `<div class="pair-row" data-pair-row>
      <div class="pair-fields">${inputs}</div>
      <button type="button" class="row-remove" data-remove-row aria-label="移除这一行">×</button>
    </div>`;
  }

  function multiFieldValues(form, fieldKey) {
    return Array.from(form.querySelectorAll(`[data-multi-field="${fieldKey}"][aria-checked="true"]`))
      .map((option) => option.dataset.multiValue)
      .filter(Boolean);
  }

  function toggleMultiOption(option) {
    if (!option) return;
    const checked = option.getAttribute('aria-checked') !== 'true';
    option.setAttribute('aria-checked', checked ? 'true' : 'false');
    const fieldKey = option.dataset.multiField;
    if (current && current.values && fieldKey) {
      current.values[fieldKey] = multiFieldValues(option.closest('form') || document, fieldKey);
    }
  }

  function renderMultiselect(field, selected) {
    const selectedSet = new Set(Array.isArray(selected) ? selected : []);
    const groups = [];
    const known = new Set();
    const world = App.world && typeof App.world === 'object' ? App.world : {};
    const sourceTypes = field.source === 'all'
      ? ['characters', 'events', 'factions', 'galaxies', 'planets', 'locations', 'terms', 'missions']
      : [field.source];

    const safeOption = (type, item) => {
      if (!item || typeof item !== 'object' || !item.id) return null;
      known.add(item.id);
      let label = item.id;
      let sub = '';
      try { label = titleOf(type, item) || item.id; } catch (error) {
        console.error(`[关联选择器] 无法读取 ${type} 标题`, error, item);
        label = item.id;
      }
      try { sub = optionSub(type, item); } catch (error) {
        console.error(`[关联选择器] 无法读取 ${type} 摘要`, error, item);
        sub = '摘要读取失败';
      }
      return { value: item.id, label, sub };
    };

    sourceTypes.forEach((type) => {
      const rawItems = world[type];
      if (!Array.isArray(rawItems)) {
        console.error(`[关联选择器] 数据源 ${type} 缺失或不是数组，已降级为空列表。`);
        groups.push({ label: SOURCE_LABELS[type] || type, options: [], missingSource: true });
        return;
      }
      const options = rawItems.map((item) => safeOption(type, item)).filter(Boolean);
      if (!options.length) {
        groups.push({ label: SOURCE_LABELS[type] || type, options: [], empty: true });
        return;
      }
      groups.push({ label: SOURCE_LABELS[type] || type, options });
    });

    const missing = Array.from(selectedSet).filter((id) => !known.has(id));
    if (missing.length) {
      groups.push({
        label: '已佚关联',
        options: missing.map((id) => ({ value: id, label: id, sub: '关联档案已不存在', missing: true }))
      });
    }

    if (!groups.some((group) => group.options.length)) {
      return '<p class="no-options">暂无可选数据。请先在其他栏目建立档案，或检查关联数据源。</p>';
    }

    return groups.map((group) => {
      if (!group.options.length) {
        return `<div class="multi-group"><p class="multi-group-title">${esc(group.label)}</p><p class="no-options">暂无可选数据</p></div>`;
      }
      return `<div class="multi-group">
        <p class="multi-group-title">${esc(group.label)}</p>
        <div class="multi-options">
          ${group.options.map((option) => `<div class="multi-option ${option.missing ? 'is-missing' : ''}" role="checkbox" tabindex="0" aria-checked="${selectedSet.has(option.value) ? 'true' : 'false'}" data-multi-field="${esc(field.key)}" data-multi-value="${esc(option.value)}">
            <span class="multi-check" aria-hidden="true"></span>
            <span class="multi-copy"><b>${esc(option.label)}</b><small>${esc(option.sub)}</small></span>
          </div>`).join('')}
        </div>
      </div>`;
    }).join('');
  }

  function renderDrawer() {
    const type = current.type;
    const fields = Array.isArray(FIELDS[type]) ? FIELDS[type] : [];
    const isOverview = type === 'overview';
    const isSecret = type === 'secret';
    const isNew = current.isNew;
    const heading = isSecret
      ? '编辑面试官档案'
      : isOverview
        ? '编辑卷首总览'
        : isNew
          ? `新增${entityLabel(type)}`
          : `编辑${entityLabel(type)} · ${titleOf(type, current.item) || '未命名'}`;
    const sub = isSecret
      ? '绝密字段在此处可编辑；保存后阅读模式仍以涂黑条封存，刷新亦不默认明文。'
      : isOverview
        ? '修改档案名、卷首题词与四则总览。保存后全站页眉会一并更新。'
        : isNew
          ? '新档案会自动分配 ID。保存后立即写入当前浏览器的 localStorage。'
          : `正在修改 ${current.id}。保存后立即写入当前浏览器。`;
    const nextId = isOverview ? '卷首' : isSecret ? (current.values.codename || 'M004') : (current.id || App.nextId(type));

    drawer.innerHTML = `<div class="drawer-shell">
      <header class="drawer-head">
        <div>
          <p class="kicker">ARCHIVE EDITOR · 档案编辑</p>
          <h2 id="drawerTitle">${esc(heading)}</h2>
          <p class="drawer-sub">${esc(sub)}</p>
        </div>
        <button type="button" class="drawer-close" data-drawer-close aria-label="关闭编辑抽屉">${App.ICONS.close}</button>
      </header>
      <form id="entityForm" class="drawer-form" novalidate>
        <div class="form-fields">
          <p class="form-note"><span class="ink-dot" aria-hidden="true"></span>字段会根据类型自动生成。带 <b>*</b> 的为必填项。</p>
          ${fields.map((field) => {
            try {
              return renderField(field, current.values[field.key]);
            } catch (error) {
              console.error(`[编辑表单] 字段 ${field.key} 渲染失败`, error);
              return `<div class="form-field form-render-error" data-field-wrap="${field.key}">
                <span class="field-label">${esc(field.label)}</span>
                <p class="no-options">此部分渲染失败，请检查数据</p>
                <p class="field-error">此部分渲染失败，请检查数据</p>
              </div>`;
            }
          }).join('')}
        </div>
        <footer class="drawer-foot">
          <span class="id-preview">${isOverview ? '卷首 · 基础信息' : isSecret ? '绝密档案 · M004 · 仅编辑模式可读' : `ID · <code>${esc(nextId)}</code>${isNew ? '（保存后分配）' : ''}`}</span>
          <div class="drawer-actions">
            <button type="button" class="btn btn-ghost" data-drawer-close>取消</button>
            <button type="submit" class="btn btn-primary" id="saveEntityBtn">${App.ICONS.seal}<span>保存并入档</span></button>
          </div>
        </footer>
      </form>
    </div>`;

    drawer.setAttribute('aria-labelledby', 'drawerTitle');
    bindDrawerForm();
  }

  function rebuildEventLocationSelect(form, planetId) {
    const select = form.querySelector('[data-location-id]');
    if (!select) return;
    const locations = App.world.locations.filter((location) => !planetId || location.planetId === planetId);
    select.innerHTML = `<option value="">星球级地点（不指定地点）</option>${locations.map((location) => `<option value="${esc(location.id)}">${esc(location.code)} · ${esc(location.name)}</option>`).join('')}`;
  }

  function rebuildEventPlanetSelect(form, galaxyId, preferredPlanet) {
    const select = form.querySelector('[data-location-planet]');
    if (!select) return;
    const current = typeof preferredPlanet === 'string' ? preferredPlanet : select.value;
    const planets = App.world.planets.filter((planet) => !galaxyId || planet.galaxyId === galaxyId);
    select.innerHTML = `<option value="">星系级事件（不指定星球）</option>${planets.map((planet) => `<option value="${esc(planet.id)}">${esc(planet.code)} · ${esc(planet.name)}</option>`).join('')}`;
    select.value = planets.some((planet) => planet.id === current) ? current : '';
  }

  function rebuildLocationSelects(form, galaxyId, planetId) {
    const galaxySelect = form.querySelector('[data-location-galaxy]');
    if (galaxySelect) {
      galaxySelect.innerHTML = `<option value="">— 选择星系 —</option>${App.world.galaxies.map((galaxy) => `<option value="${esc(galaxy.id)}">${esc(galaxy.alias || galaxy.name)} · ${esc(galaxy.code)}</option>`).join('')}`;
      galaxySelect.value = galaxyId || '';
    }
    rebuildEventPlanetSelect(form, galaxyId || '', planetId || '');
    const quickGalaxy = form.querySelector('[data-quick-galaxy]');
    if (quickGalaxy) {
      quickGalaxy.innerHTML = `<option value="">— 选择星系 —</option>${App.world.galaxies.map((galaxy) => `<option value="${esc(galaxy.id)}">${esc(galaxy.alias || galaxy.name)} · ${esc(galaxy.code)}</option>`).join('')}`;
      quickGalaxy.value = galaxyId || '';
    }
  }

  function createQuickGeography(form, button) {
    const quick = button.closest('.quick-create');
    const error = quick ? quick.querySelector('[data-quick-error]') : null;
    const kind = quick?.querySelector('[data-quick-kind]')?.value || 'galaxy';
    const code = (quick?.querySelector('[data-quick-code]')?.value || '').trim();
    const name = (quick?.querySelector('[data-quick-name]')?.value || '').trim();
    const alias = (quick?.querySelector('[data-quick-alias]')?.value || '').trim();
    const galaxyId = quick?.querySelector('[data-quick-galaxy]')?.value || '';
    const fail = (message) => {
      if (error) error.textContent = message;
      App.notify(message, 'error');
    };
    if (error) error.textContent = '';
    if (!name) return fail('请先填写名称。');

    if (kind === 'galaxy') {
      if (!App.isValidGalaxyCode(code)) return fail('星系编号需为 1 个大写字母 + 3 位数字，例如 M208。');
      if (App.world.galaxies.some((galaxy) => galaxy.code === code)) return fail(`星系编号 ${code} 已被使用。`);
      const id = App.nextId('galaxies');
      App.world.galaxies.push({ id, code, alias, name, description: '', tags: [] });
      App.commit({ message: `星系「${name}」已建立并选中。` });
      rebuildLocationSelects(form, id, '');
      if (quick) quick.open = false;
      return;
    }

    if (!galaxyId || !App.world.galaxies.some((galaxy) => galaxy.id === galaxyId)) return fail('请先选择该星球所属的星系。');
    if (!App.isValidPlanetCode(code)) return fail('星球编号需为 1 个小写字母 + 3 或 4 位数字，例如 b044。');
    if (App.world.planets.some((planet) => planet.code === code && planet.galaxyId === galaxyId)) return fail(`该星系中已有编号 ${code}。`);
    const id = App.nextId('planets');
    App.world.planets.push({ id, code, name, galaxyId, type: '未分类星球', description: '', relatedEvents: [], tags: [] });
    App.commit({ message: `星球「${name}」已建立并选中。` });
    rebuildLocationSelects(form, galaxyId, id);
    if (quick) quick.open = false;
  }

  function validateCodeLive(form) {
    if (!current || (current.type !== 'galaxies' && current.type !== 'planets')) return;
    const input = form.querySelector('input[name="code"]');
    const wrap = form.querySelector('[data-field-wrap="code"]');
    if (!input || !wrap) return;
    const code = input.value.trim();
    const valid = current.type === 'galaxies' ? App.isValidGalaxyCode(code) : App.isValidPlanetCode(code);
    const forced = Boolean(form.querySelector('input[name="forceDraft"]')?.checked);
    const error = wrap.querySelector('.field-error');
    if (!code) {
      wrap.classList.add('has-error');
      if (error) error.textContent = '编号不能为空；如要保留草稿，请勾选「强制保存为草稿」。';
      return;
    }
    if (!valid) {
      wrap.classList.add('has-error');
      if (error) {
        error.textContent = current.type === 'galaxies'
          ? `“${code}”不符合格式。星系编号需为 1 个大写字母 + 3 位数字，例如 M207。${forced ? '当前将以草稿保存。' : ''}`
          : `“${code}”不符合格式。星球编号需为 1 个小写字母 + 3 或 4 位数字，例如 b042 / b1024。${forced ? '当前将以草稿保存。' : ''}`;
      }
      return;
    }
    wrap.classList.remove('has-error');
    if (error) error.textContent = '';
  }

  function rebuildMissionPlanetSelect(form, galaxyId) {
    const select = form.querySelector('[data-mission-planet]');
    if (!select) return;
    const previous = select.value;
    const planets = App.world.planets.filter((planet) => !galaxyId || planet.galaxyId === galaxyId);
    select.innerHTML = `<option value="">星系级任务（不指定星球）</option>${planets.map((planet) => `<option value="${esc(planet.id)}">${esc(planet.code)} · ${esc(planet.name)}</option>`).join('')}`;
    if (planets.some((planet) => planet.id === previous)) select.value = previous;
  }

  function bindDrawerForm() {
    const form = drawer.querySelector('#entityForm');
    if (!form) return;

    form.addEventListener('click', (event) => {
      const multiOption = event.target.closest('[data-multi-field]');
      if (multiOption) {
        event.preventDefault();
        event.stopPropagation();
        toggleMultiOption(multiOption);
        return;
      }
      /* 关联选择器只允许在抽屉内改变勾选状态。阻止冒泡到全局词条 / hash 链接处理器，
         避免点击角色名时被解释为跳转，导致抽屉被遮空。 */
      if (event.target.closest('.multi-list, [data-field-wrap="relatedCharacters"], [data-field-wrap="relatedEvents"], [data-field-wrap="relatedFactions"], [data-field-wrap="relatedPlanets"]')) {
        event.stopPropagation();
      }
      const addSection = event.target.closest('[data-add-np-section]');
      if (addSection) {
        const list = form.querySelector('[data-np-sections]');
        if (list) list.insertAdjacentHTML('beforeend', newspaperSectionRow({ sectionName: '新板块', layout: 'full', blocks: [{}] }));
        return;
      }
      const addBlock = event.target.closest('[data-add-np-block]');
      if (addBlock) {
        const list = addBlock.closest('[data-np-section]')?.querySelector('[data-np-blocks]');
        if (list) list.insertAdjacentHTML('beforeend', newspaperBlockRow({ blockType: 'article' }));
        return;
      }
      const addBlockImage = event.target.closest('[data-add-np-block-image]');
      if (addBlockImage) {
        const list = addBlockImage.closest('[data-np-block-images]')?.querySelector('.doc-image-list');
        if (list) list.insertAdjacentHTML('beforeend', documentImageRow({}));
        return;
      }
      const removeSection = event.target.closest('[data-np-remove-section]');
      if (removeSection) {
        removeSection.closest('[data-np-section]')?.remove();
        return;
      }
      const removeBlock = event.target.closest('[data-np-remove-block]');
      if (removeBlock) {
        removeBlock.closest('[data-np-block]')?.remove();
        return;
      }
      const move = event.target.closest('[data-np-move]');
      if (move) {
        const block = move.closest('[data-np-block]');
        if (block) {
          if (move.dataset.npMove === 'up' && block.previousElementSibling) block.parentElement.insertBefore(block, block.previousElementSibling);
          if (move.dataset.npMove === 'down' && block.nextElementSibling) block.parentElement.insertBefore(block.nextElementSibling, block);
          return;
        }
        const section = move.closest('[data-np-section]');
        if (section) {
          if (move.dataset.npMove === 'up' && section.previousElementSibling) section.parentElement.insertBefore(section, section.previousElementSibling);
          if (move.dataset.npMove === 'down' && section.nextElementSibling) section.parentElement.insertBefore(section.nextElementSibling, section);
        }
        return;
      }
      const addImage = event.target.closest('[data-add-doc-image]');
      if (addImage) {
        const list = form.querySelector('[data-doc-images]');
        if (list) {
          list.insertAdjacentHTML('beforeend', documentImageRow({}, list.children.length));
          const row = list.lastElementChild;
          row?.querySelector('[data-doc-image-src]')?.focus();
        }
        return;
      }

      const removeImage = event.target.closest('[data-remove-doc-image]');
      if (removeImage) {
        const row = removeImage.closest('[data-doc-image-row]');
        if (row) row.remove();
        return;
      }

      const clearStage = event.target.closest('[data-clear-unlock-stage]');
      if (clearStage) {
        const level = clearStage.dataset.clearUnlockStage;
        const textarea = form.querySelector(`[data-unlock-text="${level}"]`);
        if (textarea) {
          textarea.value = '';
          textarea.focus();
        }
        return;
      }

      const clearAllStages = event.target.closest('[data-clear-unlock-all]');
      if (clearAllStages) {
        form.querySelectorAll('[data-unlock-text]').forEach((textarea) => { textarea.value = ''; });
        form.querySelector('[data-unlock-text="1"]')?.focus();
        return;
      }

      const suggest = event.target.closest('[data-suggest-code]');
      if (suggest) {
        const kind = suggest.dataset.suggestCode;
        const input = form.querySelector('[name="code"]');
        if (!input) return;
        const prefix = (input.value || (kind === 'galaxy' ? 'M' : 'b')).trim().charAt(0);
        const galaxyId = form.querySelector('[name="galaxyId"]')?.value || '';
        const code = kind === 'galaxy'
          ? App.suggestGalaxyCode(prefix || 'M')
          : App.suggestPlanetCode(galaxyId, prefix || 'b');
        if (code) {
          input.value = code;
          input.focus();
          input.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          App.notify('该字母与范围内已没有可用编号。', 'error');
        }
        return;
      }

      const quickCreate = event.target.closest('[data-quick-create]');
      if (quickCreate) {
        createQuickGeography(form, quickCreate);
        return;
      }

      const addParagraph = event.target.closest('[data-add-para]');
      if (addParagraph) {
        const key = addParagraph.dataset.addPara;
        const field = getField(current.type, key);
        const container = form.querySelector(`[data-paragraphs="${key}"]`);
        if (field && container) {
          const index = container.querySelectorAll('[data-para-row]').length;
          const wrapper = document.createElement('div');
          wrapper.innerHTML = paragraphRow(field, '', index);
          const row = wrapper.firstElementChild;
          container.appendChild(row);
          row.querySelector('textarea')?.focus();
        }
        return;
      }

      const addPair = event.target.closest('[data-add-pair]');
      if (addPair) {
        const key = addPair.dataset.addPair;
        const field = getField(current.type, key);
        const container = form.querySelector(`[data-pairs="${key}"]`);
        if (field && container) {
          const wrapper = document.createElement('div');
          wrapper.innerHTML = pairRow(field, {});
          const row = wrapper.firstElementChild;
          container.appendChild(row);
          row.querySelector('input, textarea')?.focus();
        }
        return;
      }

      const addRelation = event.target.closest('[data-add-relation]');
      if (addRelation) {
        const key = addRelation.dataset.addRelation;
        const field = getField(current.type, key);
        const container = form.querySelector(`[data-relations="${key}"]`);
        if (field && container) {
          const wrapper = document.createElement('div');
          wrapper.innerHTML = relationRow(field, {});
          const row = wrapper.firstElementChild;
          container.appendChild(row);
          row.querySelector('select')?.focus();
        }
        return;
      }

      const remove = event.target.closest('[data-remove-row]');
      if (remove) {
        const row = remove.closest('[data-para-row], [data-pair-row], [data-relation-row]');
        if (row) row.remove();
        renumberParagraphs(form);
      }
    });

    form.addEventListener('keydown', (event) => {
      const multiOption = event.target.closest('[data-multi-field]');
      if (multiOption && (event.key === ' ' || event.key === 'Enter')) {
        event.preventDefault();
        event.stopPropagation();
        toggleMultiOption(multiOption);
      }
    });

    form.addEventListener('change', (event) => {
      if (event.target.matches('input[type="checkbox"][name]') && current && Array.isArray(FIELDS[current.type])) {
        const field = FIELDS[current.type].find((item) => item.type === 'multiselect' && item.key === event.target.name);
        if (field) {
          current.values[field.key] = Array.from(form.querySelectorAll(`input[name="${field.key}"]:checked`)).map((input) => input.value);
        }
      }
      if (event.target.matches('[data-mission-galaxy]')) {
        rebuildMissionPlanetSelect(form, event.target.value);
      }
      if (event.target.matches('[data-doc-image-file]')) {
        const input = event.target;
        const file = input.files && input.files[0];
        if (!file) return;
        const row = input.closest('[data-doc-image-row]');
        const srcInput = row?.querySelector('[data-doc-image-src]');
        App.notify('正在压缩图片并写入本地档案…');
        compressImageFile(file).then((dataUrl) => {
          if (srcInput) srcInput.value = dataUrl;
          updateDocumentImagePreview(row);
          const approxKb = Math.round((dataUrl.length * 0.75) / 1024);
          if (approxKb > 500) {
            App.notify(`图片约 ${approxKb}KB，超过建议的 500KB；请考虑更小的图片并定期导出备份。`, 'error');
          } else {
            App.notify(`图片已压缩为约 ${approxKb}KB，保存后写入浏览器本地。`);
          }
        }).catch((error) => {
          App.notify(error.message || '图片处理失败。', 'error');
        });
        input.value = '';
      }
      if (event.target.matches('[data-location-galaxy]')) {
        rebuildEventPlanetSelect(form, event.target.value);
        rebuildEventLocationSelect(form, form.querySelector('[data-location-planet]')?.value || '');
        const wrap = form.querySelector('[data-field-wrap="location"]');
        if (wrap) {
          wrap.classList.remove('has-error');
          const error = wrap.querySelector('.field-error');
          if (error) error.textContent = '';
        }
      }
      if (event.target.matches('input[name="forceDraft"]')) validateCodeLive(form);
      if (event.target.matches('[data-location-planet]')) rebuildEventLocationSelect(form, event.target.value);
    });

    form.addEventListener('input', (event) => {
      if (event.target.matches('[data-doc-image-src]')) {
        updateDocumentImagePreview(event.target.closest('[data-doc-image-row]'));
      }
      if (event.target.matches('[data-game-progress-range]')) {
        const number = form.querySelector('[data-game-progress-number]');
        const output = form.querySelector('[data-game-progress-output]');
        if (number) number.value = event.target.value;
        if (output) output.textContent = `${event.target.value}%`;
      }
      if (event.target.matches('[data-game-progress-number]')) {
        const raw = Number(event.target.value);
        const value = Number.isFinite(raw) ? Math.max(0, Math.min(100, Math.round(raw))) : 0;
        const range = form.querySelector('[data-game-progress-range]');
        const output = form.querySelector('[data-game-progress-output]');
        if (range) range.value = value;
        if (output) output.textContent = `${value}%`;
      }
      const wrap = event.target.closest('.form-field');
      if (wrap) {
        wrap.classList.remove('has-error');
        const error = wrap.querySelector('.field-error');
        if (error) error.textContent = '';
        const control = wrap.querySelector('[aria-invalid="true"]');
        if (control) control.removeAttribute('aria-invalid');
      }
      if (event.target.matches('input[type="color"]')) {
        const output = event.target.closest('.color-control')?.querySelector('[data-color-output]');
        if (output) output.textContent = event.target.value;
        const control = event.target.closest('.color-control');
        if (control) control.style.setProperty('--swatch', event.target.value);
      }
      if (event.target.matches('input[name="code"]')) validateCodeLive(form);
    });

    form.addEventListener('submit', handleSubmit);
    if (current.type === 'galaxies' || current.type === 'planets') validateCodeLive(form);
  }

  function renumberParagraphs(form) {
    form.querySelectorAll('[data-para-row]').forEach((row, index) => {
      const badge = row.querySelector('.paragraph-index');
      if (badge) badge.textContent = String(index + 1);
      const textarea = row.querySelector('textarea');
      if (textarea) {
        textarea.setAttribute('aria-label', `第 ${index + 1} 段`);
        textarea.setAttribute('placeholder', `第 ${index + 1} 段正文……`);
      }
    });
  }

  function collectValues(form) {
    const fields = FIELDS[current.type];
    const values = {};
    fields.forEach((field) => {
      if (field.type === 'checkbox') {
        values[field.key] = Boolean(form.querySelector(`input[name="${field.key}"]`)?.checked);
        return;
      }
      if (field.type === 'eventLocation') {
        values.location = {
          galaxyId: form.querySelector('[data-location-galaxy]')?.value || '',
          planetId: form.querySelector('[data-location-planet]')?.value || '',
          locationId: form.querySelector('[data-location-id]')?.value || ''
        };
        return;
      }
      if (field.type === 'unlockStages') {
        values[field.key] = [1, 2, 3, 4].map((level) => ({
          level,
          label: `第${['一', '二', '三', '四'][level - 1]}阶段`,
          text: form.querySelector(`[data-unlock-text="${level}"]`)?.value.trim() || ''
        }));
        return;
      }
      if (field.type === 'soulPainting') {
        values[field.key] = {
          title: form.querySelector('[data-soul-field="title"]')?.value.trim() || '',
          painter: form.querySelector('[data-soul-field="painter"]')?.value.trim() || '',
          note: form.querySelector('[data-soul-field="note"]')?.value.trim() || ''
        };
        return;
      }
      if (field.type === 'exclusiveGame') {
        const raw = Number(form.querySelector('[data-game-progress-number]')?.value);
        values[field.key] = {
          title: form.querySelector('[data-game-field="title"]')?.value.trim() || '',
          designer: form.querySelector('[data-game-field="designer"]')?.value.trim() || '',
          progress: Number.isFinite(raw) ? Math.max(0, Math.min(100, Math.round(raw))) : 0,
          note: form.querySelector('[data-game-field="note"]')?.value.trim() || ''
        };
        return;
      }
      if (field.type === 'multiselect') {
        values[field.key] = multiFieldValues(form, field.key);
        return;
      }
      if (field.type === 'relations') {
        const container = form.querySelector(`[data-relations="${field.key}"]`);
        const seen = new Set();
        values[field.key] = Array.from(container?.querySelectorAll('[data-relation-row]') || []).map((row) => ({
          targetId: row.querySelector('[data-relation-field="targetId"]')?.value || '',
          typeId: row.querySelector('[data-relation-field="typeId"]')?.value || '',
          type: App.relationshipTypeMeta ? App.relationshipTypeMeta(row.querySelector('[data-relation-field="typeId"]')?.value || '').type : '',
          note: row.querySelector('[data-relation-field="note"]')?.value.trim() || ''
        })).filter((relation) => {
          if (!relation.targetId) return false;
          if (current.id && relation.targetId === current.id) return false;
          const key = `${relation.targetId}|${relation.typeId}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        return;
      }
      if (field.type === 'paragraphs') {
        const container = form.querySelector(`[data-paragraphs="${field.key}"]`);
        values[field.key] = Array.from(container?.querySelectorAll('[data-para-row] textarea') || [])
          .map((textarea) => textarea.value.trim())
          .filter(Boolean);
        return;
      }
      if (field.type === 'documentImages') {
        const rows = Array.from(form.querySelectorAll('[data-doc-image-row]'));
        values[field.key] = rows.map((row) => ({
          src: row.querySelector('[data-doc-image-src]')?.value.trim() || '',
          caption: row.querySelector('[data-doc-image-caption]')?.value.trim() || '',
          align: row.querySelector('[data-doc-image-align]')?.value || 'full'
        })).filter((image) => image.src || image.caption);
        return;
      }
      if (field.type === 'missionLocation') {
        values.galaxyId = form.querySelector('[data-mission-galaxy]')?.value || '';
        values.planetId = form.querySelector('[data-mission-planet]')?.value || '';
        return;
      }
      if (field.type === 'locationPlanet') {
        values.planetId = form.querySelector('[data-location-planet]')?.value || '';
        return;
      }
      if (field.type === 'newspaperSections') {
        values[field.key] = collectNewspaperSections(form);
        return;
      }
      if (field.type === 'pairs') {
        const container = form.querySelector(`[data-pairs="${field.key}"]`);
        values[field.key] = Array.from(container?.querySelectorAll('[data-pair-row]') || []).map((row) => {
          const entry = {};
          field.fields.forEach((sub) => {
            const input = row.querySelector(`[data-pair-field="${sub.key}"]`);
            entry[sub.key] = input ? input.value.trim() : '';
          });
          return entry;
        }).filter((entry) => Object.values(entry).some(Boolean));
        return;
      }
      const input = form.querySelector(`[name="${field.key}"]`);
      const raw = input ? input.value : '';
      values[field.key] = field.type === 'tags' ? parseTags(raw) : raw.trim();
    });
    return values;
  }

  function showFieldError(form, key, message) {
    const wrap = form.querySelector(`[data-field-wrap="${key}"]`);
    if (wrap) {
      wrap.classList.add('has-error');
      const error = wrap.querySelector('.field-error');
      if (error) error.textContent = message;
    }
    const input = key === 'location'
      ? form.querySelector('[data-location-galaxy]')
      : form.querySelector(`[name="${key}"]`);
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.focus({ preventScroll: true });
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return false;
  }

  function daysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  function validateSpecialValues(form, values) {
    const type = current.type;
    if (type === 'galaxies' || type === 'planets') {
      const code = String(values.code || '').trim();
      const valid = type === 'galaxies' ? App.isValidGalaxyCode(code) : App.isValidPlanetCode(code);
      values.code = code;
      if (!valid && !values.forceDraft) {
        App.notify(type === 'galaxies' ? '星系编号格式不正确。' : '星球编号格式不正确。', 'error');
        return showFieldError(form, 'code', type === 'galaxies'
          ? '星系编号需为 1 个大写字母 + 3 位数字，例如 M207。若坚持保留，请勾选「强制保存为草稿」。'
          : '星球编号需为 1 个小写字母 + 3 或 4 位数字，例如 b042 / b1024。若坚持保留，请勾选「强制保存为草稿」。');
      }
      values.invalid = !valid;
    }

    if (type === 'documents') {
      const code = String(values.code || '').trim();
      values.code = code;
      if (!code) return showFieldError(form, 'code', '文献编码不能为空。');
      const duplicate = App.world.documents.find((doc) => doc.code === code && (!current.id || doc.id !== current.id));
      if (duplicate) return showFieldError(form, 'code', `编码「${code}」已被「${App.entityTitle('documents', duplicate)}」使用，请更换。`);
      return true;
    }

    if (type === 'locations') {
      values.code = String(values.code || '').trim();
      if (!values.name || !String(values.name).trim()) return showFieldError(form, 'name', '地点名称不能为空。');
      if (!values.planetId || !App.world.planets.some((planet) => planet.id === values.planetId)) {
        return showFieldError(form, 'locationPlanet', '地点必须挂载到一个已登记星球。');
      }
      return true;
    }

    if (type !== 'events') return true;

    const precision = String(values.datePrecision || 'day');
    const yearText = String(values.ustYear || '').trim();
    const yearValid = /^\d{4}$/.test(yearText) && Number(yearText) >= 1;
    const monthText = String(values.ustMonth || '').trim();
    const dayText = String(values.ustDay || '').trim();
    const month = monthText ? Number(monthText) : 0;
    const day = dayText ? Number(dayText) : 0;

    if (precision !== 'unknown') {
      if (!yearValid) {
        return showFieldError(form, 'ustYear', 'UST 年份必须是四位数，例如 4821。年代不详请将精度设为 unknown。');
      }
      if (precision === 'day' && !month) {
        return showFieldError(form, 'ustMonth', '精确到日时，起始月不能为空。');
      }
      if (precision === 'month' && !month) {
        return showFieldError(form, 'ustMonth', '精确到月时，起始月不能为空。');
      }
      if (precision === 'day' && !day) {
        return showFieldError(form, 'ustDay', '精确到日时，起始日不能为空。');
      }
      if (month && (month < 1 || month > 12)) {
        return showFieldError(form, 'ustMonth', '月份必须在 1–12 之间。');
      }
      if (day && (!month || day < 1 || day > daysInMonth(Number(yearText), month))) {
        return showFieldError(form, 'ustDay', '日期不符合该年该月的天数。');
      }
    }

    const endYearText = String(values.ustYearEnd || '').trim();
    const endMonthText = String(values.ustMonthEnd || '').trim();
    const endDayText = String(values.ustDayEnd || '').trim();
    if (!endYearText && (endMonthText || endDayText)) {
      return showFieldError(form, 'ustYearEnd', '填写了结束月或结束日，就必须填写跨时段结束年。');
    }
    if (endYearText) {
      if (!/^\d{4}$/.test(endYearText) || Number(endYearText) < 1) {
        return showFieldError(form, 'ustYearEnd', '跨时段结束年必须是四位数。');
      }
      const endMonth = endMonthText ? Number(endMonthText) : 0;
      const endDay = endDayText ? Number(endDayText) : 0;
      if (endMonth && (endMonth < 1 || endMonth > 12)) {
        return showFieldError(form, 'ustMonthEnd', '结束月份必须在 1–12 之间。');
      }
      if (endDay && (!endMonth || endDay > daysInMonth(Number(endYearText), endMonth))) {
        return showFieldError(form, 'ustDayEnd', '结束日期不符合该年该月的天数。');
      }
      if (precision !== 'unknown' && yearValid) {
        const startKey = Number(yearText) * 10000 + month * 100 + day;
        const endKey = Number(endYearText) * 10000 + endMonth * 100 + endDay;
        if (endKey < startKey) {
          return showFieldError(form, 'ustYearEnd', '跨时段结束时间不能早于起始时间。');
        }
      }
    }

    const location = values.location || {};
    if (!location.galaxyId || !App.world.galaxies.some((galaxy) => galaxy.id === location.galaxyId)) {
      return showFieldError(form, 'location', '事件必须归属于一个已登记星系。');
    }
    if (location.planetId) {
      const planet = App.world.planets.find((item) => item.id === location.planetId);
      if (!planet || planet.galaxyId !== location.galaxyId) {
        return showFieldError(form, 'location', '所选星球不属于当前星系，请重新选择。');
      }
    }
    if (location.locationId) {
      const place = App.world.locations.find((item) => item.id === location.locationId);
      if (!place || place.planetId !== location.planetId) {
        return showFieldError(form, 'location', '所选地点不属于当前星球，请重新选择。');
      }
    }
    return true;
  }

  function validateValues(form, values) {
    if (!validateSpecialValues(form, values)) return false;
    const fields = FIELDS[current.type];
    let firstInvalid = null;
    fields.forEach((field) => {
      if (!field.required) return;
      const value = values[field.key];
      const empty = Array.isArray(value) ? !value.length : !String(value || '').trim();
      if (!empty) return;
      const wrap = form.querySelector(`[data-field-wrap="${field.key}"]`);
      if (wrap) {
        wrap.classList.add('has-error');
        const error = wrap.querySelector('.field-error');
        if (error) error.textContent = '此项为必填。';
      }
      const input = form.querySelector(`[name="${field.key}"]`);
      if (input) {
        input.setAttribute('aria-invalid', 'true');
        if (!firstInvalid) firstInvalid = input;
      }
    });
    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: true });
      firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      App.notify('还有必填字段没有填写。', 'error');
      return false;
    }
    return true;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!current) return;
    const form = event.currentTarget;
    const saveButton = form.querySelector('#saveEntityBtn');
    const values = collectValues(form);
    if (!validateValues(form, values)) return;

    if (saveButton) {
      saveButton.disabled = true;
      saveButton.innerHTML = '正在入档…';
    }

    try {
      if (current.type === 'secret') {
        App.world.secretProfile = { ...App.world.secretProfile, ...values };
        closeDrawer();
        App.commit({ message: '面试官档案已重新封存。' });
        return;
      }
      if (current.type === 'overview') {
        const world = App.world;
        world.meta.worldName = values.worldName || world.meta.worldName;
        world.meta.tagline = values.tagline;
        world.meta.version = values.version || world.meta.version || '1.0.0';
        world.overview.title = values.title || '世界总览';
        world.overview.subtitle = values.subtitle;
        world.overview.sections = values.sections
          .map((section) => ({ heading: section.heading, body: section.body }))
          .filter((section) => section.heading || section.body);
        closeDrawer();
        App.commit({ message: '卷首已重新装订。', focusPageTitle: true });
        return;
      }

      const type = current.type;
      const isNew = current.isNew;
      const collection = App.world[type];
      let savedId = current.id;

      if (type === 'characters' && !values.archiveNo) values.archiveNo = nextArchiveNo();
      if (type === 'terms' && !values.category) values.category = '未分类';
      if (type === 'documents' && !values.type) values.type = '信件';
      if (type === 'galaxies' || type === 'planets') delete values.forceDraft;

      if (isNew) {
        savedId = App.nextId(type);
        collection.push({ id: savedId, ...current.defaults, ...values });
      } else {
        const index = collection.findIndex((item) => item.id === current.id);
        if (index < 0) throw new Error('要编辑的档案已经不存在。');
        collection[index] = { ...collection[index], ...values, id: current.id };
      }

      const label = values.taskName || values.name || values.title || values.term || '未命名档案';
      closeDrawer();
      App.commit({
        message: isNew
          ? `「${label}」已归档 ${new Date().toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
          : `「${label}」已归档 ${new Date().toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
      });

      if (isNew) {
        const route = App.entityRoute(type, savedId);
        if (window.location.hash !== route) {
          App.go(route);
          window.setTimeout(() => App.focusPageTitle(), 80);
        } else {
          App.focusPageTitle();
        }
      } else {
        App.focusPageTitle();
      }
    } catch (error) {
      if (saveButton) {
        saveButton.disabled = false;
        saveButton.innerHTML = `${App.ICONS.seal}<span>保存并入档</span>`;
      }
      App.notify(error && error.message ? error.message : '保存失败，请重试。', 'error');
    }
  }

  /* ------------------------------------------------------------------ */
  /* 抽屉开关                                                            */
  /* ------------------------------------------------------------------ */

  function openEditor(type, id, options) {
    drawer = document.getElementById('editorDrawer');
    if (!drawer) return;
    if (drawer.open) drawer.close();
    const focusField = options && options.focusField ? options.focusField : null;
    const overrides = options && options.defaults ? options.defaults : {};

    if (type === 'overview') {
      current = {
        type: 'overview',
        id: 'overview',
        isNew: false,
        item: null,
        values: valuesForOverview()
      };
    } else if (type === 'secret') {
      const profile = App.world.secretProfile || {};
      current = {
        type: 'secret',
        id: 'secret',
        isNew: false,
        item: profile,
        defaults: defaultsFor('secret'),
        values: clone(profile)
      };
    } else {
      const config = App.COLLECTIONS[type];
      if (!config || !FIELDS[type]) return;
      const item = id ? App.world[type].find((entry) => entry.id === id) : null;
      if (id && !item) {
        App.notify('未找到要编辑的档案，它可能已经被删除。', 'error');
        return;
      }
      const defaults = defaultsFor(type);
      current = {
        type,
        id: item ? item.id : null,
        isNew: !item,
        item: item || null,
        defaults,
        values: clone(item || { ...defaults, ...overrides })
      };
      if (type === 'documents' && !item && overrides.type && !overrides.code) {
        current.values.type = overrides.type;
        current.values.code = App.nextDocumentCode(overrides.type);
      }
    }

    renderDrawer();
    drawer.showModal();

    window.requestAnimationFrame(() => {
      const formFields = drawer.querySelector('.form-fields');
      const focusWrap = focusField ? drawer.querySelector(`[data-field-wrap="${focusField}"]`) : null;
      if (focusWrap && formFields) {
        const fieldRect = focusWrap.getBoundingClientRect();
        const containerRect = formFields.getBoundingClientRect();
        formFields.scrollTop += fieldRect.top - containerRect.top - 14;
        const control = focusWrap.querySelector('select, input, textarea, button');
        if (control) control.focus({ preventScroll: true });
        return;
      }
      const first = drawer.querySelector('input:not([type="checkbox"]), textarea');
      if (first) first.focus({ preventScroll: true });
      if (formFields) formFields.scrollTop = 0;
    });
  }

  function closeDrawer() {
    if (drawer && drawer.open) drawer.close();
    if (drawer) drawer.innerHTML = '';
  }

  /* ------------------------------------------------------------------ */
  /* 删除                                                                */
  /* ------------------------------------------------------------------ */

  async function deleteEntity(type, id) {
    const config = App.COLLECTIONS[type];
    if (!config) return;
    const found = App.findEntity(id);
    if (!found || found.type !== type) {
      App.notify('未找到要删除的档案。', 'error');
      return;
    }
    const label = App.entityTitle(type, found.item) || id;
    const references = App.countReferences(id);
    const message = `「${label}」将从当前浏览器中被永久移除。${references ? `\n\n仍有 ${references} 处关联引用会变成缺失条目。` : '\n\n此操作不可撤销。'}`;
    const ok = await App.confirm({
      title: '销毁这份档案？',
      message,
      confirmLabel: '删除档案',
      danger: true
    });
    if (!ok) return;

    const route = App.parseRoute();
    const wasOpenDetail = route.name === config.detail && route.id === id;
    App.world[type] = App.world[type].filter((item) => item.id !== id);
    closeDrawer();
    App.commit({ message: `「${label}」已从档案中移除。` });
    if (wasOpenDetail) App.go(`#/${config.list}`);
  }

  /* ------------------------------------------------------------------ */
  /* 数据管理                                                            */
  /* ------------------------------------------------------------------ */

  function exportJSON(mode) {
    const redacted = mode === 'redacted';
    const payload = redacted ? App.redactedWorld() : App.world;
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = redacted ? 'world-redacted.json' : 'world.json';
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    App.markExported();
    App.notify(redacted
      ? '脱敏档案已导出为 world-redacted.json，可安全分享。'
      : '完整档案已导出为 world.json。其中包含绝密明文，请仅限私人备份。');
  }

  function setImportStatus(message, kind) {
    const status = document.getElementById('importStatus');
    if (!status) return;
    status.textContent = message || '';
    status.className = `import-status${kind ? ` import-status--${kind}` : ''}`;
  }

  async function handleImportFile(input) {
    const file = input.files && input.files[0];
    const nameNode = document.getElementById('importFileName');
    const importButton = document.getElementById('importBtn');
    pendingImport = null;
    if (importButton) importButton.disabled = true;
    if (!file) {
      if (nameNode) nameNode.textContent = '尚未选择文件';
      setImportStatus('', '');
      return;
    }
    if (nameNode) nameNode.textContent = file.name;
    setImportStatus('正在读取并检查档案……', '');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const inspected = App.inspectImport(parsed);
      pendingImport = { file, parsed, inspected };
      const counts = inspected.counts;
      const warning = inspected.redacted ? '该档案为脱敏版本，绝密信息缺失。' : '';
      const unlockWarning = inspected.unlockWarnings && inspected.unlockWarnings.length
        ? `四阶段结构异常：${inspected.unlockWarnings.join(' ')}`
        : '';
      setImportStatus(`${warning}${unlockWarning}已识别：${counts.characters} 位人物 · ${counts.events} 则事件 · ${counts.factions} 方势力 · ${counts.galaxies} 个星系 · ${counts.planets} 颗星球 · ${counts.terms} 条术语 · ${counts.documents} 份文献 · ${counts.missions} 项任务。请选择导入方式。`, (inspected.redacted || unlockWarning) ? 'warn' : 'ok');
      if (inspected.redacted) App.notify('该档案为脱敏版本，绝密信息缺失。', 'error');
      if (unlockWarning) App.notify('四阶段结构异常，已跳过不合规阶段。', 'error');
      if (importButton) importButton.disabled = false;
    } catch (error) {
      const message = error instanceof SyntaxError
        ? 'JSON 解析失败：文件不是有效的 JSON。'
        : (error && error.message ? error.message : '读取失败，请检查文件。');
      setImportStatus(message, 'error');
      if (nameNode) nameNode.textContent = `${file.name}（无法读取）`;
      App.notify(message, 'error');
    }
  }

  async function importArchive(button) {
    if (!pendingImport) {
      App.notify('请先选择一个 JSON 文件。', 'error');
      return;
    }
    const modeInput = document.querySelector('input[name="importMode"]:checked');
    const mode = modeInput ? modeInput.value : 'merge';
    const inspected = pendingImport.inspected;
    const candidate = mode === 'merge'
      ? App.mergeWorlds(App.world, inspected.world)
      : inspected.world;
    const finalCounts = App.worldCounts(candidate);
    const currentCounts = App.worldCounts(App.world);
    const message = mode === 'merge'
      ? `将把「${pendingImport.file.name}」按 ID 合并进当前档案。同 ID 条目以导入文件为准，当前卷首与基础信息保留。合并后共 ${finalCounts.total} 条记录。`
      : `将用「${pendingImport.file.name}」完整替换当前档案。当前的 ${currentCounts.total} 条记录会被覆盖，导入后共 ${finalCounts.total} 条记录。此操作不可撤销。`;

    if (button) button.disabled = true;
    const ok = await App.confirm({
      title: mode === 'merge' ? '合并这份档案？' : '覆盖当前档案？',
      message,
      confirmLabel: mode === 'merge' ? '合并入档' : '覆盖并导入',
      danger: mode !== 'merge'
    });
    if (!ok) {
      if (button) button.disabled = false;
      return;
    }

    App.replaceWorld(candidate, {
      navigate: '#/data',
      message: `导入完成：${finalCounts.total} 条记录已写入本地档案。${inspected.redacted ? '该档案为脱敏版本，绝密信息缺失。' : ''}`
    });
    if (inspected.redacted) App.notify('该档案为脱敏版本，绝密信息缺失。', 'error');
    if (inspected.unlockWarnings && inspected.unlockWarnings.length) App.notify('四阶段结构异常，已跳过不合规阶段。', 'error');
    pendingImport = null;
    const input = document.getElementById('importFile');
    if (input) input.value = '';
    setImportStatus('导入完成。', 'ok');
  }

  async function resetArchive() {
    const currentCounts = App.worldCounts(App.world);
    const seedCounts = App.worldCounts(App.getSeedWorld());
    const ok = await App.confirm({
      title: '恢复网页现有内容？',
      message: `当前浏览器中的 ${currentCounts.total} 条记录会被替换为当前网页内置的最新档案（${seedCounts.characters} 位人物、${seedCounts.events} 则事件、${seedCounts.total} 条记录）。若其中有你的创作，请先导出 JSON 备份。`,
      confirmLabel: '恢复现有内容',
      danger: true
    });
    if (!ok) return;
    App.replaceWorld(App.getSeedWorld(), {
      navigate: '#/home',
      message: '网页现有内容已恢复。'
    });
  }

  async function clearArchive() {
    const currentCounts = App.worldCounts(App.world);
    const first = await App.confirm({
      title: '清空全部数据？',
      message: `这会删除当前浏览器中的全部 ${currentCounts.total} 条档案，包括人物、事件、势力、星系、星球、术语与文献。`,
      confirmLabel: '继续',
      danger: true
    });
    if (!first) return;
    const second = await App.confirm({
      title: '最后确认 · 不可撤销',
      message: '清空后无法从浏览器恢复。建议现在取消并先导出 JSON 备份。\n\n若你确定要清空，请在下方输入「确认清空」四个字。',
      confirmLabel: '永久清空',
      danger: true,
      requireText: '确认清空'
    });
    if (!second) return;
    App.replaceWorld(App.createEmptyWorld(), {
      navigate: '#/home',
      message: '全部档案已清空，空白卷宗已就位。'
    });
  }

  /* ------------------------------------------------------------------ */
  /* 全局事件                                                            */
  /* ------------------------------------------------------------------ */

  document.addEventListener('click', (event) => {
    const editToggle = event.target.closest('#editToggle, [data-action="toggle-edit-mode"]');
    if (editToggle) {
      event.preventDefault();
      closeDrawer();
      App.setEditMode(!App.editMode);
      return;
    }

    const closeButton = event.target.closest('[data-drawer-close]');
    if (closeButton) {
      event.preventDefault();
      closeDrawer();
      return;
    }

    const editButton = event.target.closest('[data-action="open-editor"]');
    if (editButton) {
      event.preventDefault();
      const defaultYear = editButton.dataset.defaultYear;
      openEditor(editButton.dataset.entity, editButton.dataset.id || null, {
        focusField: editButton.dataset.focusField || null,
        defaults: defaultYear ? { ustYear: defaultYear, datePrecision: 'year' } : null
      });
      return;
    }

    const deleteButton = event.target.closest('[data-action="delete-entity"]');
    if (deleteButton) {
      event.preventDefault();
      deleteEntity(deleteButton.dataset.entity, deleteButton.dataset.id);
      return;
    }

    const exportFullButton = event.target.closest('[data-action="data-export-full"], [data-action="data-export"]');
    if (exportFullButton) {
      event.preventDefault();
      exportJSON('full');
      return;
    }

    const exportRedactedButton = event.target.closest('[data-action="data-export-redacted"]');
    if (exportRedactedButton) {
      event.preventDefault();
      exportJSON('redacted');
      return;
    }

    const importButton = event.target.closest('[data-action="data-import"]');
    if (importButton) {
      event.preventDefault();
      importArchive(importButton);
      return;
    }

    const resetButton = event.target.closest('[data-action="data-reset"]');
    if (resetButton) {
      event.preventDefault();
      resetArchive();
      return;
    }

    const clearButton = event.target.closest('[data-action="data-clear"]');
    if (clearButton) {
      event.preventDefault();
      clearArchive();
    }
  });

  document.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'importFile') {
      handleImportFile(event.target);
    }
  });

  window.addEventListener('DOMContentLoaded', () => {
    drawer = document.getElementById('editorDrawer');
    if (!drawer) return;
    drawer.addEventListener('click', (event) => {
      if (event.target === drawer) closeDrawer();
    });
    drawer.addEventListener('cancel', () => {
      /* 原生 dialog 会自动关闭；关闭后的状态保留到下次打开时覆盖 */
    });
  });

  window.ArchiveEditor = {
    open: openEditor,
    close: closeDrawer
  };
})();
