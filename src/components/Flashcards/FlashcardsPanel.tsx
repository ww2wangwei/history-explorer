/**
 * 复习面板主容器
 *
 * 状态机：
 * - empty: 0 张待复习 → 显示引导
 * - reviewing: 一张一张过（正面 → 显示答案 → 评级）
 * - complete: 本场复习完成 → 显示统计
 *
 * 数据流：
 *   useCardsStore 读 due cards
 *   用户评级 → store.rateCard(SM-2 算法更新)
 */
import { useEffect, useMemo, useState } from 'react'
import type { Rating } from '@/types/flashcards'
import { useCardsStore } from '@/store/useCardsStore'
import { useGoalStore } from '@/store/useGoalStore'
import { useLearningActivityStore } from '@/store/useLearningActivityStore'
import { countTodayReviews } from '@/utils/cardStats'
import { sm2 } from '@/utils/sm2'
import { getTargetColor } from '@/utils/lookups'
import type { PathId } from '@/store/useLearningPathStore'
import FlashcardsHeader from './FlashcardsHeader'
import Flashcard from './Flashcard'
import FlashcardsComplete from './FlashcardsComplete'
import FlashcardsEmpty from './FlashcardsEmpty'
import { audioEngine } from '@/utils/audioEngine'

interface Props {
  isActive: boolean
  onClose: () => void
}

type Mode = 'reviewing' | 'complete'

export default function FlashcardsPanel({ isActive, onClose }: Props) {
  // 强制刷新（rateCard / removeCard 后要触发重渲染 + dueCards 重算）
  const rateCard = useCardsStore(s => s.rateCard)
  const removeCard = useCardsStore(s => s.removeCard)
  const [tick, setTick] = useState(0)
  // 拿到所有 due 卡片（删除后依赖 tick 重算，让当前卡片切换到下一张）
  const dueCards = useMemo(() => useCardsStore.getState().getDueCards(), [tick, isActive])

  // 目标设置 + 今日已复习数
  const goalTarget = useGoalStore(s => s.target)
  const todayReviewed = useMemo(() => countTodayReviews(useCardsStore.getState().cards), [tick])

  const [mode, setMode] = useState<Mode>('reviewing')
  const [currentIdx, setCurrentIdx] = useState(0)
  const [counts, setCounts] = useState({ forgot: 0, hard: 0, good: 0, easy: 0 })

  // 当面板打开时重置
  useEffect(() => {
    if (isActive) {
      setMode('reviewing')
      setCurrentIdx(0)
      setCounts({ forgot: 0, hard: 0, good: 0, easy: 0 })
    }
  }, [isActive])

  // 进度统计
  const total = dueCards.length
  const currentCard = dueCards[currentIdx]

  // ESC 关闭
  useEffect(() => {
    if (!isActive) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isActive, onClose])

  // 评级时计算下次预览间隔（按当前状态模拟）
  const previewIntervals = useMemo(() => {
    if (!currentCard) return { forgot: 1, hard: 1, good: 1, easy: 1 } as Record<Rating, number>
    const result = {} as Record<Rating, number>
    for (const r of ['forgot', 'hard', 'good', 'easy'] as Rating[]) {
      const updated = sm2(currentCard, r)
      result[r] = updated.interval
    }
    return result
  }, [currentCard, tick])

  if (!isActive) return null

  // 0 张待复习
  if (total === 0 || mode === 'complete') {
    if (mode === 'complete') {
      return (
        <div
          className="w-full h-full bg-ink-900 flex flex-col"
          role="region"
          aria-label="复习完成"
        >
          <FlashcardsHeader total={total} current={currentIdx} onClose={onClose} />
          <FlashcardsComplete
            totalReviewed={counts.forgot + counts.hard + counts.good + counts.easy}
            counts={counts}
            onClose={onClose}
            todayReviewed={todayReviewed}
            target={goalTarget}
          />
        </div>
      )
    }
    return (
      <div
        className="w-full h-full bg-ink-900 flex flex-col"
        role="region"
        aria-label="复习"
      >
        <FlashcardsHeader total={0} current={0} onClose={onClose} />
        <FlashcardsEmpty onClose={onClose} />
      </div>
    )
  }

  // 取当前卡片的 source 配色
  const targetColor = getTargetColor(currentCard.source.kind, currentCard.source.id)

  const handleRate = (rating: Rating) => {
    // 评级反馈音:forgot → wrong, hard → reveal, good/easy → star
    if (rating === 'forgot') audioEngine.playWrong()
    else if (rating === 'hard') audioEngine.playReveal()
    else if (rating === 'good') audioEngine.playStar()
    else audioEngine.playCorrect()

    // 写入 store
    rateCard(currentCard.id, rating)
    // 计数
    setCounts(c => ({ ...c, [rating]: c[rating] + 1 }))
    setTick(t => t + 1)

    // 记录活动：使"连续打卡" streak 能正确累加（之前只统计浏览活动）
    const KIND_TO_SECTOR: Partial<Record<typeof currentCard.source.kind, PathId>> = {
      era: 'eraDetail',
      event: 'timeline',
      figure: 'allFigures',
      poem: 'allPoems',
      myth: 'allMythologies',
      thought: 'allThoughts',
      religion: 'allReligion',
      technology: 'allTechnology',
      war: 'allWars',
      culture: 'allCultures',
      art: 'allArts',
      worldHistory: 'worldHistory',
      place: 'allGeography',
      civilization: 'civilizations',
      tradition: 'allTraditions',
      music: 'allMusic',
    }
    // recordFlashcard 期望 0|1|2|3（与 RATING_TO_QUALITY 的 0|3|4|5 不同）
    const RATING_TO_ACTIVITY: Record<Rating, 0 | 1 | 2 | 3> = {
      forgot: 0, hard: 1, good: 2, easy: 3,
    }
    const sector = KIND_TO_SECTOR[currentCard.source.kind]
    if (sector) {
      useLearningActivityStore.getState().recordFlashcard(
        sector, currentCard.source.id, RATING_TO_ACTIVITY[rating], 0,
      )
    }

    // 下一张或完成
    if (currentIdx + 1 >= total) {
      audioEngine.playQuizComplete()
      setMode('complete')
    } else {
      setCurrentIdx(i => i + 1)
      // 切到下一张时 Flashcard 内部 useEffect 会自动重置 flipped=false
    }
  }

  return (
    <div
      className="w-full h-full bg-ink-900 flex flex-col"
      role="region"
      aria-label="复习"
    >
      <FlashcardsHeader
        total={total}
        current={currentIdx}
        onClose={onClose}
      />

      <div
        className="flex-1 flex flex-col min-h-0"
        style={targetColor ? { borderTop: `4px solid ${targetColor}` } : undefined}
      >
        <Flashcard
          card={currentCard}
          currentIntervalDays={currentCard.interval}
          previewIntervals={previewIntervals}
          onRate={handleRate}
          onDelete={() => {
            removeCard(currentCard.id)
            setTick(t => t + 1)  // 触发 dueCards 重算 + currentCard 切换到下一张
            // 删完后留在当前索引（下一张自然上来）
            if (currentIdx >= total - 1 && currentIdx > 0) {
              setCurrentIdx(i => i - 1)
            }
          }}
        />
      </div>
    </div>
  )
}