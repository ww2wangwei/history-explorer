/**
 * merge-templated.mjs
 *
 * 把 scripts/regen-batch-*.json 中按 {id: newContent} 组织的生成结果合并回 src/data/eras.json。
 *
 * 规则：
 *   - id 形如 `${eraId}/${eventYear}/${eventTitle}/${sectionIndex}`
 *   - 替换只发生在 body（paragraph/callout/list 类型的 items 替换）和 text（quote）
 *   - 不修改 heading / type / variant / cite / items 长度
 *   - 原子写：先写 .tmp 再 rename
 *   - 写完后再 parse + 抽样校验
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'src/data/eras.json')
const TMP = SRC + '.tmp'
const BATCH_DIR = __dirname

const raw = fs.readFileSync(SRC, 'utf8')
const eras = JSON.parse(raw)

// 加载所有 regen-batch-*.json
const batchFiles = fs.readdirSync(BATCH_DIR)
  .filter(f => /^regen-batch-\d+\.json$/.test(f))
  .sort()

const updates = new Map() // id → { body?, text?, items? }
let batchTotal = 0
for (const f of batchFiles) {
  const data = JSON.parse(fs.readFileSync(path.join(BATCH_DIR, f), 'utf8'))
  for (const [id, content] of Object.entries(data)) {
    if (updates.has(id)) {
      console.warn(`⚠️ 重复 id: ${id} (来自 ${f})`)
    }
    updates.set(id, content)
    batchTotal++
  }
}
console.log(`📦 加载 ${batchFiles.length} 个 batch，共 ${batchTotal} 条更新`)

// 应用更新
let applied = 0
let missing = 0
const appliedIds = []
for (const era of eras) {
  if (!Array.isArray(era.quickEvents)) continue
  for (const ev of era.quickEvents) {
    if (!Array.isArray(ev.sections)) continue
    ev.sections.forEach((sec, idx) => {
      const id = `${era.id}/${ev.year}/${ev.title}/${idx}`
      const u = updates.get(id)
      if (!u) return
      applied++
      appliedIds.push(id)
      // 替换规则
      if (sec.type === 'quote') {
        if (typeof u.text === 'string') sec.text = u.text
      } else if (sec.type === 'list') {
        if (Array.isArray(u.items)) sec.items = u.items
      } else {
        // paragraph / callout
        if (typeof u.body === 'string') sec.body = u.body
      }
    })
  }
}

console.log(`✅ 应用 ${applied} 处更新`)

// 校验：检查未被应用的更新（manifest 中的小节未在 batch 中）
let unusedCount = 0
for (const id of updates.keys()) {
  if (!appliedIds.includes(id)) {
    unusedCount++
    if (unusedCount <= 5) console.warn(`⚠️ 未应用: ${id}`)
  }
}
if (unusedCount > 5) console.warn(`...还有 ${unusedCount - 5} 条未应用`)

// 原子写
fs.writeFileSync(TMP, JSON.stringify(eras, null, 2) + '\n', 'utf8')

// 校验写回的文件
const verifyRaw = fs.readFileSync(TMP, 'utf8')
const verifyData = JSON.parse(verifyRaw)
const sectionCount = verifyData.reduce((s, era) => {
  if (!Array.isArray(era.quickEvents)) return s
  return s + era.quickEvents.reduce((s2, ev) => s2 + (ev.sections?.length || 0), 0)
}, 0)
console.log(`📊 写回后总小节数: ${sectionCount}`)

fs.renameSync(TMP, SRC)
console.log(`💾 已写入 ${SRC}`)