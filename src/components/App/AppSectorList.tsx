/**
 * AppSectorList — App 版「我的」板块列表页
 *
 * 手机上 20 个板块靠 Dashboard 大卡片流滚动找太慢，改为按主题分组的列表。
 * Web 版不使用本组件（Dashboard 保持现状）。
 *
 * 板块数据来自 src/data/sectorRegistry.ts
 */
import { useMemo, useState } from 'react'
import { audioEngine } from '@/utils/audioEngine'
import { sectorsByGroup, sectorAction, type SectorEntry } from '@/data/sectorRegistry'
import { useLearningActivityStore } from '@/store/useLearningActivityStore'
import { useHistoryStore } from '@/store/useHistoryStore'
import type { LayoutAction } from '@/components/Layout/layoutReducer'
import AppSectorModal from './AppSectorModal'

interface Props {
  /** 触发板块跳转（由 Layout 提供，App 下用 reducer dispatch） */
  onNavigate: (action: LayoutAction) => void
  /** 打开复习面板 */
  onOpenFlashcards: () => void
  /** 打开笔记 */
  onOpenNotes: () => void
  /** 打开每日目标 */
  onOpenGoal: () => void
  /** 打开 API Key 设置 */
  onOpenApiKeys: () => void
  /** 关闭本页（回到上一个 Tab） */
  onBack?: () => void
}

/** 需要以 Modal 形式呈现的板块（Web 版挂在 Dashboard 里） */
const MODAL_SECTORS = new Set(['allThoughts', 'allReligion', 'allTechnology', 'allMusic'])

export default function AppSectorList({
  onNavigate,
  onOpenFlashcards,
  onOpenNotes,
  onOpenGoal,
  onOpenApiKeys,
  onBack,
}: Props) {
  const [modalSector, setModalSector] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const setLastOpenedSector = useLearningActivityStore(s => s.setLastOpenedSector)
  const selectEra = useHistoryStore(s => s.selectEra)
  const setYear = useHistoryStore(s => s.setYear)

  const groups = useMemo(() => sectorsByGroup(), [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return groups
    return groups
      .map(g => ({
        group: g.group,
        items: g.items.filter(
          s =>
            s.title.toLowerCase().includes(q) ||
            s.desc.toLowerCase().includes(q)
        ),
      }))
      .filter(g => g.items.length > 0)
  }, [groups, query])

  const openSector = (sector: SectorEntry) => {
    audioEngine.playSelect()

    // 弹窗类板块：直接挂载各自的 Overview
    if (MODAL_SECTORS.has(sector.pathId)) {
      setModalSector(sector.pathId)
      return
    }

    // 朝代时间线：Web 版是 Dashboard 内部弹窗，App 版走首页的朝代列表
    if (sector.pathId === 'timeline') {
      onNavigate({ type: 'OPEN_HOME' })
      return
    }

    // ladder 不是学习路径，不记录板块访问进度
    if (sector.pathId !== 'ladder') {
      setLastOpenedSector(sector.pathId)
    }

    const action = sectorAction(sector.pathId)
    // allFigures 需要打开人物面板
    if (action.type === 'OPEN_FIGURES') {
      selectEra(null)
      setYear(useHistoryStore.getState().currentYear)
    }
    onNavigate(action)
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-ink-900 pb-24">
      {/* 顶部栏 */}
      <div className="sticky top-0 z-20 bg-ink-900/95 backdrop-blur border-b border-ink-400/40">
        <div className="flex items-center gap-3 px-4 h-14">
          {onBack && (
            <button
              onClick={() => { audioEngine.playModalClose(); onBack() }}
              className="w-9 h-9 -ml-1 rounded-lg flex items-center justify-center text-ink-300 active:bg-ink-700"
              aria-label="返回"
            >
              ‹
            </button>
          )}
          <h1 className="font-brush text-bone text-lg tracking-wide">全部板块</h1>
          <span className="text-xs text-ink-400 ml-auto tabular-nums">
            {filtered.reduce((n, g) => n + g.items.length, 0)} 个
          </span>
        </div>
        {/* 搜索 */}
        <div className="px-4 pb-3">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="搜索板块…"
              className="w-full px-3 py-2 pl-9 rounded-xl bg-ink-700/80 border border-ink-600 text-sm text-parchment-50 placeholder-ink-500 focus:outline-none focus:border-vermilion-500/50"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 text-sm">🔍</span>
          </div>
        </div>
      </div>

      {/* 分组列表 */}
      <div className="px-4 py-4 space-y-6">
        {filtered.map(({ group, items }) => (
          <section key={group.id}>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="text-base">{group.emoji}</span>
              <h2
                className="text-sm font-semibold tracking-wide"
                style={{ color: group.color }}
              >
                {group.title}
              </h2>
              <span className="text-[11px] text-ink-400 truncate">{group.subtitle}</span>
            </div>

            <div className="space-y-2">
              {items.map(sector => (
                <button
                  key={sector.pathId}
                  onClick={() => openSector(sector)}
                  className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl bg-ink-800/70 border border-ink-400/40 active:scale-[0.99] active:bg-ink-700 text-left transition-transform"
                >
                  <span
                    className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center text-xl"
                    style={{ background: `${sector.color}22`, border: `1px solid ${sector.color}55` }}
                  >
                    {sector.emoji}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-baseline gap-2">
                      <span className="text-[15px] text-parchment-50 font-medium">{sector.title}</span>
                      {sector.count && (
                        <span className="text-[11px] text-ink-400 shrink-0">{sector.count}</span>
                      )}
                    </span>
                    <span className="block text-xs text-ink-300 mt-0.5 truncate">{sector.desc}</span>
                  </span>
                  <span className="text-ink-500 text-lg shrink-0">›</span>
                </button>
              ))}
            </div>
          </section>
        ))}

        {filtered.length === 0 && (
          <div className="py-16 text-center text-ink-400 text-sm">
            没有匹配「{query}」的板块
          </div>
        )}
      </div>

      {/* 工具入口 */}
      <div className="px-4 pb-6">
        <h2 className="text-sm font-semibold text-ink-300 tracking-wide mb-2.5">我的</h2>
        <div className="space-y-2">
          <ToolRow emoji="📒" label="我的笔记" onClick={onOpenNotes} />
          <ToolRow emoji="🎯" label="每日目标" onClick={onOpenGoal} />
          <ToolRow emoji="🔑" label="API Keys" onClick={onOpenApiKeys} />
        </div>
      </div>

      {/* 弹窗类板块 */}
      <AppSectorModal
        sectorId={modalSector}
        onClose={() => setModalSector(null)}
      />
    </div>
  )
}

function ToolRow({
  emoji,
  label,
  onClick,
}: {
  emoji: string
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={() => { audioEngine.playClick(); onClick() }}
      className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl bg-ink-800/50 border border-ink-400/30 active:bg-ink-700 text-left"
    >
      <span className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center text-base bg-ink-700/60">
        {emoji}
      </span>
      <span className="flex-1 text-sm text-parchment-50">{label}</span>
      <span className="text-ink-500 text-lg">›</span>
    </button>
  )
}
