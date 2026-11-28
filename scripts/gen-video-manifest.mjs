/**
 * gen-video-manifest.mjs — 生成场景视频清单
 *
 * 用途：视频移出安装包后，应用需要知道「有哪些视频、分别多大」，
 * 才能在进入场景时按需下载并展示进度。
 *
 * 产物：src/data/video-manifest.json
 *   {
 *     "generatedAt": "...",
 *     "totalBytes": 332000000,
 *     "videos": {
 *       "xuanwumen-prelude": { "scenario": "xuanwumen", "bytes": 8255538 },
 *       ...
 *     }
 *   }
 *
 * 用法：node scripts/gen-video-manifest.mjs
 */
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const SCENARIOS = path.join(root, 'src', 'data', 'scenarios.json')
const SCENES_DIR = path.join(root, 'public', 'scenes')
const OUT = path.join(root, 'src', 'data', 'video-manifest.json')

const raw = JSON.parse(readFileSync(SCENARIOS, 'utf8'))
const scenarios = Array.isArray(raw) ? raw : raw.scenarios || []

const videos = {}
let totalBytes = 0
const referenced = new Set()

for (const sc of scenarios) {
  for (const scene of sc.scenes || []) {
    if (!scene.video) continue
    const file = path.join(SCENES_DIR, path.basename(scene.video))
    if (!existsSync(file)) {
      console.warn(`⚠️  缺失: ${scene.video}`)
      continue
    }
    const bytes = statSync(file).size
    totalBytes += bytes
    referenced.add(path.basename(scene.video))
    videos[path.basename(scene.video)] = {
      scenario: sc.id,
      bytes,
      scenes: (sc.scenes || []).filter(x => x.video === scene.video).map(x => x.id),
    }
  }
}

// 孤儿文件（未被任何场景引用）—— 移出安装包后这些文件等于纯浪费
const orphans = readdirSync(SCENES_DIR).filter(f => !referenced.has(f))

const manifest = {
  generatedAt: new Date().toISOString(),
  totalBytes,
  count: Object.keys(videos).length,
  videos,
}

writeFileSync(OUT, JSON.stringify(manifest, null, 1))

console.log(`✅ 写入 ${path.relative(root, OUT)}`)
console.log(`   视频 ${manifest.count} 个，共 ${(totalBytes / 1048576).toFixed(1)} MB`)
if (orphans.length) {
  console.log(`   ⚠️  未被引用的孤儿文件 ${orphans.length} 个（移出安装包后不再需要）:`)
  orphans.forEach(f => console.log(`      ${f}`))
}
