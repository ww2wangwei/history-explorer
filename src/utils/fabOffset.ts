/**
 * fabOffset.ts — 悬浮按钮（FAB）在 App 模式下的垂直偏移
 *
 * App 版底部有 56px 的 Tab 栏，悬浮按钮若仍按桌面位置（bottom:16）
 * 就会盖住 Tab 栏的按钮，真机上点不到。
 *
 * 这里统一提供偏移量，AI 对话与问答入口共用。
 */
import { isNative } from '@/lib/native'

/** 底部 Tab 栏高度（含安全区） */
const TAB_BAR_HEIGHT = 56

/**
 * FAB 相对底部的偏移。
 * Web: 16px（贴边）
 * App: 16 + 56 + 8 = 80px（避开 Tab 栏）
 */
export function fabBottomOffset(base: number): number {
  return isNative() ? base + TAB_BAR_HEIGHT + 8 : base
}
