/**
 * 轻量自研图表层：纯内联 SVG / HTML，无外部依赖（离线可用、单文件可带走）。
 *
 * 图型按 GPT-Vis「按分析意图选型」的规范挑选：趋势比较、占比构成、分布关系、
 * 层级流向、文本表格各取常用几种。配色与报告主题同源，全部从变量取值。
 *
 * 安全：所有进入图表的文本一律转义；数值必须是有限数，否则该条丢弃。
 * 校验：report.ts 只允许白名单里的 type，非法配置直接不渲染（不猜、不编）。
 */

export const VIZ_TYPES = [
  'bar',
  'column',
  'donut',
  'pie',
  'line',
  'area',
  'treemap',
  'flow',
  'arch',
  'fishbone',
  'mindmap',
  'quadrant',
  'network',
  'sankey',
  'venn',
  'table',
  'metrics'
] as const

export interface VizSpec {
  type: string
  title?: string
  subtitle?: string
  note?: string
  /** 绝大多数图的原始数据 */
  data?: unknown
  /** flow / metrics 用列表；network 用 links */
  items?: unknown[]
  links?: unknown[]
  columns?: unknown[]
  rows?: unknown[][]
  /** 允许渲染器读取其它自定义字段（如 layout），但白名单外的 type 不会被渲染 */
  [key: string]: unknown
}

export function escapeHtml(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 有限数；空值、NaN、Infinity、非数字字符串一律返回 null（而不是 0，避免把缺失画成零） */
export function numOf(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string') {
    const t = v.replace(/,/g, '').trim()
    if (!t) return null
    const n = Number(t)
    return Number.isFinite(n) ? n : null
  }
  return null
}

export const PALETTE = [
  '#2F4B7C',
  '#1F6E63',
  '#A45A2B',
  '#6B4E9B',
  '#8A6D3B',
  '#8A94A6',
  '#B98A2F',
  '#4A6FA5',
  '#7A5C58',
  '#5C6470'
]

const AXIS = '#9AA3B2'
const GRID = '#ECEFF4'
const TXT = '#4A5568'

function openSvg(w: number, h: number, label: string, minWidth = 0): string {
  return `<svg viewBox="0 0 ${w} ${h}" class="viz-svg${minWidth ? ' is-scroll' : ''}"${
    minWidth ? ` style="min-width:${minWidth}px"` : ''
  } role="img" aria-label="${escapeHtml(label)}">`
}

/** 纵轴刻度（从 0 起；不从零起会把小差异画成大差异） */
function yTicks(max: number, h: number, pad: number, n = 4): Array<{ v: number; y: number; text: string }> {
  const top = max > 0 ? max : 1
  const out: Array<{ v: number; y: number; text: string }> = []
  for (let i = 0; i <= n; i++) {
    const v = (top / n) * i
    out.push({ v, y: pad + h - (h * i) / n, text: fmt(v) })
  }
  return out
}

function fmt(v: number): string {
  const a = Math.abs(v)
  if (a >= 100000000) return trimNum(v / 100000000) + '亿'
  if (a >= 10000) return trimNum(v / 10000) + '万'
  return trimNum(v)
}

function trimNum(v: number): string {
  const r = Math.round(v * 100) / 100
  return String(r)
}

/** 纵轴步进取「整齐数」（1/2/2.5/5/10 的幂），避免出现 45.75 这种刻度 */
function niceStep(max: number): number {
  if (!(max > 0)) return 1
  const p = 10 ** Math.floor(Math.log10(max))
  for (const m of [1, 2, 2.5, 5, 10]) {
    const s = m * p
    if (max / s <= 5) return s
  }
  return 10 * p
}

/* ---------------- 条形 / 柱形 ---------------- */

interface BarItem {
  label: string
  value: number
  group?: string
}

function readSeries(data: unknown): { items: BarItem[]; groups: string[] } {
  const arr = Array.isArray(data) ? data : []
  const groups: string[] = []
  const items: BarItem[] = []
  for (const raw of arr) {
    if (!raw || typeof raw !== 'object') continue
    const o = raw as Record<string, unknown>
    const value = numOf(o.value ?? o.y ?? o.count)
    if (value === null) continue
    const label = String(o.label ?? o.name ?? o.category ?? '').trim()
    if (!label) continue
    const group = o.group == null ? '' : String(o.group)
    if (group && !groups.includes(group)) groups.push(group)
    items.push({ label, value, group })
  }
  return { items, groups }
}

/** 横向条形：长标签、多分类时最稳；条宽 = 数值 / 最大值（同一坐标系内可比） */
function renderBar(spec: VizSpec): string {
  const { items } = readSeries(spec.data)
  if (items.length < 2) return ''
  const max = Math.max(...items.map((i) => i.value), 0)
  if (max <= 0) return ''
  const rows = items
    .slice(0, 14)
    .map((it, i) => {
      const pct = Math.max((it.value / max) * 100, it.value > 0 ? 1 : 0)
      const color = it.group ? PALETTE[Math.max(0, i) % PALETTE.length] : PALETTE[0]
      const val = it.group ? `${escapeHtml(it.group)} · ${fmt(it.value)}` : fmt(it.value)
      return `<div class="viz-bar-row">
  <span class="viz-bar-n" title="${escapeHtml(it.label)}">${escapeHtml(it.label)}</span>
  <span class="viz-bar-t"><i style="width:${pct.toFixed(2)}%;background:${color}"></i></span>
  <span class="viz-bar-v">${val}</span>
</div>`
    })
    .join('')
  const rest = items.length - Math.min(items.length, 14)
  const tail = rest > 0 ? `<p class="viz-note">另有 ${rest} 项未画出（只取前 14 项）。</p>` : ''
  return `<div class="viz-body">${rows}${tail}</div>`
}

/** 纵向柱形：时间或少量分类的趋势比较 */
function renderColumn(spec: VizSpec): string {
  const { items } = readSeries(spec.data)
  if (items.length < 2) return ''
  const W = 640
  const H = 260
  const padL = 46
  const padB = 44
  const padT = 16
  const max = Math.max(...items.map((i) => i.value), 0)
  if (max <= 0) return ''
  const ticks = yTicks(max, H - padT - padB, padT)
  const inner = W - padL - 10
  const slot = inner / items.length
  const bw = Math.min(slot * 0.62, 46)
  let body = ''
  for (const t of ticks) {
    body += `<line x1="${padL}" y1="${t.y}" x2="${W - 10}" y2="${t.y}" stroke="${GRID}" stroke-width="1"/>`
    body += `<text x="${padL - 8}" y="${t.y + 4}" text-anchor="end" font-size="11" fill="${AXIS}">${t.text}</text>`
  }
  items.slice(0, 16).forEach((it, i) => {
    const cx = padL + slot * i + slot / 2
    const bh = ((H - padT - padB) * it.value) / max
    body += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(H - padB - bh).toFixed(1)}" width="${bw.toFixed(
      1
    )}" height="${bh.toFixed(1)}" rx="3" fill="${PALETTE[i % PALETTE.length]}"/>`
    const label = it.label.length > 6 ? it.label.slice(0, 5) + '…' : it.label
    body += `<text x="${cx.toFixed(1)}" y="${H - padB + 16}" text-anchor="middle" font-size="11" fill="${TXT}">${escapeHtml(
      label
    )}</text>`
  })
  body += `<line x1="${padL}" y1="${H - padB}" x2="${W - 10}" y2="${H - padB}" stroke="${AXIS}" stroke-width="1"/>`
  return `<div class="viz-body">${openSvg(W, H, spec.title || '柱形图')}${body}</svg></div>`
}

/* ---------------- 环图 / 饼图 ---------------- */

function renderPie(spec: VizSpec, donut: boolean): string {
  const arr = Array.isArray(spec.data) ? spec.data : []
  const items: Array<{ label: string; value: number }> = []
  for (const raw of arr) {
    if (!raw || typeof raw !== 'object') continue
    const o = raw as Record<string, unknown>
    const value = numOf(o.value ?? o.y)
    const label = String(o.label ?? o.name ?? '').trim()
    if (value != null && label && value > 0) items.push({ label, value })
  }
  if (items.length < 2) return ''
  const total = items.reduce((a, b) => a + b.value, 0)
  if (total <= 0) return ''
  const shown = items.slice(0, 6)
  const hidden = items.length - shown.length
  const W = 200
  const cx = W / 2
  const cy = W / 2
  const r = 68
  const ir = donut ? 42 : 0
  const C = 2 * Math.PI * r
  let off = 0
  let svg = ''
  for (let i = 0; i < shown.length; i++) {
    const it = shown[i]
    const len = (it.value / total) * C
    if (donut) {
      svg += `<circle r="${r}" cx="${cx}" cy="${cy}" fill="none" stroke="${PALETTE[i % PALETTE.length]}" stroke-width="${
        r - ir
      }" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(
        2
      )}" transform="rotate(-90 ${cx} ${cy})"/>`
    } else {
      const a0 = (off / C) * Math.PI * 2 - Math.PI / 2
      const a1 = ((off + len) / C) * Math.PI * 2 - Math.PI / 2
      const x0 = cx + r * Math.cos(a0)
      const y0 = cy + r * Math.sin(a0)
      const x1 = cx + r * Math.cos(a1)
      const y1 = cy + r * Math.sin(a1)
      const large = len > C / 2 ? 1 : 0
      svg += `<path d="M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(
        2
      )} ${y1.toFixed(2)} Z" fill="${PALETTE[i % PALETTE.length]}"/>`
    }
    off += len
  }
  if (donut) {
    svg += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22" font-weight="700" fill="#17191D">${fmt(
      total
    )}</text>`
    svg += `<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="10" fill="#6B7280">合计</text>`
  }
  const legend =
    shown
      .map(
        (it, i) =>
          `<span class="viz-lg-item"><i style="background:${PALETTE[i % PALETTE.length]}"></i>${escapeHtml(
            it.label
          )} <b>${(((it.value / total) * 100).toFixed(1))}%</b></span>`
      )
      .join('') + (hidden > 0 ? `<span class="viz-lg-item">其余 ${hidden} 项</span>` : '')
  return `<div class="viz-body"><div class="viz-pie">${openSvg(W, W, spec.title || '占比图')}${svg}</svg><div class="viz-lg">${legend}</div></div></div>`
}

/* ---------------- 折线 / 面积 ---------------- */

function renderLine(spec: VizSpec, area: boolean): string {
  const arr = Array.isArray(spec.data) ? spec.data : []
  const groups: string[] = []
  const series = new Map<string, Array<{ x: string; y: number }>>()
  for (const raw of arr) {
    if (!raw || typeof raw !== 'object') continue
    const o = raw as Record<string, unknown>
    const y = numOf(o.y ?? o.value)
    const x = String(o.x ?? o.label ?? '').trim()
    const g = o.group == null ? '' : String(o.group)
    if (y == null || !x) continue
    if (g && !groups.includes(g)) groups.push(g)
    const key = g || '默认'
    if (!series.has(key)) series.set(key, [])
    series.get(key)!.push({ x, y })
  }
  const keys = [...series.keys()]
  if (!keys.length) return ''
  const W = 680
  const H = 280
  const padL = 52
  const padR = 16
  const padT = 18
  const padB = 42
  const all = keys.flatMap((k) => series.get(k)!)
  const maxY = Math.max(...all.map((p) => p.y), 0)
  const minY = Math.min(...all.map((p) => p.y), 0)
  const span = maxY - minY || 1
  const xs = [...new Set(all.map((p) => p.x))]
  const xAt = (x: string) => padL + ((xs.indexOf(x) / Math.max(xs.length - 1, 1)) * (W - padL - padR))
  const yAt = (y: number) => padT + (1 - (y - minY) / span) * (H - padT - padB)
  const step = niceStep(span)
  const tickVals: number[] = []
  for (let v = minY; v <= maxY + step * 0.001; v += step) tickVals.push(v)
  if (tickVals.length > 7) tickVals.splice(6)
  let body = ''
  for (const v of tickVals) {
    const y = yAt(v)
    body += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${GRID}"/>`
    body += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="${AXIS}">${fmt(v)}</text>`
  }
  xs.forEach((x, i) => {
    if (xs.length > 8 && i % Math.ceil(xs.length / 8) !== 0) return
    body += `<text x="${xAt(x).toFixed(1)}" y="${H - padB + 18}" text-anchor="middle" font-size="11" fill="${TXT}">${escapeHtml(
      x.length > 8 ? x.slice(0, 7) + '…' : x
    )}</text>`
  })
  keys.forEach((k, ki) => {
    const pts = series.get(k)!
    const d = pts.map((p, i) => `${i ? 'L' : 'M'} ${xAt(p.x).toFixed(1)} ${yAt(p.y).toFixed(1)}`).join(' ')
    const color = PALETTE[ki % PALETTE.length]
    if (area) {
      const base = H - padB
      const dd = `${d} L ${xAt(pts[pts.length - 1].x).toFixed(1)} ${base} L ${xAt(pts[0].x).toFixed(1)} ${base} Z`
      body += `<path d="${dd}" fill="${color}" opacity="0.14"/>`
    }
    body += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>`
    for (const p of pts) {
      body += `<circle cx="${xAt(p.x).toFixed(1)}" cy="${yAt(p.y).toFixed(1)}" r="3" fill="#fff" stroke="${color}" stroke-width="1.6"/>`
    }
  })
  const legend = keys
    .map((k, i) => `<span class="viz-lg-item"><i style="background:${PALETTE[i % PALETTE.length]}"></i>${escapeHtml(k)}</span>`)
    .join('')
  return `<div class="viz-body">${openSvg(W, H, spec.title || '趋势图', 560)}${body}</svg>${
    keys.length > 1 ? `<div class="viz-lg viz-lg-top">${legend}</div>` : ''
  }</div>`
}

/* ---------------- 矩形树图 ---------------- */

function renderTreemap(spec: VizSpec): string {
  const arr = Array.isArray(spec.data) ? spec.data : []
  const items = arr
    .map((raw, idx) => {
      if (!raw || typeof raw !== 'object') return null
      const o = raw as Record<string, unknown>
      const value = numOf(o.value ?? o.size)
      const name = String(o.name ?? o.label ?? '').trim()
      return value != null && name
        ? { name, value: Math.max(value, 0), color: PALETTE[idx % PALETTE.length] }
        : null
    })
    .filter((x): x is { name: string; value: number; color: string } => !!x && x.value > 0)
  if (items.length < 2) return ''
  const total = items.reduce((a, b) => a + b.value, 0)
  const W = 720
  const H = 260
  // 简易 squarified：按面积占比依次排成行
  let rects = ''
  let x = 0
  let y = 0
  let rowH = H / Math.ceil(Math.sqrt(items.length))
  let rowSum = 0
  let rowItems: Array<{ name: string; value: number; color: string }> = []
  const flush = () => {
    if (!rowItems.length || rowSum <= 0) return
    const wTotal = W - x
    let cx = x
    for (const it of rowItems) {
      const w = (it.value / rowSum) * wTotal
      const pct = (it.value / total) * 100
      const fill = it.color
      rects += `<rect x="${cx.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(w - 1, 0).toFixed(
        1
      )}" height="${Math.max(rowH - 1, 0).toFixed(1)}" fill="${fill}" opacity="0.85"/>`
      if (w > 56 && rowH > 30) {
        rects += `<text x="${(cx + 6).toFixed(1)}" y="${(y + 18).toFixed(1)}" font-size="11.5" fill="#fff">${escapeHtml(
          it.name.length > 8 ? it.name.slice(0, 7) + '…' : it.name
        )}</text>`
        rects += `<text x="${(cx + 6).toFixed(1)}" y="${(y + 32).toFixed(1)}" font-size="10.5" fill="rgba(255,255,255,.85)">${pct.toFixed(
          1
        )}%</text>`
      }
      cx += w
    }
    rowItems = []
    rowSum = 0
  }
  for (const it of items.slice(0, 16)) {
    rowItems.push(it)
    rowSum += it.value
    if (rowSum / total > 0.34) {
      flush()
      y += rowH
      x = 0
      rowH = Math.max((H - y) / Math.max(Math.ceil((items.length - rowItems.length) / 3), 1), 44)
    }
  }
  flush()
  return `<div class="viz-body">${openSvg(W, H, spec.title || '层级占比', 560)}${rects}</svg></div>`
}

/* ---------------- 鱼骨图 ---------------- */

interface FishCause {
  title: string
  desc?: string
}
interface FishGroup {
  name: string
  color?: string
  desc?: string
  causes: FishCause[]
}

function renderFishbone(spec: VizSpec): string {
  const raw = Array.isArray(spec.items) ? spec.items : Array.isArray(spec.data) ? spec.data : []
  const groups: FishGroup[] = []
  raw.forEach((r, i) => {
    if (!r || typeof r !== 'object') return
    const o = r as Record<string, unknown>
    const name = String(o.name ?? o.category ?? '').trim()
    if (!name) return
    if (name.length > 12) return // 长句是判断/叙述，不是类目名，别让它上鱼骨
    const causesRaw = Array.isArray(o.causes) ? o.causes : []
    const causes: FishCause[] = []
    for (const c of causesRaw) {
      const read = (t: string): string | null => {
        const v = t.trim()
        if (!v) return null
        // 句子（带句号等）或超长文本是叙述不是短因，塞进鱼骨会成噪音
        if (/[。！？；]/.test(v) || v.length > 18) return null
        return v
      }
      if (typeof c === 'string') {
        const t = read(c)
        if (t) causes.push({ title: t, desc: '' })
        continue
      }
      if (c && typeof c === 'object') {
        const co = c as Record<string, unknown>
        const title = read(String(co.title ?? co.name ?? ''))
        if (title) causes.push({ title, desc: co.desc == null ? '' : String(co.desc) })
      }
    }
    groups.push({
      name,
      desc: o.desc == null ? '' : String(o.desc),
      color: o.color == null ? PALETTE[i % PALETTE.length] : String(o.color),
      causes
    })
  })
  if (!groups.length) return ''
  const W = 980
  const H = 430
  const cy = 215
  const xs = groups.map((_, i) => 110 + i * ((780 - 110) / Math.max(groups.length - 1, 1)))
  let s = openSvg(W, H, spec.title || '鱼骨图', 720)
  s += `<line x1="24" y1="${cy}" x2="858" y2="${cy}" stroke="#B9C0CB" stroke-width="2"/>`
  s += `<polygon points="858,${cy - 7} 880,${cy} 858,${cy + 7}" fill="#8B95A3"/>`
  const head = spec.title ? '根因' : '问题'
  s += `<rect x="886" y="${cy - 20}" width="82" height="40" rx="6" fill="#2F4B7C"/>`
  s += `<text x="927" y="${cy + 5}" text-anchor="middle" font-size="14" fill="#fff" font-weight="600">${head}</text>`
  groups.forEach((g, i) => {
    const x = xs[i]
    const up = i % 2 === 0
    const tipY = up ? 92 : H - 92
    const dir = up ? -1 : 1
    s += `<line x1="${x}" y1="${cy}" x2="${x}" y2="${tipY}" stroke="${g.color}" stroke-width="3"/>`
    s += `<text x="${x}" y="${up ? tipY - 12 : tipY + 26}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${g.color}">${escapeHtml(
      g.name
    )}</text>`
    const rightSide = x < 620
    g.causes.slice(0, 4).forEach((c, k) => {
      const yy = up ? tipY + 26 + k * 24 : tipY - 26 - k * 24
      const tx = rightSide ? x + 12 : x - 12
      const anchor = rightSide ? 'start' : 'end'
      s += `<line x1="${x}" y1="${yy}" x2="${rightSide ? x + 8 : x - 8}" y2="${yy}" stroke="${g.color}" stroke-width="1.4"/>`
      const label = c.title.length > 16 ? c.title.slice(0, 15) + '…' : c.title
      s += `<text x="${tx}" y="${yy + 4}" text-anchor="${anchor}" font-size="12" fill="#3F4A5A">${escapeHtml(label)}</text>`
    })
    void dir
  })
  s += '</svg>'
  return `<div class="viz-body">${s}</div>`
}

/* ---------------- 思维导图 ---------------- */

function renderMindmap(spec: VizSpec): string {
  const root = String(
    (spec.data && typeof spec.data === 'object' && (spec.data as Record<string, unknown>).title) ||
      spec.title ||
      '中心主题'
  )
  const branches = Array.isArray(spec.items)
    ? spec.items
    : spec.data && typeof spec.data === 'object' && Array.isArray((spec.data as Record<string, unknown>).branches)
      ? ((spec.data as Record<string, unknown>).branches as unknown[])
      : []
  const clean = branches
    .map((b) => {
      if (!b || typeof b !== 'object') return null
      const o = b as Record<string, unknown>
      const name = String(o.name ?? o.title ?? '').trim()
      if (!name) return null
      const kids = Array.isArray(o.children)
        ? o.children.map((k) => (typeof k === 'string' ? k : String((k as Record<string, unknown>)?.name ?? ''))).filter(Boolean)
        : []
      return { name, kids }
    })
    .filter((x): x is { name: string; kids: string[] } => !!x)
  if (!clean.length) return ''
  const W = 900
  const rowH = 34
  const H = Math.max(180, clean.length * rowH + 80)
  const x0 = 120
  const x1 = 300
  const x2 = 470
  let s = openSvg(W, H, `思维导图：${root}`, 700)
  const cy = H / 2
  s += `<rect x="10" y="${cy - 22}" width="110" height="44" rx="8" fill="#2F4B7C"/>`
  s += `<text x="65" y="${cy + 5}" text-anchor="middle" font-size="13.5" fill="#fff" font-weight="600">${escapeHtml(
    root.length > 7 ? root.slice(0, 6) + '…' : root
  )}</text>`
  clean.forEach((b, i) => {
    const y = 40 + i * rowH + rowH / 2
    const color = PALETTE[i % PALETTE.length]
    s += `<path d="M ${x0} ${cy} C ${(x0 + x1) / 2} ${cy}, ${(x0 + x1) / 2} ${y}, ${x1} ${y}" fill="none" stroke="${color}" stroke-width="1.8"/>`
    s += `<rect x="${x1}" y="${y - 13}" width="160" height="26" rx="6" fill="${color}" opacity="0.12"/>`
    s += `<text x="${x1 + 10}" y="${y + 4}" font-size="12.5" fill="${color}" font-weight="600">${escapeHtml(
      b.name.length > 11 ? b.name.slice(0, 10) + '…' : b.name
    )}</text>`
    b.kids.slice(0, 5).forEach((k, ki) => {
      const ky = y + (ki - (Math.min(b.kids.length, 5) - 1) / 2) * 15
      s += `<text x="${x2}" y="${ky + 4}" font-size="11" fill="${TXT}">${escapeHtml(
        k.length > 16 ? k.slice(0, 15) + '…' : k
      )}</text>`    })
  })
  s += '</svg>'
  return `<div class="viz-body">${s}</div>`
}

/* ---------------- 关系网络 ---------------- */

function renderNetwork(spec: VizSpec): string {
  const nodesRaw: unknown[] = Array.isArray(spec.data) ? spec.data : []
  const edgesRaw: unknown[] = Array.isArray(spec.links) ? spec.links : []
  const nodes = nodesRaw
    .map((n) => {
      if (!n || typeof n !== 'object') return null
      const o = n as Record<string, unknown>
      const id = String(o.id ?? o.name ?? '').trim()
      return id ? { id, label: String(o.label ?? o.name ?? id), group: o.group == null ? '' : String(o.group) } : null
    })
    .filter((x): x is { id: string; label: string; group: string } => !!x)
  const edges = edgesRaw
    .map((e) => {
      if (!e || typeof e !== 'object') return null
      const o = e as Record<string, unknown>
      const from = String(o.from ?? '').trim()
      const to = String(o.to ?? '').trim()
      return from && to ? { from, to } : null
    })
    .filter((x): x is { from: string; to: string } => !!x)
  if (nodes.length < 2) return ''
  const W = 760
  const H = 320
  const cx = W / 2
  const cy = H / 2
  const R = Math.min(W, H) / 2 - 46
  const pos = new Map<string, { x: number; y: number }>()
  // 有分组就按组分列，没有就围成一圈——都是确定性布局，不做力导向猜算
  const groups = [...new Set(nodes.map((n) => n.group))].filter(Boolean)
  nodes.forEach((n, i) => {
    if (groups.length) {
      const gi = groups.indexOf(n.group)
      const inGroup = nodes.filter((m) => m.group === n.group)
      const idx = inGroup.findIndex((m) => m.id === n.id)
      pos.set(n.id, {
        x: 110 + gi * ((W - 220) / Math.max(groups.length - 1, 1)),
        y: 60 + idx * ((H - 120) / Math.max(inGroup.length - 1, 1))
      })
    } else {
      const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2
      pos.set(n.id, { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) })
    }
  })
  let s = openSvg(W, H, spec.title || '关系网络', 560)
  for (const e of edges) {
    const a = pos.get(e.from)
    const b = pos.get(e.to)
    if (!a || !b) continue
    const ex1 = a.x.toFixed(1)
    const ey1 = a.y.toFixed(1)
    const ex2 = b.x.toFixed(1)
    const ey2 = b.y.toFixed(1)
    s += `<line x1="${ex1}" y1="${ey1}" x2="${ex2}" y2="${ey2}" stroke="#C2CAD6" stroke-width="1.4"/>`
  }
  nodes.forEach((n, i) => {
    const p = pos.get(n.id)!
    const color = n.group ? PALETTE[groups.indexOf(n.group) % PALETTE.length] : PALETTE[i % PALETTE.length]
    s += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="9" fill="${color}"/>`
    s += `<text x="${p.x.toFixed(1)}" y="${(p.y + 22).toFixed(1)}" text-anchor="middle" font-size="11" fill="${TXT}">${escapeHtml(
      n.label.length > 9 ? n.label.slice(0, 8) + '…' : n.label
    )}</text>`
  })
  s += '</svg>'
  return `<div class="viz-body">${s}</div>`
}

/* ---------------- 桑基图（两层） ---------------- */

function renderSankey(spec: VizSpec): string {
  const linksRaw = Array.isArray(spec.data) ? spec.data : []
  const links = linksRaw
    .map((l) => {
      if (!l || typeof l !== 'object') return null
      const o = l as Record<string, unknown>
      const from = String(o.from ?? '').trim()
      const to = String(o.to ?? '').trim()
      const value = numOf(o.value)
      return from && to && value != null && value > 0 ? { from, to, value } : null
    })
    .filter((x): x is { from: string; to: string; value: number } => !!x)
  if (links.length < 2) return ''
  const left = [...new Set(links.map((l) => l.from))]
  const right = [...new Set(links.map((l) => l.to))]
  const sum = (arr: string[], side: 'from' | 'to') =>
    links.filter((l) => arr.includes(l[side])).reduce((a, b) => a + b.value, 0)
  const W = 720
  const H = 300
  const xL = 130
  const xR = W - 130
  const top = 20
  const hMax = H - top * 2
  const scaleL = sum(left, 'from') || 1
  const scaleR = sum(right, 'to') || 1
  let s = openSvg(W, H, spec.title || '流向图', 560)
  let acc = 0
  for (const l of left) {
    const h = (links.filter((k) => k.from === l).reduce((a, b) => a + b.value, 0) / scaleL) * hMax
    s += `<rect x="${xL - 14}" y="${(top + acc).toFixed(1)}" width="14" height="${Math.max(h, 1).toFixed(
      1
    )}" fill="#2F4B7C"/>`
    s += `<text x="${xL - 22}" y="${(top + acc + h / 2 + 4).toFixed(1)}" text-anchor="end" font-size="11.5" fill="${TXT}">${escapeHtml(
      l.length > 8 ? l.slice(0, 7) + '…' : l
    )}</text>`
    acc += h
  }
  acc = 0
  for (const r of right) {
    const h = (links.filter((k) => k.to === r).reduce((a, b) => a + b.value, 0) / scaleR) * hMax
    s += `<rect x="${xR}" y="${(top + acc).toFixed(1)}" width="14" height="${Math.max(h, 1).toFixed(1)}" fill="#8A94A6"/>`
    s += `<text x="${xR + 24}" y="${(top + acc + h / 2 + 4).toFixed(1)}" font-size="11.5" fill="${TXT}">${escapeHtml(
      r.length > 10 ? r.slice(0, 9) + '…' : r
    )}</text>`
    acc += h
  }
  for (const l of links) {
    const hL = (l.value / scaleL) * hMax
    const hR = (l.value / scaleR) * hMax
    const yL = top + leftY(l.from)
    const yR = top + rightY(l.to)
    const c = PALETTE[(left.indexOf(l.from) + right.indexOf(l.to)) % PALETTE.length]
    s += `<path d="M ${xL} ${yL.toFixed(1)} C ${(xL + xR) / 2} ${yL.toFixed(1)}, ${(xL + xR) / 2} ${yR.toFixed(
      1
    )}, ${xR} ${yR.toFixed(1)} L ${xR} ${(yR + hR).toFixed(1)} C ${(xL + xR) / 2} ${(yR + hR).toFixed(
      1
    )}, ${(xL + xR) / 2} ${(yL + hL).toFixed(1)}, ${xL} ${(yL + hL).toFixed(1)} Z" fill="${c}" opacity="0.28"/>`
  }
  s += '</svg>'
  return `<div class="viz-body">${s}</div>`

  function leftY(name: string): number {
    let acc = 0
    for (const l of left) {
      const h = (links.filter((k) => k.from === l).reduce((a, b) => a + b.value, 0) / scaleL) * hMax
      if (l === name) return acc
      acc += h
    }
    return 0
  }
  function rightY(name: string): number {
    let acc = 0
    for (const r of right) {
      const h = (links.filter((k) => k.to === r).reduce((a, b) => a + b.value, 0) / scaleR) * hMax
      if (r === name) return acc
      acc += h
    }
    return 0
  }
}

/* ---------------- 韦恩图（两集合，面积精确） ---------------- */

function renderVenn(spec: VizSpec): string {
  const sets = Array.isArray(spec.data) ? spec.data : []
  const clean = sets
    .map((s) => {
      if (!s || typeof s !== 'object') return null
      const o = s as Record<string, unknown>
      const label = String(o.label ?? o.name ?? '').trim()
      const value = numOf(o.value)
      const inter = numOf(o.intersection)
      return label && value != null ? { label, value, inter: inter == null ? 0 : inter } : null
    })
    .filter((x): x is { label: string; value: number; inter: number } => !!x)
  if (clean.length < 2) return ''
  const [a, b] = clean
  if (a.value <= 0 || b.value <= 0) return ''
  const R = 74
  const r = Math.min(R, Math.max(20, R * Math.sqrt(b.value / a.value)))
  const K = 2000
  const target = Math.min(a.inter, Math.min(a.value, b.value))
  const area = (d: number): number => {
    if (d >= R + r) return 0
    if (d <= Math.abs(R - r)) return Math.PI * Math.min(R, r) ** 2
    const d2 = d * d
    const part =
      r * r * Math.acos((d2 + r * r - R * R) / (2 * d * r)) +
      R * R * Math.acos((d2 + R * R - r * r) / (2 * d * R)) -
      0.5 * Math.sqrt(Math.max((-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R), 0))
    return part
  }
  const scaleArea = (Math.PI * R * R) / a.value
  const wantArea = target * scaleArea
  let lo = Math.abs(R - r) + 0.5
  let hi = R + r - 0.5
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (area(mid) > wantArea) lo = mid
    else hi = mid
  }
  const d = (lo + hi) / 2
  const W = 420
  const H = 260
  const cx = W / 2
  const cy = H / 2 + 6
  let s = openSvg(W, H, spec.title || '集合关系', 380)
  s += `<circle cx="${cx - d / 2}" cy="${cy}" r="${R}" fill="#2F4B7C" opacity="0.30"/>`
  s += `<circle cx="${cx + d / 2}" cy="${cy}" r="${r.toFixed(1)}" fill="#1F6E63" opacity="0.30"/>`
  s += `<text x="${cx - d / 2 - R * 0.4}" y="${cy - R * 0.5}" font-size="13" fill="#2F4B7C" font-weight="600">${escapeHtml(
    a.label
  )} ${fmt(a.value)}</text>`
  s += `<text x="${cx + d / 2 + r * 0.4}" y="${cy + r * 0.6}" font-size="13" fill="#1F6E63" font-weight="600">${escapeHtml(
    b.label
  )} ${fmt(b.value)}</text>`
  if (target > 0) {
    s += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="13" fill="#17191D" font-weight="700">${fmt(
      target
    )} 共有</text>`
  }
  s += '</svg>'
  void K
  return `<div class="viz-body"><div class="viz-venn">${s}</div></div>`
}

/* ---------------- 流程 / 指标卡 / 表格（HTML 更稳） ---------------- */

function renderFlow(spec: VizSpec): string {
  const items = (Array.isArray(spec.items) ? spec.items : Array.isArray(spec.data) ? spec.data : [])
    .map((it) => {
      if (typeof it === 'string') return { title: it, desc: '' }
      if (it && typeof it === 'object') {
        const o = it as Record<string, unknown>
        return { title: String(o.title ?? o.name ?? '').trim(), desc: o.desc == null ? '' : String(o.desc) }
      }
      return null
    })
    .filter((x): x is { title: string; desc: string } => !!x && !!x.title)
  if (items.length < 2) return ''
  const steps = items
    .map(
      (it) => `<li class="viz-flow-step"><div><p class="viz-flow-t">${escapeHtml(it.title)}</p>${
        it.desc ? `<p class="viz-flow-d">${escapeHtml(it.desc)}</p>` : ''
      }</div></li>`
    )
    .join('')
  return `<div class="viz-body"><ol class="viz-flow">${steps}</ol></div>`
}

function renderMetrics(spec: VizSpec): string {
  const items = (Array.isArray(spec.items) ? spec.items : Array.isArray(spec.data) ? spec.data : [])
    .map((it) => {
      if (!it || typeof it !== 'object') return null
      const o = it as Record<string, unknown>
      const value = numOf(o.value)
      const label = String(o.label ?? o.name ?? '').trim()
      return value != null && label ? { label, value, note: o.note == null ? '' : String(o.note) } : null
    })
    .filter((x): x is { label: string; value: number; note: string } => !!x)
  if (!items.length) return ''
  const cards = items
    .slice(0, 6)
    .map(
      (it) => `<div class="viz-metric"><b>${fmt(it.value)}</b><span>${escapeHtml(it.label)}</span>${
        it.note ? `<em>${escapeHtml(it.note)}</em>` : ''
      }</div>`
    )
    .join('')
  return `<div class="viz-body"><div class="viz-metrics">${cards}</div></div>`
}

function renderTable(spec: VizSpec): string {
  const columns = (Array.isArray(spec.columns) ? spec.columns : []).map((c) => String(c))
  const rows = (Array.isArray(spec.rows)
    ? spec.rows
    : Array.isArray(spec.data)
      ? spec.data
      : []
  ) as unknown[][]
  if (!rows.length) return ''
  const head = columns.length
    ? columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')
    : rows[0].map((c) => `<th>${escapeHtml(c)}</th>`).join('')
  const bodyStart = columns.length ? 0 : 1
  const body = rows
    .slice(bodyStart, bodyStart + 30)
    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
    .join('')
  const more = rows.length - bodyStart - Math.min(rows.length - bodyStart, 30)
  return `<div class="viz-body"><div class="viz-table-wrap"><table class="viz-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>${
    more > 0 ? `<p class="viz-note">还有 ${more} 行未列出。</p>` : ''
  }</div></div>`
}

/* ---------------- 架构图（分层 + 可选连线） ---------------- */

interface ArchNode {
  id: string
  name: string
  desc?: string
}
interface ArchLayer {
  name: string
  items: ArchNode[]
}

function renderArch(spec: VizSpec): string {
  const rawLayers: unknown[] = Array.isArray(spec.layers)
    ? spec.layers
    : Array.isArray(spec.data)
      ? spec.data
      : []
  const layers: ArchLayer[] = []
  rawLayers.forEach((raw, li) => {
    if (!raw || typeof raw !== 'object') return
    const o = raw as Record<string, unknown>
    const name = String(o.name ?? o.title ?? `第 ${li + 1} 层`).trim()
    const itemsRaw: unknown[] = Array.isArray(o.items) ? o.items : Array.isArray(o.nodes) ? o.nodes : []
    const items: ArchNode[] = []
    itemsRaw.forEach((it, ii) => {
      if (typeof it === 'string') {
        if (it.trim()) items.push({ id: `${li}-${ii}`, name: it.trim(), desc: '' })
        return
      }
      if (it && typeof it === 'object') {
        const io = it as Record<string, unknown>
        const nm = String(io.name ?? io.label ?? '').trim()
        if (nm) items.push({ id: String(io.id ?? nm), name: nm, desc: io.desc == null ? '' : String(io.desc) })
      }
    })
    if (items.length) layers.push({ name, items })
  })
  if (!layers.length) return ''
  const linksRaw: unknown[] = Array.isArray(spec.links) ? spec.links : []
  const links = linksRaw
    .map((l) => {
      if (!l || typeof l !== 'object') return null
      const lo = l as Record<string, unknown>
      const from = String(lo.from ?? '').trim()
      const to = String(lo.to ?? '').trim()
      return from && to ? { from, to } : null
    })
    .filter((x): x is { from: string; to: string } => !!x)

  const W = 760
  const labelW = 96
  const padR = 24
  const innerW = W - labelW - padR
  const boxW = 104
  const boxH = 40
  const gapX = 14
  const maxPerRow = Math.max(1, Math.floor((innerW + gapX) / (boxW + gapX)))
  const rowH = boxH + 10
  const bandPadT = 26
  const bandPadB = 14
  const pos = new Map<string, { x: number; y: number }>()
  let y = 18
  const bands: string[] = []
  layers.forEach((layer, li) => {
    const rows = Math.ceil(layer.items.length / maxPerRow)
    const h = bandPadT + rows * rowH - 10 + bandPadB
    const tint = li % 2 === 0 ? '#F7F9FC' : '#FCFDFE'
    bands.push(
      `<rect x="4" y="${y.toFixed(1)}" width="${W - 8}" height="${h.toFixed(1)}" rx="8" fill="${tint}" stroke="#E4E7ED"/>`
    )
    bands.push(
      `<text x="16" y="${(y + 17).toFixed(1)}" font-size="12" font-weight="700" fill="#5C6470">${escapeHtml(
        layer.name
      )}</text>`
    )
    layer.items.forEach((node, ni) => {
      const r = Math.floor(ni / maxPerRow)
      const inRow = Math.min(maxPerRow, layer.items.length - r * maxPerRow)
      const idx = ni % maxPerRow
      const startX = labelW + 14
      const bx = startX + idx * (boxW + gapX)
      const by = y + bandPadT + r * rowH
      pos.set(node.id, { x: bx + boxW / 2, y: by + boxH / 2 })
      bands.push(
        `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${boxW}" height="${boxH}" rx="6" fill="#fff" stroke="#C6CFDC"/>`
      )
      bands.push(
        `<text x="${(bx + boxW / 2).toFixed(1)}" y="${(by + boxH / 2 + 4).toFixed(
          1
        )}" text-anchor="middle" font-size="12.5" fill="#1F2937">${escapeHtml(
          node.name.length > 8 ? node.name.slice(0, 7) + '…' : node.name
        )}</text>`
      )
      if (node.desc) {
        bands.push(
          `<text x="${(bx + boxW / 2).toFixed(1)}" y="${(by + boxH + 14).toFixed(
            1
          )}" text-anchor="middle" font-size="10" fill="#8A94A6">${escapeHtml(
            node.desc.length > 14 ? node.desc.slice(0, 13) + '…' : node.desc
          )}</text>`
        )
      }
    })
    // 层与层之间的向下箭头（没有自定义连线时的默认读法）
    if (li < layers.length - 1 && !links.length) {
      const ay = y + h + 2
      bands.push(
        `<line x1="${W / 2}" y1="${ay.toFixed(1)}" x2="${W / 2}" y2="${(ay + 12).toFixed(
          1
        )}" stroke="#B9C0CB" stroke-width="1.6"/>`
      )
      bands.push(
        `<polygon points="${W / 2 - 5},${(ay + 12).toFixed(1)} ${W / 2 + 5},${(ay + 12).toFixed(
          1
        )} ${W / 2},${(ay + 19).toFixed(1)}" fill="#8B95A3"/>`
      )
    }
    y += h + (links.length ? 12 : 22)
  })
  const H = Math.ceil(y + 8)
  let edgeSvg = ''
  for (const l of links) {
    const a = pos.get(l.from)
    const b = pos.get(l.to)
    if (!a || !b) continue
    const y1 = a.y + 20
    const y2 = b.y - 20
    edgeSvg += `<path d="M ${a.x.toFixed(1)} ${y1.toFixed(1)} C ${a.x.toFixed(1)} ${(
      (y1 + y2) / 2
    ).toFixed(1)}, ${b.x.toFixed(1)} ${((y1 + y2) / 2).toFixed(1)}, ${b.x.toFixed(1)} ${y2.toFixed(
      1
    )}" fill="none" stroke="#7C8798" stroke-width="1.8"/>`
  }
  return `<div class="viz-body">${openSvg(W, H, spec.title || '架构图', 600)}${edgeSvg}${bands.join('')}</svg></div>`
}

/* ---------------- 四象限（重要-紧急这类二维定位） ---------------- */

function renderQuadrant(spec: VizSpec): string {
  const arr: unknown[] = Array.isArray(spec.data) ? spec.data : []
  const pts = arr
    .map((raw) => {
      if (!raw || typeof raw !== 'object') return null
      const o = raw as Record<string, unknown>
      const name = String(o.name ?? o.label ?? '').trim()
      const x = numOf(o.x)
      const y = numOf(o.y)
      return name && x != null && y != null ? { name, x, y, value: numOf(o.value) } : null
    })
    .filter((p): p is { name: string; x: number; y: number; value: number | null } => !!p)
  if (!pts.length) return ''
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  let minY = Math.min(...ys)
  let maxY = Math.max(...ys)
  if (minX === maxX) {
    minX -= 1
    maxX += 1
  }
  if (minY === maxY) {
    minY -= 1
    maxY += 1
  }
  // 取值跨零时把中线放在 0，否则放数据中点：默认「中间位置」就是分界线
  const midX = minX < 0 && maxX > 0 ? 0 : (minX + maxX) / 2
  const midY = minY < 0 && maxY > 0 ? 0 : (minY + maxY) / 2
  const W = 700
  const H = 440
  const padL = 56
  const padR = 24
  const padT = 40
  const padB = 52
  const xAt = (v: number) => padL + ((v - minX) / (maxX - minX)) * (W - padL - padR)
  const yAt = (v: number) => padT + (1 - (v - minY) / (maxY - minY)) * (H - padT - padB)
  const q = [spec.quadrants, (spec.data as { quadrants?: unknown })?.quadrants].find(Array.isArray) as
    | string[]
    | undefined
  const names = q && q.length >= 4 ? q.map((s) => String(s)) : []
  const tints = ['#F3F6FB', '#FBF6F2', '#F2F8F4', '#F7F4FA']
  const corners: Array<[number, number, string]> = [
    [padL, padT, 'tl'],
    [W - padR, padT, 'tr'],
    [padL, H - padB, 'bl'],
    [W - padR, H - padB, 'br']
  ]
  let s = openSvg(W, H, spec.title || '四象限', 560)
  const mx = xAt(midX)
  const my = yAt(midY)
  const rects: Array<[number, number, number, number]> = [
    [padL, padT, mx - padL, my - padT],
    [mx, padT, W - padR - mx, my - padT],
    [padL, my, mx - padL, H - padB - my],
    [mx, my, W - padR - mx, H - padB - my]
  ]
  rects.forEach(([rx, ry, rw, rh], i) => {
    s += `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${Math.max(rw, 0).toFixed(1)}" height="${Math.max(
      rh,
      0
    ).toFixed(1)}" fill="${tints[i]}"/>`
  })
  s += `<line x1="${padL}" y1="${my.toFixed(1)}" x2="${W - padR}" y2="${my.toFixed(1)}" stroke="#C6CFDC" stroke-width="1.4"/>`
  s += `<line x1="${mx.toFixed(1)}" y1="${padT}" x2="${mx.toFixed(1)}" y2="${H - padB}" stroke="#C6CFDC" stroke-width="1.4"/>`
  const xTitle = String((spec as Record<string, unknown>).xTitle ?? '').trim()
  const yTitle = String((spec as Record<string, unknown>).yTitle ?? '').trim()
  if (xTitle) {
    s += `<text x="${(padL + W - padR) / 2}" y="${H - 12}" text-anchor="middle" font-size="12" fill="#5C6470">${escapeHtml(
      xTitle
    )}</text>`
  }
  if (yTitle) {
    s += `<text x="16" y="${(padT + H - padB) / 2}" font-size="12" fill="#5C6470" transform="rotate(-90 16 ${(
      padT +
      H -
      padB
    ) / 2})" text-anchor="middle">${escapeHtml(yTitle)}</text>`
  }
  corners.forEach(([cx, cy, posKey], i) => {
    if (!names[i]) return
    const anchor = posKey === 'tl' || posKey === 'bl' ? 'start' : 'end'
    s += `<text x="${cx}" y="${posKey === 'tl' || posKey === 'tr' ? cy + 18 : cy - 10}" text-anchor="${anchor}" font-size="12" font-weight="600" fill="#8A94A6">${escapeHtml(
      names[i]
    )}</text>`
  })
  const maxVal = Math.max(...pts.map((p) => p.value ?? 0), 0)
  for (const p of pts) {
    const px = xAt(p.x)
    const py = yAt(p.y)
    const r = p.value != null && maxVal > 0 ? 6 + 8 * Math.sqrt(p.value / maxVal) : 6
    s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r.toFixed(1)}" fill="${PALETTE[0]}" opacity="0.85"/>`
    // 贴边的点把标签改成端对齐，避免名字被象限边界切掉
    const nearLeft = px < padL + 90
    const nearRight = px > W - padR - 90
    const anchor = nearLeft ? 'start' : nearRight ? 'end' : 'middle'
    const lx = nearLeft ? padL + 4 : nearRight ? W - padR - 4 : px
    s += `<text x="${lx.toFixed(1)}" y="${(py - r - 5).toFixed(1)}" text-anchor="${anchor}" font-size="11.5" fill="#374151" style="paint-order:stroke" stroke="#fff" stroke-width="3">${escapeHtml(
      p.name
    )}</text>`
  }
  s += '</svg>'
  return `<div class="viz-body">${s}</div>`
}

/* ---------------- 入口 ---------------- */

export function renderViz(spec: VizSpec): string {
  // 单张图画坏不能带走整份报告：失败就退回没有这张图
  try {
    return renderVizUnsafe(spec)
  } catch {
    return ''
  }
}

function renderVizUnsafe(spec: VizSpec): string {
  if (!spec || typeof spec !== 'object') return ''
  const type = String(spec.type || '').trim()
  const title = spec.title ? `<p class="viz-title">${escapeHtml(spec.title)}</p>` : ''
  const sub = spec.subtitle ? `<p class="viz-sub">${escapeHtml(spec.subtitle)}</p>` : ''
  let body = ''
  switch (type) {
    case 'bar':
      body = renderBar(spec)
      break
    case 'column':
      body = renderColumn(spec)
      break
    case 'donut':
      body = renderPie(spec, true)
      break
    case 'pie':
      body = renderPie(spec, false)
      break
    case 'line':
      body = renderLine(spec, false)
      break
    case 'area':
      body = renderLine(spec, true)
      break
    case 'treemap':
      body = renderTreemap(spec)
      break
    case 'fishbone':
      body = renderFishbone(spec)
      break
    case 'mindmap':
      body = renderMindmap(spec)
      break
    case 'network':
      body = renderNetwork(spec)
      break
    case 'sankey':
      body = renderSankey(spec)
      break
    case 'venn':
      body = renderVenn(spec)
      break
    case 'flow':
      body = renderFlow(spec)
      break
    case 'arch':
      body = renderArch(spec)
      break
    case 'quadrant':
      body = renderQuadrant(spec)
      break
    case 'metrics':
      body = renderMetrics(spec)
      break
    case 'table':
      body = renderTable(spec)
      break
    default:
      body = ''
  }
  if (!body) return ''
  const note = spec.note ? `<p class="viz-note">${escapeHtml(spec.note)}</p>` : ''
  return `<figure class="viz">${title}${sub}${body}${note}</figure>`
}
