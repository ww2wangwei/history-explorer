/**
 * useCrossSectorRecommendation —— 跨板块 next-to-study 智能推荐
 *
 * 候选池从 7 个新/扩展板块各取前 N 条（~56 条），调用
 * `useLearningActivityStore.getRecommendedNext()` 综合判断优先级：
 *   1) 最近浏览板块的同类延伸
 *   2) 第一个未见过的 item
 *   3) 随机一个未掌握 item
 *   4) 兜底取池中第一个
 *
 * 性能：每次 events 变化才重算一次（约 50 次 getMastery() × 2000 events = 100K ops，
 *      在本地 < 5ms 完成）。
 */
import { useMemo } from 'react'
import { useLearningActivityStore, type Recommendation } from '@/store/useLearningActivityStore'
import { THINKERS } from '@/data/allThoughts'
import { RELIGIONS } from '@/data/allReligion'
import { TECHNOLOGIES } from '@/data/allTechnology'
import { MUSIC } from '@/data/allMusic'
import poemsData from '@/data/poems.json'
import { MYTHOLOGIES } from '@/data/mythologies'
import { TRADITIONS } from '@/data/traditions'

/** 每个板块采样数（控制池子大小） */
const SAMPLE_PER_SECTOR = 8

type SectorPoolEntry = { sector: Recommendation['sector']; itemId: string; title: string }

function pickN<T>(arr: readonly T[], n: number): T[] {
  return arr.slice(0, Math.min(n, arr.length))
}

const POOL: SectorPoolEntry[] = [
  ...pickN(THINKERS, SAMPLE_PER_SECTOR).map(t => ({ sector: 'allThoughts' as const, itemId: t.id, title: t.name })),
  ...pickN(RELIGIONS, SAMPLE_PER_SECTOR).map(r => ({ sector: 'allReligion' as const, itemId: r.id, title: r.name })),
  ...pickN(TECHNOLOGIES, SAMPLE_PER_SECTOR).map(t => ({ sector: 'allTechnology' as const, itemId: t.id, title: t.name })),
  ...pickN(MUSIC, SAMPLE_PER_SECTOR).map(m => ({ sector: 'allMusic' as const, itemId: m.id, title: m.name })),
  ...pickN((poemsData as unknown as { poems: { id: string; title: string }[] }).poems, SAMPLE_PER_SECTOR).map(
    p => ({ sector: 'allPoems' as const, itemId: p.id, title: p.title }),
  ),
  ...pickN(MYTHOLOGIES, SAMPLE_PER_SECTOR).map(m => ({ sector: 'allMythologies' as const, itemId: m.id, title: m.title })),
  ...pickN(TRADITIONS, SAMPLE_PER_SECTOR).map(t => ({ sector: 'allTraditions' as const, itemId: t.id, title: t.title })),
]

export function useCrossSectorRecommendation(): Recommendation | null {
  const events = useLearningActivityStore(s => s.events)
  return useMemo(
    () => useLearningActivityStore.getState().getRecommendedNext(POOL),
    [events],
  )
}