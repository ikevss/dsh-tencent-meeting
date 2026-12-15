# 推广素材包（可直接复制）

面向日常办公用户（不写代码），也有一版给开发者的短文案。所有文案都基于真实功能，别改数字、别加没做过的能力。

## 一句话

- 中文：**腾讯会议开完，六份文档自动写好。** 把腾讯会议接进 DeepSeek Harness，开完会点一下，AI 把这场会写成结论在前、带图表的报告。免费开源。
- English: **Finish a meeting, get six documents.** Tencent Meeting inside DeepSeek Harness; one click turns a finished meeting into laid-out reports. Free and open source.

## 30 秒版本（朋友圈 / 群）

> 以前开完会，纪要、复盘、Q&A 要写好半天。
> 现在把腾讯会议接进 DeepSeek Harness，开完会点一下「生成这份」，AI 就把这场会写成六种文档：洞察分析、公司纪要、投资人纪要、复盘、Q&A、发芽报告——结论在前，有指标卡、有图表、带原话依据。
> 不用命令行，装好以后就点几下；写操作先预览再确认，不编内容。免费开源，感兴趣可以试试 👉 https://github.com/ikevss/dsh-tencent-meeting

## 小红书 / 公众号长文案

**标题备选**
1. 开完会不用写纪要了，AI 把 6 份文档都写好了
2. 每天开会的人，试试这个免费的 DeepSeek Harness 插件
3. 腾讯会议 × DeepSeek Harness：开完会，文档就写好了

**正文**

开完会还要写纪要、复盘、Q&A，真的太耗时间了。

最近用了一个免费开源的插件 **dsh-tencent-meeting**，它把腾讯会议接进了 DeepSeek Harness，日常办公用户也能直接用：

✅ **该有的都有**：看会、搜会、读逐字稿、看腾讯会议智能纪要、建会改会，都在一个面板里
✅ **会开完，文档就好了**：点一下「生成这份」，AI 写好六份文档：
　· 洞察分析：这场会谁在主导、谁没说话，带原话依据
　· 公司纪要：讨论了什么、确认了什么、谁要做什么
　· 投资人纪要：对外沟通用的版本
　· 复盘：哪里好、下次怎么改
　· Q&A 清单：问了什么、答了什么、哪些没答
　· 发芽报告：把这场会当话题，从多个角度深挖
✅ **报告是排版好的**：结论在前，指标卡、证据块、图表都有，可直接导出 HTML
✅ **不用命令行**：DeepSeek Harness 里「插件 → 添加插件」，输入 `dsh-tencent-meeting` 点安装就行
✅ **放心用**：改会前先给预览；不编内容；会议内容只发给你自己配置的模型；免费开源（MIT）

小提示：如果这场会没有转写或录制，可以点「逐字稿」把会上的文字粘进去再生成，它不会只凭标题瞎写。

官网（有截图和详细步骤）👉 https://ikevss.github.io/dsh-tencent-meeting/
GitHub（觉得好用给个 Star ✨）👉 https://github.com/ikevss/dsh-tencent-meeting

#DeepSeekHarness #腾讯会议 #会议纪要 #AI办公 #效率工具 #开源

## 知乎 / 即刻 / V2EX 版（偏开发者）

> 给 DSH 写了个插件：把腾讯会议接进 DeepSeek Harness。
>
> 面板里能看会、读逐字稿/智能纪要、建会改会（写操作都先预览再确认）；会后由你自己在 DSH 里配置的模型生成六份文档，每份都是排版好的报告页（结论横幅、指标卡、证据块，模型还能在正文里声明 17 种图表）。支持 DSH 0.2.2-rc.5 和 0.3.0-rc.2。
>
> 不做的事也说清楚：不读 `~/.tmeet` 的凭证；加载时不启子进程；没有素材就明说，不编内容。
>
> npm：`dsh-tencent-meeting`　GitHub：https://github.com/ikevss/dsh-tencent-meeting
> 官网：https://ikevss.github.io/dsh-tencent-meeting/
>
> 适合：平时用腾讯会议开会、又想在 DSH 里顺手把会后文档搞定的同学。MIT 开源，欢迎 issue / PR。

## X / Twitter（English）

> Built a DeepSeek Harness plugin: Tencent Meeting inside DSH.
>
> See meetings, read transcripts & smart minutes, create/update meetings with preview-before-commit. After a meeting, your own model writes six laid-out documents — insight analysis, company/investor minutes, review, Q&A, and a multi-disciplinary "sprout" report.
>
> Free & MIT. https://github.com/ikevss/dsh-tencent-meeting

## 发布时用这些素材

| 用途 | 文件 |
| --- | --- |
| 首图 / 封面 | `docs/screenshots/outputs.png` |
| 安装步骤（小白最关心） | `docs/screenshots/install.png` |
| 报告效果 | `docs/screenshots/output-insight.png`、`docs/screenshots/output-sprout.png` |
| 官网 | https://ikevss.github.io/dsh-tencent-meeting/ |
| GitHub（Star 链接） | https://github.com/ikevss/dsh-tencent-meeting |
| npm | https://www.npmjs.com/package/dsh-tencent-meeting |

## 发布小贴士

- 对小白讲「插件 → 添加插件 → 输入名字 → 安装」，不要一上来讲 CLI、bundle、npm。
- 说清免费的是插件本身；生成文档用的是用户自己的模型账号，费用按模型算。
- 不写「腾讯官方」「获腾讯授权」之类的说法：本项目与腾讯无关，未获腾讯认可或赞助。
- 别写没有验证过的能力；目前没有会中实时转写、不能绕过别人的录制审批。
- 发完把链接放到 GitHub Issues / Discussions 里，方便后续反馈。
