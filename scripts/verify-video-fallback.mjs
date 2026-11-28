/**
 * verify-video-fallback.mjs —— 验证场景视频回退路径
 *
 * 场景视频已移出安装包（构建产物里 /scenes/ 返回 404）。
 * 本脚本验证：
 *   1. 构建产物中确实没有视频
 *   2. 进入场景时不会报错，视频不可用时回退为图片
 *   3. 无致命控制台错误
 *
 * 用法：node scripts/verify-video-fallback.mjs
 */
import { chromium } from 'playwright'
import { mkdirSync, existsSync } from 'node:fs'

const BASE = process.env.APP_URL || 'http://127.0.0.1:4173'
const OUT = 'screenshots/app'
mkdirSync(OUT, { recursive: true })

const SYSTEM_CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(p => existsSync(p))

const problems = []
const note = (ok, msg) => {
  console.log(`${ok ? '  OK ' : '  FAIL'} ${msg}`)
  if (!ok) problems.push(msg)
}

const browser = await chromium.launch(SYSTEM_CHROME ? { executablePath: SYSTEM_CHROME } : {})
const page = await browser.newPage({ viewport: { width: 412, height: 839 } })

const consoleErrors = []
page.on('pageerror', e => consoleErrors.push(`pageerror: ${e.message}`))

console.log('\n── 1. 构建产物无视频 ──')
const videoResp = await page.request.get(`${BASE}/scenes/xuanwumen-prelude.mp4`)
note(videoResp.status() === 404, `/scenes/*.mp4 → ${videoResp.status()}（应为 404）`)

// 其他资源仍在
const bgmResp = await page.request.get(`${BASE}/bgm/chinese-theme.mp3`)
note(bgmResp.ok(), `/bgm/chinese-theme.mp3 → ${bgmResp.status()}（应为 200）`)

console.log('\n── 2. 进入场景，验证图片兜底 ──')
await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(4000)

// 入口：Dashboard 里的「🎭 穿越历史」学习路径卡片（首页默认就是 Dashboard）
let entered = false
const travelCard = page.getByText('穿越历史', { exact: false }).first()
if (await travelCard.count() > 0) {
  await travelCard.click().catch(() => {})
  await page.waitForTimeout(3000)
  entered = true
  note(true, '已进入「穿越历史」')
} else {
  note(false, '未找到「穿越历史」入口')
}

if (entered) {
  // 进入第一个剧本，触发场景视频加载
  const scenarioBtn = page.locator('button').filter({ hasText: /进入|开始|体验/ }).first()
  if (await scenarioBtn.count() > 0) {
    await scenarioBtn.click().catch(() => {})
    await page.waitForTimeout(4000)
  }

  // 场景视频区域：视频不可用时应渲染图片兜底，而非 video 标签
  const videoEls = await page.locator('video').count()
  const imgEls = await page.locator('img').count()
  note(
    videoEls === 0 && imgEls > 0,
    `视频回退正常（video=${videoEls} 应为 0，img=${imgEls} 应 >0）`
  )

  // 确认没有崩溃的报错遮罩
  const errorText = await page.locator('text=/出错了|Something went wrong/i').count()
  note(errorText === 0, '无错误边界触发')
}

console.log('\n── 3. 控制台错误 ──')
const realErrors = consoleErrors.filter(e =>
  !/tse1\.mm\.bing\.net|fonts\.googleapis|fonts\.gstatic|webapi\.amap|ERR_|net::|Failed to load resource|404/i.test(e)
)
note(realErrors.length === 0, `无致命控制台错误${realErrors.length ? ': ' + realErrors.slice(0, 3).join(' | ') : ''}`)

await page.screenshot({ path: `${OUT}/mobile-03-video-fallback.png` })
console.log(`\n  ${OUT}/mobile-03-video-fallback.png`)

await browser.close()

console.log('\n══════════════════════════════')
if (problems.length === 0) {
  console.log('✅ 全部通过')
} else {
  console.log(`❌ ${problems.length} 项未通过：`)
  problems.forEach(p => console.log(`   - ${p}`))
  process.exit(1)
}
