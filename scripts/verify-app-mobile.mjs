/**
 * verify-app-mobile.mjs — 原生包移动端布局验证
 *
 * 用 Playwright 在手机视口下加载 app 构建产物（根路径部署，等价于 Capacitor WebView），
 * 检查：
 *   1. 关键资源可达（base='/' 是否正确）
 *   2. Header 不横向溢出
 *   3. 时间轴可见且可拖拽（Pointer Events 生效）
 *   4. 详情面板在窄屏为全屏覆盖
 *   5. 无控制台报错
 *
 * 用法：node scripts/verify-app-mobile.mjs
 */
import { chromium, devices } from 'playwright'
import { mkdirSync, existsSync } from 'node:fs'

const BASE = process.env.APP_URL || 'http://127.0.0.1:4173'
const OUT = 'screenshots/app'
mkdirSync(OUT, { recursive: true })

// 用系统已装的 Chrome，不额外下载 Playwright 自带的 Chromium（省磁盘）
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

const browser = await chromium.launch(
  SYSTEM_CHROME ? { executablePath: SYSTEM_CHROME } : {}
)

// ══════════ Pixel 7 尺寸 ══════════
const ctx = await browser.newContext({
  ...devices['Pixel 7'],
  // Capacitor 用 https://localhost 提供资源，这里用 http 模拟
  ignoreHTTPSErrors: true,
})
const page = await ctx.newPage()

const consoleErrors = []
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
page.on('pageerror', e => consoleErrors.push(`pageerror: ${e.message}`))

console.log('\n── 加载页面 ──')
await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 60000 })
// 等 Splash 动画播完
await page.waitForTimeout(4000)

const viewport = page.viewportSize()
console.log(`  视口: ${viewport.width}x${viewport.height}`)

// ══════════ 1. 资源可达性 ══════════
console.log('\n── 1. 关键资源可达 ──')
for (const path of ['/bgm/chinese-theme.mp3', '/globe/earth-color-2k.jpg', '/assets/public-check-none']) {
  if (path.includes('none')) continue
  const res = await page.request.get(`${BASE}${path}`)
  note(res.ok(), `${path} → ${res.status()}`)
}

// ══════════ 2. Header 不溢出 ══════════
console.log('\n── 2. Header 布局 ──')
const header = page.locator('header').first()
const hBox = await header.boundingBox()
note(hBox !== null, `Header 可见 (h=${hBox?.height?.toFixed(0)}px)`)

const docWidth = await page.evaluate(() => document.documentElement.scrollWidth)
note(docWidth <= viewport.width + 1, `页面无横向溢出 (scrollWidth=${docWidth} ≤ ${viewport.width})`)

// Header 内各元素是否超出视口右边界
const overflow = await page.evaluate((vw) => {
  const h = document.querySelector('header')
  if (!h) return ['no header']
  const bad = []
  for (const el of h.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    if (r.right > vw + 1) {
      bad.push(`${el.tagName}.${(el.className || '').toString().slice(0, 40)} right=${r.right.toFixed(0)}`)
    }
  }
  return bad
}, viewport.width)
note(overflow.length === 0, `Header 无元素越界${overflow.length ? ': ' + overflow.slice(0, 3).join(' | ') : ''}`)

// 窄屏导航行
const nav = page.locator('nav').first()
const navVisible = await nav.isVisible().catch(() => false)
note(navVisible, '窄屏导航行可见')

// ══════════ 3. 时间轴拖拽（Pointer Events）══════════
console.log('\n── 3. 时间轴 Pointer 拖拽 ──')
// 时间轴只在地图/图谱模式出现，先切到地图
const mapBtn = page.locator('nav button', { hasText: '地图' }).first()
if (await mapBtn.count() > 0) {
  await mapBtn.click()
  await page.waitForTimeout(2500)
}

const svg = page.locator('footer svg').first()
const svgVisible = await svg.isVisible().catch(() => false)
note(svgVisible, '时间轴 SVG 可见')

if (svgVisible) {
  const box = await svg.boundingBox()
  const yearEl = page.locator('text.font-serif').first()
  const before = await yearEl.textContent().catch(() => null)

  // 用鼠标事件拖动（Pointer Events 对鼠标同样生效）
  const startX = box.x + box.width * 0.3
  const y = box.y + box.height * 0.5
  await page.mouse.move(startX, y)
  await page.mouse.down()
  await page.mouse.move(startX - 120, y, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(600)

  const after = await yearEl.textContent().catch(() => null)
  note(before !== after, `鼠标拖拽改变了年份 (${before} → ${after})`)

  // 触摸拖拽 —— 真机路径：Chrome DevTools Protocol 派发真实 touch 事件
  const beforeTouch = await yearEl.textContent().catch(() => null)
  const client = await page.context().newCDPSession(page)
  const touchY = box.y + box.height * 0.5
  const touchStartX = box.x + box.width * 0.6
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: touchStartX, y: touchY }],
  })
  for (let i = 1; i <= 10; i++) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: touchStartX - i * 12, y: touchY }],
    })
    await page.waitForTimeout(20)
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(600)

  const afterTouch = await yearEl.textContent().catch(() => null)
  note(
    beforeTouch !== afterTouch,
    `触摸拖拽改变了年份 (${beforeTouch} → ${afterTouch})`
  )
}

// ══════════ 4. 详情面板窄屏全屏 ══════════
console.log('\n── 4. 详情面板 ──')
// 点一个事件标记打开详情
const markers = page.locator('svg circle[data-role="event-hit"]')
const markerCount = await markers.count()
if (markerCount > 0) {
  await markers.nth(0).click({ force: true })
  await page.waitForTimeout(1200)
  const aside = page.locator('aside').filter({ has: page.locator('text=事件') }).first()
  const asideVisible = await aside.isVisible().catch(() => false)
  if (asideVisible) {
    const aBox = await aside.boundingBox()
    note(aBox.width >= viewport.width - 2, `详情面板全屏 (width=${aBox.width.toFixed(0)} ≈ ${viewport.width})`)
  } else {
    note(false, '详情面板未打开')
  }
} else {
  note(false, '未找到事件标记点')
}

// ══════════ 5. 时代栏抽屉 ══════════
console.log('\n── 5. 时代栏抽屉 ──')
const railBtn = page.locator('button[aria-label="打开时代栏"]')
const railBtnVisible = await railBtn.isVisible().catch(() => false)
note(railBtnVisible, '窄屏「时代」抽屉把手可见')
if (railBtnVisible) {
  await railBtn.click()
  await page.waitForTimeout(600)
  const rail = page.locator('aside').first()
  const railBox = await rail.boundingBox()
  const inView = railBox && railBox.x + railBox.width <= viewport.width + 2
  note(inView, `抽屉打开在视口内 (right=${railBox ? (railBox.x + railBox.width).toFixed(0) : '?'})`)
}

// ══════════ 截图 ══════════
console.log('\n── 截图 ──')
await page.screenshot({ path: `${OUT}/mobile-01-main.png` })
console.log(`  ${OUT}/mobile-01-main.png`)

// ══════════ 控制台错误 ══════════
console.log('\n── 控制台错误 ──')
// 忽略网络类错误（离线环境取不到 Bing 图 / 字体）
const realErrors = consoleErrors.filter(e =>
  !/tse1\.mm\.bing\.net|fonts\.googleapis|fonts\.gstatic|webapi\.amap|ERR_|net::|Failed to load resource/i.test(e)
)
note(realErrors.length === 0, `无致命控制台错误${realErrors.length ? ': ' + realErrors.slice(0, 5).join(' | ') : ''}`)

await browser.close()

console.log('\n══════════════════════════════')
if (problems.length === 0) {
  console.log('✅ 全部通过')
} else {
  console.log(`❌ ${problems.length} 项未通过：`)
  problems.forEach(p => console.log(`   - ${p}`))
  process.exit(1)
}
