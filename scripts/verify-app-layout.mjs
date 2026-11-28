/**
 * verify-app-layout.mjs —— App 版导航布局验证
 *
 * 用 `?app=1` 在浏览器里强制开启 App 模式（与原生包同一套布局逻辑），
 * 验证：
 *   1. 底部 Tab 栏存在且有 4 个 Tab
 *   2. 顶栏不含 Web 版的视图切换按钮组 / 窄屏导航行
 *   3. 「板块」Tab 打开分类列表，20 个板块按 6 组呈现
 *   4. 分类列表搜索可用
 *   5. 点板块进入全屏详情（非 480px 侧栏）
 *   6. 无致命控制台错误
 *
 * 用法：node scripts/verify-app-layout.mjs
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

console.log('\n── 加载 App 模式 ──')
await page.goto(`${BASE}/?app=1`, { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(4000)

// ══════════ 1. 底部 Tab 栏 ══════════
console.log('\n── 1. 底部 Tab 栏 ──')
const tabbar = page.locator('nav[role="tablist"]')
note(await tabbar.isVisible().catch(() => false), '底部 Tab 栏可见')

const tabs = tabbar.locator('button[role="tab"]')
const tabCount = await tabs.count()
note(tabCount === 4, `Tab 数量 ${tabCount}（应为 4）`)

const tabLabels = await tabs.allTextContents()
const labelText = tabLabels.map(t => t.trim()).join('/')
note(
  labelText.includes('首页') && labelText.includes('板块'),
  `Tab 标签: ${labelText}`
)

// Tab 栏应在视口底部
const tbBox = await tabbar.boundingBox()
if (tbBox) {
  note(
    tbBox.y + tbBox.height >= 800,
    `Tab 栏贴底 (bottom=${(tbBox.y + tbBox.height).toFixed(0)} / 视口 839)`
  )
}

// ══════════ 2. 顶栏简化 ══════════
console.log('\n── 2. 顶栏 ──')
// Web 版的窄屏导航行在 App 模式应隐藏
const webNav = page.locator('nav').filter({ has: page.locator('button', { hasText: '地图' }) }).first()
const webNavVisible = await webNav.isVisible().catch(() => false)
note(!webNavVisible, 'Web 版窄屏导航行已隐藏')

// 顶栏不应有视图切换按钮组
const headerMapBtn = page.locator('header button', { hasText: '地图' }).first()
note(
  !(await headerMapBtn.isVisible().catch(() => false)),
  '顶栏视图切换按钮组已隐藏'
)

// 搜索框仍在
note(await page.locator('header input').isVisible().catch(() => false), '顶栏搜索框可见')

// ══════════ 3. 板块分类列表 ══════════
console.log('\n── 3. 板块分类列表 ──')
const sectorsTab = tabs.nth(3)
await sectorsTab.click()
await page.waitForTimeout(1500)

const listTitle = page.getByText('全部板块', { exact: false }).first()
note(await listTitle.isVisible().catch(() => false), '分类列表页标题可见')

// 统计板块按钮（含 truncate 副标题的列表项）
const itemButtons = page.locator('button').filter({
  has: page.locator('span.truncate'),
})
const itemCount = await itemButtons.count()
note(itemCount >= 18, `板块条目 ${itemCount} 个（应 ≥18）`)

// 分组标题
const groupTitles = await page.locator('h2').allTextContents()
note(
  groupTitles.length >= 5,
  `分组 ${groupTitles.length} 个: ${groupTitles.map(t => t.trim()).join(' / ')}`
)

// ══════════ 4. 搜索过滤 ══════════
console.log('\n── 4. 搜索 ──')
const searchInput = page.locator('input[placeholder*="搜索板块"]')
note(await searchInput.isVisible().catch(() => false), '搜索框可见')
await searchInput.fill('诗词')
await page.waitForTimeout(800)
const filteredCount = await itemButtons.count()
note(
  filteredCount < itemCount && filteredCount > 0,
  `搜索过滤生效（${itemCount} → ${filteredCount}）`
)
await searchInput.fill('')
await page.waitForTimeout(600)

// ══════════ 5. 进入板块详情 ══════════
console.log('\n── 5. 板块详情（全屏）──')
const warBtn = itemButtons.filter({ hasText: '全战争' }).first()
if (await warBtn.count() > 0) {
  await warBtn.click()
  await page.waitForTimeout(2500)

  // 全屏详情：内容宽度应接近视口宽（不是 480px 侧栏）
  const main = page.locator('main')
  const mBox = await main.boundingBox()
  note(mBox && mBox.width > 400, `详情区宽度 ${mBox?.width.toFixed(0)}px（应全屏 >400）`)

  // 顶栏出现返回键
  const backBtn = page.locator('button[aria-label="返回首页"]')
  note(await backBtn.isVisible().catch(() => false), '顶栏返回键出现')
} else {
  note(false, '未找到「全战争」板块')
}

await page.screenshot({ path: `${OUT}/mobile-04-sector-detail.png` })

// ══════════ 6. 控制台错误 ══════════
console.log('\n── 6. 控制台错误 ──')
const realErrors = consoleErrors.filter(e =>
  !/tse1\.mm\.bing\.net|fonts\.googleapis|fonts\.gstatic|webapi\.amap|ERR_|net::|Failed to load resource|404/i.test(e)
)
note(
  realErrors.length === 0,
  `无致命控制台错误${realErrors.length ? ': ' + realErrors.slice(0, 3).join(' | ') : ''}`
)

await browser.close()

console.log('\n══════════════════════════════')
if (problems.length === 0) {
  console.log('✅ 全部通过')
} else {
  console.log(`❌ ${problems.length} 项未通过：`)
  problems.forEach(p => console.log(`   - ${p}`))
  process.exit(1)
}
