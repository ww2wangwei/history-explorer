/**
 * Flashcard — 居中悬浮卡片 + 3D 翻转
 *
 * 行为：
 * - 卡片位于屏幕中央，带轻微悬浮阴影
 * - 点击卡片任意位置 → 翻转 180° 显示背面
 * - 背面下方有 4 档评级按钮
 * - 键盘：空格翻面、数字 1-4 评级
 */
import { useEffect, useState } from 'react'
import type { Rating, CardKind, Card } from '@/types/flashcards'
import { CARD_KIND_LABELS, CARD_KIND_EMOJI, RATING_LABELS } from '@/types/flashcards'
import { audioEngine } from '@/utils/audioEngine'
import { bingImage } from '@/utils/geoImage'

interface Props {
  card: Card
  /** 当前间隔（毫秒） → 显示 */
  currentIntervalDays: number
  /** 4 档预览：评级后会变成的间隔（天） */
  previewIntervals: Record<Rating, number>
  /** 用户的评级 */
  onRate: (rating: Rating) => void
  /** 删除该卡片（用户在复习时主动跳过无意义的卡） */
  onDelete?: () => void
}

const RATING_CONFIG: Array<{
  key: Rating
  bg: string
  border: string
  text: string
  emoji: string
  desc: string
}> = [
  { key: 'forgot', bg: 'bg-red-900/50 hover:bg-red-900/70',     border: 'border-red-700/70', text: 'text-red-200',     emoji: '🔴', desc: '完全忘记' },
  { key: 'hard',   bg: 'bg-amber-900/50 hover:bg-amber-900/70', border: 'border-amber-700/70', text: 'text-amber-200', emoji: '🟡', desc: '记得但很犹豫' },
  { key: 'good',   bg: 'bg-blue-900/50 hover:bg-blue-900/70',   border: 'border-blue-700/70', text: 'text-blue-200',   emoji: '🔵', desc: '记得但要思考' },
  { key: 'easy',   bg: 'bg-emerald-900/50 hover:bg-emerald-900/70', border: 'border-emerald-700/70', text: 'text-emerald-200', emoji: '🟢', desc: '轻松回忆' },
]

export default function Flashcard({ card, currentIntervalDays, previewIntervals, onRate, onDelete }: Props) {
  const [flipped, setFlipped] = useState(false)

  // 切卡时重置翻面状态
  useEffect(() => {
    setFlipped(false)
  }, [card.id])

  // 键盘：空格翻面 / 1-4 评级
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (!flipped) { audioEngine.playReveal(); setFlipped(true) }
      } else if (flipped) {
        if (e.key === '1') onRate('forgot')
        else if (e.key === '2') onRate('hard')
        else if (e.key === '3') onRate('good')
        else if (e.key === '4') onRate('easy')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flipped, onRate])

  const kind = card.source.kind as CardKind
  const kindLabel = CARD_KIND_LABELS[kind]
  const kindEmoji = CARD_KIND_EMOJI[kind]

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-4 min-h-0">
      {/* 进度提示 */}
      <div className="text-xs text-ink-400 mb-3 flex items-center gap-2">
        <span className="text-lg">{kindEmoji}</span>
        <span>{kindLabel} · Q→A 卡片</span>
        <span className="text-ink-500">·</span>
        <span>当前间隔 {currentIntervalDays === 0 ? '0（新卡）' : `${currentIntervalDays} 天`}</span>
        {!flipped && <span className="ml-2 text-amber-400 animate-pulse">· 点击卡片翻面</span>}
      </div>

      {/* 3D 翻转容器 */}
      <div
        className="relative w-full max-w-2xl"
        style={{ perspective: '1500px' }}
      >
        <div
          onClick={() => {
            if (!flipped) { audioEngine.playReveal(); setFlipped(true) }
          }}
          className="relative w-full cursor-pointer transition-transform duration-700 min-h-[420px]"
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0)',
          }}
        >
          {/* 正面 */}
          <div
            className="absolute inset-0 rounded-2xl bg-gradient-to-br from-ink-800 to-ink-700 border-2 border-vermilion-500/50 shadow-2xl shadow-vermilion-500/20 p-8 flex flex-col items-center justify-center hover:border-vermilion-400 hover:shadow-vermilion-500/40 transition-all"
            style={{ backfaceVisibility: 'hidden' }}
          >
            {/* 顶部 kind 标签 */}
            <div className="absolute top-4 left-4 text-xs px-2 py-0.5 rounded-full bg-ink-900/60 text-ink-300 border border-ink-600">
              {kindEmoji} {kindLabel} · 正面
            </div>
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <span className="text-[10px] text-ink-500">#{card.id.slice(-6)}</span>
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    if (confirm('删除这张卡片？此操作不可撤销。')) onDelete()
                  }}
                  className="text-ink-400 hover:text-red-400 text-xs px-1.5 py-0.5 rounded hover:bg-red-900/30 transition-colors"
                  title="删除这张卡片"
                >
                  🗑
                </button>
              )}
            </div>

            {/* 卡片内容：问题 */}
            <div className="flex-1 flex items-center justify-center w-full px-4">
              <div className="text-center">
                {kind === 'figure' && card.meta && (
                  <div className="text-6xl mb-4">{kindEmoji}</div>
                )}
                <div className="text-2xl md:text-3xl font-serif text-parchment-50 leading-relaxed">
                  {card.front}
                </div>
              </div>
            </div>

            {/* 底部提示 */}
            <div className="text-xs text-ink-400 mt-4 animate-pulse">
              👆 点击卡片任意位置翻面
            </div>
          </div>

          {/* 背面 */}
          <div
            className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-900/30 to-ink-800 border-2 border-emerald-500/60 shadow-2xl shadow-emerald-500/30 p-8 flex flex-col"
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            {/* 顶部 kind 标签 */}
            <div className="absolute top-4 left-4 text-xs px-2 py-0.5 rounded-full bg-emerald-900/60 text-emerald-200 border border-emerald-600/60">
              ✅ {kindLabel} · 背面（答案）
            </div>
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <span className="text-[10px] text-emerald-300/70">
                答对右移格子 · 答错回"今日"
              </span>
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    if (confirm('删除这张卡片？此操作不可撤销。')) onDelete()
                  }}
                  className="text-emerald-300/70 hover:text-red-300 text-xs px-1.5 py-0.5 rounded hover:bg-red-900/40 transition-colors"
                  title="删除这张卡片"
                >
                  🗑
                </button>
              )}
            </div>

            {/* 问题回顾 */}
            <div className="mt-8 mb-3 text-xs text-ink-400 border-b border-ink-700/60 pb-2">
              📝 问题：<span className="text-parchment-50">{card.front}</span>
            </div>

            {/* 答案 + 配图 */}
            <div className="flex-1 min-h-0 px-1 flex flex-col">
              {card.meta && (
                <div className="text-[10px] text-ink-400 mb-1 shrink-0">{card.meta}</div>
              )}
              <div className="text-base md:text-lg text-emerald-100 leading-relaxed whitespace-pre-wrap mb-2 shrink-0">
                {card.back}
              </div>
              {card.imageKeyword ? (
                <div className="flex-1 min-h-0 rounded-lg overflow-hidden border border-emerald-700/40 bg-ink-900/60 flex flex-col">
                  <img
                    src={bingImage(card.imageKeyword, 800, 450)}
                    alt={card.imageKeyword}
                    className="w-full flex-1 min-h-[140px] object-cover opacity-90 hover:opacity-100 transition-opacity"
                    loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                  <div className="px-2 py-0.5 text-[9px] text-ink-400 italic text-center bg-ink-900/80 shrink-0">
                    🖼 {card.imageKeyword}
                  </div>
                </div>
              ) : (
                <div className="flex-1" />  // 无图时填空白
              )}
            </div>

            {/* 评级按钮：固定底部 - 紧凑版 */}
            <div className="mt-3 pt-2 border-t border-emerald-700/40">
              <div className="grid grid-cols-4 gap-1.5">
                {RATING_CONFIG.map(cfg => {
                  const nextDays = previewIntervals[cfg.key]
                  return (
                    <button
                      key={cfg.key}
                      onClick={(e) => {
                        e.stopPropagation()
                        onRate(cfg.key)
                      }}
                      className={`px-2 py-1.5 rounded-lg border ${cfg.bg} ${cfg.border} ${cfg.text} transition-all hover:shadow-md flex items-center justify-center gap-1`}
                      title={`评级 ${cfg.desc}`}
                    >
                      <span className="text-sm">{cfg.emoji}</span>
                      <span className="text-xs font-medium">{RATING_LABELS[cfg.key]}</span>
                      <span className="text-[10px] opacity-70">
                        {nextDays === 1 ? '明天' : `${nextDays}天后`}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 底部操作提示 */}
      <div className="text-[10px] text-ink-500 mt-4 flex items-center gap-3">
        <span>⌨ 空格 翻面</span>
        {!flipped && <span className="text-ink-600">·</span>}
        {flipped && <><span>⌨ 1 完全忘 · 2 犹豫 · 3 记得 · 4 轻松</span></>}
      </div>
    </div>
  )
}