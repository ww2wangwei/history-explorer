/**
 * QuickEventDetail — 关键大事详情弹窗（共用组件）
 *
 * 设计目标：把"叙事性长文"重塑为"知识颗粒化 + 学习闭环"——
 *   1. 首屏一句话洞见（核心）
 *   2. 事件详情（长文，折叠避免遮挡）
 *   3. 富内容（OverviewRichContent 一行复用，省 70+ 行重复）
 *   4. 关键人物 / 同期世界大事 / 历史意义 / 现代意义 / 思考问题
 *   5. 元信息 4 宫格
 *   6. 操作：定位地图 / 一键生成 Q→A 卡片 / AI 深入讲解
 *
 * 数据缺字段时优雅降级（每个面板用 `{x && ...}` 包裹），
 * 不会因为 480 条数据未补全而出现空白 modal。
 *
 * 替代：原本散落在
 *   - EraDetail.tsx:692-918（手写 ~226 行）
 *   - EraQuickLearnModal.tsx:277-538（手写 ~260 行）
 * 现在由 EraDetail / EraQuickLearnModal 通过 import 单一真理源调用。
 */
import { useEffect, useMemo } from 'react'
import { useAIStore } from '@/store/useAIStore'
import { useJumpToMap } from '@/hooks/useJumpToMap'
import { bingImage } from '@/utils/geoImage'
import { renderInline } from '@/lib/inlineMd'
import type { QuickEvent, EraRegion, HistoricalEvent } from '@/types'
import eventsData from '@/data/events.json'
import ModalShell from '@/components/ui/Modal'
import FallbackImage from '@/components/DetailPanel/FallbackImage'
import { OverviewRichContent } from '@/components/ui/OverviewRichContent'
import BulkGenerateButton from '@/components/Flashcards/BulkGenerateButton'

const events = eventsData as HistoricalEvent[]

export interface QuickEventDetailProps {
  event: QuickEvent
  eraId: string
  eraName: string
  eraColor: string
  eraRegion: EraRegion
  /** 朝代都城坐标（可选；没传就不显示"在地图上定位"按钮） */
  eraCapital?: [number, number]
  /** 关闭弹窗 */
  onClose: () => void
  /** 可选：跳转到关联朝代（EraQuickLearnModal 传） */
  onJumpToRelatedEra?: (eraId: string) => void
}

function inferEventType(title: string): string {
  if (/(建立|建国|创建|立国|开国)/.test(title)) return '建国'
  if (/(战争|战役|征服|入侵|起义|兵变|平定|伐|攻陷|击败|大捷)/.test(title)) return '战争'
  if (/(即位|继位|登基|加冕|称帝|称王)/.test(title)) return '即位'
  if (/(改革|变法|维新|改制)/.test(title)) return '改革'
  if (/(鼎盛|繁荣|黄金时代|盛世|崛起)/.test(title)) return '鼎盛'
  if (/(衰|亡|灭|覆灭|终结|陷落|灭亡)/.test(title)) return '衰亡'
  if (/(迁|迁都|迁都|移民)/.test(title)) return '迁都'
  if (/(建|修|筑|造|成)/.test(title)) return '建设'
  return '关键事件'
}

function slugify(s: string): string {
  return s
    .replace(/[^\w一-龥]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
}

function formatYear(y: number): string {
  return y < 0 ? `公元前 ${-y} 年` : `${y} 年`
}

export default function QuickEventDetail({
  event,
  eraId,
  eraName,
  eraColor,
  eraRegion,
  eraCapital,
  onClose,
  onJumpToRelatedEra,
}: QuickEventDetailProps) {
  const aiSetPersona = useAIStore(s => s.setPersonaPrompt)
  const aiNewThread = useAIStore(s => s.newThread)
  const aiOpenPanel = useAIStore(s => s.openPanel)
  const jumpToMap = useJumpToMap()

  // ESC 关闭
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const yearLabel = formatYear(event.year)
  const eventType = inferEventType(event.title)
  const stableId = useMemo(
    () => `quickEvent:${eraId}:${event.year}:${slugify(event.title)}`,
    [eraId, event.year, event.title],
  )
  const imgKw = `${event.title} ${eraName} ${eraRegion === 'china' ? '中国' : ''} historical`
  const eventImg = bingImage(imgKw, 800, 450)

  // 同期世界大事：自动从 events.json 计算
  // - 跨 region（中国事件不局限于中国）
  // - 时间窗 ±30 年
  // - importance ≥ 2（重要度过滤掉琐事）
  // - 上限 5 条，按 importance + 年份排序
  const contemporary = useMemo(() => {
    return events
      .filter(e =>
        e.region !== eraRegion &&
        e.importance >= 2 &&
        Math.abs(e.year - event.year) <= 30
      )
      .sort((a, b) => b.importance - a.importance || a.year - b.year)
      .slice(0, 5)
  }, [eraRegion, event.year])

  const handleAskAI = () => {
    const longDescText = event.longDesc ?? event.desc ?? ''
    const persona = `你是历史学家，专精 ${eraName}（${eraRegion}）时期的历史。
用户询问的关键事件是「${event.title}」(${yearLabel})：${longDescText}

请详细解释这个事件：
1. 背景（为什么会发生）
2. 详细经过（谁参与/在哪里/发生了什么）
3. 短期影响（直接后果）
4. 长期影响（对后世/中国/世界）
5. 关键人物（参与者）
6. 历史评价/争议

用通俗准确的语言回答，2-4 段话。`
    aiSetPersona(persona)
    aiNewThread(`关于 ${event.title}`)
    aiOpenPanel()
    onClose()
  }

  // AI 详细讲解按钮：保留 eraName / eraColor 用于 personaPrompt
  // （实际上 persona 已经包含 eraName，无需 setContext）

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      innerStyle={{ borderColor: eraColor + '60' }}
    >
      {/* === 1. 顶部 banner（16:9 + 兜底首字符） === */}
      <div className="relative w-full">
        <FallbackImage
          src={eventImg}
          keyword={event.title}
          color={eraColor}
          aspectRatio="16/9"
          alt={event.title}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/95 via-ink-900/30 to-transparent pointer-events-none z-10" />
        <div className="absolute bottom-0 left-0 right-0 px-6 pt-8 pb-4 z-20">
          <div className="text-xs text-vermilion-300 mb-1 tracking-wider uppercase">
            {eraName} · {eventType} · {yearLabel}
          </div>
          <h2 className="text-2xl font-serif leading-snug" style={{ color: eraColor }}>
            {event.title}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-20 text-parchment-50/80 hover:text-parchment-50 text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg bg-ink-900/60 hover:bg-ink-900/80 backdrop-blur"
          title="关闭 (ESC)"
          aria-label="关闭"
        >×</button>
      </div>

      <div className="p-6 space-y-4">
        {/* === 2. 📌 一句话洞见（第一屏核心，vermilion 渐变卡） === */}
        <div className="p-5 rounded-lg bg-gradient-to-br from-vermilion-900/30 to-ink-800 border border-bronze-700/40">
          <div className="text-xs text-vermilion-300 uppercase tracking-wider mb-2">📌 一句话洞见</div>
          {event.coreInsight ? (
            <p className="text-base text-parchment-50 font-serif leading-relaxed">{event.coreInsight}</p>
          ) : (
            <p className="text-base text-parchment-50 font-serif italic leading-relaxed">{event.desc}</p>
          )}
        </div>

        {/* === 3. 📖 事件详情（折叠超过 250 字的长文） === */}
        {(event.longDesc || event.desc) && (
          <div className="p-5 rounded-lg bg-ink-800/80 border border-ink-700">
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-3">📖 事件详情</div>
            {event.longDesc && event.longDesc.length > 250 ? (
              <details>
                <summary className="text-sm text-vermilion-300 cursor-pointer hover:underline mb-2">
                  📜 展开完整长文（{event.longDesc.length} 字）...
                </summary>
                <div className="text-sm text-parchment-50 leading-relaxed mt-2 space-y-2">
                  {event.longDesc.split(/。\s*/).filter(s => s.trim()).map((s, i) => (
                    <p key={i}>{renderInline(s + '。')}</p>
                  ))}
                </div>
              </details>
            ) : (
              <div className="text-sm text-parchment-50 leading-relaxed">
                {renderInline(event.longDesc ?? event.desc ?? '')}
              </div>
            )}
          </div>
        )}

        {/* === 4. 🧩 富内容（统一复用 OverviewRichContent，删 70+ 行重复） === */}
        {((event.facts?.length ?? 0) > 0 ||
          (event.sections?.length ?? 0) > 0 ||
          (event.timeline?.length ?? 0) > 0 ||
          (event.related?.length ?? 0) > 0 ||
          event.source) && (
          <OverviewRichContent item={event as any} />
        )}

        {/* === 5. 👤 关键人物（仅当 figures 存在） === */}
        {event.figures && event.figures.length > 0 && (
          <div className="p-5 rounded-lg bg-ink-800/80 border border-ink-700">
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-3">👤 关键人物</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {event.figures.map((f, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-vermilion-300 text-xs font-serif mt-0.5 shrink-0">▸</span>
                  <div>
                    <div className="text-sm font-serif text-vermilion-300">{f.name}</div>
                    <div className="text-xs text-ink-400 leading-relaxed">{f.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === 6. 🌐 同期世界大事（自动计算，不依赖数据字段） === */}
        {contemporary.length > 0 && (
          <div className="p-5 rounded-lg bg-ink-800/80 border border-blue-700/40">
            <div className="text-xs text-blue-300 uppercase tracking-wider mb-3">
              🌐 同期世界大事（{contemporary.length}）
            </div>
            <ul className="space-y-2">
              {contemporary.map(e => {
                const y = e.year < 0 ? `公元前 ${-e.year}` : `${e.year}`
                return (
                  <li key={e.id} className="text-sm text-parchment-50 leading-relaxed flex items-baseline gap-2">
                    <span className="text-blue-300 font-mono text-xs shrink-0 min-w-[60px] tabular-nums">{y}</span>
                    <span className="text-vermilion-300 shrink-0">·</span>
                    <span className="flex-1">{e.title}</span>
                    {e.description && (
                      <span className="text-xs text-ink-400 hidden md:inline truncate max-w-[200px]" title={e.description}>
                        — {e.description.slice(0, 30)}...
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
            <div className="text-[10px] text-ink-400 mt-2 italic">
              💡 ±30 年内、其他地区、importance ≥ 2 的事件
            </div>
          </div>
        )}

        {/* === 7. ⚖️ 历史意义（仅当 significance 存在） === */}
        {event.significance && (
          <div className="p-5 rounded-lg bg-ink-800/80 border border-amber-700/40">
            <div className="text-xs text-amber-400 uppercase tracking-wider mb-3">⚖️ 历史意义</div>
            <p className="text-sm text-parchment-50 leading-relaxed">{event.significance}</p>
          </div>
        )}

        {/* === 8. 🌍 现代意义（仅当 modernRelevance 存在） === */}
        {event.modernRelevance && (
          <div className="p-5 rounded-lg bg-gradient-to-br from-emerald-950/30 to-ink-800 border border-emerald-700/40">
            <div className="text-xs text-emerald-400 uppercase tracking-wider mb-3">🌍 现代意义</div>
            <p className="text-sm text-parchment-50 leading-relaxed">{event.modernRelevance}</p>
          </div>
        )}

        {/* === 9. 💭 思考问题（仅当 questions 存在） === */}
        {event.questions && event.questions.length > 0 && (
          <div className="p-5 rounded-lg bg-ink-800/80 border border-purple-700/40">
            <div className="text-xs text-purple-400 uppercase tracking-wider mb-3">💭 思考问题</div>
            <ul className="space-y-2">
              {event.questions.map((q, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-parchment-50 leading-relaxed">
                  <span className="text-purple-400 mt-0.5 font-serif shrink-0">?</span>
                  <span>{q}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* === 10. 🏛️ 元信息 4 宫格 === */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-ink-700/30 border border-ink-600/40">
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-1">🏛️ 所属文明</div>
            <div className="text-sm font-serif" style={{ color: eraColor }}>{eraName}</div>
          </div>
          <div className="p-3 rounded-lg bg-ink-700/30 border border-ink-600/40">
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-1">📅 时间</div>
            <div className="text-sm text-vermilion-300 font-serif">{yearLabel}</div>
          </div>
          <div className="p-3 rounded-lg bg-ink-700/30 border border-ink-600/40">
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-1">📂 分类</div>
            <div className="text-sm text-parchment-50">{eventType}</div>
          </div>
          <div className="p-3 rounded-lg bg-ink-700/30 border border-ink-600/40">
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-1">⭐ 重要程度</div>
            <div className="text-sm text-parchment-50">
              {event.importance === 3 ? '⭐⭐⭐ 关键' : event.importance === 2 ? '⭐⭐ 重要' : '⭐ 一般'}
            </div>
          </div>
        </div>

        {/* === 关联朝代跳转（可点击 related[]） === */}
        {event.related && event.related.length > 0 && onJumpToRelatedEra && (
          <div className="border-t border-ink-700/40 pt-3">
            <div className="text-xs text-ink-300 mb-1.5">🔗 关联条目</div>
            <div className="flex flex-wrap gap-2">
              {event.related.map((r, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (r.id === eraId) return
                    onJumpToRelatedEra(r.id)
                  }}
                  className="px-3 py-1.5 rounded-lg bg-ink-700/40 hover:bg-ink-600/60 border border-ink-600/40 text-xs text-parchment-50 hover:text-vermilion-300 transition-colors"
                  title={r.reason}
                >
                  → {r.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* === 11. 页脚操作：定位地图 + Q→A 卡片 + AI 深入讲解 === */}
      {eraCapital && (
        <div className="px-6 pb-3">
          <button
            onClick={() => {
              const snippet = event.desc ?? event.longDesc?.slice(0, 120) ?? ''
              jumpToMap(
                eraCapital,
                `${event.title} · ${eraName}`,
                4,
                {
                  coverImageUrl: eventImg,
                  snippet,
                  reopenLabel: event.title,
                  eraId,
                  eventYear: event.year,
                },
              )
              onClose()
            }}
            className="w-full px-4 py-2.5 rounded-lg bg-emerald-700/40 hover:bg-emerald-600/60 border border-emerald-500/50 text-emerald-200 text-sm font-serif transition-colors flex items-center justify-center gap-2"
          >
            <span className="text-base">📍</span>
            <span>在地图上定位（{eraName}）</span>
          </button>
        </div>
      )}

      <div className="px-6 pb-6 space-y-2">
        <div className="flex items-center gap-2">
          <BulkGenerateButton
            source={{ kind: 'quickEvent', id: stableId }}
            variant="compact"
          />
          <button
            onClick={handleAskAI}
            className="flex-1 px-4 py-2.5 rounded-lg bg-purple-700/40 hover:bg-purple-600/60 border border-purple-500/50 text-purple-200 text-sm font-serif transition-colors flex items-center justify-center gap-2"
          >
            <span className="text-base">🤖</span>
            <span>让 AI 深入讲解</span>
          </button>
        </div>
        <div className="text-xs text-ink-300 text-center">
          AI 将解释：背景 / 经过 / 影响 / 关键人物 / 历史评价
        </div>
      </div>
    </ModalShell>
  )
}
