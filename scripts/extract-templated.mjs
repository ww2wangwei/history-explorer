/**
 * extract-templated.mjs  (v2 — heading-based detection)
 *
 * 扫描 src/data/eras.json，识别所有"模板化"小节。
 *
 * 简化策略：用 heading 直接匹配模板约定，不再对 body 做模糊正则。
 * 苏美尔 (id = "sumerian") 整体跳过。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'src/data/eras.json')
const MANIFEST = path.join(__dirname, 'templated-manifest.json')
const SUMMARY = path.join(__dirname, 'templated-manifest.summary.txt')

const raw = fs.readFileSync(SRC, 'utf8')
const eras = JSON.parse(raw)

/** Format A heading → 章节含义 */
const FORMAT_A_HEADINGS = new Set([
  '**事件过程**',
  '**事件定位**',
  '**该事件的五大维度**',
  '**史学评价**',
  '**经典引述**',
])

/** Format B heading → 章节含义（事件定位、史学评价 等无 **；五大维度/历史背景 用 {title}） */
const FORMAT_B_FIXED_HEADINGS = new Set(['事件过程', '事件定位', '史学评价', '经典引述'])
const FORMAT_B_SUFFIX = [' 的历史背景', ' 的五大维度'] // 注意 leading space

function detectFormat(ev) {
  const headings = ev.sections.map(s => s.heading || '')
  const hasFormatA = headings.some(h => FORMAT_A_HEADINGS.has(h))
  if (hasFormatA) return 'A'
  const hasFormatB = headings.some(h =>
    FORMAT_B_FIXED_HEADINGS.has(h) ||
    FORMAT_B_SUFFIX.some(suf => h.endsWith(suf)),
  )
  if (hasFormatB) return 'B'
  return null
}

function isTemplatedHeading(sec, ev, fmt) {
  const h = sec.heading || ''
  if (fmt === 'A') return FORMAT_A_HEADINGS.has(h)
  if (fmt === 'B') {
    if (FORMAT_B_FIXED_HEADINGS.has(h)) return true
    if (FORMAT_B_SUFFIX.some(suf => h === `**${ev.title}**${suf}`)) return true
  }
  return false
}

const manifest = []

for (const era of eras) {
  if (!Array.isArray(era.quickEvents)) continue
  if (era.id === 'sumerian') continue // 跳过苏美尔

  for (const ev of era.quickEvents) {
    if (!Array.isArray(ev.sections)) continue
    const fmt = detectFormat(ev)
    if (!fmt) continue

    ev.sections.forEach((sec, idx) => {
      if (!isTemplatedHeading(sec, ev, fmt)) return

      const isQuote = sec.type === 'quote'

      manifest.push({
        id: `${era.id}/${ev.year}/${ev.title}/${idx}`,
        eraId: era.id,
        eraName: era.name,
        region: era.region,
        eventYear: ev.year,
        eventTitle: ev.title,
        eventDesc: ev.desc,
        longDesc: ev.longDesc || '',
        facts: ev.facts || [],
        format: fmt,
        sectionIndex: idx,
        sectionType: sec.type,
        currentHeading: sec.heading || '',
        currentBody: sec.body || '',
        currentText: sec.text || '',
        currentItems: sec.items || null,
      })
    })
  }
}

fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2), 'utf8')

// 摘要
const byEra = new Map()
const headingCounts = { A: {}, B: {} }
for (const m of manifest) {
  const key = `${m.eraId} (${m.eraName}, ${m.region})`
  if (!byEra.has(key)) byEra.set(key, { A: 0, B: 0, events: new Set() })
  byEra.get(key)[m.format]++
  byEra.get(key).events.add(`${m.eventYear}-${m.eventTitle}`)
  const h = m.currentHeading
  headingCounts[m.format][h] = (headingCounts[m.format][h] || 0) + 1
}

let txt = `模板化小节提取摘要 (v2 - heading-based)\n`
txt += `生成时间: ${new Date().toISOString()}\n`
txt += `总小节数: ${manifest.length}\n`
txt += `总事件数: ${new Set(manifest.map(m => `${m.eraId}/${m.eventYear}/${m.eventTitle}`)).size}\n\n`

txt += `Format A heading 分布:\n`
for (const [h, n] of Object.entries(headingCounts.A).sort()) txt += `  ${h}: ${n}\n`
txt += `\nFormat B heading 分布:\n`
for (const [h, n] of Object.entries(headingCounts.B).sort()) txt += `  ${h}: ${n}\n`

txt += `\n按 era 分布:\n`
const sortedEras = Array.from(byEra.keys()).sort()
for (const k of sortedEras) {
  const v = byEra.get(k)
  txt += `  ${k}: ${v.events.size} 事件, ${v.A + v.B} 小节 (A=${v.A}, B=${v.B})\n`
}

const faCount = manifest.filter(m => m.format === 'A').length
const fbCount = manifest.filter(m => m.format === 'B').length
txt += `\n总计: Format A = ${faCount} 小节 / ${new Set(manifest.filter(m => m.format === 'A').map(m => m.eventTitle)).size} 事件\n`
txt += `      Format B = ${fbCount} 小节 / ${new Set(manifest.filter(m => m.format === 'B').map(m => m.eventTitle)).size} 事件\n`

fs.writeFileSync(SUMMARY, txt, 'utf8')

console.log(`✅ 提取完成: ${manifest.length} 个小节`)
console.log(`Format A: ${faCount} 小节 / ${new Set(manifest.filter(m => m.format === 'A').map(m => `${m.eraId}-${m.eventTitle}`)).size} 事件`)
console.log(`Format B: ${fbCount} 小节 / ${new Set(manifest.filter(m => m.format === 'B').map(m => `${m.eraId}-${m.eventTitle}`)).size} 事件`)
console.log(`摘要: ${SUMMARY}`)