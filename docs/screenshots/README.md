# 截图清单

本目录存放 README 与官网（docs/index.html）引用的截图。全部取自**真实运行的 DSH 实例**，不是设计稿或占位图。可见的姓名、机构均为化名。

## 当前对外使用

| 文件 | 内容 | 用在哪里 |
| --- | --- | --- |
| `outputs.png` | 会后产出页签与洞察分析报告卡片 | README / 官网首屏 |
| `install.png` | DSH 插件页：添加插件，输入 `dsh-tencent-meeting` | README / 官网「3 步用上」 |
| `output-insight.png` | 洞察分析报告：结论横幅、指标卡、来源构成图 | README / 官网「报告长什么样」 |
| `output-sprout.png` | 发芽报告：多学科深挖的单页文档 | README / 官网「报告长什么样」 |

## 留档（暂未在外链中引用）

| 文件 | 内容 |
| --- | --- |
| `home.png`、`home-live.png` | 旧版会议主页（v1.5 之前，界面已改，不建议外链） |
| `auth.png` | 未登录引导屏（只读替身 CLI 模拟，不碰真实凭证） |
| `create.png` | 新建会议弹窗 |
| `settings.png` | DSH 设置里的腾讯会议一节 |
| `iso-boot.png` | 隔离 profile 首次启动，留档不对外 |

## 规范

| 项 | 要求 |
| --- | --- |
| 格式 | PNG，浅色主题，简体中文界面 |
| 裁切 | 只保留 DSH 窗口，不留桌面背景、任务栏或其它窗口 |
| 脱敏 | 真实姓名、会议号、入会链接、企业名一律替换；人名/机构名在生成阶段就换成化名，不靠事后打码 |
| 光标 | 截图时鼠标移出内容区，不要出现悬浮光标与 tooltip |
| 命名 | 小写文件名；报告本体用 `output-<kind>.png` |

## 替身 CLI 说明

`../../scripts/fake-tmeet.mjs` 只用于拍 `auth.png`：按腾讯会议 CLI 的输出形状回一句话，不联网、不读 `~/.tmeet`、不发请求。真实安装永远指向官方 `@tencentcloud/tmeet`。
