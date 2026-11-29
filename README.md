# 非常规职业组面试手记 · 世界观档案站

一个**纯静态、无后端、无构建步骤**的欧式古典档案风世界观设定集。

视觉使用羊皮纸、双线边框、装订孔、火漆印、烫金与页边批注；字体为 Cinzel / EB Garamond + 中文宋体降级。内容可在页面内编辑，并保存在当前浏览器的 `localStorage` 中。

![首页预览](preview/home.jpg)

---

## 一、文件结构

```text
.
├── index.html      # 页面骨架、页眉、缎带导航、本地数据提示、对话框容器
├── styles.css      # 古典档案视觉、纸张纹理、时间线、响应式
├── typography.css  # 字号体系、阅读宽度、分区字体、阅读设置面板
├── fonts/         # 本地 .woff2 字体、fonts.json 清单与说明
├── images/        # 从发布种子拆出的报纸图片
├── data.js         # 内置示例世界（window.ARCHIVE_SEED_WORLD）
├── app.js          # 数据模型、UST 时间、localStorage、hash 路由、渲染、交叉引用
├── editor.js       # 编辑模式、动态表单、增删改、导入导出、恢复与清空
├── preview/        # README 用预览图，不参与站点运行
├── README.md
└── .nojekyll
```

直接把根目录文件上传到 GitHub Pages 或 Vercel 即可运行；不需要安装依赖、打包或服务器端。

---

## 二、世界观时间：UST

全站世界观时间统一使用 **UST（宇宙标准时间）**，不再使用任何旧纪年名。

### 显示格式

```text
完整：UST 4821.03.17
年月：UST 4821.03
仅年：UST 4821
跨时段：UST 4788.10.04 — UST 4802.02.11
年代不详：UST 年代不详
```

所有事件时间都通过全局函数 `formatUST(event)` 输出；同时暴露为 `window.formatUST` 与 `ArchiveApp.formatUST`，编辑表单与页面渲染共用同一套规则。

### 事件时间字段

```js
{
  ustYear: 4821,
  ustMonth: 3,
  ustDay: 17,
  datePrecision: 'day',       // day | month | year | approx | unknown
  dateNote: '',
  ustYearEnd: null,           // 可选：跨时段结束年
  ustMonthEnd: null,
  ustDayEnd: null
}
```

- `ustYear` 为四位数，用于排序。
- `datePrecision` 决定显示精度；`approx` 会使用日期注记，如 `UST 4795 · 约`。
- `unknown` 不参与正常年份混排，统一归入时间线末尾的「年代不详」分组。
- 跨时段事件显示为 `UST 起始 — UST 结束`。
- 编辑时若结束时间早于起始时间，会给出明确提示并阻止保存。

---

## 三、星系、星球与地点

### 星系 Galaxy

```js
{
  id, code, alias, name, description, tags: []
}
```

- 编号格式：**1 个大写字母 + 3 位数字**，例如 `M207`。
- 首次出现显示完整称呼：`幻音星系 M207`；列表中可简写为 `幻音 M207`。
- 星系编号异常时可强制保存为草稿，界面以暗红虚线标记。

### 星球 Planet

```js
{
  id, code, name, galaxyId, type, description, relatedEvents: [], tags: []
}
```

- 编号格式：**1 个小写字母 + 3 或 4 位数字**，例如 `b042`、`b1024`。
- 显示为 `b042 · 无钟之城`。
- `galaxyId` 必填；星球必须归属于一个已登记星系。

### 地点 Location

```js
{
  id, code: 'LOC-b042-01',
  name, planetId, type: '城市 | 遗迹 | 设施 | 自然地貌 | 其他',
  description,
  relatedEvents: [], relatedFactions: [], relatedMissions: [],
  tags: []
}
```

- 地点必须挂载到 `planetId`，星球再决定所属星系；编辑时星系与星球联动，不能跨星系挂载。
- 地域页默认是三级折叠结构：**星系 → 星球 → 地点**。
- 地点详情显示面包屑「星系 > 星球 > 地点」，并反查：
  - 在此发生的事件
  - 在此执行的任务
  - 提及此地的文献
- 事件、任务、文献、人物的地点字段均可选填 `locationId`，同时保留 `locationNote` 作为自由补充说明。
- 地点显示格式为：`星系代称+编号 · 星球名 · 地点名`；只填星球或星系时自动降级显示。
- 旧数据中的星球级地点字段会自动降级为「星球级地点」；`locations` 为空时页面显示「该星球下暂未收录地点」，不报错。

### 编号校验与草稿

- 星系编号只接受大写字母：`^[A-Z]\d{3}$`
- 星球编号只接受小写字母与 3/4 位数字：`^[a-z]\d{3,4}$`
- 表单输入时即时提示格式错误。
- 勾选「强制保存为草稿」后仍可入档；该条目会带有 `invalid` 标记，并以暗红虚线显示。
- 编辑事件时，地点字段是**星系 → 星球联动下拉**，旁边提供「新建星系 / 星球」的快速入口。

### 小工具

- `suggestGalaxyCode(letter, start, end)`：按字母与范围建议下一个可用星系编号。
- `suggestPlanetCode(galaxyId, letter, start, end)`：在同一星系内递增建议星球编号；超过 999 自动使用 4 位数字。
- 两个函数同时暴露在 `window` 与 `ArchiveApp` 上；星系 / 星球表单内也提供「建议编号」按钮。

---

## 四、示例数据

内置示例包含：

| 类型 | 数量 | 说明 |
| --- | --- | --- |
| 人物 | 4 | 生命家、悼亡师、清醒家等 4 位登记人物 |
| 势力 | 3 | 生命收藏会、静默送别会、常轨议会 |
| 星系 | 4 | 幻音 M207、烬海 K318、静默 V902、长夜 X117 |
| 星球 | 6 | 无钟之城、白钟墓原、焦土环、静默港、雾森穹顶、长夜观测站 |
| 地点 | 9 | 第七面试厅、档案馆地下七层、白钟墓园西区、雾森温室第四排等 |
| 事件 | 10 | 横跨 UST 4760–4836，另有一则年代不详 |
| 术语 | 5 | 制度、档案、技艺与仪式 |
| 文献 | 7 | 信件、公告、日记、通缉令各一；《星环晚报》一期；特殊档案两条 |
| 任务 | 6 | 5 条已完成、1 条封存；其中 4 条关联生命家、2 条为自动撰写示例 |

文献与任务补充：

- 《星环晚报》UST 3066.08.04 期：报纸版式；当前发布种子沿用导出档案的板块结构，旧版无 `sections` 时自动降级
- 特殊档案「最初的文件」「无名者的启示」：正文严格使用给定内容
- 任务 `mission-003` 为绝密封存；`mission-001` / `mission-004` 关联生命家
- `mission-005`「旧城焦街燃点复查」为常规维护、结果可控
- `mission-006`「静默港回声回收」代价明显，结果中埋有与特殊档案呼应的伏笔；两条均标注「示例任务 · 可替换」

事件中特别包含：

- 跨时段事件：`event-004` 长夜观测计划，`UST 4788.10.04 — UST 4802.02.11`
- 约数事件：`event-008` 雾森穹顶建园，`UST 4795 · 约`
- 年代不详事件：`event-009` 编号 004 的最后一页
- 月精度：`event-005` 白钟第一次停摆，`UST 4802.05`
- 年精度：`event-007` 星门勘定，`UST 4760`

---

## 五、页面与路由

顶部导航固定为：

`卷首 · 人物档案 · 编年史 · 势力与组织 · 地域与地理 · 术语词典 · 文献与手记 · 任务执行 · 关系总览 · 数据管理`

| 路由 | 页面 |
| --- | --- |
| `#/home` | 卷首 |
| `#/characters` | 人物档案列表 |
| `#/character/char-001` | 人物详情（档案袋 / 拆封） |
| `#/timeline` | 编年史 · UST 纵深时间线 |
| `#/event/event-001` | 事件详情 |
| `#/factions` | 势力与组织 |
| `#/faction/faction-001` | 势力详情 |
| `#/galaxies` | 地域与地理 |
| `#/galaxy/galaxy-001` | 星系详情 |
| `#/planet/planet-001` | 星球详情 |
| `#/location/loc-001` | 地点详情 · 三级面包屑与反向关联 |
| `#/terms` | 术语词典 |
| `#/terms?term=term-001` | 术语词典 · 定位词条 |
| `#/documents` | 文献与手记 · 分类陈列 |
| `#/document/doc-001` | 文献详情（信件需拆封） |
| `#/document/doc-005` | 报纸详情（报纸版式） |
| `#/document/doc-006` | 特殊档案详情 |
| `#/missions` | 任务执行列表 |
| `#/mission/mission-001` | 任务详情 |
| `#/relationships` | 关系总览 · 环形关系图 |
| `#/search?q=关键词` | 全局搜索 |
| `#/tags` | 全部标签 |
| `#/tags?tag=温室` | 单标签聚合 |
| `#/data` | 数据管理 |

---

## 六、编年史时间线

![UST 时间线](preview/timeline.jpg)

### 布局

- **桌面端**：中轴竖线，事件卡片左右交替；年份节点以带四角花纹的烫金印章标注。
- **移动端**：时间轴靠左，卡片单侧排列，不产生横向滚动。
- 时间轴竖线使用细双线，节点为火漆质感圆点；节点动画在 `prefers-reduced-motion` 下自动关闭。

### 排序与分组

- 默认按 `ustYear` 升序，可在筛选栏切换「正序 / 倒序」。
- 同一年的事件自动归入同一年份组，并在组内按 `ustMonth` / `ustDay` 排序。
- `datePrecision: unknown` 的事件永远归入末尾「年代不详」组，不参与正常年份排序。
- 年份组显示 `UST YYYY`，未知组显示「年代不详」。

### 事件卡片

- UST 时间（由 `formatUST` 输出）
- 标题
- 星系代称 + 编号，以及星球编号 + 名称；均可点击
- 2–3 行摘要，超出省略
- 标签
- 关联角色头像 / 名字小标签
- 点击卡片或标题进入事件详情
- 卡片本身支持 Tab 聚焦，focus 有清晰轮廓

### 筛选栏

- 星系下拉（按代称 / 编号搜索）
- 星球下拉，联动所选星系
- 标签多选（任一命中）
- 起始 / 终止 UST 年份
- 标题 / 摘要 / 正文关键词搜索
- 一键清除筛选
- 结果数量与空结果提示「此段宇宙史暂无记载」
- 筛选后保留年份分组；没有可见事件的年份组自动隐藏

### 事件详情

- 完整 UST 时间与跨时段说明
- 完整正文
- 星系 / 星球可点击跳转
- 关联人物、势力、文献
- 标签、档案 ID 与页脚

### 反向关联

- 星球详情显示「在此发生的事件」
- 星系详情显示「发生于此星系的事件」
- 人物详情显示「参与事件」
- 势力详情显示「相关事件」
- 文献详情关联星球，星球详情也会反向显示「相关文献」
- 以上均从 `events` 反查，不依赖重复字段

---

## 七、编辑模式

点击页眉右上角「编辑模式」后：

- 时间线顶部出现「新增事件」火漆按钮
- 每个年份组旁出现「在该年新增」快捷入口，自动带入年份
- 每张事件卡片出现「编辑 / 删除」，删除需二次确认
- 保存后立即写入 `localStorage`，并显示「已归档 HH:MM:SS」印章动画
- 星系 / 星球 / 地点列表可新增 / 编辑 / 删除
- 事件表单的时间字段包含起始 / 结束年、月、日、精度与注记
- 地点字段为星系 → 星球联动下拉
- 事件表单内可直接新建星系 / 星球，并自动选中
- 星系 / 星球编号输入时即时校验；可勾选「强制保存为草稿」

### 动态表单字段

- 文本 / 多行文本 / 数字
- 标签数组（逗号、顿号或换行分隔）
- 关联 ID 多选（人物、事件、势力、星系、星球、术语）
- 关系行（目标人物 + 关系类型 + 备注，可增删）
- 段落数组（人物手记）
- 键值对数组（人物词条、卷首小节）
- 下拉选择（日期精度、文献类型、所属星系）
- 星系 / 星球编号（带建议按钮）
- 事件联动地点（星系 → 星球）
- 复选框（强制草稿）
- 颜色选择（档案强调色）

---

## 八、数据与持久化

- 存储键：`unconventional-archive-world-v2`（发布种子升级后使用，旧 `v1` 存档不再覆盖新内容）
- 阅读舒适度：`unconventional-archive-display-v1`
- 分区字体：`unconventional-archive-fonts-v1`
- 编辑模式偏好：`unconventional-archive-edit-mode`
- 上次导出时间：`unconventional-archive-last-export-v1`
- 所有档案均只写入当前浏览器 `localStorage`
- 数据管理支持：导出 JSON、合并导入、覆盖导入、恢复示例、清空全部
- 导出分**完整导出（含绝密）**与**脱敏导出（可分享）**；脱敏字段为 `[REDACTED]`
- 脱敏导出会同时替换：`secretProfile` 绝密字段、`classified: true` 的任务内容 / 过程 / 结果 / 奖励、`classified: true` 的特殊档案正文 / 摘要 / 不确定性说明
- 报纸与特殊档案图片以 URL 或 base64 保存；完整导出包含图片，导入时原样还原
- 导入时会兼容旧版地点字段：原 `galaxyId + planetId` 自动降级为星球级地点；`locations` 为空时页面显示「该星球下暂未收录地点」；旧事件年份映射为 UST，旧文献 / 术语引用同步迁移
- 旧版角色若完全没有 `relationships` 字段，会自动补齐示例关系；已有自定义关系不会被覆盖
- 旧数据缺少 `missions`、`images`、`bodySections` 或报纸 / 特殊档案字段时自动补空值

### 示例 JSON 结构

```js
{
  meta, overview, secretProfile,
  characters, events, factions,
  galaxies, planets,
  terms, documents, missions
}
```

### 发布种子的编码与图片

`data.js` 是可直接部署的发布种子，采用两项兼容处理：

- 非 ASCII 文本全部转义为 `\uXXXX`，避免 Windows Script Host 以本地 ANSI 编码读取 UTF-8 时把中文尾字节和闭合引号误判，触发 `800A03F7 未结束的字符串常量`。
- 外层使用 IIFE 并检测 `window`；浏览器中得到 `window.ARCHIVE_SEED_WORLD`，用 Windows Script Host 直接运行也不会因 `window` 未定义报错。
- 报纸的两张 base64 图片已拆到 `images/doc-007-1.jpg`、`images/doc-007-2.jpg`，种子中以 `./images/...` 相对路径引用，`data.js` 从约 1.1MB 降到约 120KB。

浏览器仍可正常读取，GitHub Pages 子目录部署时图片路径同样有效。

### 静态入口编码

`index.html` 必须保持 **UTF-8 无 BOM**。不要用会把 UTF-8 当作本地 ANSI 再写回的脚本或编辑器批量改它，否则会出现：

- 静态文案乱码；
- 属性引号被吞掉；
- 页面结构错位、背景铺满、排版混乱。

发布前可检查：

```text
文件开头：<!DOCTYPE html>
字符集：UTF-8
无 BOM
```

---

## 九、交叉引用

- 人物 → 参与事件 / 参与任务 / 关联势力 / 相关文献 / 人物关系
- 事件 → 相关人物 / 势力 / 星系 / 星球 / 文献 / 关联任务
- 任务 → 执行者 / 地点 / 关联事件
- 星球 → 在此发生的事件 / 曾出现人物 / 势力 / 相关文献
- 星系 → 星系中的星球 / 发生事件 / 活动人物 / 势力
- 势力 → 成员 / 盟友 / 对手 / 相关事件 / 活动星球
- 文献 → 人物 / 事件 / 星球
- 术语 → 人物 / 事件 / 势力 / 星系 / 星球 / 术语

所有关联 ID 在页面中都可点击；找不到的目标会显示「已佚」。

---

## 十、响应式与可访问性

- 桌面端时间线左右交替；移动端单侧纵列，390px 无横向溢出
- 报纸详情桌面两栏、移动端单栏；任务列表移动端单列
- 文献分类卡移动端两列；筛选表单自动换行
- 顶部全站搜索与标签云在移动端自动换行，无横向溢出
- 备份提醒在移动端自动换行，提醒文字与入口不重叠
- 时间线卡片与年份节点支持键盘导航
- `focus-visible` 有明确轮廓
- 装饰性 SVG / 图标带 `aria-hidden`
- 表单错误使用文字提示与 `aria-invalid`
- 筛选空结果有明确文字与清除入口
- 支持 `prefers-reduced-motion`：节点脉冲、火漆按压与过渡动画自动关闭

---

## 十一、视觉预览

![人物档案封套](preview/character.jpg)

![人物词条提示](preview/tooltip.jpg)

![三级地域：星系 > 星球 > 地点](preview/geo.jpg)

![地点详情与反向关联](preview/location.jpg)

![关系类型与图例](preview/relations.jpg)

![文献与手记](preview/documents.jpg)

![星环晚报](preview/newspaper.jpg)

![特殊档案](preview/special.jpg)

![任务执行](preview/missions.jpg)

![全局搜索](preview/search.jpg)

![标签聚合](preview/tags.jpg)

![数据安全与备份](preview/safety.jpg)

---

## 十二、面试官与绝密档案

本补充只增加局部呈现规则，不改变卷首、人物正文与编年史的既有叙述口吻；涉及面试官时统一称「面试官」。

新增世界级字段：

```js
secretProfile: {
  codename: 'M004',
  trueName: '[绝密]',
  position: '面试官',
  clearance: '最高',
  extra: '[绝密]',
  gender: '[绝密]',
  appearance: '[绝密]',
  age: '[绝密]',
  origin: '[绝密]',
  ability: '[绝密]',
  location: '[绝密]',
  affiliation: '[绝密]'
}
```

`trueName` 与其余绝密字段不会进入正文、搜索、标签聚合或交叉引用。页面只通过 `data-secret-key` 标记字段，用户主动悬停、键盘聚焦或移动端点击时才从运行时数据取值，并显示 0.8 秒后重新封存。

### 卷首「面试官档案」

![面试官档案](preview/secret.jpg)

- 位于卷首英雄区之后，是一只被两条封条交叉封死的档案袋。
- 火漆印为 `M004`，只外露「前置代号 M004」「职位：面试官」「权限：最高」。
- 个人名称、性别、外貌、年龄、来历、能力、所在地、所属机构细节全部以绝密涂黑条呈现。
- 点击「尝试拆封」会得到「权限不足 · 本档案不接受调阅」的拒绝反馈，并伴随印章落下动效。
- 编辑模式下可打开「编辑绝密档案」抽屉；阅读模式永不默认明文。

### 马甲档案局部

![M004 马甲标注与上级签署](preview/signature.jpg)

- 人物封面与拆封后的档案正文顶部均标注「M004 马甲档案 · 编号 XXX」。
- 人物详情拆封后，顶部出现「上级签署」栏：涂黑签名条 + 「面试官」+ 极小火漆印。
- 人物关系区块固定显示「隶属关系：绝密」，不展开描述。
- 「初始档案解锁」区块使用档案式四阶段，末尾标注「签署：面试官（绝密）」。
- 「独特故事」与「角色过往」分开：前者是公开散页，后者是暗红封面的机密附件，带「真实故事线」水印。
- 首页人物卡底部增加「签署：面试官（绝密）」徽章，以涂黑条呈现。

### 导出与导入

数据管理提供两个选项：

- **完整导出（含绝密）**：`world.json`，包含完整 `secretProfile`，仅限私人备份。
- **脱敏导出（可分享）**：`world-redacted.json`，将所有绝密字段替换为 `[REDACTED]`。

数据页的 JSON 预览始终使用脱敏版本。导入时若检测到 `[REDACTED]`，会提示「该档案为脱敏版本，绝密信息缺失」。

### 搜索与索引

- `secretProfile` 不进入 `state.index`，不会出现在搜索、标签或交叉引用中。
- 脱敏导出、数据页 JSON 预览与页面初始 HTML 都不含绝密明文。
- 解密状态不持久化；刷新后所有字段重新封存。

---

## 十三、人物档案扩展

本扩展只增加人物档案章节与交互，不改写既有简介、独特故事与编年史文案。

### 新增字段

```js
appearance: '支持多段，空行分段',
unlockStages: [
  { level: 1, label: '第一阶段', text: '...' },
  { level: 2, label: '第二阶段', text: '...' },
  { level: 3, label: '第三阶段', text: '...' },
  { level: 4, label: '第四阶段', text: '...' }
],
soulPainting: { title: '烛光晚餐', painter: '灵魂画师', note: '...' },
exclusiveGame: { title: '冰原生存模拟器', designer: '游戏设计师', progress: 99, note: '...' },
ifIdentities: [{ route: 'IF-01', identity: '温室访客', description: '...' }],
past: '角色过往，支持多段',
skills: [{ name: '命名术', description: '...' }]
```

字段全部可选。读取旧数据时由 `normalizeCharacter` 补齐空值，页面显示「档案未载」，不抛错。`unlockStages` 始终归一化为 1–4 级四条。

### 详情页章节

![人物扩展章节](preview/chapters.jpg)

在原有「档案正文 → 性格与偏好 → 独特故事 → 人物词条」之后，依次出现：

1. 外貌：正文 + 右侧「画像暂缺」素描框
2. 初始档案解锁：四阶段纵向封条
3. 灵魂画作：金色双线画框 + 落款
4. 专属游戏：名称、制作者、进度条与百分比
5. 恋爱手记 · IF 线身份：轻微旋转的便签卡
6. 角色过往：暗红机密附件框 +「真实故事线」水印，默认折叠
7. 技能：档案索引卡网格，悬停时技能名轻微震动

### 四阶段解锁

![四阶段解锁](preview/unlock.jpg)

- 初始仅显示「第 N 阶段 · 未解密」，第一阶段封条可点。
- 必须按 1→2→3→4 顺序解锁；上一阶段未解密时，下一阶段显示「需先解密上一阶段」且不可点。
- 解锁后火漆条裂开并显示正文；进度写入 `localStorage` 的 `unconventional-archive-unlock-progress-v1`。
- 刷新后保持已解锁阶段；「重置解密进度」需在确认对话框中再次确认。
- 编辑模式下四阶段直接可读；正式表单中为四个独立文本框，支持逐阶段清空与一键清空全部。
- `prefers-reduced-motion` 下取消裂开动画，直接呈现。

### 索引页徽章

![首页人物卡徽章](preview/card-extras.jpg)

首页人物卡与人物档案列表卡底部增加三枚轻量徽章：

- 画作：《画作名》
- 游戏：【游戏名】+ 迷你进度条
- 解密：x/4

只显示名称与进度，不展示解锁正文。

### 编辑表单

- 外貌、角色过往：多行文本域。
- 四阶段：四个带「阶段 N」标签的文本框；支持单阶段清空与全部清空。
- 灵魂画作：画作名、画师、说明。
- 专属游戏：名称、制作者、说明；0–100 滑块与数字输入双向联动。
- IF 线身份、技能：可增删行的重复组。
- 保存后立即写入 localStorage，页眉状态显示「已归档 HH:MM:SS」。
- 导入 JSON 时校验 `unlockStages` 是否为 1–4 级各一条；异常时提示并跳过不合规阶段，不阻断导入。

### 示例数据

- 生命家：四阶段使用指定原文；《烛光晚餐》、【冰原生存模拟器】99%、IF-01 温室访客、3 条技能、约 250 字角色过往。
- 悼亡师：四阶段、画作《白钟下的空椅》、游戏【送别路线】72%、IF-02 守钟人、3 条技能。
- 清醒家：四阶段、画作《不眠的咖啡杯》、游戏【永夜值班表】87%、IF-03 咖啡馆学徒、3 条技能。

---

## 十四、文献分类、报纸与特殊档案

![文献分类陈列](preview/documents.jpg)

### 六个分类 + 全部

文献页顶部为分类陈列区：

- 信件
- 公告
- 日记
- 通缉令
- 报纸
- 特殊档案
- 全部

分类卡显示各分类数量；点击切换。`全部`按 UST 时间倒序混排，年代不详排在末尾。支持按分类、标签、UST 年份范围与关键词筛选。编辑模式下每个分类卡出现「＋ 新增」，新建时自动带入当前分类；每张文献卡保留编辑 / 删除入口。

### 文献编码

全部文献都有可编辑唯一编码：

```js
code: 'DOC-NP-001'
```

- 默认前缀：信件 `LT`、公告 `NT`、日记 `DR`、通缉令 `WT`、报纸 `NP`、特殊档案 `SP`。
- 新建文献时按当前类型自动生成下一个可用编码，可手动覆盖。
- 保存时校验全站唯一；重复编码会提示占用文献并阻止保存。
- 文献列表支持按编码升序 / 降序，或切回时间倒序。
- 全局搜索支持编码精确检索；详情页标题附近与卡片左上角显示编码角标。
- 编码不参与脱敏替换，完整导出与脱敏导出都保留。

### 报纸

数据结构改为板块制：

```js
{
  id, type: 'newspaper', code: 'DOC-NP-001',
  newspaperName: '星环晚报',
  issueLabel: 'UST 3066.08.04 期',
  ustYear: 3066, ustMonth: 8, ustDay: 4,
  mastheadNote: '报头刊语或版次说明',
  sections: [{
    sectionName: '头版 / 社会 / 副刊 / 启事',
    layout: 'full | two-column | sidebar',
    order: 1,
    blocks: [{
      blockType: 'headline | article | image | quote | notice | ad | divider',
      title, subtitle, body,
      images: [{ src, caption, align: 'full | left | right' }],
      order: 1
    }]
  }],
  tags: []
}
```

![星环晚报](preview/newspaper.jpg)

- 详情为一张完整报纸：报头、期号、UST 日期、刊语，随后按板块与内容块顺序排布。
- `two-column` 正文两栏，移动端降级单栏；`sidebar` 右侧窄栏放 notice / ad。
- `quote` 引言、`notice` 告示框、`ad` 虚线广告位、`divider` 花纹分隔线。
- 编辑模式可新增 / 删除 / 重命名板块，上移下移排序；板块内可新增 / 删除 / 排序内容块并切换 `blockType`。
- 图片块支持 URL 或本地压缩 base64，并保留原有大小提示。
- 支持头版 / 社会 / 副刊 / 启事等板块结构，以及 headline、article、image、quote、notice、ad、divider 内容块。
- 当前发布种子沿用你导出的报纸档案；若其中没有 `sections`，会按旧版 `images` / `bodySections` 降级展示，不报错。可在编辑模式重新建立多板块结构。

### 特殊档案

数据结构支持 `title`、`dateLabel`、`datePrecision`、`summary`、`body`、`uncertaintyNote`、`images`、`tags`，并额外支持 `classified` 标记。

![特殊档案](preview/special.jpg)

- 卡片带「未归类 · 来源存疑」暗红印章角标。
- 详情使用偏黄、带轻微烧灼与墨渍的纸张效果，正文保持可读。
- `uncertaintyNote` 以页边批注呈现。
- 内置两条特殊档案：「最初的文件」与「无名者的启示」，正文严格使用给定内容。

### 图片

- 可填写图片 URL，或在编辑模式上传本地图片。
- 上传后在前端压缩为 JPEG base64，存入当前浏览器 localStorage。
- 表单内提示：图片将存入浏览器本地，建议单张小于 500KB；数据请定期导出备份。
- 完整导出会包含 base64；导入时正常还原。脱敏导出对标记为 `classified` 的特殊档案替换正文、摘要与不确定性说明。

### 兼容

旧文献缺少 `images`、`bodySections`、报纸字段或特殊档案字段时，由 `normalizeDocument` 补空值；页面显示「档案未载」或占位框，不报错。

---

## 十五、任务执行

![任务执行列表](preview/missions.jpg)

「任务执行」是与人物档案、关系总览同级的顶级模块，记录面试官在时空管理局任职期间，由马甲执行的任务。

### 数据结构

```js
missions: [{
  id, taskName, galaxyId, planetId, locationId, locationNote,
  executorIds: [], content, process, result, reward,
  classified: false,
  classifiedHint: '权限不足 · 本任务档案封存中',
  ustYear, ustMonth, ustDay, datePrecision,
  relatedEvents: [], tags: []
}]
```

### 列表与筛选

- 档案卡显示任务名、执行者、地点、UST 日期、状态（已完成 / 进行中 / 封存）。
- 执行者、地点可点击跳转。
- 支持按执行者、星系、状态、UST 年份范围筛选，并支持关键词搜索。
- 状态由字段推导：`classified` 为封存；`result` 非空为已完成；否则进行中。

### 绝密封存

![封存任务](preview/mission-sealed.jpg)

- 列表中封存任务只显示任务编号与「封存」，其余字段以封条和涂黑条覆盖。
- 详情页只显示任务编号、封存印章与「尝试调阅」；不展示任何正文字段。
- 点击卡片或「尝试调阅」时提示：

  > 权限不足 · 本任务档案封存中

  同时触发印章落下与轻微震动。

### 详情与反向关联

- 详情按顺序呈现任务名称、任务地点、任务执行者、任务内容、任务过程、任务结果、任务奖励。
- 人物档案显示「参与任务」，事件页显示「关联任务」；封存任务只显示编号与封存状态。
- 示例数据内置 6 条任务，其中 mission-003 为封存；mission-001、mission-004、mission-005、mission-006 关联生命家。mission-005 / 006 为自动撰写的「示例任务 · 可替换」，前者是常规维护，后者代价明显并在结果中埋有与特殊档案呼应的伏笔。

### 编辑

- 新增 / 编辑 / 删除任务。
- 执行者为人物多选；地点为星系 + 星球 + 地点三级联动，并提供 `locationNote` 补充说明。
- 提供「绝密封存」开关与封存提示字段。
- 保存后立即写 localStorage，页眉显示「已归档 HH:MM:SS」。

---

## 十六、全局搜索与标签聚合

### 全局搜索

![全局搜索](preview/search.jpg)

顶部新增全站搜索框，检索范围为：

- 人物
- 事件
- 势力
- 地点（星系 + 星球 + 地点）
- 术语
- 文献（含编码精确检索）

结果按上述类别分组陈列，标题、摘要与命中标签中的匹配词以 `<mark>` 高亮。点击结果进入对应详情；术语结果会跳到 `#/terms?term=...` 并高亮对应词条。

搜索不索引 `secretProfile`；分类为绝密的特殊档案只按标题/标签参与检索，不把正文或不确定性说明暴露给搜索片段。

### 标签聚合

![标签聚合](preview/tags.jpg)

- 所有标签（分类卡、人物、事件、势力、地点、文献、任务卡片上的标签）均可点击。
- `#/tags` 展示全部标签与使用次数。
- `#/tags?tag=...` 按人物 / 事件 / 势力 / 地点 / 文献 / 任务分组列出相关内容。
- 封存任务只以任务编号与「封存」出现在聚合结果中，不展示任务名与正文。
- 标签点击使用 `data-tag` 事件委托，因此在卡片链接内部也不会误触整张卡片的跳转。

---

## 十七、关系类型

![关系类型与图例](preview/relations.jpg)

### 数据

```js
relationTypes: [
  { id: 'rel-blood', name: '血缘', color: '#7b2d26', lineStyle: 'solid' },
  { id: 'rel-mentor', name: '师徒', color: '#b08d57', lineStyle: 'dashed' },
  { id: 'rel-rival', name: '宿敌', color: '#2f4538', lineStyle: 'dotted' },
  { id: 'rel-ally', name: '盟友', color: '#4a5a7a', lineStyle: 'solid' }
]

relationships: [{ id, sourceId, targetId, typeId, note }]
```

- 关系条目使用 `typeId` 引用 `relationTypes`；人物档案内保留关系数据，并补充 `sourceId` 与唯一关系 id。
- 默认建议四类：血缘、师徒、宿敌、盟友；当前发布种子含 5 类，保留旧数据自动生成的兼容类型。
- 旧数据中的字符串类型名会在加载时自动匹配同名类型；找不到时自动创建对应类型条目（如「朋友」「师生」）。
- 删除类型后，原关系保留为「未分类关系」，页面提示修复，不报错。

### 管理

- 「关系总览」页顶部提供「关系类型管理」入口。
- 可新增、重命名、改颜色、改线型（solid / dashed / dotted）、删除。
- 删除前提示「已有 N 条关系使用该类型，删除后这些关系将变为未分类」。
- 修改立即写入 localStorage，并同步更新关系图边线、图例与人物关系列表。

### 图例与筛选

- 关系图按类型颜色与线型区分。
- 图例可点击筛选；再次点击取消。
- 人物详情的关系列表显示类型名、颜色小圆点，并可点击对方姓名跳转档案。

---

## 十八、阅读舒适度与分区字体

![阅读舒适度与分区字体](preview/reading.jpg)

### 字号体系

`styles.css` 的 `:root` 集中定义：

```css
--font-size-base: 17px;
--font-size-sm: 0.875em;
--font-size-lg: 1.125em;
--font-size-h1: 2.25em;
--font-size-h2: 1.75em;
--font-size-h3: 1.35em;
--line-height-base: 1.8;
--content-max-width: 78ch;
--content-padding: 2.5rem;
```

`typography.css` 负责排版层：标题层级、正文 17px、长文阅读宽度、卡片内边距与移动端单列。

### 阅读舒适度

顶部右侧羽毛笔按钮打开古典档案抽屉：

- 全局字号 80%–140%，步进 5%
- 行高 1.5–2.2
- 阅读区宽度 60ch–95ch

设置写入：

```text
unconventional-archive-display-v1
```

通过 `<html>` 上的 CSS 变量实时生效：

```css
--user-font-scale
--user-line-height
--user-content-width
```

不用 JS 逐元素修改字号。移动端基准字号不低于 16px，并禁用横向溢出。

### 分区字体

八个独立区域：全局、标题、正文、档案正文、编年史、报纸、文献、界面。每区一个 CSS 变量：

```text
--font-global
--font-heading
--font-body
--font-archive
--font-timeline
--font-newspaper
--font-document
--font-ui
```

```js
fontSettings: {
  global:      { family: '', sizeScale: 100 },
  heading:     { family: '' },
  body:        { family: '' },
  archive:     { family: '' },
  timeline:    { family: '' },
  newspaper:   { family: '' },
  document:    { family: '' },
  ui:          { family: '' }
}
```

可选字体：默认、Cinzel、EB Garamond、IM Fell English、Playfair Display、思源宋体 / 宋体、楷体、系统无衬线、自定义。

- Google Fonts 链接使用 `display=swap`。
- 每个选项均带 `Times New Roman` / `Songti SC` / `SimSun` / `serif` 或对应系统字体降级。
- 自定义字体只接受合法 `font-family` 字符串，并移除可能注入 CSS 的分隔符。
- 字体配置写入 `unconventional-archive-fonts-v1`。
- 支持「恢复默认字体」「导出字体配置」「导入字体配置」；导出文件为 `font-settings.json`。

---

## 十九、本地字体文件

### 目录

```text
fonts/
├── fonts.json
├── README.md
├── ArchiveKangxi.woff2
├── ArchiveJinghuaOldSong.woff2
├── ArchiveZhaohuaTitleA.woff2
└── ArchiveHuiwenMing.woff2
```

原始 TTF/OTF 合计约 100MB，已移到站点目录外的 `Downloads/font-sources/` 本地备份；仓库只带四个 WOFF2 子集，避免单文件上传超限。

### 当前字体

| 设置面板名称 | CSS family | WOFF2 |
| --- | --- | --- |
| 康熙字典体 | `ArchiveKangxi` | `ArchiveKangxi.woff2` |
| 京华老宋体 | `ArchiveJinghuaOldSong` | `ArchiveJinghuaOldSong.woff2` |
| 朝华标题A | `ArchiveZhaohuaTitleA` | `ArchiveZhaohuaTitleA.woff2` |
| 汇文明朝体 | `ArchiveHuiwenMing` | `ArchiveHuiwenMing.woff2` |

四个 WOFF2 均按站点现有字符生成子集，合计约 2.8MB。原始 TTF/OTF 不随站点部署，已移到本地 `Downloads/font-sources/` 备份。

### fonts.json

```json
{
  "fonts": [
    {
      "family": "ArchiveKangxi",
      "label": "康熙字典体",
      "file": "ArchiveKangxi.woff2",
      "weight": "400",
      "style": "normal"
    }
  ]
}
```

站点读取 `fonts/fonts.json`，自动为每个条目注入 `@font-face`，并显示在「阅读设置 → 分区字体 → 自定义上传字体」分组。

### @font-face

`styles.css` 顶部保留示例声明：

```css
@font-face {
  font-family: 'ArchiveKangxi';
  src: url('./fonts/ArchiveKangxi.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

- 所有路径都是 `./fonts/xxx.woff2` 相对路径。
- GitHub Pages 子目录部署不需要修改路径。
- 字体加载失败时使用 `font-display: swap` 的降级字体。
- 站点还会读取 `fonts/fonts.json`，为新增条目自动注入 `@font-face`。

### 中文字体子集化

中文字体通常很大，当前已用 fonttools 子集化：

```bash
pip install fonttools brotli
pyftsubset nzgrKangxi.ttf \
  --text-file=glyphs.txt \
  --flavor=woff2 \
  --output-file=ArchiveKangxi.woff2
```

也可以使用 Fontmin。只保留站点实际用到的汉字、标点和拉丁字符，避免发布数 MB 的完整字库。

商用字体、系统字体和品牌字体在转换为 WOFF2 并随站点分发前，请自行确认授权范围。

详细说明见 [fonts/README.md](fonts/README.md)。

---

## 二十、关联选择器白屏修复

### 复现与根因

正常种子数据下，当前点击关联项不白屏。以损坏的关联源复现时，控制台原始报错为：

```text
Uncaught TypeError: Cannot read properties of null (reading 'id')
    at renderMultiselect (editor.js:1044)
    at renderField (editor.js:718)
    at renderDrawer (editor.js:1114)
    at openEditor (editor.js:1894)
```

根因不是事件递归或 DOM id 冲突，而是：

- `renderMultiselect` 直接遍历全局关联数组；
- 数组中的 `null` / 缺失字段没有校验；
- `item.id` 或 `titleOf` / `optionSub` 抛错；
- `renderDrawer` 一次性拼接全部字段，单点异常中断整次渲染，抽屉留下空白；
- 表单没有挂载，选中值自然无法写回或保存。

### 修复

- `renderMultiselect` 先校验数据源必须是数组，再过滤空条目。
- 标题和摘要读取各自 `try/catch`，失败时降级为 ID 与「摘要读取失败」。
- 缺失数据源显示「暂无可选数据」。
- `renderField` 单独捕获关联字段异常。
- `renderDrawer` 对每个字段分别 `try/catch`，单字段失败只显示「此部分渲染失败，请检查数据」。
- 关联选择器改为非表单控件：`role="checkbox"` 的自定义选项，不再使用原生 `<label><input type="checkbox">`，避免浏览器 / 扩展把 label 点击解释为跳转或表单行为。
- 点击选项时直接切换 `aria-checked` 并立即写回 `current.values`；保存时从 `data-multi-value` 收集。
- 关联选项的点击在表单层停止冒泡，全局词条、标签与 hash 链接处理器在编辑抽屉打开时忽略抽屉内点击。
- 支持键盘 Space / Enter 切换关联选项。
- 入口脚本增加 `?v=20261128-42` 缓存版本号，部署后强制浏览器获取新的 `app.js` / `editor.js` / 样式与主题文件。
- 内置世界数据已整合为 `world (3).json`：人物 11 位、事件 10 则、文献 7 份、任务 6 项；旧 localStorage 会按 revision 自动补入新增人物与关系类型。
- 事件、任务、文献、地点、人物、势力、术语的所有多选与联动选择器均逐一验证。
- 列表卡片、报纸内容块、路由渲染增加错误边界；单条坏数据只影响该卡片 / 区块，不再整页白屏。

---

## 二十一、数据安全与备份

![备份提醒与上次保存时间](preview/safety.jpg)

### 上次保存时间

- 页脚新增「上次保存时间」，绑定 `world.meta.updatedAt`。
- 每次编辑保存、导入、恢复示例或清空后，`meta.updatedAt` 更新，页脚立即显示新的日期与秒级时间。
- 数据管理页同时显示最近校订与上次导出时间。

### 7 天备份提醒

- 新增 localStorage 键：`unconventional-archive-last-export-v1`
- 完整导出或脱敏导出成功后写入当前时间。
- 顶部提醒规则：
  - 尚未导出过备份：显示「尚未导出过备份」提醒
  - 距上次导出 ≥ 7 天：显示「距上次导出已 X 天」提醒
  - 7 天内或空档案：隐藏提醒
- 导出成功后提醒立即隐藏。
- 提醒为温和的金线纸张条，不阻断操作，可直接前往数据管理。

### 导入字段校验

`inspectImport` 在规范化之前进行结构校验：

- 根节点、`meta`、`overview`、`secretProfile` 类型
- 各集合是否为数组、条目是否为对象
- 文本、数字、布尔、对象与数组字段的基础类型
- 报纸 `images` / `bodySections` 条目结构
- 任务 `executorIds`、`relatedEvents`、日期与 `classified`
- 文献 `images`、`classified`、日期字段
- 旧数据缺失可选字段仍然允许；不要求补齐所有字段

校验失败时导入按钮保持禁用，状态区显示具体字段路径，例如：

> 字段校验失败：characters：应为数组（人物列表）

JSON 语法错误、空档案与四阶段结构异常仍分别给出独立提示，后者允许跳过不合规阶段。

### 清空确认

清空全部数据仍为两次确认；第二次必须逐字输入：

> 确认清空

输入其他内容（包括仅输入「清空」）时「永久清空」按钮保持禁用。

---

## 二十二、当前范围

已完成：

- 卷首 / 世界总览（含马甲档案库内部传阅说明与 M004 绝密条目）
- 人物档案（列表、详情、拆封、词条、关系）
- 人物扩展章节：外貌、四阶段按序解锁、灵魂画作、专属游戏、IF 线身份、角色过往、技能
- 人物关系与环形关系总览
- 面试官绝密档案（M004 封死区块、绝密涂黑条、拆封拒绝、签署栏、绝密水印）
- 四阶段解密进度 localStorage 持久化、顺序限制与重置确认
- UST 编年史（纵深时间线、年份分组、正倒序、全筛选）
- 事件详情与跨时段说明
- 星系 / 星球 / 地点三级地理、折叠分组、三级面包屑、地点反向关联、编号校验与草稿标记
- 势力与组织
- 术语词典
- 文献与手记：信件 / 公告 / 日记 / 通缉令 / 报纸 / 特殊档案，六类陈列、全部混排、标签与 UST 年份筛选
- 文献唯一可编辑编码：自动编号、重复拦截、编码排序、编码精确检索与详情角标
- 《星环晚报》多板块报纸：头版 / 社会 / 副刊 / 启事，full / two-column / sidebar 三种版式，板块与内容块排序、图片占位 / URL / base64 上传
- 特殊档案「最初的文件」「无名者的启示」与来源存疑视觉
- 任务执行：6 条任务、列表筛选、七字段详情、执行者 / 地点跳转、绝密封存、人物与事件反向关联
- 两条自动撰写示例任务：常规维护与代价明显 / 伏笔任务，地点使用既有编号
- 关系类型表：新增 / 重命名 / 改色 / 改线型 / 删除、删除降级为未分类、图例筛选、旧字符串类型兼容
- 顶部全站搜索：人物 / 事件 / 势力 / 地点 / 术语 / 文献，分类结果与匹配高亮；文献编码精确检索
- 标签聚合：全部标签、单标签分组结果、封存任务安全呈现
- 阅读舒适度：字号缩放、行高、阅读区宽度实时生效并持久化
- UI 风格主题：classic / 战术终端 HUD / 像素街机 / 甜酷果冻 / 黑白漫章 / 刑侦悬疑 / 深渊低语，动态切换、localStorage 持久化、加载失败回退、主题卡片与预览色块
- 战术 HUD 增量：嵌套装甲、断开边框、边缘扫描、遥测日志、全息开机与背景亮度/面板透明度滑块
- 分区字体：八个区域独立切换、自定义字体、字体配置导入导出、网络字体降级
- 本地字体：四个字体子集、`fonts.json` 清单、`@font-face` 相对路径、字体面板分组、子集化与授权说明
- 发布种子：ASCII 转义 + IIFE 兼容 Windows Script Host，报纸图片外置到 `images/`
- 关联选择器：数据源校验、字段级错误边界、选择即时写回、单卡片错误隔离
- 数据安全：页脚上次保存时间、7 天未导出提醒、导入字段校验、清空输入「确认清空」
- 编辑模式、动态表单、localStorage、JSON 导入导出、恢复与清空
- 反向关联、响应式、键盘操作与 reduced-motion；移动端单列无横向溢出

后续可扩展：

- 全站正文中的术语自动包裹（目前仅人物词条支持 tooltip）
- 时间线节点拖拽 / 缩放
- 星系航图与星球轨道视图

---

## 二十三、UI 风格主题系统

### 目录

```text
style/
├── theme-classic.css    // 默认主题，原有欧式档案
├── theme-hud.css        // 战术终端主题
├── theme-pixel.css      // 像素街机主题
├── theme-pixel.js       // 像素雪与逐帧打字机
├── theme-candy.css      // 甜酷果冻主题
├── theme-candy.js       // 气泡、果冻按压、时间轴点亮与命运光纤
├── theme-manga.css      // 黑白漫章主题
├── theme-manga.js       // 分镜拍桌入场、翻页、黑闪与详情三栏
├── theme-evidence.css   // 刑侦悬疑主题
├── theme-evidence.js    // 线索散落、红圈、红绳、放大镜与印章
├── theme-abyss.css      // 深渊低语主题
├── theme-abyss.js       // SAN、竖瞳之眼、触手、乱码与画作眼球
├── theme-hud.js         // HUD Canvas / 环形仪表动态层
├── theme-template.css   // 新主题模板
└── themes.js            // 主题注册表与切换器
```

### 切换规则

- `<html data-theme="classic">` / `data-theme="hud"` / `data-theme="pixel"` / `data-theme="candy"` / `data-theme="manga"` / `data-theme="evidence"` 控制当前主题。
- 主题选择写入 `localStorage` 的 `ui-theme`。
- 首次访问默认 `classic`。
- 切换只替换 `link[data-ui-theme]`，不刷新页面。
- 主题 CSS 加载失败时自动回退到 `classic`，控制台报错，不白屏。
- 主题只控制视觉变量和装饰，不重置字号、字体和档案数据。

### 经典档案物理层

- `theme-classic.js` 仅在 `data-theme="classic"` 挂载纸尘 Canvas、纸张随机倾斜、保存盖章与主题卸载。
- 卷首三张人物叠卡 Hover 不再改变几何位置或 z-index，只改变阴影与透明度，避免卡片间隙反复触发 hover 造成闪屏。
- 长文本取消逐字打字机，改为 IntersectionObserver 触发的墨迹淡入：`filter: blur(1px) -> 0`。
- 人物详情采用经典卷宗双列拼贴：黄铜铭牌、羊皮纸正文、火漆信封、木框画作、麻绳吊牌与页边词条。
- 卷首三张人物卡保留纸层呼吸、火漆章摇摆与箭头轻点，只动不可点击的伪元素和装饰，不改变卡片命中区域。
- 任务卡与编年史卡加入纸张纤维、横线与 mottle 纹理；人物详情的画作题名改为画框下方通栏。
- 地域与地理改为摊开地图册：星系火漆锚点、星球牛皮纸卡、地点页边纸片、红绳虚线与 `rotateX` 折纸展开。
- 纸张使用 feTurbulence 纤维 + 多重不规则 mottle + 老纸硬/软复合阴影；边缘晕影为深褐而非纯黑。
- 卡片默认随机 `rotate(-1.5deg ~ 0.5deg)`，有重力落纸、Hover 上浮与轻微钟摆。
- 编年史长卷、势力牛皮纸夹、地域纸面折叠、术语索引卡翻面、人物详情与关系红线均有专属物理交互。
- 所有持续动画支持 `prefers-reduced-motion`；滚动揭示与打字机使用 IntersectionObserver 或离屏保护。

### 战术终端

- 深石墨色玻璃、低饱和钢灰、单一琥珀橙强调。
- 非对称工业切角、十字准星、警示条纹。
- 3D 装甲：`perspective: 1200px` 父空间、卡片 `preserve-3d`、默认 `rotateX(2deg) rotateY(-2deg)`、标题 / 图标 / 边框 `translateZ` 分层。
- 3D 赛博网格、卡片四角浮动十字块、鼠标跟随倾斜（最大 ±7.5°）、点击前冲 `translateZ(100px)` 与同组卡片后退变暗。
- 全站背景：70° 透视数据地砖随鼠标视差、30 秒雷达扫描盘、Canvas 数据雨与漂浮粒子。
- 编年史：中心线呼吸发光、滚动到视口中心的节点自动激活；地域：原生 details 打开时全息 `scaleY` 展开、地点 Hover 战术准星。
- 关系总览：人物节点聚焦时相关连线转橙并出现 `stroke-dasharray` 流动光点，其余节点与连线变暗。
- 术语 / 人物条目：`⚠ DECRYPT` 待解密标识、Hover 装甲剥离与扫描线、点击数据网格扩散。
- 人物详情：HUD 挂载时把模板直接子块归拢为左右双列装甲面板，CSS Grid 外层 + 独立列容器避免长文行高拖出空白；模板数据与控件节点不变，切回 classic 自动解包。
- 人物详情模块：Hero 全息铭牌、阅读导轨光点、数据高亮关键词、灵魂画作扫描、游戏启动器、四阶段红黑封存/故障解锁/逐字打印、技能插槽、词条虹膜扫描。
- 全局目标锁定：任意按钮 / 链接 / 卡片 Hover 时出现四角 `SYS.LOCK` 括号和连接虚线。
- 点击六边形 3D 波纹、Hover 纵向扫描线、标题故障偏移和装甲框通电。
- 卡片内嵌 1px 装甲缝、断开的战术边框、四角短刻度和 `SEC.01 / [OK]` 微型数据。
- 由线稿素材提炼的内联 SVG 书页装甲框、雷达刻度盘与 CSS `mask-image` 卡片角框，不依赖位图。
- 鼠标在卡片上移动时，橙色感应光斑跟随坐标；Hover 时整体上浮、阴影加深、角框通电。
- 2px 内衬装甲层、复合外阴影与内高光，形成多层玻璃 / 金属板纵深。
- 卡片顶部边缘扫描光带、`hud-boot` 全息开机拉伸动画。
- 首页环形仪表：SVG 刻度 + `stroke-dasharray` 进度 + 旋转扫描。
- 左下角 `SYS.TRACE` 遥测日志每 2–3 秒随机刷新，页面隐藏时暂停。
- Canvas 低亮粒子，页面隐藏时暂停，`prefers-reduced-motion` 时停止。
- Rajdhani / Share Tech Mono / Noto Sans SC 通过 Google Fonts 引入，失败时回退系统字体。
- HUD 调参：背景亮度 50%–150%，面板透明度 0%–100%，实时生效并写入 localStorage 的 `unconventional-archive-hud-v1`。
- HUD 背景亮度使用 `--hud-bg-brightness`，卡片玻璃透明度使用 `--hud-panel-opacity`；两个滑块只在 HUD 主题下出现。

### 像素街机

- `theme-pixel.css` 使用深紫分层、霓虹粉与青色的 Neo-Pixel 色块，全局取消圆角与模糊阴影。
- 组件使用异形 `clip-path`、多重内嵌 `box-shadow` 像素重影框与 `drop-shadow` 硬投影。
- Hover 使用 `px-hop` 阶梯跳步，不使用无意义抖动；只有封存任务被拒时触发 `px-denied`。
- `theme-pixel.js` 提供像素星星/爱心/菱形粒子、面板斜切扫描、百叶窗文本显现、像素走线与主题擦除。
- 人物详情、编年史、势力、地理、任务、关系六个模块均有独立像素结构；像素走线由 DOM 横竖段拼接。
- 像素主题只在 `data-theme="pixel"` 时动态加载 CSS 与 JS，不进入 static script 列表。

### 甜酷果冻

- `theme-candy.css` 使用暗蓝紫底、蜜桃粉 / 薄荷绿 / 香芋紫，半透明面板配合 `backdrop-filter: blur(20px) saturate(150%)`。
- 面板为 1px 白色高光栏 + 内高光 + 粉紫穿透阴影；大圆角与一面斜切的异形轮廓。
- `--jelly: cubic-bezier(0.34, 1.56, 0.64, 1)` 用于所有 Hover、按压和 3D 倾斜；`@property` 注册旋转与视差变量。
- 人物详情改为桌面三列景深拼装：左属性/技能，中长文，右画作/游戏；面板随鼠标 3D 倾斜并跟手高光。
- 详情姓名使用渐变字与逐字水波，标签可捏扁、长文有玻璃内视差、四阶段果冻封印、泡泡技能与词条。
- 详情文字统一收进玻璃内缘：简介左右各 24px、两端对齐；左列属性改双列并缩小字号，检测无横向溢出的文本节点。
- 标签不再套用 SVG 粘性滤镜，Hover 改为粉紫玻璃渐变与白色高光边，避免白色悬浮底与整体暗色玻璃冲突。
- `theme-candy.js` 提供鼠标折射层、浮动气泡、按压压缩、SVG 星轨、势力标签布朗运动、空间遮罩展开、任务撕封、重力/磁斥、彩带爆裂与关系光纤。
- 编年史使用 SVG 渐变轨道 + rAF 视差；关系图连线使用渐变 SVG + 鼠标磁场排斥 + 点击脉冲。
- 详情、文献、手记、任务详情统一压暗为玻璃阅读层，修复浅色纸面与文字割裂。
- 主题只在 `data-theme="candy"` 时动态加载 CSS 与 JS。

### 黑白漫章

- `theme-manga.css` 仅使用纯黑、纯白与 `#e5e5e5`，取消圆角、发光与毛玻璃。
- 卡片使用白纸底、密集网点、黑色粗边与 `3px/6px/9px` 多重纸叠阴影；Hover 翘角。
- 人物详情三栏拼贴：封面铭牌、价格牌标签、对话气泡长文、四阶段扑克、胶带画框、心电图进度与图钉技能。
- `theme-manga.js` 提供分镜拍桌入场、打开档案的整页翻页、重要按钮黑闪与绝密橡皮擦动画。
- 主题只在 `data-theme="manga"` 时动态加载 CSS 与 JS。

### 刑侦悬疑

- 旧报纸底纹、做旧牛皮纸、黑白灰与线索红 `#b31b1b`。
- 卡片随机散落、撕纸边、大头针、半透明胶带与硬投影。
- 人物详情三栏拼贴：拍立得头像、打字机横线纸、证物袋四阶段、胶带画框、心电图进度与图钉技能。
- `theme-evidence.js` 提供鼠标放大镜、手电筒光斑、动态红笔圈注、红绳连线、卡片拖拽、印章震屏与幻灯机切页。

### 深渊低语

- 深海黑、幽绿、血肉红与枯黄皮纸；非欧几何呼吸边框、触手、血滴和深海浮游生物。
- 全站眼睛统一为竖瞳：背景触手眼、恐怖弹窗眼、画作爆发眼；瞳孔随鼠标移动并在锁定状态收缩。
- SAN 理智值：绝密、解锁与长时间停留会下降；75/50/25 三档触发暗角、重影、扭曲、满屏红与乱码。
- 右下角 SAN 面板提供亮度滑杆（55%–145%）与深呼吸恢复。
- 文献阅读室保持主界面亮度，不再压暗全页；普通文献与特殊档案统一使用 `#0a0808` 暗渊黑、`#8c8c8c` 正文、`#5a1c1c` 标题。
- 文献详情支持文字渗入、极简 Zalgo、血红线索、血管滚动条、长文 20 秒后“看我/快逃”闪字，以及闭眼式退场。
- 刑侦悬疑人物列表在堆叠状态下改为警局案件线索板：6 人一组、软木与木框、随机拼贴、红色大头针与下垂 SVG 毛线；悬浮拉直连线，点击放大进入详情。编辑模式下同样是线索板，编辑/删除按钮缩小钉在卡片右上角。
- 人物卡片堆叠在深渊主题中重构为 3D 血肉悬浮转盘：每 5 人一组，中心竖瞳、环绕自转、悬停暂停与瞳孔锁定。
- 画作停留 1 秒触发中央巨眼与数十只竖瞳；塞西希尔页面停留 10 秒触发“面试官”精神污染。
- 额外动态：低 SAN 心跳、随机耳语、点击墨迹、纹章三连击彩蛋与竖瞳眨眼。
- `theme-abyss.js` 使用 SVG 滤镜、Canvas 粒子、requestAnimationFrame 与严格 DOM 上限；设置面板提供“关闭 SAN 异变特效”。

### 新增主题

1. 复制 `style/theme-template.css` 为 `style/theme-yourname.css`。
2. 修改其中的变量值；不要改布局结构，不要使用 `!important`。
3. 在 `style/themes.js` 的 `window.THEMES` 中追加：

```js
{
  id: 'yourname',
  name: '主题名称',
  file: 'style/theme-yourname.css',
  description: '一句话简介',
  preview: ['#背景色', '#面板色', '#强调色']
}
```

4. 刷新页面即可在“阅读设置 → UI 风格”看到新主题，无需改 `app.js`。
5. 主题缺失的变量会回退到 `styles.css` 的 classic `:root` 兜底值。

