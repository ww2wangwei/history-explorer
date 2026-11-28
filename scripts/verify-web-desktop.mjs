/**
 * verify-web-desktop.mjs — 桌面端回归验证
 *
 * 移动端改造可能影响宽屏布局（Header 两行改单行、详情面板定位、EraRail 侧栏）。
 * 本脚本在 1440x900 视口下检查桌面行为未被破坏。
 *
 * 用法：node scripts/verify-web-desktop.mjs
 */
import { chromium } from 'playwright'
import { mkdirSync, existsSync } from 'node:fs'

const BASE = process.env.APP_URL || 'http://127.0.0.1:4173'
const OUT = 'screenshots/app'
mkdirSync(OUT, { recursive: true })

const SYSTEM_CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(p => existsSync(p))

const problems = []
const note = (ok, msg) => {
  console.log(`${ok ? '  OK ' : '  FAIL'} ${msg}`)
  if (!ok) problems.push(msg)
}

const browser = await chromium.launch(SYSTEM_CHROME ? { executablePath: SYSTEM_CHROME } : {})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

const consoleErrors = []
page.on('pageerror', e => consoleErrors.push(`pageerror: ${e.message}`))

console.log('\n── 加载页面 ──')
await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(4000)

// ══════════ 1. Header 单行布局 ══════════
console.log('\n── 1. 桌面 Header ──')
const header = page.locator('header').first()
const hBox = await header.boundingBox()
note(hBox.height < 60, `Header 单行高度 (${hBox.height.toFixed(0)}px, 应 <60)`)

// 标题在宽屏可见
const title = page.locator('header h1')
note(await title.isVisible(), '标题「历史探索者」可见')

// 窄屏导航行在宽屏隐藏
const nav = page.locator('nav').first()
note(!(await nav.isVisible().catch(() => false)), '窄屏导航行在宽屏隐藏')

// 视图切换按钮组在宽屏可见
const mapBtn = page.locator('header button', { hasText: '地图' }).first()
note(await mapBtn.isVisible(), 'Header 内「地图」按钮可见')

// ══════════ 2. 无横向溢出 ══════════
console.log('\n── 2. 布局 ──')
const docWidth = await page.evaluate(() => document.documentElement.scrollWidth)
note(docWidth <= 1441, `无横向溢出 (scrollWidth=${docWidth})`)

// ══════════ 3. 地图模式 + 时代栏侧栏 ══════════
console.log('\n── 3. 地图模式与时代栏 ──')
await mapBtn.click()
await page.waitForTimeout(3000)

const rail = page.locator('aside').first()
const railVisible = await rail.isVisible().catch(() => false)
note(railVisible, '时代栏侧栏在宽屏可见')
if (railVisible) {
  const rBox = await rail.boundingBox()
  note(Math.abs(rBox.width - 280) < 4, `时代栏宽度 ${rBox.width.toFixed(0)}px (应为 280)`)
}

// 宽屏不该有抽屉把手
const handle = page.locator('button[aria-label="打开时代栏"]')
note(!(await handle.isVisible().catch(() => false)), '窄屏抽屉把手在宽屏隐藏')

// 时间轴在宽屏可见
const svg = page.locator('footer svg').first()
note(await svg.isVisible().catch(() => false), '时间轴可见')

// ══════════ 4. 详情面板宽屏为侧栏 ══════════
console.log('\n── 4. 详情面板 ──')
const markers = page.locator('svg circle[data-role="event-hit"]')
if (await markers.count() > 0) {
  await markers.nth(0).click({ force: true })
  await page.waitForTimeout(1500)
  const detail = page.locator('aside').filter({ hasText: '事件详情' }).first()
  const dVisible = await detail.isVisible().catch(() => false)
  if (dVisible) {
    const dBox = await detail.boundingBox()
    note(Math.abs(dBox.width - 480) < 4, `详情面板宽屏宽度 ${dBox.width.toFixed(0)}px (应为 480)`)
    note(dBox.x > 700, `详情面板在右侧 (x=${dBox.x.toFixed(0)})`)
  } else {
    note(false, '详情面板未打开')
  }

  // 宽屏打开详情后，时代栏侧栏应隐藏
  const railAfter = page.locator('aside').first()
  const railHidden = !(await railAfter.isVisible().catch(() => false))
  note(railHidden, '宽屏详情打开时时代栏侧栏隐藏')
}

// ══════════ 截图 ══════════
await page.screenshot({ path: `${OUT}/desktop-01-map.png` })
console.log(`\n  ${OUT}/desktop-01-map.png`)

// ══════════ 控制台错误 ══════════
console.log('\n── 控制台错误 ──')
const realErrors = consoleErrors.filter(e =>
  !/tse1\.mm\.bing\.net|fonts\.googleapis|fonts\.gstatic|webapi\.amap|ERR_|net::|Failed to load resource/i.test(e)
)
note(realErrors.length === 0, `无致命控制台错误${realErrors.length ? ': ' + realErrors.slice(0, 3).join(' | ') : ''}`)

await browser.close()

console.log('\n══════════════════════════════')
if (problems.length === 0) {
  console.log('✅ 全部通过')
} else {
  console.log(`❌ ${problems.length} 项未通过：`)
  problems.forEach(p => console.log(`   - ${p}`))
  process.exit(1)
}
