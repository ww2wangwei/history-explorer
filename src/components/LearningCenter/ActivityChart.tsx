/**
 * ActivityChart —— 学习活动柱状图
 *
 * 简易 SVG 实现：横向柱 + 日期标签。
 * 默认展示最近 14 天每日活动次数（来自 useLearningActivityStore.events）。
 */
import { useMemo } from 'react'
import { useLearningActivityStore } from '@/store/useLearningActivityStore'

interface Props {
  /** 显示天数，默认 14 */
  days?: number
  /** 主色 */
  color?: string
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function fmtShort(d: Date): string {
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export default function ActivityChart({ days = 14, color = '#c89a5b' }: Props) {
  const events = useLearningActivityStore(s => s.events)

  const buckets = useMemo(() => {
    const arr: { key: string; label: string; count: number }[] = []
    const today = new Date()
    const counts: Record<string, number> = {}
    for (const e of events) {
      const k = dateKey(new Date(e.at))
      counts[k] = (counts[k] ?? 0) + 1
    }
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000)
      const k = dateKey(d)
      arr.push({ key: k, label: fmtShort(d), count: counts[k] ?? 0 })
    }
    return arr
  }, [events, days])

  const max = Math.max(1, ...buckets.map(b => b.count))
  const total = buckets.reduce((s, b) => s + b.count, 0)

  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-xs text-ink-300 font-serif tracking-wider">📊 最近 {days} 天活动</span>
        <span className="text-xs text-ink-400 tabular-nums">合计 {total} 次</span>
      </div>
      <div className="flex items-end gap-1 h-24">
        {buckets.map(b => {
          const h = (b.count / max) * 100
          const isToday = b.key === dateKey(new Date())
          return (
            <div key={b.key} className="flex-1 flex flex-col items-center gap-1" title={`${b.label}：${b.count} 次`}>
              <span className="text-[9px] text-ink-400 tabular-nums leading-none h-3">{b.count || ''}</span>
              <div
                className="w-full rounded-t transition-all"
                style={{
                  height: `${Math.max(2, h)}%`,
                  background: b.count > 0
                    ? `linear-gradient(to top, ${color}90, ${color})`
                    : 'rgb(var(--ink-700, 64 64 64) / 0.5)',
                  minHeight: '4px',
                  outline: isToday ? `1px solid ${color}` : undefined,
                }}
              />
              <span className="text-[9px] text-ink-500 leading-none">{b.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}