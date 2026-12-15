# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Planned work is tracked in [ROADMAP.md](ROADMAP.md).

## [1.6.2] - 2026-12-15

### Added

- **推广素材包** `docs/promote.md`：可直接复制的一句话、30 秒朋友圈文案、小红书/公众号长文案、知乎/即刻版、X/English 版，以及配图清单和发布注意事项。
- **收录徽标**：中/英文 README 增加「Listed on DSH Plugin」与本仓库 `dsh-plugin` topic 徽标，方便其他目录与读者确认收录状态。
- **官网 SEO**：补齐绝对地址的 `og:image`、`og:url`、Twitter Card、canonical 与 `SoftwareApplication` JSON-LD，分享到社交平台时能正确带图与标题。

## [1.6.1] - 2026-12-15

### Fixed

- **过时文案**：会后产出页脚的「五份产出」、产出页签提示「四份用你自己的模型生成」、设置页「四份会后产出与 AI 认人都用这个模型」，以及 `tm-meeting-brief` 技能里只列了四类产出的说明，统一改成六份/六类（1.5.2 新增「洞察分析」与「发芽」后遗漏）。
- **窄面板顶栏**：面板宽度 ≤900px 时，「同步」与右侧「设置 / AI 对话」原本分成两行且一右一左；现在保持在同一行，操作不再散落。

### Documentation

- **README（中/英）重写**：面向日常办公用户，以「3 步用上（不用命令行）」开头，用大白话说明六份文档、报告样式、安全边界和常见问题；技术细节收进折叠区；新增 GitHub Star 引导。
- **官网 `docs/index.html` 重做**：更简洁的现代版式；突出首屏价值、三步上手图示（新增「添加插件」对话框截图 `docs/screenshots/install.png`）、六份文档卡片、报告样式展示与 Star 引导。
- 同步更新截图清单 `docs/screenshots/README.md`。

## [1.6.0] - 2026-12-15

### Added

- **兼容 DSH 0.3.0-rc.2**（同时保持 0.2.2-rc.5 可用）：
  - HTTP 路由改为声明 `auth: 'required'`，由 WebServer 的路由准入完成鉴权并把 `peer` 传进 handler；handler 没拿到 `peer` 时（0.2.2-rc.5 还没有路由级 auth）回退调用 `connection.admit`，更老的宿主再用已移除的 `connection.requestRejection` 兜底。0.3.0 移除了 `requestRejection`，旧写法会让每一条 `/tmeet/api/*` 请求都 401。
  - 工具与技能注册优先使用注入的 `ctx.tools` / `ctx.skills`（0.3.0 起按调用作用域归属），`ctx.get` 只作旧宿主兜底。
  - `engines.dsh` 改为 `^0.2.2-rc.5 || ^0.3.0-rc.2`：声明实际验证过的两条版本线，不再对所有未来版本放行。
- **客户端运行时按 React 19 适配**：Radix 组件本身已支持 React 19，源码没有用到 React 19 移除的 API；升级开发依赖（`react`/`react-dom` `19.3.1`、`@types/react` `19.3`），`@deepseek-ai/cordis` `4.2.0`、`@deepseek-ai/schemastery` `3.20.0`、`@deepseek-ai/dsh-tools` `0.3.0-rc.2`，宿主与客户端两侧类型检查通过。

## [1.5.3] - 2026-12-02

### Changed

- **插件市场元数据订正**：市场详情页的 `meta.description` 仍写「五份会后文档」，而 1.5.2 起已是六类（新增「发芽」）。中英文描述改写为六类，并补上报告页形态（结论横幅、指标卡、图表块）与 17 种图型、9 条 `tm-*` 技能的事实。
- **详情页预览图重做**：`docs/preview.svg` 原为占位版式，现按真实界面重绘——左侧腾讯会议面板（含六类产出页签），右侧报告页（结论横幅、四张指标卡、来源构成环图、证据条）。符合 DSH 详情页契约：640×300 自包含 SVG，无 `<text>`／字体／`<script>`／`<style>`／`foreignObject`／外链，明暗主题都可读。

### Added

- **精选插件市场**：新增 `dsh-tencent-meeting-market` 包与 `ikevss/dsh-tencent-meeting-market` 仓库，把本插件登记进一份自建索引，让「插件 → 发现」里除了官方大市场之外还有一份小而精选的来源（腾讯会议 + 开放插件市场）。索引本体是公开静态 JSON，格式为 DSH 插件市场索引格式 1，已用官方校验器 `@deepseek-ai/dsh-plugin-market-index` 验证通过。

## [1.5.2] - 2026-12-01

### Documentation

- **README（中/英）与官网首页更新到 1.5.2**：新增「产出报告」板块（报告长什么样、图表由模型自己决定、17 种图型白名单、数字只来自素材）、第六类产出「发芽」说明、技能表 8→9 条、产出表 5→6 类。
- **新增公开截图**：`output-insight.png`（洞察分析报告）、`output-sprout.png`（发芽报告），并重拍 `outputs.png`（六类产出页签 + 新报告样式）。旧 `outputs.png` 含真实姓名与会议号，已替换为脱敏版本。
- **脱敏规范补进截图清单**：人名/机构名在**生成阶段**替换成化名（孙务远→李老师、周朋→王同学、RoadShowChina→示例科技），不靠事后打码遮字。

### Changed

- **会议列表去噪**（用户反馈）：行内「录制 N」徽标删除（无决策价值，只留「有转写」）；底部「共 X 场 / 没有更早的了」删除（与展开行的「已加载全部」重复）；展开/收起状态互斥——有隐藏只显示「展开其余 N 场」，全部展开只显示「已加载全部 + 收起」，不再三个状态挤一行。
- **产出预览去嵌套**（用户反馈）：报告新增 `embedded` 变体——卡片内白底平铺、去灰底和文档卡自带边框阴影（外层卡片已是唯一边界）；元信息行去底色边框，只是一行小字；导出/全屏/浏览器打开仍是完整文档卡，不受影响。

### Added

- **第六种产出「发芽」**（用户要求）：把这场会当话题做多学科深度分析——核心洞察金句、学科视角（3-5）、相关故事、创作方向、跨学科连接、深度思考。产出是 sprout-report-1.0.0 技能包的 HTML 模板由模型按占位符填充的**完整单页 HTML**（模板内嵌进生成链路，零文件 IO）；服务端剥离代码围栏并校验 `</html>` 完整性；面板内联 / 全屏 / 浏览器打开 / 导出 HTML 四处所见一致（发芽没有「导出 Markdown」入口）。新技能 `tm-output-sprout` 同步注册。
- **产出菜单动态排序**（用户要求）：已生成的排前面、未生成的靠后，同组内保持基础顺序。

### Changed

- **产出短名**（用户要求）：会议洞察分析→洞察分析、公司视角纪要→公司纪要、投资人视角纪要→投资人纪要、复盘报告→复盘、问答清单→Q&A。全称保留在弹窗标题与 `OUTPUT_FULL_LABELS`；工具枚举、技能、设置页同步。
- **prefs 升级迁移**：存的是旧默认五类（没自定义过）的安装，升级后「发芽」自动启用；自定义过的名单原样尊重。

### Fixed

- **生成等待区重做**（用户要求）：原来只有一条循环假进度条，用户不知道要等多久、它有没有在干活。现在有真实秒表（tabular-nums 不跳动）+ 里程碑刻度轨道（8s 素材就绪 / 25s 分析 / 60s 写正文 / 180s / 360s）+ 按真实耗时推进的阶段文案（只陈述事实，不放假百分比）；复盘卡旧的步骤条也换成同一组件。
- **详情标题旁的铅笔图标移除**（用户要求）：标题栏不再常驻铅笔；「点击改标题」的入口保留（hover 下划线 + 原生 tooltip 提示），少一个常驻图标。
- **「复制邀请」只在未结束的会显示**（用户要求）：结束即成历史，邀请文案没有再发的场景——已结束的会议右上角不再出现该按钮（「入会」按钮此前已是同样规则）。

## [1.5.1] - 2026-11-30

### Fixed

- **发芽报告标题重复**：模板主标题写死「发芽报告」，`{{REPORT_TITLE}}` 填到别处 → 文档里出现两个标题、真标题丢失。模板改为 `{{REPORT_TITLE}}` 作主标题，提示词明确要求填写。
- **产出详情滚动闪跳**（用户报告）：内嵌报告的高度回报原本每 2 秒无条件报一次，字体加载/亚像素重排会让宿主反复设定 iframe 高度——内外滚动条一长一短地闪、滚动位置被弹回顶部。改为「稳态首报 + ≥48px 才更新 + ResizeObserver 300ms 去抖」，轮询放缓到 8 秒兜底；宿主侧同步加同阈值抖动抑制。
- **面板状态点不对齐**（用户报告）：左下「已连接」与顶栏「实时同步中」的小圆点带着旧的 `margin-top:8px`，在 flex 居中容器里被顶上去。改为 `align-self:center`，两种容器里都与文字垂直居中。

### Changed

- **产出报告去掉左侧目录**（用户决定）：改为居中单栏（860px），正文分区本身已够导航；窄屏与打印样式同步清理。
- **README 更新到 1.5**：能力描述补上报告层（分层 + 图表 + viz 声明）；路线图版本标注修正。
- **窄屏（≤900px）元信息与指标卡改两列**：420px 实测单列下卡片被压成竖条，两列更接近设计意图。

### Fixed

- **面板 401「宿主没有提供身份校验能力」**（用户报告）：`connection` 此前在路由注册时一次性捕获，宿主重启后它晚于 webServer 加载，闭包里永远是 undefined，整面板所有请求都被拒。改为每次请求现查（仍 fail-closed）。
- **生成失败报错不真实**（用户报告「都无法生成」的另一半）：402 额度用尽被吞成「助手没有返回内容（error）」。现在从会话事件里挖真实失败原因，402/401/429 都翻成能照做的一句话。
- **生成时模型嵌套调用 tm_meeting_brief**（实测：一次点击触发三层生成、过程话混进正文、参与者统计段丢失）：生成任务改为「一次生成」硬约束——不调用 tm_* 工具、不写过程叙述，素材已给全；「参与者贡献」段挪进 generateOutput，工具路径与面板路径都能拿到本机统计。
- **卡片内联仍是旧文字版渲染**（用户报告）：内联卡与全屏/导出统一走同一份成品文档（iframe + 高度自动回报），三处所见一致。
- **全屏报告指标卡显示「—」**（用户报告）：发言统计解析不再依赖「参与者贡献」H2 节标题，全文按严格数字模式扫描（兼容模型把统计写成加粗段的情况）。
- **第一个标题前的过程话/伪标题混入报告**：结构化解析时丢弃第一个 H2 之前的纯段落（引用/列表/图表保留）；整篇无节的产出仍按原文排版，不会误伤。
- **复盘报告卡全屏/更多图标跑到底部**（用户报告）：移回卡片顶部元信息行；全屏图标换成四角展开（Expand），与宿主语义一致。
- **设置页滚不到底、底部按钮看不到**（用户报告）：去掉 `.tm-settings-inner` 的 max-height 自滚动，滚动交还外层 `.tm-scroll` 容器。

## [1.5.0] - 2026-11-27

### Added

- **会后产出全面分层重排**：结论横幅 + 指标卡 + 目录锚点；五份产出各自的结构升级（要点卡片、待办表、缺失项表、问答清单卡片化、来源证据逐条成块），长文不再是一面字墙。
- **自研图表层（无外部依赖、离线可用）**：bar / column / donut / pie / line / area / treemap / flow / arch / fishbone / mindmap / quadrant / network / sankey / venn / table / metrics，共 17 种；数据只接受有限数，缺数不画成零。
  - `arch` 架构图：分层色带 + 节点框，支持自定义连线（`links`）。
  - `quadrant` 四象限：横纵轴 + 四个象限命名，点的面积可映射数值，贴边标签自动端对齐。
- **模型可声明图表**：正文里插入 ```viz JSON 代码块即可出图（白名单校验，非法配置直接不渲染）；系统提示已加入「按分析意图选型」规范与每种产出的建议图型。
- **自动出图**：参与者发言分布（条形，来自本机逐字稿统计）与来源构成（环图，统计【引用】【转写】【概括】【推断】）自动生成，不依赖模型配合。

### Changed

- 全屏预览改为直接渲染成品文档（iframe）：预览、导出 HTML、浏览器打开三者完全一致。
- 交付前逐份截图自检（含移动端断点与打印样式）。

## [1.4.10] - 2026-11-27

### Fixed

- **建会截图重拍**：上一张 `create.png` 底部按钮被裁掉半行，现已换成完整弹窗（说明、字段、「更多选项」、步骤条、「取消 / 下一步」齐全）。
- **GitHub Pages 顶部版本号停留在 v1.3.0**，已更新为当前版本。

## [1.4.9] - 2026-11-27

### Changed

- **界面截图全部重拍**（`home` / `outputs` / `create`）：换成徽标改主色、去掉小圆点之后的新界面；左侧宿主工作区按量取边界整体打码，会议主题、账号名与产出引用文字不再出现。README 与 GitHub Pages 同源生效。

## [1.4.8] - 2026-11-26

### Changed

- **徽标配色并入主色体系**：「有转写」「有逐字稿」原本用绿色系（淡绿底 + 绿点），现改为品牌色系（与「有回放」「本机粘贴」同一档），全插件的状态标记不再各说各话。
- **去掉两处小圆点**：① 徽标左侧的状态圆点（ok / warn / err 三种都去掉）；② 会议列表行首的状态圆点。列表信息改由时间与文字承担，画面更干净。

## [1.4.7] - 2026-11-26

### Fixed

- **设置页可以上下滚动了**（用户反馈）：滚动样式原本挂在 `.tm-settings` 上，但组件实际渲染的是 `.tm-settings-inner`——那是一条从未被使用的死规则，于是内容一超出就被外层裁掉且拉不动。现在由 `.tm-settings-inner` 自己接管滚动（`overflow-y:auto` + `max-height: calc(100vh - 24px)`），内边距一并迁过来。

## [1.4.6] - 2026-11-26

### Fixed

- **设置页三个下拉改为原生 select**（用户反馈 #1「点击无法显示也无法下拉」）：原实现基于 Radix Select，靠 `pointerdown` 打开弹层；个别桌面宿主的 webview 会吞掉这类指针事件，表现就是点了没反应。换成系统原生控件后走系统弹层，不再依赖该事件链；外观沿用同一套边框 / 圆角 / chevron，选项（供应商 / 模型 / agent 预设）不变。

## [1.4.5] - 2026-11-26

### Fixed

- **对外截图的宿主侧栏已整体打码**：`docs/screenshots/` 下全部图片左侧的 DSH 导航与「工作区」列表（含本机项目名与账号）此前会被一并公开，现已按统一宽度覆盖；README 与 GitHub Pages 使用的是同一批图。

## [1.4.4] - 2026-11-26

### Fixed

- **接口鉴权改为 fail closed**（收录方反馈）：`/tmeet/api` 现在必须拿到宿主的身份校验能力才放行；宿主没提供 `connection.requestRejection`、调用抛错或返回 401/403 时一律拒绝，不再"拿不到校验就照常处理"。

## [1.4.3] - 2026-11-26

### Changed

- **同步状态浮层改为点击触发**：不再 hover 弹出（原先会短暂遮挡会议标题）；点「同步」照样执行同步，同时展开状态卡，6 秒后自动收起。
- **更新界面截图**：`home.png` / `outputs.png` / `create.png` 换为 v1.4.x 新版真实运行图（含限宽正文与新的 chip 样式），人名等敏感信息已打码。GitHub Pages 同步更新图片尺寸标注。

## [1.4.2] - 2026-11-26

### Fixed

- 回退 v1.4.1 中「同步浮层右对齐」的改动：真机实测无效（标题就在按钮下一行，左右都躲不开），保留原样以免留下无效变更。

## [1.4.1] - 2026-11-26

### Fixed

- **建会弹窗的说明与两步流程矛盾**：按钮已是「下一步 / 确认创建」，说明却还写着「点『提交』直接创建」，现已改成「点『下一步』先出预览，确认后才创建」。

### Changed

> 以下为视觉层调整，依据 UI 视觉审查报告的 P0/P1 清单（未改任何交互逻辑）。

- **行长**：会后产出正文由通栏 1140px 收到 `max-width: 860px`，长文不再一行读到视口边缘。
- **「当前项」语义收敛**：产出 chip 选中态去掉灰底改用宿主交互色、字重 600→500；chip 高度统一到 30px 档。
- **元信息去重**：产出卡头删掉与正文重复的「素材 / 模型」，只保留「素材已截断」徽标；正文元信息条改为令牌底色块。
- **入口可发现性**：「更多选项」补 chevron 并在展开时旋转；同步 hover 浮层改为右对齐，不再压住下方会议标题。
- **长列表效率**：逐字稿每次展开从 8 段提到 25 段，展开后显示「已加载 N/M 段」。

## [1.4.0] - 2026-11-26

### Fixed

- **建会弹窗的「提交」此前直连 `confirm:true`**：第②步「确认」永远不出现，与工具层的两阶段和对外承诺都不一致。现在「下一步」先生成预览，再点「确认创建」才提交。
- 逐字稿／纪要预热失败被静默忽略，补注释说明这是有意为之（页签自身会重新请求并显示错误）。

### Added

- **设置页可升级组件**：显示当前 CLI 版本，npm 上有更新时给出「升级组件」按钮；点击后才执行升级并显示进度。后端新增只读接口 `GET /setup/cli-version`（查 npm 最新版，内存缓存 10 分钟，查不到就静默不显示入口）。

## [1.3.4] - 2026-11-26

### Fixed

- 中英两份 README 的「安装 / Install」段落仍残留 v1.3.1 之前的「首次使用自动装好」说法，改为与实现一致的「点一次安装按钮才执行」。
- 详情页配图引用改名后的 `docs/screenshots/outputs.png`（原 `detail.png` 已不存在，之前会显示破图）。

## [1.3.3] - 2026-11-26

### Changed

- **仓库默认 README 改为中文**：GitHub 只渲染根目录的 `README.md`，此前它是英文版、中文版另存为 `README.zh-CN.md`。现在 `README.md` 为简体中文，英文版改名 `README.en.md`，npm 包首页同样显示中文。截图检查清单里的文件名引用同步更新。

## [1.3.2] - 2026-11-25

### Changed

- 兼容声明对齐当前宿主：`package.json` 增加 `engines.dsh = ">=0.2.1"`，README 与 GitHub Pages 落地页注明已在 DSH `0.2.2-rc.5` 实测（`dsh web` 与桌面端均可）。市场索引会据此显示 DSH 版本范围。

## [1.3.1] - 2026-11-25

### Changed

- **全局安装腾讯会议 CLI 改为必须由用户点一次确认才执行**：去掉插件加载后的后台自动安装，缺组件时仍由面板的「安装会议组件」按钮发起，进度与失败原因都在面板里可见。安装会写入系统目录，属于需要明确同意的操作。
- 移除 `autoInstall` 配置项（已无自动路径），README、NOTICE 与市场文案同步改写。

## [1.3.0] - 2026-11-24

### Added

- 五份会后产出的成品 HTML：导出与「在浏览器打开」共用一套自包含模板（文档头、中文易读排版、来源标记徽标、移动端与打印样式），单文件无外部依赖。已有的产出无需重新生成即可导出。

### Changed

- 产出卡片「更多」的下载入口改为 **导出 HTML** 为主，**导出 Markdown** 降为次要入口（需要再编辑或再生成时用）；面板内阅读与「复制正文」仍给 Markdown 原文。

## [1.2.0] - 2026-11-24

第一版开源发布。11-13 → 11-22 的界面改动**尚未在重启后的宿主上真机验证**。

### Added

- 会议洞察分析（`insight`）成为第五份会后产出，对应技能 `tm-output-insight`。
- `tm_review_plan`（判定复盘视角、列素材缺口）与 `tm_review_participation`（发言占比、谁没说话）两个只读工具，工具总数 14。
- AI 对话改为跳转 DSH 工作区会话（`/tmeet/api/meeting/chat-session`），单场会一个固定会话，会议素材落成文件放进会话目录。
- 详情页标题可点击修改（未结束的会同步腾讯，已结束的只改本机）；产出「全屏 / 更多」菜单；复制邀请弹窗；搜索框常驻 + 「只看有转写」筛选；切走再回来停在原位。
- 素材优先级补全：粘贴逐字稿 → 粘贴纪要 → 粘贴待办 → 本机缓存 → 云逐字稿 → 腾讯纪要。
- 所有按会议查询的工具同时接受会议 ID 和 9 位会议号（带空格也行）。

### Changed

- 每日调用限制改为「只计数、不提示、不拦截」：腾讯真实上限是黑盒，本地估的 60 次会误导人。计数满了自动清零；界面里的「今日 x/60」、额度用满横幅、重置按钮、「严格限额」开关一并移除。腾讯真的返回 500246 时仍如实提示。
- CLI 不再随包分发（`vendor/` 移出发布文件，包体从约 21MB 降到约 2MB）：改为首次使用时自动 `npm i -g @tencentcloud/tmeet@1.1.0`，进度显示在面板里，也可在设置关掉自动安装。
- 修 macOS / Linux ARM 上「装好了却找不到二进制」：CLI 的 `dist` 文件名是 `macOS-AppleSilicon` / `macOS-Intel` / `Linux-ARM64`，此前按 Node 的 `Darwin-arm64` 拼名，一个都不匹配。现在按实测命名逐个候选查找，五个平台均已验证。
- 取消会议的确认提示先查出并显示主题、时间、会议号；查不到这场会就不给确认入口。
- 建会改为点一次直接提交。

### Fixed

- 搜会议永远搜不到：腾讯搜索把结果放在 `meetings` 字段，此前未识别。搜索结果的时间也一并补上（字段名为 `scheduled_*_time`）。
- 会议不存在时误报「网络不通」：现在识别腾讯的 9003「会议信息不存在」与 500001「会议号无效」，明确提示没有这场会。
- `tm_meeting_brief` 的产出类型枚举漏了 `insight`，导致洞察生成失败。
- 本机粘贴的纪要 / 待办此前只显示一行来源，现在显示正文。

## [1.1.0] - 2026-11-12

### Added

- 实时事件同步：订阅 5 个腾讯会议事件（会议开始/结束/云录制完成/转写完成/纪要完成），通过 SSE 推送到面板。
- 内容信号层：就绪判据全部改为回读真实内容（转写段落数、时间轴长度、纪要字数、回放地址），不再认腾讯的标记字段。
- 就绪态单调化：晚到或乱序的事件不会把「已就绪」改回「等待」；权限类终态仍允许覆盖。
- 同步档位徽标：页头显示「实时同步中 / 连接中 / 已断开 / 未开启」，降级时明确告知用户改为手动刷新。
- 手动回读接口：详情页可主动刷新一场会议的真实状态。
- 建会/改会/取消后广播本地事件，列表立刻刷新。

### Changed

- 事件触发后一律回读真实状态再广播；事件 payload 中的个人标识不进入状态、不转发给浏览器。
- 500260 / 30002 判为「还没转完」而非取数失败，理由文案与「取数失败」分开。

### Fixed

- 子进程启动改用显式 cmd.exe 调用，消除 Node 的 `shell: true` 参数拼接安全告警（DEP0190）。
- 修复详情页隐式触发受邀人接口导致的额度消耗：改为按需调用。

## [1.0.0] - 2026-11-11

The first release intended for the DSH plugin marketplace. Adds the four post-meeting outputs and the release materials.

### Added

- Four post-meeting outputs generated by the model or agent preset selected in settings: company-view minutes (`minutes-company`), investor-view minutes (`minutes-investor`), review report (`review`) and Q&A list (`qa`).
- Four output skills, each switchable through the `outputSkills` preference and the settings page: `tm-output-company-minutes`, `tm-output-investor-minutes`, `tm-output-review`, `tm-output-qa`.
- `tm_output` tool for generating, reading and deleting outputs, and the matching `/tmeet/api/meeting/output` and `/tmeet/api/meeting/outputs` routes.
- Derived content state on the client (`ContentStates`): replay, transcript, minutes and timeline states, per-kind generation state, disabled tab reasons and a single blocker with an optional action. The server computes it; the client does not.
- Generation material policy: verbatim transcript first, Tencent Meeting smart minutes second, and an explicit "no usable material" result when neither exists. At most three meetings per generation run, with material beyond 60,000 characters truncated and noted in the output.
- Release materials: this changelog, `ROADMAP.md`, `NOTICE`, the English and Chinese READMEs, and the screenshot capture guide.

### Changed

- `tm_meeting_brief` delegates to an agent preset when `agentPreset` is set, and states the degradation explicitly when the `subagents` service is unavailable instead of silently falling back.
- Settings page exposes provider and model as a two-level selection resolved from `ctx.llm`, not a free-text field.
- Meeting detail page adds the outputs tab alongside transcript, minutes, timeline and todos, with a hover-revealed accordion outline pinned to the right edge.

### Fixed

- Meeting update reads the current `auto_record_type` and `auto_asr` values back before patching, so an enterprise-policy override is not silently reset to the CLI default of "do not record".
- Quota exhaustion (`500246`) is reported as a quota error in both the panel and the tools, instead of surfacing as a login failure.
- Error responses never carry a stack trace; the HTTP layer returns `{ error, code }` with an appropriate 4xx status.

## [0.5.0] - 2026-11-11

Functional parity with the superIR implementation. The panel gained every write operation the CLI supports.

### Added

- Meeting create, update and cancel from both the panel and the tools, all two-phase: a preview is rendered first and nothing is submitted without `confirm: true`.
- Invitee management: list, add, remove and replace, through the `/tmeet/api/meeting/invitees` routes and the participants view.
- Local participant list on top of the Tencent Meeting report, plus `POST /meeting/participants/recognize` for AI name matching.
- Recording content: replay address retrieval with the temporary link handed to the system browser, transcript, timeline, smart minutes and todos.
- Recording permission request flow with the `prepare` and `commit` actions, so viewing another organiser's recording is a request rather than a failure.
- Event subscription with graceful degradation: `GET /tmeet/api/events` polls recent events, used to refresh the list and recording status when available.
- `tm_meeting_search` with an automatic clamp when the requested time window exceeds 31 days.
- `tm_meeting_cancel` and `tm_participants` tools.
- Account switching, which runs `tmeet auth logout` first because the CLI rejects a second login while a session is active. The switch dialog does not tick "clear meeting records" by default, and turns the confirmation button red when it is ticked.
- Create-meeting dialog with a meeting-type step followed by the form: subject, date, start time, duration, password, recurrence, join restriction, cloud recording, auto transcription, waiting room, invitees and notes.

### Changed

- Meeting list reads a local snapshot by default with a 10-minute TTL. Live data is fetched only on an explicit sync or the first panel open, which keeps the daily CLI quota intact.
- Detail page no longer prefetches content per row; each tab loads on demand and shows its derived state first.
- Error codes are translated to human-readable messages in `src/cli/errors.ts` rather than surfaced as raw CLI output.

### Fixed

- Account switching left the panel in a stale signed-in state; the flow now reads `auth status` back after logout to confirm.
- The authorisation screen could show a blank pane when the CLI was installed but not signed in; it now renders the guidance state directly.

## [0.1.0] - 2026-11-11

Skeleton release. Proves the plugin loads in DSH and can read meetings; it is not usable as an everyday tool.

### Added

- Package skeleton: `package.json` with the `dsh.bundle.patch` and `dsh.client` blocks, `cordis.patch.yml` inserting a single `dsh-tencent-meeting` entry, `icon.svg`, and the `locale/en.json` and `locale/zh.json` metadata files.
- Host entry exporting `name`, `inject`, `Config` and `apply`. `apply()` only registers; it spawns nothing.
- `Config` schema with all fields defaulted: `tmeetBinary`, `cliVersion`, `autoInstall`, `requestTimeoutMs`, `listCacheTtlMs`, `outputSkills`.
- CLI layer: binary discovery (config, package `dist`, `PATH`, npm global prefix), `--format json` invocation through `execFile`, envelope parsing, version probing, and a command table.
- Authorisation through `tmeet auth login` as a subprocess with the OAuth device-code link forwarded to the user. No credential file is read.
- `/tmeet/api` prefix routes with `ctx.connection.requestRejection` authentication: `status`, `auth/start`, `auth/poll`, `auth/logout`, `meetings`, `meeting`, `settings`.
- Three tools: `tm_status`, `tm_meeting_list`, `tm_meeting_get`. Plus `tm_record_summary`, `tm_meeting_brief` and `tm_plugin_info`.
- Three skills: `tm-schedule`, `tm-meeting-brief`, `tm-meeting-write`.
- Client half registered through `window.__ModuleLoader__.load` with three slots: the sidebar panel icon at order 40, the full-page view under key `tmeet`, and the settings section at order 60.
- Base UI components in the shadcn style on top of Radix primitives for tabs, dialog, dropdown menu and select, because keyboard and focus behaviour cannot be hand-written correctly.
- Settings page with provider, model, agent preset and output-skill switches, persisted to `$DSH_HOME/plugin-data/dsh-tencent-meeting/prefs.json` with an atomic write.
- Not-ready guidance screen that renders a distinct state per condition: CLI missing (with an install button and progress), version too low (with an upgrade button), not signed in (with an authorise button, a waiting state and a regenerate-link action), and authorisation expired.

[Unreleased]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.10...HEAD
[1.4.10]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.9...v1.4.10
[1.4.9]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.8...v1.4.9
[1.4.8]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.7...v1.4.8
[1.4.7]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.6...v1.4.7
[1.4.6]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.5...v1.4.6
[1.4.5]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.4...v1.4.5
[1.4.4]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.3...v1.4.4
[1.4.3]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.3.4...v1.4.0
[1.3.4]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.3.3...v1.3.4
[1.3.3]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/ikevss/dsh-tencent-meeting/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ikevss/dsh-tencent-meeting/compare/v0.5.0...v1.0.0
[0.5.0]: https://github.com/ikevss/dsh-tencent-meeting/compare/v0.1.0...v0.5.0
[0.1.0]: https://github.com/ikevss/dsh-tencent-meeting/releases/tag/v0.1.0
