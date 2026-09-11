/**
 * 详情页 上一篇/下一篇 导航按钮
 *
 * 接收当前过滤后的 item 列表 + 当前 id + onSelect 回调，渲染环形翻页。
 * 列表为空时返回 null。
 */
import { memo } from 'react'

export interface NavListItem {
  id: string
  /** 显示名（悬浮提示用） */
  title?: string
}

interface Props<T extends NavListItem> {
  list: T[]
  currentId: string
  onSelect: (id: string) => void
  /** 自定义类名（颜色变体） */
  accent?: string
}

function DetailNavButtonsImpl<T extends NavListItem>({ list, currentId, onSelect, accent = '#9b7eb6' }: Props<T>) {
  if (list.length === 0) return null
  const idx = list.findIndex(x => x.id === currentId)
  if (idx < 0) return null
  const prev = list[(idx - 1 + list.length) % list.length]
  const next = list[(idx + 1) % list.length]
  const hasMultiple = list.length > 1
  if (!hasMultiple) return null

  return (
    <div className="flex items-center justify-between gap-2 px-6 py-3 border-b border-ink-700 bg-ink-900/40 backdrop-blur-sm">
      <button
        onClick={() => onSelect(prev.id)}
        className="group flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-800/60 hover:bg-ink-700/80 border border-ink-700 text-parchment-50 transition-colors text-sm"
        style={{ borderColor: accent + '40' }}
        title={prev.title ?? '上一篇'}
      >
        <span style={{ color: accent }}>←</span>
        <span className="hidden sm:inline">上一篇</span>
      </button>
      <span className="text-xs text-ink-400 font-mono">
        {idx + 1} / {list.length}
      </span>
      <button
        onClick={() => onSelect(next.id)}
        className="group flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-800/60 hover:bg-ink-700/80 border border-ink-700 text-parchment-50 transition-colors text-sm"
        style={{ borderColor: accent + '40' }}
        title={next.title ?? '下一篇'}
      >
        <span className="hidden sm:inline">下一篇</span>
        <span style={{ color: accent }}>→</span>
      </button>
    </div>
  )
}

export default memo(DetailNavButtonsImpl) as typeof DetailNavButtonsImpl
