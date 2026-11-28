/**
 * AppTabBar — App 版底部导航栏
 *
 * 4 个 Tab：首页 / 地图 / 复习 / 我的
 * 放在屏幕底部（拇指热区），替代 Web 版的顶栏按钮组。
 *
 * 高度 56px + 安全区，图标在上、文字在下，选中态用朱砂色。
 */
import { audioEngine } from '@/utils/audioEngine'

export type AppTabId = 'home' | 'map' | 'flashcards' | 'sectors'

interface Props {
  active: AppTabId
  onChange: (tab: AppTabId) => void
  /** 待复习卡片数 */
  dueCount: number
  /** 今日已复习数 */
  todayCount: number
  /** 每日目标（0 = 未开启） */
  target: number
}

const TABS: Array<{ id: AppTabId; emoji: string; label: string }> = [
  { id: 'home',       emoji: '🏠', label: '首页' },
  { id: 'map',        emoji: '🗺️', label: '地图' },
  { id: 'flashcards', emoji: '🎴', label: '复习' },
  { id: 'sectors',    emoji: '📚', label: '板块' },
]

export default function AppTabBar({ active, onChange, dueCount, todayCount, target }: Props) {
  const goalReached = target > 0 && todayCount >= target

  return (
    <nav
      className="shrink-0 border-t border-ink-400/40 bg-ink-900/95 backdrop-blur z-30"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      role="tablist"
      aria-label="主导航"
    >
      <div className="flex items-stretch h-14">
        {TABS.map(tab => {
          const isActive = active === tab.id
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                if (isActive) return
                audioEngine.playClick()
                onChange(tab.id)
              }}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 relative transition-colors ${
                isActive ? 'text-vermilion-300' : 'text-ink-400 active:text-ink-300'
              }`}
            >
              <span className="text-lg leading-none relative">
                {tab.emoji}
                {/* 待复习数量徽章 */}
                {tab.id === 'flashcards' && !goalReached && dueCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[10px] font-medium flex items-center justify-center tabular-nums">
                    {dueCount > 99 ? '99+' : dueCount}
                  </span>
                )}
                {/* 已完成今日目标 */}
                {tab.id === 'flashcards' && goalReached && (
                  <span className="absolute -top-0.5 -right-1 text-[11px] text-emerald-400">✓</span>
                )}
              </span>
              <span className="text-[10px] leading-none">{tab.label}</span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-vermilion-500" />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
