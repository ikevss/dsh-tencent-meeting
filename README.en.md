# Tencent Meeting × DeepSeek Harness

[简体中文](README.md) | English

**Finish a meeting, get the documents.** Manage Tencent Meeting inside DeepSeek Harness — see your meetings, read transcripts, create or update meetings — and let your own AI model write six well-laid-out documents afterward.

[![npm](https://img.shields.io/npm/v/dsh-tencent-meeting?style=flat-square)](https://www.npmjs.com/package/dsh-tencent-meeting)
[![license](https://img.shields.io/github/license/ikevss/dsh-tencent-meeting?style=flat-square)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/ikevss/dsh-tencent-meeting?style=flat-square)](https://github.com/ikevss/dsh-tencent-meeting/stargazers)
[![Listed on DSH Plugin](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/ikevss/dsh-tencent-meeting)
[![DSH plugin topic](https://img.shields.io/badge/topic-dsh--plugin-0e7490?style=flat-square)](https://github.com/topics/dsh-plugin)

![The Tencent Meeting panel in DeepSeek Harness](docs/screenshots/outputs.png)

## Three steps (no technical skills needed)

You need: DeepSeek Harness installed, and a Tencent Meeting account. About two minutes.

**Step 1 · Install the plugin**
Open DeepSeek Harness → click **Plugins** in the left sidebar → click **Add plugin** at the top right → enter `dsh-tencent-meeting` → click **Install**. Restart DeepSeek Harness when it finishes.

![Plugins page: add a plugin, entering dsh-tencent-meeting](docs/screenshots/install.png)

**Step 2 · Connect Tencent Meeting**
A **Tencent Meeting** icon appears in the sidebar. Open it and click **Authorise**; sign in and approve in your browser. The first time, you will see **Install meeting component** — click it once and wait.

**Step 3 · Let the AI write the documents**
Open a finished meeting → switch to **Post-meeting outputs** → pick one → click **Generate**. After a few seconds the document is ready, and you can export it.

> Prefer the terminal? `dsh plugin --profile desktop add dsh-tencent-meeting`

## What it does

- **See and search meetings** in a panel: in progress, upcoming and history, searchable by subject or meeting code.
- **Read the material**: transcript, Tencent smart minutes, timeline and todos all on one page per meeting.
- **Create / update / cancel meetings** without leaving DSH. Every write shows a preview first and commits only after you confirm.
- **Post-meeting documents**: six kinds; generate only the ones you want.
- **Use it in chat**: 14 `tm_*` tools are registered with DSH.

## Six documents

| Document | What it writes |
| --- | --- |
| **Insight analysis** | How the meeting was run: who led, who stayed silent, what went unsaid — with quotes. |
| **Company minutes** | Internal record: what was discussed, decided, who does what, what is still open. |
| **Investor minutes** | External-facing summary: key figures, growth drivers, risks, management's position. |
| **Review** | What went well, what to change, how to run the next one. |
| **Q&A list** | Who asked what, how it was answered, which questions went unanswered. |
| **Sprout report** | Takes the meeting as a topic and explores it through several disciplines, with stories and open questions. |

Material priority: transcript first, Tencent smart minutes second. With neither, it stops and tells you there is no material — it does not invent minutes from the title alone. Material over 60k characters is truncated, and the document says so.

## What a report looks like

Each output is a laid-out report page: conclusion banner → metric cards → sections → evidence blocks → action list → charts. The same in the panel card, full screen, a browser tab or an exported HTML file.

![Insight analysis report](docs/screenshots/output-insight.png)

Charts are chosen by the model from 17 whitelisted types: bar, column, donut, line, area, treemap, flow, architecture, fishbone, mind map, quadrant, network, sankey, venn, table, metrics and more. **Every number comes from the meeting material**; no data, no chart.

![Sprout report](docs/screenshots/output-sprout.png)

## Why it is safe to use

- **Preview before every write.** Create, update, cancel, invite, edit participants, request recording permission — all show what is about to happen; nothing reaches Tencent Meeting until you confirm.
- **No invented content.** Without a transcript or smart minutes it says so; no filled-in numbers or made-up conclusions.
- **Your material goes only to your own model.** The meeting text is sent to the model provider you configured in DSH, and only when you click Generate.
- **No access to your credentials.** The plugin never reads or copies anything under `~/.tmeet`; sign-in is handled by the official Tencent Meeting CLI.
- **Free and open source.** MIT licence; the code is public on GitHub.

## FAQ

**I know nothing about code. Can I use it?**
Yes. Installing, authorising and generating are all clicks in the UI. Set it up once, and after that you only click "Generate".

**Does it cost anything?**
The plugin is free and open source. Generating documents uses the model you configured in DeepSeek Harness; charges follow your model account, the same as chatting in DSH.

**What is "Install meeting component" the first time?**
That is the official Tencent Meeting command-line tool the plugin uses to read meetings and transcripts. Click once and wait; you will not need it again. Nothing is installed unless you click it.

**Where does my meeting content go?**
Only to the model provider you selected in DeepSeek Harness, and only when you click Generate. Nowhere else.

**My meeting has no transcript or recording. Can I still use it?**
Yes. Open the **Transcript** tab, paste the text from the meeting, then go back to **Post-meeting outputs** and generate.

**Which systems are supported?**
Windows 10/11, macOS 12+, Linux (x64 and ARM64). Requires DeepSeek Harness 0.2.2-rc.5 (0.2 line) or 0.3.0-rc.2 (0.3 line).

**Found a bug, or want a feature?**
Open an issue on [GitHub Issues](https://github.com/ikevss/dsh-tencent-meeting/issues).

## Like it? Give it a star ⭐

If the plugin saved you from writing one more set of minutes, please [star the repository on GitHub](https://github.com/ikevss/dsh-tencent-meeting). It helps more people find it and keeps it maintained.

---

<details>
<summary><strong>For the technically curious</strong></summary>

### Requirements and compatibility

| Component | Requirement |
| --- | --- |
| DSH | `^0.2.2-rc.5 \|\| ^0.3.0-rc.2` (both the 0.2 and 0.3 lines are supported) |
| Node.js | `22+` for the DSH 0.2 line; the DSH 0.3 host itself requires `24.22.3+` or `26.13.1+` |
| Tencent Meeting CLI | `@tencentcloud/tmeet@1.1.0` (installed by one click on "Install meeting component") |

**Platforms.** Windows 10/11 x64, macOS 12+ (Apple Silicon and Intel), Linux x64 and ARM64.

**Global install permission.** Installing the CLI writes to the npm global directory. On macOS/Linux this may need sudo for system directories; or run `npm i -g @tencentcloud/tmeet@1.1.0` yourself and the plugin will find it.

### Configuration

Model, agent preset and output-skill toggles live under **DSH Settings → Tencent Meeting**, stored in `$DSH_HOME/plugin-data/dsh-tencent-meeting/prefs.json`.

| Field | Default | Meaning |
| --- | --- | --- |
| `provider` / `model` | empty | Model used for generation. Empty follows the DSH default model. |
| `agentPreset` | empty | Agent preset for delegated generation. Empty means a single model call. |
| `outputSkills` | all six | Which output skills are registered. |
| `notifyOnReady` | `false` | Notify when generation completes. |

### Skills and tools

Nine skills: `tm-schedule`, `tm-meeting-brief`, `tm-meeting-write`, plus six `tm-output-*` skills (can be turned off in settings).

Fourteen tools: `tm_status`, `tm_meeting_list`, `tm_meeting_get`, `tm_meeting_create`, `tm_meeting_update`, `tm_meeting_cancel`, `tm_meeting_search`, `tm_record_summary`, `tm_meeting_brief`, `tm_participants`, `tm_output`, `tm_plugin_info`, `tm_review_plan`, `tm_review_participation`. Write tools take `confirm`; without it they do nothing.

### Known limitations

| Limitation | Notes |
| --- | --- |
| No live transcription | Reads post-meeting recordings; no real-time caption stream. |
| Other hosts' recordings | Viewing them needs owner approval; the panel shows status and an apply entry. |
| Daily CLI quota | Tencent Meeting limits daily calls (`500246`); reported as quota, not as a login failure. |
| No local meeting database | Meeting facts are read from the CLI; no meeting mirror is stored on disk. |

### Development

```bash
npm install
npm run typecheck     # tsc --noEmit
npm run build:client  # bundle src/client into lib/client.js
npm run check         # node --check on both outputs
```

Layout: `src/index.ts` entry and config; `src/cli/` wraps the CLI; `src/services/` domain layer; `src/routes.ts` the `/tmeet/api` prefix routes; `src/tools.ts` tools; `src/skills.ts` skills; `src/client/` the React half.

### Changelog and roadmap

- [CHANGELOG.md](CHANGELOG.md)
- [ROADMAP.md](ROADMAP.md)
- Web page: [docs/index.html](docs/index.html)

### Screenshots

All in [docs/screenshots](docs/screenshots), captured from a real DSH session; visible names and organisations are pseudonyms.

### Contact

Issues and requests: [github.com/ikevss/dsh-tencent-meeting](https://github.com/ikevss/dsh-tencent-meeting) · ikevss@qq.com

</details>

## Listing statement

This project authorises DSH Plugin ([dsh-plugin.org](https://dsh-plugin.org/)) to list this repository and display its plugin information.

## Licence and notices

MIT, copyright ikevss, 2026. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

- Not affiliated with or endorsed by Tencent. "Tencent Meeting" and its marks belong to their owner.
- The plugin does not redistribute the Tencent Meeting CLI; it calls the one you installed from the official npm package `@tencentcloud/tmeet`.
- Screenshots come from a real session; visible names are redacted and no meeting content is published.
