/**
 * EraQuickLearnModal — 朝代快速学习 Modal + 关键大事详情 Modal
 *
 * 从 Dashboard.tsx 抽出。两个 Modal 共享 state：
 *   - era !== null           → 显示快速学习 Modal
 *   - quickEvent !== null    → 在快速学习之上叠加大事详情 Modal
 *
 * 关键：selectedQuickEvent 必须由父组件持有（Dashboard 里），
 * 这样 pendingReopen / 浮层 ← 按钮才能正确触发"打开快速学习 + 选中大事"。
 */
import { useMemo, useState } from 'react'
import { useNotesStore } from '@/store/useNotesStore'
import { useCardsStore } from '@/store/useCardsStore'
import { generateCards } from '@/utils/cardGenerator'
import BulkGenerateButton from '@/components/Flashcards/BulkGenerateButton'
import { getTargetTitle } from '@/utils/lookups'
import QuickEventDetail from '@/components/ui/QuickEventDetail'
import type { Era, QuickEvent } from '@/types'
import erasData from '@/data/eras.json'
import eventsData from '@/data/events.json'
import type { HistoricalEvent } from '@/types'

const eras = erasData as Era[]
const events = eventsData as HistoricalEvent[]

/** @deprecated 用 QuickEvent 替代（保持向后兼容） */
export type QuickEventState = QuickEvent

interface Props {
  era: Era | null
  quickEvent: QuickEventState | null
  onClose: () => void
  onCloseQuickEvent: () => void
  onOpenQuickEvent: (ev: QuickEventState) => void
  onPrev: () => void
  onNext: () => void
  onMarkLearned: () => void
  prevEra: Era | null
  nextEra: Era | null
}

export default function EraQuickLearnModal({
  era,
  quickEvent,
  onClose,
  onCloseQuickEvent,
  onOpenQuickEvent,
  onPrev,
  onNext,
  onMarkLearned,
  prevEra,
  nextEra,
}: Props) {
  if (!era) return null

  return (
    <>
      {/* 🚀 快速学习 Modal */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/85 backdrop-blur p-4"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto scrollbar-thin bg-ink-800 rounded-lg border border-vermilion-500/40 shadow-2xl"
          style={{ scrollPaddingTop: 96 }}
          role="dialog"
          aria-modal="true"
          aria-label="详情"
          onClick={(e) => e.stopPropagation()}
        >
          {/* header — sticky with proper z-index + solid backdrop so scrolling
              content doesn't bleed through visually */}
          <div
            className="sticky top-0 z-20 bg-ink-800/95 backdrop-blur-md border-b border-vermilion-500/40 px-6 py-4 flex items-start justify-between"
            style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
          >
            <div>
              <div className="text-xs text-ink-300 mb-1">
                {era.region === 'china' ? '中国朝代' : '世界文明'} ·{' '}
                {era.startYear < 0 ? `BC ${-era.startYear}` : era.startYear} ~ {era.endYear}
              </div>
              <h2 className="text-2xl font-serif" style={{ color: era.color }}>
                {era.name}
              </h2>
              {era.shortDesc && (
                <div className="text-sm text-ink-400 mt-1 italic">{era.shortDesc}</div>
              )}
            </div>
            <button
              className="text-ink-300 hover:text-parchment-50 text-2xl leading-none"
              onClick={onClose}
              title="关闭 (Esc)"
              aria-label="关闭"
            >×</button>
          </div>

          <div className="p-6 space-y-5">
            {/* 5 个核心要点 */}
            {era.keyPoints && era.keyPoints.length > 0 && (
              <div>
                <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">📚 核心要点（5 条）</div>
                <ol className="text-sm text-parchment-50 space-y-1.5 list-decimal pl-5 marker:text-bronze-500">
                  {era.keyPoints.map((pt, i) => (
                    <li key={i} dangerouslySetInnerHTML={{ __html: renderMarkdownBold(pt) }} />
                  ))}
                </ol>
              </div>
            )}

            {/* 关键大事 */}
            {era.quickEvents && era.quickEvents.length > 0 && (
              <div>
                <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">📜 {era.quickEvents.length} 件关键大事</div>
                <div className="relative pl-5">
                  <div className="absolute left-1.5 top-1 bottom-1 w-px bg-vermilion-500/40" />
                  {era.quickEvents.map((ev, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onOpenQuickEvent({
                          year: ev.year,
                          title: ev.title,
                          desc: ev.desc,
                          longDesc: ev.longDesc,
                          facts: ev.facts,
                          sections: ev.sections,
                          timeline: ev.timeline,
                          images: ev.images,
                          related: ev.related,
                          source: ev.source,
                        })
                      }}
                      className="w-full text-left relative pb-3 mb-1 last:pb-0 cursor-pointer rounded-lg border border-transparent hover:border-vermilion-500/60 hover:bg-vermilion-900/30 transition-colors group p-2 -ml-2"
                      title="点击查看详情"
                      style={{ zIndex: 10 }}
                    >
                      <div className="absolute -left-3.5 top-2.5 w-2 h-2 rounded-full bg-bronze-500 ring-2 ring-ink-900 group-hover:scale-150 transition-transform pointer-events-none" />
                      <div className="text-xs text-vermilion-300 tabular-nums">
                        {ev.year < 0 ? `BC ${-ev.year}` : ev.year}
                      </div>
                      <div className="text-sm font-serif text-parchment-50 group-hover:text-vermilion-200 transition-colors mt-0.5">{ev.title}</div>
                      {ev.desc && <div className="text-xs text-ink-300 mt-0.5 line-clamp-2">{ev.desc}</div>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 历史意义 */}
            {era.legacy && (
              <div className="p-3 rounded-lg bg-bronze-900/20 border border-bronze-700/40">
                <div className="text-xs text-vermilion-300 uppercase tracking-wider mb-1.5">🎯 历史意义 / 对后世影响</div>
                <div
                  className="text-sm text-parchment-50 leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: renderMarkdownBold(era.legacy) }}
                />
              </div>
            )}

            {/* 朝代连续性 */}
            {era.succession && (era.succession.predecessor || era.succession.successor) && (
              <div className="p-3 rounded-lg bg-ink-700/40 border border-ink-600/60">
                <div className="text-xs text-ink-300 uppercase tracking-wider mb-1.5">🔗 朝代连续性</div>
                {era.succession.predecessor && (
                  <div className="text-xs text-ink-300 mb-1">
                    <span className="text-ink-300">← 前承：</span>{era.succession.predecessor}
                  </div>
                )}
                {era.succession.successor && (
                  <div className="text-xs text-ink-300">
                    <span className="text-ink-300">后继：</span>{era.succession.successor} →
                  </div>
                )}
              </div>
            )}

            {/* 描述 fallback */}
            {!era.keyPoints && era.description && (
              <p className="text-sm text-parchment-50 leading-relaxed whitespace-pre-line">
                {era.description}
              </p>
            )}

            {/* 同时期事件 fallback */}
            {!era.quickEvents && <AutoEventsInRange eraId={era.id} startYear={era.startYear} endYear={era.endYear} />}

            {/* 同时期其他朝代 fallback */}
            {!era.succession && <AutoContemporaries era={era} allEras={eras} />}

            <RelatedNotes eraId={era.id} />
            <RelatedCards eraId={era.id} />

            {/* 🪄 间隔重复：为本朝代生成 Q→A 复习卡 */}
            <div className="pt-3 border-t border-ink-700/60">
              <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">🪄 间隔重复复习</div>
              <BulkGenerateButton source={{ kind: 'era', id: era.id }} variant="primary" />
            </div>
          </div>

          {/* footer */}
          <div className="sticky bottom-0 z-10 bg-ink-800/95 backdrop-blur border-t border-ink-600 px-6 py-3 flex items-center justify-between">
            <button
              className="px-3 py-1.5 rounded-lg text-xs text-ink-300 hover:text-vermilion-300 border border-ink-600 transition-colors"
              onClick={onPrev}
              disabled={!prevEra}
              title={prevEra ? `上一朝代：${prevEra.name}` : '已是第一朝代'}
            >
              ← {prevEra?.name ?? '最早'}
            </button>
            <div className="flex items-center gap-2">
              <button
                className="px-3 py-1.5 rounded-lg text-xs bg-vermilion-500/30 text-vermilion-300 hover:bg-vermilion-500/50 border border-vermilion-500/60 transition-colors"
                onClick={onMarkLearned}
              >
                ✓ 标记已学
              </button>
            </div>
            <button
              className="px-3 py-1.5 rounded-lg text-xs text-ink-300 hover:text-vermilion-300 border border-ink-600 transition-colors"
              onClick={onNext}
              disabled={!nextEra}
              title={nextEra ? `下一朝代：${nextEra.name}` : '已是最后朝代'}
            >
              {nextEra?.name ?? '最晚'} →
            </button>
          </div>
        </div>
      </div>

      {/* 关键大事详情 Modal（叠在快速学习之上）—— 共用组件 */}
      {quickEvent && (
        <QuickEventDetail
          event={quickEvent}
          eraId={era.id}
          eraName={era.name}
          eraColor={era.color}
          eraRegion={era.region}
          eraCapital={era.capital}
          onClose={onCloseQuickEvent}
          onJumpToRelatedEra={(id) => {
            // 跳转到指定朝代的快速学习
            const targetEra = (eras as Array<{ id: string }>).find(e => e.id === id)
            if (targetEra) {
              // 关闭当前 quickEvent
              onCloseQuickEvent()
              // 通过 custom event 通知父组件切换朝代
              window.dispatchEvent(new CustomEvent('jump-to-era', { detail: { eraId: id } }))
            }
          }}
        />
      )}
    </>
  )
}

// ===== 辅助函数 / 子组件 =====

function renderMarkdownBold(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-vermilion-300">$1</strong>')
  return escaped
    .split(/\n+|(?<=[。！？!?])\s+/)
    .filter(p => p.trim())
    .map(p => `<p class="leading-relaxed">${p.trim()}</p>`)
    .join('')
}

function RelatedNotes({ eraId }: { eraId: string }) {
  const notesMap = useNotesStore(s => s.notes)
  const notes = useMemo(
    () => Object.values(notesMap)
      .filter(n => n.target.kind === 'era' && n.target.id === eraId)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 5),
    [notesMap, eraId]
  )
  if (notes.length === 0) return null
  return (
    <div>
      <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">📝 已关联笔记（{notes.length}）</div>
      <div className="space-y-1.5">
        {notes.map(n => (
          <div key={n.id} className="p-2 rounded-lg bg-ink-700/30 border border-ink-600/40 text-xs">
            <div className="text-parchment-50 truncate">{n.title || '(无标题)'}</div>
            <div className="text-ink-300 text-xs truncate mt-0.5">
              {n.content.split('\n').find(l => l.trim()) || '(空)'}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function RelatedCards({ eraId }: { eraId: string }) {
  const cardsMap = useCardsStore(s => s.cards)
  const cards = useMemo(
    () => Object.values(cardsMap)
      .filter(c => c.source.kind === 'era' && c.source.id === eraId)
      .slice(0, 5),
    [cardsMap, eraId]
  )
  if (cards.length === 0) return null
  return (
    <div>
      <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">🃏 已关联复习卡（{cards.length}）</div>
      <div className="grid grid-cols-2 gap-1.5">
        {cards.map(c => (
          <div key={c.id} className="p-2 rounded-lg bg-ink-700/30 border border-ink-600/40 text-xs">
            <div className="text-ink-400 text-xs">到期：{new Date(c.nextReviewAt).toLocaleDateString()}</div>
            <div className="text-parchment-50 truncate mt-0.5">{c.front}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AutoEventsInRange({ eraId: _eraId, startYear, endYear }: { eraId: string; startYear: number; endYear: number }) {
  const eraEvents = events
    .filter(e => e.year >= startYear && e.year <= endYear)
    .sort((a, b) => a.year - b.year)
    .slice(0, 5)
  if (eraEvents.length === 0) return null
  return (
    <div>
      <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">📜 同时期关键事件（自动聚合）</div>
      <div className="relative pl-5">
        <div className="absolute left-1.5 top-1 bottom-1 w-px bg-vermilion-500/40" />
        {eraEvents.map((ev, i) => (
          <div key={i} className="relative pb-3 last:pb-0">
            <div className="absolute -left-3.5 top-1 w-2 h-2 rounded-full bg-bronze-500 ring-2 ring-ink-900" />
            <div className="flex items-baseline gap-2 mb-0.5">
              <span className="text-xs text-vermilion-300 tabular-nums">
                {ev.year < 0 ? `BC ${-ev.year}` : ev.year}
              </span>
              {ev.importance === 3 && <span className="text-xs text-amber-400">⭐ 关键</span>}
              <span className="text-xs text-ink-300">· {ev.category}</span>
            </div>
            <div className="text-sm font-serif text-parchment-50">{ev.title}</div>
            {ev.description && (
              <div className="text-[11px] text-ink-400 mt-1 leading-relaxed">{ev.description}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function AutoContemporaries({ era, allEras }: { era: Era; allEras: Era[] }) {
  const contemporaries = allEras
    .filter(e => e.id !== era.id && e.startYear <= era.endYear && e.endYear >= era.startYear)
    .sort((a, b) => a.startYear - b.startYear)
    .slice(0, 8)
  if (contemporaries.length === 0) return null
  return (
    <div>
      <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">🌍 同时期其他文明</div>
      <div className="text-xs text-ink-400 mb-2">
        同期 <span className="text-parchment-50">{contemporaries.length}</span> 个朝代与你选的朝代时间重叠：
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {contemporaries.map(e => (
          <div
            key={e.id}
            className="text-xs px-2 py-1 rounded-lg bg-ink-700/40 border border-ink-600/40 flex items-center gap-1"
            style={{ borderLeft: `2px solid ${e.color}` }}
          >
            <span className="text-parchment-50 flex-1 truncate" style={{ color: e.color }}>{e.name}</span>
            <span className="text-ink-300 tabular-nums">
              {e.startYear < 0 ? `BC ${-e.startYear}` : e.startYear}~{e.endYear < 0 ? `BC ${-e.endYear}` : e.endYear}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}