/**
 * 会后产出成品报告：内容分层 + 自研图表（无外部依赖）。
 *
 * 分层：结论层 → 结构层（目录）→ 要点层（卡片）→ 归因层（鱼骨图）→ 证据层 → 行动层 → 数据层。
 * 图表：模型可在正文里声明 ```viz 块（白名单校验），渲染器按分析意图画；
 *       另外对固定形态的段落（发言统计、来源构成）做规则化自动出图，不依赖模型配合。
 *
 * 健壮性优先：任何一段解析失败都只是退化成普通排版，不影响整份报告。
 */
import type { OutputKind } from '../../shared/types'
import { escapeHtml, inlineHtml, renderMarkdown } from './markdown'
import { numOf, renderViz, VIZ_TYPES, type VizSpec } from './charts'

export interface ReportOptions {
  generatedAt?: string
  /** 嵌在面板卡片里：去灰底与文档卡边框，白底平铺进宿主卡片（减少一层嵌套） */
  embedded?: boolean
}

/* ---------------- 基础类型 ---------------- */

type Block =
  | { t: 'p' | 'h3'; text: string }
  | { t: 'ul' | 'ol'; items: string[] }
  | { t: 'quote'; items: string[] }
  | { t: 'viz'; spec: VizSpec }

interface Section {
  title: string
  blocks: Block[]
}

interface Head {
  title: string
  sub: string[]
  fields: Array<[string, string]>
  body: string
}

/* ---------------- 头部与段落解析 ---------------- */

function splitHead(source: string): Head {
  const lines = String(source ?? '').split(/\r?\n/)
  let i = 0
  while (i < lines.length && !lines[i].trim()) i++
  let title = ''
  const h = /^#\s+(.*)$/.exec((lines[i] || '').trim())
  if (h) {
    title = h[1].trim()
    i++
  }
  const quotes: string[] = []
  for (;;) {
    let j = i
    while (j < lines.length && !lines[j].trim()) j++
    const line = (lines[j] || '').trim()
    if (/^(&gt;|>)\s?/.test(line)) {
      quotes.push(line.replace(/^(&gt;|>)\s?/, ''))
      i = j + 1
      continue
    }
    break
  }
  const sub: string[] = []
  const fields: Array<[string, string]> = []
  for (const q of quotes) {
    for (const seg of q.split(' · ')) {
      const at = seg.indexOf('：')
      if (at > 0 && at <= 8) fields.push([seg.slice(0, at).trim(), seg.slice(at + 1).trim()])
      else if (seg.trim()) sub.push(seg.trim())
    }
  }
  return { title, sub, fields, body: lines.slice(i).join('\n') }
}

/** 解析正文：## 分节，```viz JSON``` 变成图表块，其余按 markdown 段落粗粒度切块 */
function parseSections(body: string): Section[] {
  const lines = body.split(/\r?\n/)
  const secs: Section[] = []
  let cur: Section | null = null
  let listKind: 'ul' | 'ol' = 'ul'
  let listBuf: string[] = []
  let quote: string[] = []

  const closeList = (): void => {
    if (listBuf.length && cur) cur.blocks.push({ t: listKind, items: listBuf })
    listBuf = []
  }
  const closeQuote = (): void => {
    if (quote.length && cur) cur.blocks.push({ t: 'quote', items: quote })
    quote = []
  }
  const ensure = (title: string): Section => {
    if (!cur) {
      cur = { title, blocks: [] }
      secs.push(cur)
    }
    return cur
  }
  const pushListItem = (text: string): void => {
    if (!cur) return
    listBuf.push(text)
  }

  let i = 0
  while (i < lines.length) {
    const raw = lines[i]
    const line = raw.trim()
    if (!line) {
      closeList()
      closeQuote()
      i++
      continue
    }
    const fence = /^```\s*viz\s*$/i.exec(line)
    if (fence) {
      closeList()
      closeQuote()
      const buf: string[] = []
      i++
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) buf.push(lines[i++])
      i++
      const spec = safeJson(buf.join('\n')) as Record<string, unknown> | null
      if (spec && typeof spec.type === 'string' && (VIZ_TYPES as readonly string[]).includes(spec.type)) {
        ensure('').blocks.push({ t: 'viz', spec: spec as VizSpec })
      }
      continue
    }
    // H1 与 H2 都当节边界：正文里再出现 H1（模型重复写了标题）不该被当普通段落丢掉
    const h2 = /^#{1,2}\s+(.*)$/.exec(line)
    if (h2) {
      closeList()
      closeQuote()
      cur = { title: h2[1].trim(), blocks: [] }
      secs.push(cur)
      i++
      continue
    }
    const h3 = /^###\s+(.*)$/.exec(line)
    if (h3) {
      closeList()
      closeQuote()
      ensure('').blocks.push({ t: 'h3', text: h3[1].trim() })
      i++
      continue
    }
    if (/^(&gt;|>)\s?/.test(line)) {
      closeList()
      quote.push(line.replace(/^(&gt;|>)\s?/, ''))
      i++
      continue
    }
    closeQuote()
    if (/^[-*]\s+/.test(line)) {
      if (listBuf.length && listKind !== 'ul') closeList()
      listKind = 'ul'
      pushListItem(line.replace(/^[-*]\s+/, ''))
      i++
      continue
    }
    if (/^\d+[.、]\s+/.test(line)) {
      if (listBuf.length && listKind !== 'ol') closeList()
      listKind = 'ol'
      pushListItem(line.replace(/^\d+[.、]\s+/, ''))
      i++
      continue
    }
    closeList()
    ensure('').blocks.push({ t: 'p', text: line })
    i++
  }
  closeList()
  closeQuote()
  return secs.filter((s) => s.title || s.blocks.length)
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/* ---------------- 工具 ---------------- */

function md(s: string): string {
  return inlineHtml(String(s ?? ''), true)
}

/** 「**标题**：正文」→ { title, rest } */
function titled(text: string): { title: string; rest: string } | null {
  const m = /^\*\*(.+?)\*\*\s*[：:]([\s\S]*)$/.exec(text.trim())
  return m ? { title: m[1].replace(/[（(].*?[）)]/g, '').trim(), rest: m[2].trim() } : null
}

function blocksOf(sec: Section, types: Array<Block['t']>): Block[] {
  return sec.blocks.filter((b) => types.includes(b.t))
}

function bulletsOf(sec: Section): string[] {
  return blocksOf(sec, ['ul', 'ol']).flatMap((b) => (b.t === 'ul' || b.t === 'ol' ? b.items : []))
}

function parasOf(sec: Section): string[] {
  return blocksOf(sec, ['p']).map((b) => (b.t === 'p' ? b.text : ''))
}

function h3Of(sec: Section): string[] {
  return blocksOf(sec, ['h3']).map((b) => (b.t === 'h3' ? b.text : ''))
}

function vizOf(sec: Section): VizSpec[] {
  return sec.blocks.filter((b): b is Extract<Block, { t: 'viz' }> => b.t === 'viz').map((b) => b.spec)
}

function countSources(text: string): { q: number; t: number; g: number; i: number } {
  const c = { q: 0, t: 0, g: 0, i: 0 }
  const keyOf: Record<string, 'q' | 't' | 'g' | 'i'> = { 引用: 'q', 转写: 't', 概括: 'g' }
  for (const m of String(text).matchAll(/【(引用|转写|概括|推断·[高中低])】/g)) {
    c[keyOf[m[1]] ?? 'i']++
  }
  return c
}

/* ---------------- 通用片段 ---------------- */

function blockHtml(b: Block): string {
  if (b.t === 'p') return `<p>${md(b.text)}</p>`
  if (b.t === 'h3') return `<h3>${md(b.text)}</h3>`
  if (b.t === 'quote') return b.items.map((it) => `<blockquote>${md(it)}</blockquote>`).join('')
  if (b.t === 'viz') return renderViz(b.spec)
  if (b.t === 'ul' || b.t === 'ol') {
    return `<${b.t}>${b.items.map((it) => `<li>${md(it)}</li>`).join('')}</${b.t}>`
  }
  return ''
}

/**
 * 第一个 H2 之前的散落内容：报告契约要求正文全部在 ## 节里，
 * 出现在这里的多是模型的过程话（「找到这场会了…」）和加粗的伪标题。
 * 已有结构化节时就丢掉纯段落（引用/列表/图表保留）；整篇没有节则原样保留（退回普通排版）。
 */
function strayHtml(sec: Section, hasStructured: boolean): string {
  if (!sec.blocks.length) return ''
  const blocks = hasStructured ? sec.blocks.filter((b) => b.t !== 'p') : sec.blocks
  if (!blocks.length) return ''
  return blocks.map(blockHtml).join('\n')
}

function sectionDefault(sec: Section, anchor: string): string {
  // 连续几条带来源标记的段落（复盘的典型写法）逐条框起来，读起来才不是一整面字
  const eviCount = sec.blocks.filter((b) => b.t === 'p' && /^\s*【/.test(b.text)).length
  const asEvi = eviCount >= 2
  return `<section id="${anchor}">
  <h2>${escapeHtml(sec.title)}</h2>
  ${sec.blocks
    .map((b) => (asEvi && b.t === 'p' ? `<div class="evi">${md(b.text)}</div>` : blockHtml(b)))
    .join('\n  ')}
</section>`
}

function cardsHtml(items: string[], tone = ''): string {
  // 大部分条目没有小标题时，卡片会退化成一堆空标题盒子——改成两列清单更好扫
  const titledCount = items.filter((i) => titled(i)).length
  if (items.length >= 4 && titledCount / items.length < 0.3) {
    return `<ul class="grid-list">${items.map((it) => `<li>${md(it)}</li>`).join('')}</ul>`
  }
  const cards = items
    .map((it) => {
      const t = titled(it)
      if (!t) return `<div class="card"><p class="card-b">${md(it)}</p></div>`
      return `<div class="card${tone ? ` card-${tone}` : ''}"><p class="card-t"><i></i>${escapeHtml(
        t.title
      )}</p><p class="card-b">${md(t.rest)}</p></div>`
    })
    .join('')
  return `<div class="cards">${cards}</div>`
}

function checklistHtml(items: string[], tagMap?: Array<[RegExp, string]>): string {
  const rows = items
    .map((it, idx) => {
      const t = titled(it)
      const title = t ? t.title : it
      const rest = t ? t.rest : ''
      let tag = ''
      if (tagMap) {
        const hit = tagMap.find(([re]) => re.test(title) || re.test(rest))
        if (hit) tag = `<span class="todo-tag">对应：${escapeHtml(hit[1])}</span>`
      }
      return `<li><span class="todo-n">${escapeHtml(title)}</span><span class="todo-b">${md(rest)}</span>${tag}</li>`
    })
    .join('')
  return `<ol class="todo">${rows}</ol>`
}

function tableHtml(rows: Array<Array<string>>, head: string[]): string {
  if (!rows.length) return ''
  return `<table class="tbl"><thead><tr>${head
    .map((h, i) => `<th${i ? '' : ' style="width:26%"'}>${escapeHtml(h)}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`
}

/** 带来源标记的段落逐条成块；不足两条就保持普通段落 */
function eviList(paras: string[]): string {
  const evi = paras.filter((p) => /^\s*【/.test(p))
  if (evi.length >= 2) return evi.map((p) => `<div class="evi">${md(p)}</div>`).join('')
  return paras.map((p) => `<p>${md(p)}</p>`).join('')
}

function quoteCardsHtml(items: string[]): string {
  return `<div class="quotes">${items
    .map((it) => {
      const t = titled(it)
      return `<figure class="quote"${t ? '' : ''}><blockquote>${md(t ? t.rest : it)}</blockquote>${
        t ? `<figcaption>${escapeHtml(t.title)}</figcaption>` : ''
      }</figure>`
    })
    .join('')}</div>`
}

function compareHtml(a: Section, b: Section): string {
  return `<div class="compare">
  <div class="compare-col"><p class="compare-t">${escapeHtml(a.title)}</p>${bulletsOf(a).length ? cardsHtml(bulletsOf(a)) : parasOf(a).map((p) => `<p>${md(p)}</p>`).join('')}</div>
  <div class="compare-col"><p class="compare-t">${escapeHtml(b.title)}</p>${bulletsOf(b).length ? cardsHtml(bulletsOf(b)) : parasOf(b).map((p) => `<p>${md(p)}</p>`).join('')}</div>
</div>`
}

/* ---------------- 自动图表：发言统计 / 来源构成 ---------------- */

interface Speaker {
  name: string
  segs: number
  chars: number
  pct: number
}

function speakersFrom(secs: Section[]): Speaker[] {
  const out: Speaker[] = []
  const seen = new Set<string>()
  // 全文扫描：不依赖段落标题（模型有时把统计写成加粗段而不是 H2 节）；
  // 数字模式足够严格（N 段 · M 字 · 占比 P%），误报概率极低。
  for (const sec of secs) {
    for (const line of bulletsOf(sec)) {
      const t = line.trim().replace(/^\*\*(.+?)\*\*/, '$1')
      const m = /^([^：:]{1,24})[：:]\s*(\d+)\s*段\s*[·・]\s*(\d+)\s*字\s*[·・]\s*占比\s*(\d+(?:\.\d+)?)%/.exec(t)
      if (!m) continue
      const name = m[1].trim()
      if (seen.has(name)) continue
      seen.add(name)
      out.push({ name, segs: Number(m[2]), chars: Number(m[3]), pct: Number(m[4]) })
    }
  }
  return out
}

function speakerBar(spk: Speaker[]): string {
  const top = spk.slice(0, 8)
  const rest = spk.slice(8)
  const restSum = Math.round(rest.reduce((a, s) => a + s.pct, 0))
  const data = top.map((s) => ({ label: s.name, value: s.pct }))
  if (rest.length) data.push({ label: `其余 ${rest.length} 人`, value: restSum })
  const top1 = spk[0]
  const top5 = Math.round(spk.slice(0, 5).reduce((a, s) => a + s.pct, 0))
  const note = top1
    ? `${escapeHtml(top1.name)}一人占 ${top1.pct}%；前 5 人合计约 ${top5}%，其余 ${Math.max(spk.length - 5, 0)} 人合计约 ${Math.max(
        100 - top5,
        0
      )}%。`
    : ''
  return renderViz({
    type: 'bar',
    title: '参与者发言分布',
    subtitle: `按逐字稿段落数占比 · 共 ${spk.length} 人有发言记录`,
    data,
    note
  })
}

function sourceDonut(counts: { q: number; t: number; g: number; i: number }, extra: string): string {
  const data = [
    { label: '引用', value: counts.q },
    { label: '转写', value: counts.t },
    { label: '概括', value: counts.g },
    { label: '推断', value: counts.i }
  ]
  return `<div class="src-cell"><p class="src-t">来源构成</p>${renderViz({ type: 'donut', data })}</div><div class="src-side"><p class="src-t">怎么读这份报告</p><p class="src-p">${extra}</p></div>`
}

/* ---------------- 鱼骨归因 ---------------- */

const CAUSE_CATS: Array<{ key: string; re: RegExp; color: string; desc: string }> = [
  { key: '分歧处理', re: /分歧|回避|叫停|不聊|封存|合作请求/, color: '#2F4B7C', desc: '观众关切被礼貌绕过，没有出口' },
  { key: '风险边界', re: /风险|边界|合规|封号|KYC|代理|账号/, color: '#A45A2B', desc: '敏感话题缺少边界声明' },
  { key: '主持控场', re: /主持|压缩|引导|收尾|失焦|时间|节奏|抢红包/, color: '#1F6E63', desc: '节奏被压缩，收尾被福利替换' },
  { key: '提问与回应', re: /提问|答非所问|复述|插话|重述|铺垫/, color: '#6B4E9B', desc: '长提问没有被接住' },
  { key: '参与均衡', re: /发言占比|沉默|应声|统计|参与|共性/, color: '#8A6D3B', desc: '少数人撑场，多数人沉默' }
]

const ACT_TAGS: Array<[RegExp, string]> = [
  [/合作|请求|业务|不聊|叫停/, '分歧处理'],
  [/复述|提问|答非所问|铺垫/, '提问与回应'],
  [/风险|边界|合规|账号/, '风险边界'],
  [/共性|开麦|预投票|收集|应声/, '参与均衡'],
  [/时间|控场|收尾|压缩|节奏/, '主持控场']
]

function classifyCause(title: string): string {
  const hit = CAUSE_CATS.find((c) => c.re.test(title))
  return hit ? hit.key : '其他'
}

function fishboneHtml(sec: Section): string {
  const items = bulletsOf(sec)
    .map((it) => {
      const t = titled(it)
      return t ? { title: t.title, rest: t.rest } : { title: it, rest: '' }
    })
    .filter((x) => x.title)
  if (!items.length) return ''
  const groups: Array<{ name: string; color: string; desc: string; causes: Array<{ title: string; rest: string }> }> = []
  for (const it of items) {
    const key = classifyCause(it.title)
    let g = groups.find((x) => x.name === key)
    if (!g) {
      const cat = CAUSE_CATS.find((c) => c.key === key)
      g = { name: key, color: cat?.color ?? '#5C6470', desc: cat?.desc ?? '', causes: [] }
      groups.push(g)
    }
    g.causes.push(it)
  }
  const fish = renderViz({
    type: 'fishbone',
    title: '',
    items: groups.map((g) => ({ name: g.name, color: g.color, desc: g.desc, causes: g.causes.map((c) => ({ title: c.title, desc: c.rest })) }))
  })
  const cols = groups
    .map(
      (g) => `<div class="fb-col" style="--c:${g.color}">
    <p class="fb-col-t">${escapeHtml(g.name)}<span>${escapeHtml(g.desc)}</span></p>
    <ul>${g.causes
      .map((c) => `<li><strong>${escapeHtml(c.title)}</strong><span class="fb-ev">${md(c.rest)}</span></li>`)
      .join('')}</ul>
  </div>`
    )
    .join('')
  return `${fish}<div class="fb-grid">${cols}</div>`
}

/* ---------------- QA 解析 ---------------- */

interface QaItem {
  who: string
  question: string
  answers: string[]
  unanswered: boolean
}

function parseQa(secs: Section[]): { groups: Array<{ name: string; items: QaItem[] }>; all: QaItem[] } {
  const all: QaItem[] = []
  const groups: Array<{ name: string; items: QaItem[] }> = []
  let curGroup = { name: '', items: [] as QaItem[] }
  let cur: QaItem | null = null
  for (const sec of secs) {
    for (const h of h3Of(sec)) curGroup = { name: h, items: [] }
    for (const b of sec.blocks) {
      if (b.t === 'ul' || b.t === 'ol') {
        for (const it of b.items) {
          const t = it.trim()
          const m = /^\*\*(.+?)\*\*\s*[：:]([\s\S]*)$/.exec(t)
          // 「**谁**：问题」= 新的一条问答；像「未回答」这种加粗开头不算提问人
          if (m && !/^(未回答|未回复|没有回答|答|已答)$/.test(m[1].trim())) {
            cur = { who: m[1].trim(), question: m[2].trim(), answers: [], unanswered: false }
            curGroup.items.push(cur)
            all.push(cur)
            continue
          }
          // 「答（谁）：…」/「答：…」，去掉答字头再进答案区
          const bare = t.replace(/^[-*]?\s*/, '')
          if (/^答/.test(bare)) {
            const clean = bare
              .replace(/^答[（(][^）)]*[）)]\s*[：:]?/, '')
              .replace(/^答\s*[：:]\s*/, '')
              .trim()
            if (cur && clean) cur.answers.push(clean)
            continue
          }
          // 只有条目本身就在说「没回答」才算未回答；答案里提一句「某细节没给」不算
          if (/^[-*]?\s*\*{0,2}(未回答|未回复)/.test(t) || /^没有回答/.test(t)) {
            if (cur) cur.unanswered = true
            continue
          }
          // 其余条目是上一条答案的补充（追问细节、口径说明），并进去而不是丢字
          if (cur) {
            const extra = t.replace(/^[-*]\s*/, '')
            if (extra) {
              if (cur.answers.length) cur.answers[cur.answers.length - 1] += '；' + extra
              else cur.answers.push(extra)
            }
          }
        }
      }
    }
    if (curGroup.items.length) groups.push(curGroup)
  }
  if (all.length < 2) return { groups: [], all: [] }
  return { groups, all }
}

/* ---------------- 各产出的组装 ---------------- */

interface Ctx {
  counts: { q: number; t: number; g: number; i: number }
  speakers: Speaker[]
  sec: (re: RegExp) => Section | undefined
  secs: Section[]
}

function buildInsight(secs: Section[], ctx: Ctx): { html: string; toc: Array<[string, string]> } {
  const toc: Array<[string, string]> = []
  const parts: string[] = []
  const lead = ctx.sec(/一句话|画像|结论/)
  if (lead) {
    const text = parasOf(lead).join(' ')
    if (text) {
      toc.push(['lead', lead.title])
      parts.push(`<section id="lead" class="rpt-lead"><h2>${escapeHtml(lead.title)}</h2><p>${md(text)}</p></section>`)
    }
  }
  const good = ctx.sec(/亮点|做得好|值得保持/)
  if (good) {
    const items = bulletsOf(good)
    toc.push(['good', good.title])
    parts.push(`<section id="good"><h2>${escapeHtml(good.title)}</h2>${
      items.length ? cardsHtml(items, 'good') : parasOf(good).map((p) => `<p>${md(p)}</p>`).join('')
    }${vizOf(good).map(renderViz).join('')}</section>`)
  }
  const bad = ctx.sec(/可改进|改进点|问题|风险与分歧/)
  if (bad) {
    toc.push(['bad', bad.title + '（鱼骨归因）'])
    const items = bulletsOf(bad)
    const sub = `<p class="sec-sub">${items.length} 条按成因归为 ${new Set(items.map((i) => classifyCause(titled(i)?.title ?? ''))).size} 类；鱼骨图看结构，下方卡片看证据。</p>`
    parts.push(`<section id="bad"><h2>${escapeHtml(bad.title)}</h2>${sub}${
      items.length >= 3 ? fishboneHtml(bad) : cardsHtml(items, 'risk')
    }${vizOf(bad).map(renderViz).join('')}</section>`)
  }
  const acts = ctx.sec(/动作|待办|下一步|责任/)
  if (acts) {
    const items = bulletsOf(acts)
    toc.push(['acts', acts.title])
    parts.push(`<section id="acts"><h2>${escapeHtml(acts.title)}</h2>${
      items.length
        ? `<p class="sec-sub">每条动作都标注它针对哪一类问题，形成「问题 → 动作」闭环。</p>` + checklistHtml(items, ACT_TAGS)
        : eviList(parasOf(acts))
    }${vizOf(acts).map(renderViz).join('')}</section>`)
  }
  const miss = ctx.sec(/看不出|拿不到|缺失|信息不足/)
  if (miss) {
    const items = bulletsOf(miss)
    toc.push(['miss', miss.title])
    parts.push(`<section id="miss"><h2>${escapeHtml(miss.title)}</h2>${
      items.length
        ? tableHtml(
            items.map((it) => {
              const t = titled(it)
              return [t ? t.title : it.slice(0, 20), t ? t.rest : '']
            }),
            ['缺失项', '影响与补救']
          )
        : eviList(parasOf(miss))
    }${vizOf(miss).map(renderViz).join('')}</section>`)
  }
  const data = ctx.sec(/参与者|贡献|发言分布/)
  if (data) {
    toc.push(['data', data.title])
    const para = parasOf(data).map((p) => `<p>${md(p)}</p>`).join('')
    const bars = ctx.speakers.length ? speakerBar(ctx.speakers) : ''
    parts.push(`<section id="data"><h2>${escapeHtml(data.title)}</h2>${para}${bars}${vizOf(data)
      .map(renderViz)
      .join('')}</section>`)
  }
  for (const sec of secs) {
    if ([lead, good, bad, acts, miss, data].includes(sec)) continue
    if (!sec.title) {
      parts.push(strayHtml(sec, secs.some((s) => s.title)))
      continue
    }
    const anchor = 's' + toc.length
    toc.push([anchor, sec.title])
    parts.push(sectionDefault(sec, anchor))
  }
  return { html: parts.join('\n'), toc }
}

function buildCompany(secs: Section[], ctx: Ctx): { html: string; toc: Array<[string, string]> } {
  const toc: Array<[string, string]> = []
  const parts: string[] = []
  const lead = ctx.sec(/一句话|结论/)
  if (lead) {
    const text = parasOf(lead).join(' ')
    if (text) {
      toc.push(['lead', lead.title])
      parts.push(`<section id="lead" class="rpt-lead"><h2>${escapeHtml(lead.title)}</h2><p>${md(text)}</p></section>`)
    }
  }
  const confirm = ctx.sec(/已确认|确认事项|达成一致/)
  const todo = ctx.sec(/待办|行动|跟进/)
  const open = ctx.sec(/未决|待明确|待定/)
  const discuss = ctx.sec(/讨论要点|要点|议题/)
  if (discuss) {
    const items = bulletsOf(discuss)
    toc.push(['discuss', discuss.title])
    parts.push(`<section id="discuss"><h2>${escapeHtml(discuss.title)}</h2>${
      items.length ? cardsHtml(discuss.blocks.some((b) => b.t === 'ol') ? items : items) : parasOf(discuss).map((p) => `<p>${md(p)}</p>`).join('')
    }${vizOf(discuss).map(renderViz).join('')}</section>`)
  }
  if (confirm) {
    const items = bulletsOf(confirm)
    toc.push(['confirm', confirm.title])
    parts.push(`<section id="confirm"><h2>${escapeHtml(confirm.title)}</h2>${
      items.length ? cardsHtml(items, 'good') : parasOf(confirm).map((p) => `<p>${md(p)}</p>`).join('')
    }${vizOf(confirm).map(renderViz).join('')}</section>`)
  }
  if (todo) {
    const items = bulletsOf(todo)
    toc.push(['todo', todo.title])
    const rows = items.map((it) => {
      const t = titled(it)
      const body = t ? t.rest : it
      const who = /[（(]([^）)]{1,12})[）)]\s*$/.exec(body)?.[1] || (/(?:由|找|联系)\s*([^\s，。、]{1,8})/.exec(body)?.[1] ?? '—')
      const when = /(\d{1,2}\s*月\s*\d{1,2}\s*日|\d{1,2}[:：]\d{2}|本周|下周|今天|明天|后天|会后[^，。；]{0,6}|24\s*小时)/.exec(body)?.[1] ?? '—'
      return [t ? t.title : body.slice(0, 24), `${who} · ${when}`, body]
    })
    parts.push(`<section id="todo"><h2>${escapeHtml(todo.title)}</h2>${
      items.length ? tableHtml(rows, ['事项', '责任人 · 时间', '说明']) : eviList(parasOf(todo))
    }${vizOf(todo).map(renderViz).join('')}</section>`)
  }
  if (open) {
    const items = bulletsOf(open)
    toc.push(['open', open.title])
    parts.push(`<section id="open"><h2>${escapeHtml(open.title)}</h2>${
      items.length ? cardsHtml(items, 'warn') : eviList(parasOf(open))
    }${vizOf(open).map(renderViz).join('')}</section>`)
  }
  for (const sec of secs) {
    if ([lead, discuss, confirm, todo, open].includes(sec)) continue
    if (!sec.title) {
      parts.push(strayHtml(sec, secs.some((s) => s.title)))
      continue
    }
    const anchor = 's' + toc.length
    toc.push([anchor, sec.title])
    parts.push(sectionDefault(sec, anchor))
  }
  return { html: parts.join('\n'), toc }
}

function buildInvestor(secs: Section[], ctx: Ctx): { html: string; toc: Array<[string, string]> } {
  const toc: Array<[string, string]> = []
  const parts: string[] = []
  const lead = ctx.sec(/一句话|结论/)
  if (lead) {
    const text = parasOf(lead).join(' ')
    if (text) {
      toc.push(['lead', lead.title])
      parts.push(`<section id="lead" class="rpt-lead"><h2>${escapeHtml(lead.title)}</h2><p>${md(text)}</p></section>`)
    }
  }
  const kpi = ctx.sec(/关键经营数据|经营数据|关键数据|财务/)
  if (kpi) {
    const items = bulletsOf(kpi)
    const metrics = items
      .map((it) => {
        const t = titled(it)
        const label = t ? t.title : it.split(/[：:]/)[0].slice(0, 12)
        const rest = t ? t.rest : it
        const num = numOf((/-?\d+(?:\.\d+)?/.exec(rest.replace(/,/g, '')) || [])[0])
        return num == null ? null : { label, value: num, note: rest.slice(0, 24) }
      })
      .filter((x): x is { label: string; value: number; note: string } => !!x)
    toc.push(['kpi', kpi.title])
    parts.push(`<section id="kpi"><h2>${escapeHtml(kpi.title)}</h2>${
      metrics.length ? renderViz({ type: 'metrics', items: metrics }) : items.length ? cardsHtml(items) : parasOf(kpi).map((p) => `<p>${md(p)}</p>`).join('')
    }${vizOf(kpi).map(renderViz).join('')}</section>`)
  }
  const growth = ctx.sec(/增长驱动|驱动|增长/)
  const risk = ctx.sec(/风险|隐忧/)
  if (growth && risk) {
    toc.push(['gr', growth.title + ' / ' + risk.title])
    parts.push(`<section id="gr"><h2>${escapeHtml(growth.title)} · ${escapeHtml(risk.title)}</h2>${compareHtml(growth, risk)}${vizOf(growth)
      .concat(vizOf(risk))
      .map(renderViz)
      .join('')}</section>`)
  }
  const quote = ctx.sec(/原话|口径|表态/)
  if (quote) {
    const items = bulletsOf(quote)
    toc.push(['quote', quote.title])
    parts.push(`<section id="quote"><h2>${escapeHtml(quote.title)}</h2>${
      items.length ? quoteCardsHtml(items) : parasOf(quote).map((p) => `<p>${md(p)}</p>`).join('')
    }${vizOf(quote).map(renderViz).join('')}</section>`)
  }
  const track = ctx.sec(/待跟踪|跟踪事项|后续/)
  if (track) {
    const items = bulletsOf(track)
    toc.push(['track', track.title])
    parts.push(`<section id="track"><h2>${escapeHtml(track.title)}</h2>${
      items.length ? tableHtml(items.map((it) => { const t = titled(it); return [t ? t.title : it.slice(0, 20), t ? t.rest : ''] }), ['事项', '说明']) : parasOf(track).map((p) => `<p>${md(p)}</p>`).join('')
    }${vizOf(track).map(renderViz).join('')}</section>`)
  }
  for (const sec of secs) {
    if ([lead, kpi, growth, risk, quote, track].includes(sec)) continue
    if (!sec.title) {
      parts.push(strayHtml(sec, secs.some((s) => s.title)))
      continue
    }
    const anchor = 's' + toc.length
    toc.push([anchor, sec.title])
    parts.push(sectionDefault(sec, anchor))
  }
  return { html: parts.join('\n'), toc }
}

function buildReview(secs: Section[], ctx: Ctx): { html: string; toc: Array<[string, string]> } {
  const toc: Array<[string, string]> = []
  const parts: string[] = []
  const lead = ctx.sec(/一句话|结论|总评/)
  if (lead) {
    const text = parasOf(lead).join(' ')
    if (text) {
      toc.push(['lead', lead.title])
      parts.push(`<section id="lead" class="rpt-lead"><h2>${escapeHtml(lead.title)}</h2><p>${md(text)}</p></section>`)
    }
  }
  const todo = ctx.sec(/待办|责任/)
  const miss = ctx.sec(/拿不到|缺失|看不出/)
  const findings = ctx.sec(/关键发现|发现|亮点|做得好/)
  // 「议题优先级 / 四象限」这类补充段跟着关键发现走，读起来才在合适的位置
  const priority = ctx.sec(/优先级|象限|定位/)
  if (findings) {
    const items = bulletsOf(findings)
    toc.push(['findings', findings.title])
    const paras = parasOf(findings)
    parts.push(`<section id="findings"><h2>${escapeHtml(findings.title)}</h2>${
      items.length ? cardsHtml(items, 'good') : eviList(paras)
    }${vizOf(findings).map(renderViz).join('')}</section>`)
    if (priority) {
      toc.push(['priority', priority.title])
      parts.push(sectionDefault(priority, 'priority'))
    }
  }
  if (todo) {
    const items = bulletsOf(todo)
    toc.push(['todo', todo.title])
    parts.push(`<section id="todo"><h2>${escapeHtml(todo.title)}</h2>${
      items.length ? tableHtml(items.map((it) => { const t = titled(it); return [t ? t.title : it.slice(0, 20), t ? t.rest : ''] }), ['事项', '责任人 / 说明']) : eviList(parasOf(todo))
    }${vizOf(todo).map(renderViz).join('')}</section>`)
  }
  if (miss) {
    const items = bulletsOf(miss)
    toc.push(['miss', miss.title])
    parts.push(`<section id="miss"><h2>${escapeHtml(miss.title)}</h2>${
      items.length ? tableHtml(items.map((it) => { const t = titled(it); return [t ? t.title : it.slice(0, 20), t ? t.rest : ''] }), ['缺什么', '怎么补']) : eviList(parasOf(miss))
    }${vizOf(miss).map(renderViz).join('')}</section>`)
  }
  for (const sec of secs) {
    if ([lead, findings, priority, todo, miss].includes(sec)) continue
    if (!sec.title) {
      parts.push(strayHtml(sec, secs.some((s) => s.title)))
      continue
    }
    const anchor = 's' + toc.length
    toc.push([anchor, sec.title])
    parts.push(sectionDefault(sec, anchor))
  }
  return { html: parts.join('\n'), toc }
}

function buildQa(secs: Section[], ctx: Ctx): { html: string; toc: Array<[string, string]> } {
  const parsed = parseQa(secs)
  const toc: Array<[string, string]> = [['qa', '问答清单']]
  const parts: string[] = []
  if (!parsed.all.length) {
    for (const sec of secs) parts.push(sectionDefault(sec, 's' + toc.length))
    return { html: parts.join('\n'), toc }
  }
  const unanswered = parsed.all.filter((q) => q.unanswered || !q.answers.length).length
  parts.push(`<section id="qa">
  <h2>问答清单</h2>
  <div class="chips"><span class="chip">共 ${parsed.all.length} 问</span><span class="chip is-ok">已答 ${parsed.all.length - unanswered} 问</span><span class="chip is-warn">未回答 ${unanswered} 问</span></div>
  ${parsed.groups
    .map(
      (g) => `<h3 class="qa-group">${escapeHtml(g.name || '问答')}</h3><div class="qa-list">${g.items
        .map((it) => {
          const state = it.unanswered || !it.answers.length ? '<span class="badge is-warn">未回答</span>' : '<span class="badge is-ok">已回答</span>'
          return `<div class="qa-item">
    <p class="qa-q"><b>${escapeHtml(it.who)}</b><span class="qa-qt">${md(it.question)}</span>${state}</p>
    ${
      it.answers.length
        ? `<div class="qa-a">${it.answers.map((a) => `<p><span class="qa-a-k">答</span>${md(a)}</p>`).join('')}</div>`
        : ''
    }
  </div>`
        })
        .join('')}</div>`
    )
    .join('')}
</section>`)
  return { html: parts.join('\n'), toc }
}

/* ---------------- 文档 ---------------- */

export function buildReportHtml(text: string, kind: OutputKind, opts: ReportOptions = {}): string {
  const src = String(text ?? '')
  try {
    return compose(src, kind, opts)
  } catch {
    // 结构解析出问题就退回原始 markdown 排版，保证打开就有内容
    return composeSimple(src, kind, opts)
  }
}

function compose(src: string, kind: OutputKind, opts: ReportOptions): string {
  const head = splitHead(src)
  const secs = parseSections(head.body)
  const ctx: Ctx = {
    counts: countSources(src),
    speakers: speakersFrom(secs),
    secs,
    sec: (re) => secs.find((s) => re.test(s.title))
  }
  let built: { html: string; toc: Array<[string, string]> }
  switch (kind) {
    case 'minutes-company':
      built = buildCompany(secs, ctx)
      break
    case 'minutes-investor':
      built = buildInvestor(secs, ctx)
      break
    case 'review':
      built = buildReview(secs, ctx)
      break
    case 'qa':
      built = buildQa(secs, ctx)
      break
    default:
      built = buildInsight(secs, ctx)
  }

  const meta = head.fields.length
    ? `<dl class="meta">${head.fields.map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}</dl>`
    : ''
  const subLine = head.sub.length ? `<p class="sub">${head.sub.map(escapeHtml).join(' · ')}</p>` : ''
  // 用户决定去掉左侧目录：报告本身不长，正文分区已够导航，左侧目录反而占宽度
  const when = opts.generatedAt ? formatTime(opts.generatedAt) : ''
  const metrics = metricsRow(kind, ctx)
  const srcRow =
    kind === 'insight' || kind === 'review'
      ? `<div class="src-row">${sourceDonut(ctx.counts, READ_HINT[kind] ?? READ_HINT.insight)}</div>`
      : ''

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(head.title || '会后产出')} · ${escapeHtml(KIND_LABEL[kind])}</title>
<style>${REPORT_CSS}${opts.embedded ? EMBED_CSS : ''}</style>
</head>
<body>
<div class="pg">
  <article class="doc">
    <header class="hd">
      <p class="kick">腾讯会议 · 会后产出 · ${escapeHtml(KIND_LABEL[kind])}</p>
      <h1 class="title">${escapeHtml(head.title || KIND_LABEL[kind])}</h1>
      ${subLine}
      ${meta}
      ${metrics}
      ${srcRow}
    </header>
    <div class="bd">
${built.html}
    </div>
    <footer class="foot">
      <span>腾讯会议 · 会后产出</span>
      <span>${when ? `生成于 ${when} · ` : ''}内容以素材为准，标注来源层级</span>
    </footer>
  </article>
</div>
${HEIGHT_SCRIPT}
</body>
</html>
`
}

/** 嵌在面板 iframe 里时向宿主报告自身高度；独立打开时无害。
 * 只报一次稳态高度 + 尺寸真正变化时再报（ResizeObserver 去抖 300ms）；
 * 2000ms 轮询撤掉——它会在字体加载等亚像素变化时反复报数，
 * 让宿主侧高度反复设定，滚动条一长一短地闪、滚动位置被弹回起点（实测）。 */
const HEIGHT_SCRIPT = `<script>(function(){var t=0;function f(force){try{var d=document.documentElement,b=document.body;var h=Math.max(d.scrollHeight,b?b.scrollHeight:0);if(!window.__tmeetH)window.__tmeetH=0;if(Math.abs(h-window.__tmeetH)>=48||force){window.__tmeetH=h;parent.postMessage(JSON.stringify({type:'tmeet-report-height',height:h}),'*')}}catch(e){}}function kick(){if(t)clearTimeout(t);t=setTimeout(function(){f(false)},300)}if(document.readyState!=='loading')f(true);window.addEventListener('load',function(){f(true)});if(window.ResizeObserver){try{new ResizeObserver(kick).observe(document.documentElement)}catch(e){}}setInterval(function(){f(false)},8000)})()</script>`

/** 面板卡片内嵌（opts.embedded）：白底平铺，去掉灰底和文档卡自己的边框阴影——
 * 卡片已经提供了一层边界，文档再画一层就是「层层嵌套」（用户反馈）。 */
const EMBED_CSS = `
  body{background:#fff;padding:16px 18px 24px}
  .pg{max-width:none}
  .doc{border:0;box-shadow:none;border-radius:0;padding:0}
  .foot{padding-top:16px;margin-top:24px}
`

function composeSimple(src: string, kind: OutputKind, opts: ReportOptions): string {
  const head = splitHead(src)
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(head.title || KIND_LABEL[kind])}</title>
<style>${REPORT_CSS}${opts.embedded ? EMBED_CSS : ''}</style>
</head>
<body>
<div class="pg"><article class="doc">
  <header class="hd">
    <p class="kick">腾讯会议 · 会后产出 · ${escapeHtml(KIND_LABEL[kind])}</p>
    <h1 class="title">${escapeHtml(head.title || KIND_LABEL[kind])}</h1>
    ${head.sub.length ? `<p class="sub">${head.sub.map(escapeHtml).join(' · ')}</p>` : ''}
  </header>
  <div class="bd">${renderMarkdown(head.body)}</div>
  <footer class="foot"><span>腾讯会议 · 会后产出</span><span>${opts.generatedAt ? `生成于 ${formatTime(opts.generatedAt)} · ` : ''}结构解析失败，已按原文排版</span></footer>
</article></div>
${HEIGHT_SCRIPT}
</body>
</html>
`
}

function metricsRow(kind: OutputKind, ctx: Ctx): string {
  const q = ctx.counts.q
  if (kind === 'insight') {
    const top = ctx.speakers[0]
    return `<div class="rpt-metrics">
      <div class="rpt-metric"><b>${ctx.speakers.length || '—'}</b><span>有发言记录的人数</span></div>
      <div class="rpt-metric"><b>${top ? top.pct + '%' : '—'}</b><span>主讲人发言占比${top ? `（${escapeHtml(top.name)}）` : ''}</span></div>
      <div class="rpt-metric"><b>${q}</b><span>会上原话引用（处）</span></div>
      <div class="rpt-metric"><b>${ctx.counts.i}</b><span>模型推断（处，带置信度）</span></div>
    </div>`
  }
  if (kind === 'qa') {
    const n = ctx.secs.reduce((a, s) => a + bulletsOf(s).length, 0)
    return `<div class="rpt-metrics">
      <div class="rpt-metric"><b>${n}</b><span>清单条目</span></div>
      <div class="rpt-metric"><b>${q}</b><span>会上原话引用（处）</span></div>
    </div>`
  }
  if (kind === 'minutes-company' || kind === 'review') {
    return `<div class="rpt-metrics">
      <div class="rpt-metric"><b>${ctx.secs.length}</b><span>本报告覆盖的议题</span></div>
      <div class="rpt-metric"><b>${q}</b><span>会上原话引用（处）</span></div>
      <div class="rpt-metric"><b>${ctx.counts.i}</b><span>模型推断（处，带置信度）</span></div>
    </div>`
  }
  return ''
}

const READ_HINT: Record<string, string> = {
  insight: '结论在上；每个判断都带会上原话或时间点；【推断】单独标出置信度；文末的发言分布来自本机逐字稿统计，不是模型推算。',
  review: '每条都标了来源层级：【引用】是原话、【转写】是转写归纳、【概括】是整理、【推断】是判断并带置信度。没有来源的话不写。',
  'minutes-company': '只写材料里出现的事实；材料没写的写「材料未提及」。',
  'minutes-investor': '只做信息归纳，不给投资建议；材料没有的数据一律标注「材料未提及」。',
  qa: '只收材料里真实出现的问答；没有明确回答的标成「未回答」。'
}

const KIND_LABEL: Record<OutputKind, string> = {
  insight: '会议洞察分析',
  'minutes-company': '公司视角纪要',
  'minutes-investor': '投资人视角纪要',
  review: '复盘报告',
  qa: '问答清单',
  sprout: '发芽报告'
}

function formatTime(iso: string): string {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return ''
  const d = new Date(t)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/* ---------------- 样式 ---------------- */

const REPORT_CSS = `
  :root{color-scheme:light;--bg:#F5F6F8;--paper:#fff;--ink:#17191D;--sub:#5C6470;--line:#E4E7ED;
  --acc:#2F4B7C;--acc-soft:#EEF2F8;--good:#2F6F5E;--warn:#A45A2B;--radius:10px;
  --sans:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Segoe UI",Roboto,sans-serif}
  *{box-sizing:border-box}
  body{margin:0;padding:48px 24px 72px;background:var(--bg);color:var(--ink);
  font-family:var(--sans);font-size:15.5px;line-height:1.8;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
  .pg{max-width:860px;margin:0 auto}
  .doc{background:var(--paper);border:1px solid var(--line);border-radius:var(--radius);
  box-shadow:0 1px 2px rgba(16,24,40,.04),0 12px 32px -20px rgba(16,24,40,.18);padding:52px 56px 40px;min-width:0}
  .kick{display:flex;align-items:center;gap:10px;font-size:12px;letter-spacing:.16em;color:var(--sub);margin-bottom:16px}
  .kick::before{content:"";width:22px;height:2px;background:var(--acc)}
  .title{margin:0 0 8px;font-size:27px;line-height:1.35;font-weight:650;letter-spacing:.01em}
  .sub{margin:0 0 20px;font-size:14px;color:var(--sub)}
  .meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 20px;margin:0 0 26px;padding-top:14px;border-top:1px solid var(--line)}
  .meta dt{font-size:11.5px;color:var(--sub)}.meta dd{margin:2px 0 0;font-size:13.5px;font-weight:550;overflow-wrap:anywhere}
  .rpt-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:0 0 24px}
  .rpt-metric{background:var(--acc-soft);border-radius:8px;padding:14px 16px}
  .rpt-metric b{display:block;font-size:23px;line-height:1.25;color:var(--acc);font-variant-numeric:tabular-nums}
  .rpt-metric span{font-size:12.5px;color:var(--sub)}
  .src-row{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:24px;align-items:center;
  padding:14px 18px;background:#FAFBFD;border:1px solid var(--line);border-radius:8px}
  .src-t{font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--sub);margin:0 0 8px}
  .src-p{margin:0;font-size:13px;color:var(--sub);line-height:1.7}
  .donut-wrap{display:flex;align-items:center;gap:16px}
  .donut{width:96px;height:96px;flex:none}
  .dg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--sub)}
  .dg-item{display:inline-flex;align-items:center;gap:6px}
  .dg-item i{width:9px;height:9px;border-radius:2px;display:inline-block}
  section{margin:0 0 8px}
  h2{margin:34px 0 12px;font-size:18px;font-weight:650;line-height:1.45;padding-left:12px;border-left:3px solid var(--acc)}
  h3{margin:24px 0 10px;font-size:15.5px;font-weight:650}
  p{margin:10px 0}
  .sec-sub{margin:-4px 0 14px;font-size:13.5px;color:var(--sub)}
  .rpt-lead{background:linear-gradient(180deg,#F7F9FC,#FDFDFE);border:1px solid var(--line);
  border-left:3px solid var(--acc);border-radius:8px;padding:20px 24px;margin:0 0 8px}
  .rpt-lead h2{margin:0 0 8px !important;font-size:15.5px;color:var(--acc) !important;border:0 !important;padding:0 !important}
  .rpt-lead p{font-size:16.5px;line-height:1.75;margin:0}
  strong{font-weight:650}
  ul,ol{margin:10px 0;padding-left:22px}
  li{margin:7px 0}
  li::marker{color:var(--acc)}
  blockquote{margin:12px 0;padding:12px 16px;background:#F7F9FC;border-left:3px solid #C6CFDC;border-radius:0 8px 8px 0;color:#374151}
  code{padding:2px 6px;border-radius:6px;background:#F2F4F7;font-size:.9em}
  .mk{display:inline-block;padding:0 6px;border-radius:999px;font-size:11px;line-height:1.7;font-weight:600;vertical-align:1px;white-space:nowrap}
  .mk-q{background:#EEF2F9;color:#2B4C7E}.mk-t{background:#E9F4F2;color:#1F6E63}
  .mk-g{background:#F1F3F6;color:#5C6470}.mk-i{background:#FBF3E4;color:#96601A}
  /* 卡片 */
  .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;margin:14px 0 6px}
  .card{background:#FAFBFD;border:1px solid var(--line);border-radius:8px;padding:16px 18px}
  .card-good{border-top:3px solid var(--good)}
  .card-risk{border-top:3px solid var(--warn)}
  .card-warn{border-top:3px solid var(--warn)}
  .card-t{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:14.5px;font-weight:650}
  .card-t i{width:8px;height:8px;border-radius:2px;background:var(--acc);flex:none}
  .card-good .card-t i{background:var(--good)}.card-risk .card-t i,.card-warn .card-t i{background:var(--warn)}
  .card-b{margin:0;font-size:13.5px;line-height:1.75;color:#374151}
  /* 来源标记段落逐条成块（复盘的证据层） */
  .evi{position:relative;padding:12px 16px;margin:10px 0;background:#FCFDFE;border:1px solid var(--line);
  border-left:3px solid var(--acc);border-radius:8px;font-size:14px;line-height:1.75;color:#374151}
  /* 无小标题的长清单：两列更省地方 */
  .grid-list{list-style:none;margin:14px 0;padding:0;column-count:2;column-gap:28px}
  .grid-list li{position:relative;padding-left:16px;margin:8px 0;break-inside:avoid;font-size:13.5px;line-height:1.7;color:#374151}
  .grid-list li::before{content:"";position:absolute;left:0;top:.72em;width:6px;height:6px;border-radius:2px;background:var(--acc)}
  @media (max-width:700px){.grid-list{column-count:1}}
  /* 引用卡 */
  .quotes{display:flex;flex-direction:column;gap:12px;margin:14px 0}
  .quote{margin:0;padding:14px 18px;background:#FCFDFE;border:1px solid var(--line);border-left:3px solid var(--acc);border-radius:8px}
  .quote blockquote{margin:0;padding:0;background:none;border:0;font-size:14.5px;line-height:1.7}
  .quote figcaption{margin-top:8px;font-size:12.5px;color:var(--sub)}
  /* 对照两栏 */
  .compare{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;margin:14px 0}
  .compare-col{border:1px solid var(--line);border-radius:8px;padding:16px 18px;background:#FCFDFE}
  .compare-t{margin:0 0 10px;font-size:14.5px;font-weight:650;color:var(--acc)}
  /* 行动清单 */
  .todo{list-style:none;counter-reset:t;margin:14px 0;padding:0;display:flex;flex-direction:column;gap:10px}
  .todo li{counter-increment:t;position:relative;padding:12px 14px 12px 46px;background:#FAFBFD;
  border:1px solid var(--line);border-radius:8px;font-size:13.5px;line-height:1.7}
  .todo li::before{content:counter(t);position:absolute;left:14px;top:13px;width:20px;height:20px;border-radius:50%;
  background:var(--acc);color:#fff;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center}
  .todo-n{font-weight:650;margin-right:6px}
  .todo-b{color:#374151}
  .todo-tag{display:inline-block;margin-left:8px;padding:0 8px;border-radius:999px;font-size:11.5px;
  background:#EEF2F8;color:#2B4C7E;vertical-align:1px}
  /* 表格 */
  .tbl{width:100%;border-collapse:collapse;margin:14px 0;font-size:13.5px}
  .tbl th,.tbl td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top;line-height:1.7}
  .tbl thead th{font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--sub);border-bottom:1.5px solid #CBD3DE}
  .tbl tbody tr:hover{background:#FAFBFD}
  .tbl td:first-child{font-weight:600}
  /* 鱼骨 */
  .viz-body .viz-svg,.viz-svg{width:100%;height:auto;display:block}
  .viz-svg.is-scroll{min-width:560px}
  /* 环图/饼图/韦恩图是方块图，撑满全宽会大得压住正文 */
  .viz-pie .viz-svg{width:200px;height:200px;flex:none}
  .viz-venn .viz-svg{width:340px;height:auto;margin:0 auto}
  .fb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin:18px 0 6px}
  .fb-col{border:1px solid var(--line);border-top:3px solid var(--c);border-radius:8px;padding:14px 16px;background:#FCFDFE}
  .fb-col-t{margin:0 0 8px;font-size:14px;font-weight:700;color:var(--c)}
  .fb-col-t span{display:block;font-size:12px;font-weight:400;color:var(--sub);margin-top:2px}
  .fb-col ul{margin:0;padding-left:18px}
  .fb-col li{margin:8px 0}
  .fb-col li strong{font-size:13.5px}
  .fb-ev{display:block;font-size:13px;color:#374151;line-height:1.7;margin-top:2px}
  /* 图表通用 */
  .viz{margin:18px 0;padding:16px 18px;background:#FAFBFD;border:1px solid var(--line);border-radius:8px;overflow:hidden}
  /* 宽图在窄屏里横向滚动，而不是把整页撑破 */
  .viz-body{overflow-x:auto;-webkit-overflow-scrolling:touch}
  .viz-title{margin:0 0 2px;font-size:14.5px;font-weight:650}
  .viz-sub{margin:0 0 12px;font-size:12.5px;color:var(--sub)}
  .viz-note{margin:12px 0 0;font-size:12.5px;color:var(--sub);line-height:1.7}
  .viz-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--sub);margin-top:10px}
  .viz-lg-top{margin:10px 0 0}
  .viz-lg-item{display:inline-flex;align-items:center;gap:6px}
  .viz-lg-item i{width:9px;height:9px;border-radius:2px;display:inline-block}
  .viz-pie{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
  .viz-bar-row{display:grid;grid-template-columns:120px minmax(0,1fr) 60px;align-items:center;gap:12px;margin:9px 0;font-size:13px}
  .viz-bar-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--sub)}
  .viz-bar-t{height:14px;background:#EEF0F4;border-radius:3px;overflow:hidden}
  .viz-bar-t i{display:block;height:100%;min-width:2px;border-radius:3px}
  .viz-bar-v{text-align:right;font-variant-numeric:tabular-nums;color:var(--sub)}
  .viz-flow{list-style:none;counter-reset:f;margin:12px 0;padding:0;display:flex;flex-direction:column;gap:10px}
  .viz-flow-step{counter-increment:f;position:relative;padding:12px 14px 12px 46px;background:#fff;
  border:1px solid var(--line);border-radius:8px;font-size:13.5px}
  .viz-flow-step::before{content:counter(f);position:absolute;left:14px;top:13px;width:20px;height:20px;border-radius:50%;
  background:var(--acc);color:#fff;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center}
  .viz-flow-t{margin:0;font-weight:650;font-size:14px}
  .viz-flow-d{margin:4px 0 0;color:#374151}
  .viz-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}
  .viz-metric{background:#fff;border:1px solid var(--line);border-radius:8px;padding:14px 16px}
  .viz-metric b{display:block;font-size:22px;color:var(--acc);font-variant-numeric:tabular-nums;line-height:1.25}
  .viz-metric span{display:block;font-size:12.5px;color:var(--sub);margin-top:2px}
  .viz-metric em{display:block;font-style:normal;font-size:12px;color:#8A94A6;margin-top:4px}
  .viz-table-wrap{overflow-x:auto}
  .viz-table{width:100%;border-collapse:collapse;font-size:13px;background:#fff}
  .viz-table th,.viz-table td{text-align:left;padding:9px 12px;border-bottom:1px solid var(--line);vertical-align:top;line-height:1.65}
  .viz-table thead th{font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--sub)}
  /* QA */
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
  .chip{padding:3px 12px;border-radius:999px;background:#EEF2F8;color:#2B4C7E;font-size:12.5px;font-weight:600}
  .chip.is-ok{background:#E9F4F0;color:#1F6E63}
  .chip.is-warn{background:#FBF3E4;color:#96601A}
  .qa-group{margin:22px 0 10px;font-size:15.5px;font-weight:650}
  .qa-list{display:flex;flex-direction:column;gap:10px}
  .qa-item{border:1px solid var(--line);border-radius:8px;padding:12px 16px;background:#FCFDFE}
  .qa-q{margin:0;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-size:14px}
  .qa-q b{flex:none;color:var(--acc)}
  .qa-qt{flex:1;min-width:200px}
  .badge{flex:none;font-size:11.5px;font-weight:600;padding:1px 8px;border-radius:999px}
  .badge.is-ok{background:#E9F4F0;color:#1F6E63}
  .badge.is-warn{background:#FBF3E4;color:#96601A}
  .qa-a{margin:8px 0 0;padding-left:10px;border-left:2px solid #C6CFDC;display:flex;flex-direction:column;gap:6px}
  .qa-a p{margin:0;font-size:13.5px;color:#374151;line-height:1.7}
  .qa-a-k{display:inline-block;margin-right:6px;padding:0 6px;border-radius:4px;background:#EEF2F8;color:#2B4C7E;font-size:11.5px;font-weight:600}
  .foot{margin-top:32px;padding-top:14px;border-top:1px solid var(--line);display:flex;justify-content:space-between;
  gap:10px;flex-wrap:wrap;color:var(--sub);font-size:12.5px}
  @media (max-width:900px){body{padding:20px 12px 48px}.doc{padding:26px 20px}.src-row{grid-template-columns:1fr}
  .viz-bar-row{grid-template-columns:96px minmax(0,1fr) 48px}
  .meta{grid-template-columns:1fr 1fr}
  .rpt-metrics{grid-template-columns:1fr 1fr}}
  @media print{body{padding:0;background:#fff}.doc{border:0;box-shadow:none;max-width:100%;padding:0}
  h2,h3{break-after:avoid}blockquote,li,.fb-col,.card,.qa-item,.viz{break-inside:avoid}}
  @page{margin:16mm}
`
