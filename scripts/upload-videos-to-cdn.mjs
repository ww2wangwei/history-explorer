/**
 * upload-videos-to-cdn.mjs —— 把场景视频上传到 CDN
 *
 * 场景视频已移出安装包（316MB），运行时按需下载。本脚本负责把
 * public/scenes/ 下的视频上传到 CDN 的 {CDN}/scenes/ 目录。
 *
 * 用法：
 *   node scripts/upload-videos-to-cdn.mjs --cdn https://cdn.example.com/history
 *   node scripts/upload-videos-to-cdn.mjs --cdn <url> --dry-run
 *
 * 需要环境变量（任选其一）：
 *   CDN_UPLOAD_TOKEN   通用 Bearer Token
 *   S3_* / R2_*        对象存储凭据（Cloudflare R2 / AWS S3 兼容）
 *
 * 仅上传清单里引用的视频；未被引用的孤儿文件会被跳过并提示。
 */
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const SCENES_DIR = path.join(root, 'public', 'scenes')
const MANIFEST = path.join(root, 'src', 'data', 'video-manifest.json')

// ── 参数 ──
const args = process.argv.slice(2)
const cdnArg = args.indexOf('--cdn')
const CDN = cdnArg >= 0 ? args[cdnArg + 1] : process.env.VITE_VIDEO_CDN
const DRY = args.includes('--dry-run')

if (!CDN) {
  console.error('❌ 未指定 CDN 地址。用法：node scripts/upload-videos-to-cdn.mjs --cdn <url>')
  process.exit(1)
}

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const files = Object.keys(manifest.videos)

const orphans = existsSync(SCENES_DIR)
  ? readdirSync(SCENES_DIR).filter(f => !files.includes(f))
  : []

console.log(`CDN:    ${CDN}`)
console.log(`待上传: ${files.length} 个视频，共 ${(manifest.totalBytes / 1048576).toFixed(1)} MB`)
if (orphans.length) {
  console.log(`⚠️  未被引用的孤儿文件（不上传）: ${orphans.join(', ')}`)
}
if (DRY) {
  console.log('\n[dry-run] 不实际上传。前 5 个文件预览：')
  files.slice(0, 5).forEach(f => {
    const size = statSync(path.join(SCENES_DIR, f)).size
    console.log(`  → ${CDN}/scenes/${f}  (${(size / 1048576).toFixed(1)} MB)`)
  })
  process.exit(0)
}

// ── 上传 ──
const token = process.env.CDN_UPLOAD_TOKEN
const endpoint = process.env.CDN_UPLOAD_ENDPOINT

if (!token && !endpoint) {
  console.error('❌ 缺少上传凭据。请设置 CDN_UPLOAD_TOKEN 或 CDN_UPLOAD_ENDPOINT')
  process.exit(1)
}

let uploaded = 0
let skipped = 0
let failed = 0

for (const [i, file] of files.entries()) {
  const local = path.join(SCENES_DIR, file)
  if (!existsSync(local)) {
    console.warn(`  [${i + 1}/${files.length}] ✗ 源文件缺失，跳过: ${file}`)
    skipped++
    continue
  }

  const target = `${CDN.replace(/\/+$/, '')}/scenes/${file}`
  try {
    const buf = readFileSync(local)
    const headers = { 'Content-Type': 'video/mp4' }
    if (token) headers['Authorization'] = `Bearer ${token}`

    const res = await fetch(target, { method: 'PUT', headers, body: buf })
    if (!res.ok) {
      console.warn(`  [${i + 1}/${files.length}] ✗ ${file} → HTTP ${res.status}`)
      failed++
      continue
    }
    uploaded++
    const mb = (buf.length / 1048576).toFixed(1)
    console.log(`  [${i + 1}/${files.length}] ✓ ${file} (${mb} MB)`)
  } catch (e) {
    console.warn(`  [${i + 1}/${files.length}] ✗ ${file} → ${e.message}`)
    failed++
  }
}

console.log(`\n完成：成功 ${uploaded}，跳过 ${skipped}，失败 ${failed}`)
if (failed > 0) process.exit(1)
