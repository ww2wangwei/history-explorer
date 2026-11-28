import { useState } from 'react'
import { useHistoryStore } from '@/store/useHistoryStore'
import { CATEGORY_COLORS } from '@/types'
import { audioEngine } from '@/utils/audioEngine'
import { useSearchWorker, type SearchResultItem, type SearchSector } from '@/hooks/useSearchWorker'

/** 板块 → 中文标签 + 颜色 */
const SECTOR_META: Record<SearchSector, { label: string; color: string }> = {
  timeline:        { label: '朝代',   color: '#c89a5b' },
  allFigures:      { label: '人物',   color: '#9b7eb6' },
  allWars:         { label: '战争',   color: '#b85450' },
  allCultures:     { label: '文化',   color: '#5b9bc8' },
  allGeography:    { label: '地理',   color: '#5bc89a' },
  allPoems:        { label: '诗词',   color: '#c89a8a' },
  civilizations:   { label: '文明',   color: '#d4a85b' },
  allArts:         { label: '艺术',   color: '#e879b9' },
  allMythologies:  { label: '神话',   color: '#a07050' },
  allTraditions:   { label: '传统',   color: '#d4856a' },
  allThoughts:     { label: '思想',   color: '#9b7eb6' },
  allReligion:     { label: '宗教',   color: '#5b9bc8' },
  allTechnology:   { label: '科技',   color: '#d4a85b' },
  allMusic:        { label: '音乐',   color: '#9c5bb8' },
}

/** 板块 → 跳转方式（决定 SearchBar 如何响应点击） */
function isModalSector(s: SearchSector): boolean {
  return s === 'allThoughts' || s === 'allReligion' || s === 'allTechnology' || s === 'allMusic'
}

export default function SearchBar() {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const { setYear, selectEvent, selectEra } = useHistoryStore()
  const { results: allResults, ready, durationMs } = useSearchWorker(query, 30)

  // 渲染前 18 条；保留全板块
  const results = allResults.slice(0, 18)

  const handleSelect = (result: SearchResultItem) => {
    audioEngine.playSelect()
    setQuery('')
    setIsOpen(false)

    const sector = result.sector
    if (sector === 'timeline') {
      // 朝代：跳到时间线 + 选中
      if (result.year !== undefined) setYear(result.year)
      selectEra(result.id)
      return
    }
    if (sector === 'allFigures' && result.type === 'allFigures') {
      // 人物 / 事件：用历史 store 选中
      if (result.year !== undefined) setYear(result.year)
      // 事件：尝试 selectEvent；人物暂未在 store，按 Ctrl 走 modal
      selectEvent(result.id)
      return
    }

    // 新板块（modal）走全局自定义事件
    if (isModalSector(sector)) {
      window.dispatchEvent(new CustomEvent('openSectorDetail', {
        detail: { sector, itemId: result.id },
      }))
      return
    }

    // 其它板块（诗词 / 神话 / 传统 / ...）：用 pathEntryToAction 通过 Layout dispatch
    // 这里简化处理：跳到 Dashboard 并通过 pendingReopen 通知对应 modal
    window.dispatchEvent(new CustomEvent('openSectorDetail', {
      detail: { sector, itemId: result.id },
    }))
  }

  return (
    <div className="relative flex-1 min-w-0 sm:w-40 sm:flex-none md:w-52 xl:w-96">
      <div className="relative">
        <input
          type="text"
          placeholder={ready ? '搜索朝代·人物·诗词…' : '加载搜索索引...'}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          className="w-full px-3 py-1.5 pl-8 rounded-lg bg-ink-700 border border-ink-600 text-sm text-parchment-50 placeholder-ink-500 focus:outline-none focus:border-vermilion-500/40"
        />
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-300 text-sm">
          🔍
        </span>
      </div>

      {/* 下拉结果 */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 max-h-[28rem] overflow-y-auto bg-ink-800 border border-ink-600 rounded-lg shadow-2xl z-50 scrollbar-thin">
          {results.map(result => {
            const meta = SECTOR_META[result.sector]
            const color = result.color ?? meta?.color ?? '#9b7eb6'
            const label = meta?.label ?? result.sector
            return (
              <button
                key={`${result.sector}-${result.id}`}
                className="w-full text-left px-3 py-2 hover:bg-ink-700 border-b border-ink-700 last:border-b-0 transition-colors"
                onClick={() => handleSelect(result)}
              >
                <div className="flex items-baseline justify-between gap-2 mb-0.5">
                  <span className="text-sm text-parchment-50 flex items-baseline gap-1.5">
                    <span
                      className="text-xs px-1.5 py-0.5 rounded-lg shrink-0"
                      style={{
                        background: `${color}20`,
                        color: color,
                        border: `1px solid ${color}60`,
                      }}
                    >
                      {label}
                    </span>
                    <span className="truncate">{result.title}</span>
                  </span>
                  <span className="text-xs text-ink-300 font-serif shrink-0">
                    {result.year !== undefined && (
                      <>
                        {result.year < 0 ? `前${Math.abs(result.year)}` : result.year}
                        {result.endYear !== undefined && result.endYear !== result.year && (
                          <> – {result.endYear < 0 ? `前${Math.abs(result.endYear)}` : result.endYear}</>
                        )}
                      </>
                    )}
                  </span>
                </div>
                {result.subtitle && (
                  <div className="text-[11px] text-ink-300 ml-12 truncate">{result.subtitle}</div>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* 空结果提示 */}
      {isOpen && query.trim() && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 px-3 py-2 bg-ink-800 border border-ink-600 rounded-lg text-xs text-ink-300 z-50 flex items-center justify-between">
          <span>没有匹配结果</span>
          {durationMs !== null && <span className="text-ink-700">· {durationMs}ms</span>}
        </div>
      )}
    </div>
  )
}

// 兼容旧 CATEGORY_COLORS 引用（避免 lint 警告）
void CATEGORY_COLORS
