/**
 * native.ts — 原生平台桥接（Capacitor）
 *
 * Web 版与原生包共用同一份代码，这里做能力探测与优雅降级：
 *   - Web 端：Capacitor 插件的 web 实现是 no-op，调用方无需分支判断
 *   - 原生端：真正调用 Capacitor 插件
 *
 * 插件一律静态导入：Capacitor 官方为每个插件提供了 web 端 no-op 实现，
 * 打包进 web bundle 的开销可忽略，而动态 import 会让类型检查与
 * tree-shaking 失效。
 */
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { Keyboard } from '@capacitor/keyboard'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { SplashScreen } from '@capacitor/splash-screen'

/**
 * 是否运行在原生容器内（Android/iOS）
 *
 * 也可通过 URL 参数 `?app=1` 强制开启 —— 便于在浏览器里预览/验证
 * App 版布局（底部 Tab、分类列表页），无需真机。
 */
export function isNative(): boolean {
  if (Capacitor.isNativePlatform()) return true
  if (typeof window === 'undefined') return false
  try {
    return new URLSearchParams(window.location.search).get('app') === '1'
  } catch {
    return false
  }
}

/** 平台标识：'android' | 'ios' | 'web' */
export function platform(): string {
  return Capacitor.getPlatform()
}

/**
 * 同步状态栏样式与配色。
 * theme: 'dark' 表示深色内容（浅色背景），'light' 表示浅色内容（深色背景）
 * 传 null 表示只更新背景色、不改样式。
 *
 * 注意：Android 15+ (API 35) 起 edge-to-edge 是默认行为，
 * 状态栏背景色由 Capacitor 通过 WindowInsetsController 处理。
 */
export async function syncStatusBar(theme: 'dark' | 'light' | null): Promise<void> {
  if (!isNative()) return
  try {
    if (theme) {
      await StatusBar.setStyle({
        style: theme === 'dark' ? Style.Dark : Style.Light,
      })
    }
    await StatusBar.setBackgroundColor({ color: '#100e0b' })
  } catch (e) {
    console.warn('[native] syncStatusBar failed', e)
  }
}

/** 隐藏状态栏（沉浸式全屏） */
export async function hideStatusBar(): Promise<void> {
  if (!isNative()) return
  try {
    await StatusBar.hide()
  } catch (e) {
    console.warn('[native] hideStatusBar failed', e)
  }
}

/** 显示状态栏 */
export async function showStatusBar(): Promise<void> {
  if (!isNative()) return
  try {
    await StatusBar.show()
  } catch (e) {
    console.warn('[native] showStatusBar failed', e)
  }
}

/**
 * 软键盘：resize: 'body' 已由 capacitor.config.json 配置，
 * 这里关闭 accessory bar（输入框上方的工具条），避免遮挡内容。
 */
export async function setupKeyboard(): Promise<void> {
  if (!isNative()) return
  try {
    await Keyboard.setAccessoryBarVisible({ isVisible: false })
    await Keyboard.setScroll({ isDisabled: false })
  } catch (e) {
    console.warn('[native] setupKeyboard failed', e)
  }
}

/** 轻震动反馈（移动端触摸确认感） */
export async function tapFeedback(): Promise<void> {
  if (!isNative()) return
  try {
    await Haptics.impact({ style: ImpactStyle.Light })
  } catch {
    /* 震动失败不影响功能，静默忽略 */
  }
}

/** 关闭原生启动屏（内置 Splash 动画播完后调用） */
export async function dismissSplash(): Promise<void> {
  if (!isNative()) return
  try {
    await SplashScreen.hide()
  } catch (e) {
    console.warn('[native] dismissSplash failed', e)
  }
}

/**
 * 阻止双指缩放 / 双击放大。
 * 原生 WebView 默认允许缩放，会破坏地图与时间轴的拖拽交互。
 * 注意：仅在原生容器内启用，Web 端交给浏览器自身行为与 viewport meta。
 */
export function preventWebViewZoom(): void {
  if (typeof document === 'undefined' || !isNative()) return

  // 双击缩放：连续两次 touchend 间隔 < 300ms 且位置接近 → 阻止
  let lastTouchEnd = 0
  let lastTouchX = 0
  let lastTouchY = 0
  document.addEventListener(
    'touchend',
    (e: TouchEvent) => {
      const now = Date.now()
      const touch = e.changedTouches[0]
      if (
        now - lastTouchEnd < 300 &&
        touch &&
        Math.abs(touch.clientX - lastTouchX) < 25 &&
        Math.abs(touch.clientY - lastTouchY) < 25
      ) {
        e.preventDefault()
      }
      lastTouchEnd = now
      if (touch) {
        lastTouchX = touch.clientX
        lastTouchY = touch.clientY
      }
    },
    { passive: false },
  )

  // 手势缩放（Safari / 部分 Android WebView 的 gesturestart）
  document.addEventListener('gesturestart', (e) => e.preventDefault())
}
