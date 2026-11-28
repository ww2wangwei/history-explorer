/**
 * BulkGenerateButton — 一键为某个 source 生成 Q→A 卡片
 *
 * 调用 cardGenerator 生成多张卡，去重后批量 addCards。
 * 用法：详情页底部放一个即可，无需关心 store 细节。
 */
import { useState, useMemo } from 'react'
import { useCardsStore } from '@/store/useCardsStore'
import { useLearningActivityStore } from '@/store/useLearningActivityStore'
import { generateCards, generateAllForKind, getAllIdsForKind } from '@/utils/cardGenerator'
import type { CardKind } from '@/types/flashcards'
import type { PathId } from '@/store/useLearningPathStore'

/** 卡片 kind → 学习板块路径（用于活动记录） */
const KIND_TO_SECTOR: Record<CardKind, PathId> = {
  era: 'eraDetail', event: 'timeline', figure: 'allFigures', poem: 'allPoems',
  myth: 'allMythologies', thought: 'allThoughts', religion: 'allReligion',
  technology: 'allTechnology', war: 'allWars', culture: 'allCultures', art: 'allArts',
  worldHistory: 'worldHistory', place: 'allGeography', civilization: 'civilizations',
  tradition: 'allTraditions', music: 'allMusic',
  quickEvent: 'eraDetail',
}

type Mode = 'one' | 'all'

interface Props {
  /** 单个来源模式：生成当前 source 的卡 */
  source?: { kind: CardKind; id: string }
  /** 全 kind 模式：填充该 kind 下所有未生成 source */
  kind?: CardKind
  /** UI 风格（默认 primary） */
  variant?: 'primary' | 'compact'
}

export default function BulkGenerateButton({ source, kind, variant = 'primary' }: Props) {
  const [busy, setBusy] = useState(false)
  const [lastResult, setLastResult] = useState<string | null>(null)
  const addCards = useCardsStore(s => s.addCards)
  const existingCount = useCardsStore(s => {
    if (source) {
      return Object.values(s.cards).filter(c => c.source.kind === source.kind && c.source.id === source.id).length
    }
    if (kind) {
      return Object.values(s.cards).filter(c => c.source.kind === kind).length
    }
    return 0
  })

  const label = useMemo(() => {
    if (source) return `🪄 一键生成复习卡`
    if (kind) return `🪄 为所有来源补全`
    return '🪄 生成'
  }, [source, kind])

  const handleClick = async () => {
    if (busy) return
    setBusy(true)
    try {
      let inputs: ReturnType<typeof generateCards> = []
      if (source) {
        inputs = generateCards(source)
      } else if (kind) {
        inputs = generateAllForKind(kind)
      }
      if (inputs.length === 0) {
        setLastResult('无可生成内容（数据缺失）')
        return
      }
      const ids = addCards(inputs)
      // 记录学习活动（计入 streak）
      const sector = (source?.kind && KIND_TO_SECTOR[source.kind]) || (kind ? KIND_TO_SECTOR[kind] : 'learningCenter')
      const itemId = source?.id || 'all'
      for (let i = 0; i < ids.length; i++) {
        useLearningActivityStore.getState().recordNote(sector, itemId)
      }
      setLastResult(`已生成 ${ids.length} 张卡片`)
      setTimeout(() => setLastResult(null), 2500)
    } finally {
      setBusy(false)
    }
  }

  if (variant === 'compact') {
    return (
      <button
        onClick={handleClick}
        disabled={busy}
        className="px-2 py-1 text-xs rounded bg-violet-700/30 hover:bg-violet-700/50 border border-violet-600/50 text-violet-200 transition-colors disabled:opacity-50"
        title="为该来源自动生成 Q→A 卡片"
      >
        {busy ? '⏳ 生成中...' : `${label}（已有 ${existingCount}）`}
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        onClick={handleClick}
        disabled={busy}
        className="px-3 py-2 rounded-lg bg-violet-700/40 hover:bg-violet-700/60 border border-violet-600/60 text-violet-100 text-sm transition-colors disabled:opacity-50"
      >
        {busy ? '⏳ 生成中...' : `${label}（已有 ${existingCount} 张）`}
      </button>
      {lastResult && (
        <div className="text-xs text-violet-300">{lastResult}</div>
      )}
    </div>
  )
}