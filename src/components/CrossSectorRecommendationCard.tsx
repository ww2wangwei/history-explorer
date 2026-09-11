/**
 * CrossSectorRecommendationCard —— 跨板块推荐卡
 *
 * 显示 useCrossSectorRecommendation() 返回的下一项，点击后通过
 * 'openSectorDetail' CustomEvent 触发对应 modal / 跳转。
 *
 * 用法：
 *   <CrossSectorRecommendationCard variant="dashboard" />
 *   <CrossSectorRecommendationCard variant="chip" onClose={() => ...} />
 */
import { useCrossSectorRecommendation } from '@/hooks/useCrossSectorRecommendation'
import { audioEngine } from '@/utils/audioEngine'
import type { Recommendation } from '@/store/useLearningActivityStore'

const SECTOR_META: Record<Recommendation['sector'], { label: string; color: string; emoji: string }> = {
  timeline:        { label: '朝代',   color: '#c89a5b', emoji: '📜' },
  crossReference:  { label: '跨参',   color: '#9b7eb6', emoji: '🔗' },
  eraDetail:       { label: '详情',   color: '#9b7eb6', emoji: '🔍' },
  review:          { label: '复习',   color: '#d4a85b', emoji: '🔁' },
  allFigures:      { label: '人物',   color: '#9b7eb6', emoji: '👤' },
  allWars:         { label: '战争',   color: '#b85450', emoji: '⚔️' },
  allCultures:     { label: '文化',   color: '#5b9bc8', emoji: '🏛️' },
  allGeography:    { label: '地理',   color: '#5bc89a', emoji: '🗺️' },
  allPoems:        { label: '诗词',   color: '#c89a8a', emoji: '📜' },
  civilizations:   { label: '文明',   color: '#d4a85b', emoji: '🏛️' },
  allArts:         { label: '艺术',   color: '#e879b9', emoji: '🎨' },
  worldHistory:    { label: '世界史', color: '#9b7eb6', emoji: '🌍' },
  timeTravel:      { label: '穿越',   color: '#d4856a', emoji: '⏳' },
  allQuestions:    { label: '题目',   color: '#9b7eb6', emoji: '❓' },
  allMythologies:  { label: '神话',   color: '#a07050', emoji: '🐉' },
  allTraditions:   { label: '传统',   color: '#d4856a', emoji: '🏮' },
  allMusic:        { label: '音乐',   color: '#9c5bb8', emoji: '🎵' },
  allThoughts:     { label: '思想',   color: '#9b7eb6', emoji: '💡' },
  allReligion:     { label: '宗教',   color: '#5b9bc8', emoji: '🛕' },
  allTechnology:   { label: '科技',   color: '#d4a85b', emoji: '⚙️' },
  learningCenter:  { label: '学习',   color: '#6b46c1', emoji: '🎓' },
}

function handlePick(rec: Recommendation) {
  audioEngine.playSelect()
  // 走统一的跨板块跳转通道：Dashboard 监听并打开对应 modal/sector
  window.dispatchEvent(new CustomEvent('openSectorDetail', {
    detail: { sector: rec.sector, itemId: rec.itemId },
  }))
}

interface DashboardVariantProps {
  variant: 'dashboard'
}

interface ChipVariantProps {
  variant: 'chip'
  /** 当前 modal 板块 id（chip 显示 "🎯 推荐：xxx" 但点击 jump 到不同板块） */
  currentSector: Recommendation['sector']
  onPick?: () => void
}

type Props = DashboardVariantProps | ChipVariantProps

export default function CrossSectorRecommendationCard(props: Props) {
  const rec = useCrossSectorRecommendation()
  if (!rec) return null
  const meta = SECTOR_META[rec.sector] ?? { label: rec.sector, color: '#9b7eb6', emoji: '🎯' }

  if (props.variant === 'chip') {
    // chip 模式下，若推荐的是同一板块则不显示（避免自指）
    if (rec.sector === props.currentSector) return null
    return (
      <button
        onClick={() => {
          handlePick(rec)
          props.onPick?.()
        }}
        className="px-3 py-1.5 rounded-full text-xs transition-colors border bg-vermilion-700/30 text-vermilion-300 border-vermilion-600/50 hover:bg-vermilion-700/50 animate-pulse-slow"
        title={rec.reason}
      >
        🎯 推荐：{meta.emoji} {rec.title} →
      </button>
    )
  }

  // dashboard 变体：大卡
  return (
    <div
      className="mb-6 cursor-pointer group focus-ring"
      onClick={() => handlePick(rec)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') handlePick(rec) }}
    >
      <div
        className="relative rounded-lg overflow-hidden transition-all hover:shadow-[0_6px_24px_rgba(0,0,0,0.4)]"
        style={{
          background: `linear-gradient(135deg, ${meta.color}15, rgb(var(--bg-card-rgb) / 0.7))`,
          boxShadow: `0 4px 16px rgba(0,0,0,0.3), inset 0 0 0 1px ${meta.color}40`,
        }}
      >
        <div className="px-5 pt-4 pb-3 flex items-center gap-3 border-b border-gold-500/10">
          <span
            className="font-serif text-[11px] tracking-[0.35em] select-none"
            style={{ color: meta.color, fontFeatureSettings: '"palt"' }}
          >
            🎯 跨板块推荐 · 今日宜学
          </span>
          <div className="flex-1 h-px bg-gradient-to-r from-gold-500/20 to-transparent" />
        </div>

        <div className="px-5 py-4 flex items-start gap-4">
          <div className="text-3xl shrink-0">{meta.emoji}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-3 mb-2 flex-wrap">
              <span
                className="text-[10px] px-1.5 py-0.5 rounded-lg"
                style={{
                  background: meta.color + '20',
                  color: meta.color,
                  border: `1px solid ${meta.color}60`,
                }}
              >
                {meta.label}
              </span>
              <h2 className="font-serif text-[22px] leading-none text-bone group-hover:text-vermilion-300 transition-colors tracking-wide">
                {rec.title}
              </h2>
            </div>
            <p className="text-[13px] text-ink-300/90 leading-relaxed">{rec.reason}</p>
          </div>
        </div>

        <div
          className="px-5 py-2.5 flex items-center justify-between border-t border-gold-500/10"
          style={{ background: 'rgb(var(--bg-elevated-rgb) / 0.3)' }}
        >
          <span className="font-serif text-xs text-ink-400 tracking-[0.35em] group-hover:text-vermilion-400 transition-colors">
            轻触进入 →
          </span>
          <span className="text-[10px] text-ink-500 italic">基于近期学习活动智能生成</span>
        </div>
      </div>
    </div>
  )
}