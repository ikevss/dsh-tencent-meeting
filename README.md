# 腾讯会议 × DeepSeek Harness

简体中文 | [English](README.en.md)

**开完会，文档就写好了。** 在 DeepSeek Harness 里看会、读逐字稿、建会改会；会后让 AI 自动写好六份排版整齐的文档。

[![npm](https://img.shields.io/npm/v/dsh-tencent-meeting?style=flat-square)](https://www.npmjs.com/package/dsh-tencent-meeting)
[![license](https://img.shields.io/github/license/ikevss/dsh-tencent-meeting?style=flat-square)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/ikevss/dsh-tencent-meeting?style=flat-square)](https://github.com/ikevss/dsh-tencent-meeting/stargazers)
[![Listed on DSH Plugin](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/ikevss/dsh-tencent-meeting)
[![DSH plugin topic](https://img.shields.io/badge/topic-dsh--plugin-0e7490?style=flat-square)](https://github.com/topics/dsh-plugin)

![DeepSeek Harness 里的腾讯会议面板](docs/screenshots/outputs.png)

## 3 步用上（不需要懂技术）

准备两样东西：装好 DeepSeek Harness、有一个腾讯会议账号。大约两分钟。

**第 1 步 · 装插件**
打开 DeepSeek Harness，点左栏「插件」→ 右上角「添加插件」→ 输入 `dsh-tencent-meeting` → 点「安装」。装好后重启一下 DeepSeek Harness。

![插件页：添加插件，输入 dsh-tencent-meeting](docs/screenshots/install.png)

**第 2 步 · 连上腾讯会议**
左栏会多出一个「腾讯会议」图标。点进去，按提示点「去授权」，在浏览器里登录并同意。第一次会看到「安装会议组件」，点一下等它装完就行。

**第 3 步 · 让 AI 写文档**
点进一场开完的会 → 切到「会后产出」→ 挑一份，点「生成这份」。等十几秒，文档就写好了，可以导出分享。

> 习惯用命令行的话：`dsh plugin --profile desktop add dsh-tencent-meeting`

## 它会帮你做什么

- **看会、搜会**：面板里按时间列出进行中、即将开始和历史会议，支持按主题或会议号搜索。
- **读材料**：逐字稿、腾讯会议智能纪要、时间轴、待办，都在一场会的详情页里。
- **建会 / 改会 / 取消**：不用切出去。每一步都会先给你看预览，确认后才提交。
- **会后写文档**：六种文档，想写哪份写哪份。
- **在对话里用**：14 个 `tm_*` 工具注册进 DSH，聊天时也能查会、建会、出文档。

## 六份文档

| 文档 | 它能帮你做什么 |
| --- | --- |
| **洞察分析** | 看这场会的沟通方式：谁在主导、谁没说话、有没有该说没说的，带原话依据。 |
| **公司纪要** | 对内归档：讨论了什么、确认了什么、谁要做什么、还有什么没定。 |
| **投资人纪要** | 对外沟通：关键数据、增长原因、风险、公司口径。 |
| **复盘** | 这一场哪里好、哪里该改、下一场怎么调整。 |
| **Q&A 清单** | 谁问了什么、怎么答的、哪些问题没答上。 |
| **发芽报告** | 把这场会当话题，从几个学科角度深挖，配上相关故事和开放问题。 |

素材优先用逐字稿；没有逐字稿就用腾讯会议自动生成的纪要；两样都没有，它会直接告诉你「没有可用素材」，不会只凭会议标题编一份。素材超过 6 万字会截断，并在文档里注明。

## 报告长什么样

每份产出是一张排版好的报告页：结论横幅 → 指标卡 → 分区正文 → 证据块 → 行动清单 → 数据图表。卡片里直接看、全屏看、浏览器打开、导出 HTML，四种方式样子一致。

![洞察分析报告](docs/screenshots/output-insight.png)

图表由模型按内容选择，支持条形、柱形、环图、折线、面积、矩形树图、流程图、架构图、鱼骨图、思维导图、四象限、关系网络、桑基图、韦恩、表格、指标卡等 17 种图型。**数字只从会议素材里来**，素材不够就不画。

![发芽报告](docs/screenshots/output-sprout.png)

## 为什么可以放心用

- **改会前先给你看预览。** 建会、改会、取消、邀请、改参会人、申请录制权限，都会先把要做的事列出来，你确认才提交。
- **不编内容。** 拿不到逐字稿或纪要，它会直接说没有素材，不补数字、不编结论。
- **你的内容只发给你自己的模型。** 只有你点「生成」时，这场会的文字才会发给你在 DeepSeek Harness 里配置的模型供应商。
- **不碰你的登录凭证。** 插件不读、不复制 `~/.tmeet` 下的任何文件；登录交给腾讯会议官方工具完成。
- **免费开源。** MIT 许可，代码在 GitHub 公开，不放心可以自己看。

## 常见问题

**我完全不懂技术，能用吗？**
能。安装、授权、生成文档全在界面里点，不用写代码、不用开命令行。设置好一次，以后每次只用点「生成这份」。

**要花钱吗？**
插件免费、开源。生成文档用的是你在 DeepSeek Harness 里配置的模型，费用按你的模型账号算，和平时在 DSH 里聊天一样。

**第一次打开时提示「安装会议组件」是什么？**
那是腾讯会议官方的命令行工具，插件要靠它读取会议和逐字稿。点一下等它装完就行，以后不用再管。不点它，插件不会装任何东西。

**我的会议内容会被传到哪里？**
只发给你在 DeepSeek Harness 里选定的模型供应商，而且只在你点生成时。不会上传到别处。

**我的会没有转写或录制，能用吗？**
可以。点「逐字稿」页签，把会上的文字粘贴进去，再回到「会后产出」生成。

**支持哪些系统？**
Windows 10/11、macOS 12+、Linux（x64 与 ARM64）。需要 DeepSeek Harness 0.2.2-rc.5（0.2 线）或 0.3.0-rc.2（0.3 线）。

**遇到问题，或者想要新功能？**
到 [GitHub Issues](https://github.com/ikevss/dsh-tencent-meeting/issues) 说一声。

## 喜欢它？点个 Star 吧 ⭐

如果这个插件让你少写了几份纪要，欢迎去 [GitHub 仓库](https://github.com/ikevss/dsh-tencent-meeting) 点个 Star——能让更多需要它的人看见，也是继续更新的动力。

---

<details>
<summary><strong>给想深入一点的同学（技术细节）</strong></summary>

### 系统要求与兼容

| 组件 | 要求 |
| --- | --- |
| DSH | `^0.2.2-rc.5 \|\| ^0.3.0-rc.2`（0.2 与 0.3 两条版本线均已适配） |
| Node.js | DSH 0.2 线 `22+`；DSH 0.3 线宿主自身要求 `24.22.3+` 或 `26.13.1+` |
| 腾讯会议 CLI | `@tencentcloud/tmeet@1.1.0`（面板里点一次「安装会议组件」即可） |

**支持的平台。** Windows 10/11 x64、macOS 12+（Apple Silicon 与 Intel）、Linux x64 与 ARM64。

**全局安装权限。** 装「会议组件」要写 npm 全局目录。macOS / Linux 上如果是系统目录，通常需要 sudo；装不上就自己执行一次 `npm i -g @tencentcloud/tmeet@1.1.0`，插件会找到它。

### 配置

插件配置在插件行里（均有默认值）。生成用的模型、agent 预设、六份产出技能的开关在 **DSH 设置 → 腾讯会议** 里，写到 `$DSH_HOME/plugin-data/dsh-tencent-meeting/prefs.json`。

| 字段 | 默认值 | 含义 |
| --- | --- | --- |
| `provider` / `model` | 空 | 生成产出用的模型。空表示跟随 DSH 默认模型。 |
| `agentPreset` | 空 | 委派生成用的 agent 预设。空表示单发一次模型调用。 |
| `outputSkills` | 六份全开 | 注册哪几份产出技能。 |
| `notifyOnReady` | `false` | 生成完成时是否通知。 |

### 技能与工具

插件带 9 个技能：`tm-schedule`、`tm-meeting-brief`、`tm-meeting-write`，以及六个产出技能 `tm-output-*`（可在设置里关掉）。

14 个工具：`tm_status`、`tm_meeting_list`、`tm_meeting_get`、`tm_meeting_create`、`tm_meeting_update`、`tm_meeting_cancel`、`tm_meeting_search`、`tm_record_summary`、`tm_meeting_brief`、`tm_participants`、`tm_output`、`tm_plugin_info`、`tm_review_plan`、`tm_review_participation`。写工具都收 `confirm`，不给就不动作。

### 已知限制

| 限制 | 说明 |
| --- | --- |
| 不支持会中实时转写 | 读的是会后的录制内容，没有实时字幕流。 |
| 看不到别人录制的转写 | 查看其他主持人的录制需要所有者审批，面板会显示状态并给申请入口。 |
| CLI 有每日调用额度 | 腾讯会议按天限制调用次数，超了返回 `500246`；面板会当作额度问题报告。 |
| 不落本地会议库 | 会议事实一律从 CLI 读，不在磁盘上存会议镜像。 |

### 安全边界

- `apply()` 只注册路由、工具、技能与插槽，加载时不启动任何子进程。
- 任何接口失败都返回 `{ error, code }` 与合适的 4xx 状态码，不把堆栈发给前端。
- 插件不携带 `cordis` / `schemastery` / `dsh-tools` 的副本，通过 `peerDependencies` 使用宿主提供的版本。

### 开发

```bash
npm install
npm run typecheck     # tsc --noEmit
npm run build:client  # 打包 src/client 到 lib/client.js
npm run check         # 对两个产物跑 node --check
```

源码分工：`src/index.ts` 是入口与配置声明；`src/cli/` 包 CLI；`src/services/` 是领域层；`src/routes.ts` 是 `/tmeet/api` 前缀路由；`src/tools.ts` 注册工具；`src/skills.ts` 注册技能；`src/client/` 是 React 客户端。

### 更新日志与路线图

- 更新记录见 [CHANGELOG.md](CHANGELOG.md)
- 路线图见 [ROADMAP.md](ROADMAP.md)
- 网页版介绍见 [docs/index.html](docs/index.html)

### 截图

所有截图在 [docs/screenshots](docs/screenshots)，取自真实运行的 DSH 界面；可见的姓名与机构均为化名。

### 联系

问题、需求与讨论：[github.com/ikevss/dsh-tencent-meeting](https://github.com/ikevss/dsh-tencent-meeting) · ikevss@qq.com

</details>

## 收录声明

本项目授权 DSH Plugin（[dsh-plugin.org](https://dsh-plugin.org/)）收录本仓库，并在该站展示插件信息。

## 许可证与声明

MIT，版权归 ikevss，2026 年。见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。

- 本项目与腾讯无关，未获腾讯认可或赞助。「腾讯会议」及其标识归其权利人所有。
- 插件不分发腾讯会议 CLI，只调用你从官方 npm 包 `@tencentcloud/tmeet` 装好的那份。
- 截图取自真实运行环境，其中可见的姓名均已打码，不公开任何会议内容。
