/**
 * 学习卡片 store（应用 Nicky Case 间隔重复法）
 *
 * 用 Zustand + persist 写入 localStorage（key: history-explorer-cards:v2）
 * 与 useNotesStore 同模式：UI 状态非持久，只持久数据。
 *
 * v2 变更：每张卡内嵌 front/back（Q→A），不再仅靠 target lookup。
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Card, Rating, CardKind } from '@/types/flashcards'
import { sm2, createCard, isDue } from '@/utils/sm2'
import { generateCards } from '@/utils/cardGenerator'

interface CardsState {
  cards: Record<string, Card>

  // ---------- Actions ----------
  /** 添加一张卡。已存在同 source+front 的卡则跳过（去重）。 */
  addCard: (input: { source: { kind: CardKind; id: string }; front: string; back: string; meta?: string; template?: string; imageKeyword?: string }) => string | null
  /** 批量添加多张卡。返回实际新增的 ID 数组（已存在的跳过）。 */
  addCards: (inputs: Array<{ source: { kind: CardKind; id: string }; front: string; back: string; meta?: string; template?: string; imageKeyword?: string }>) => string[]
  /** 删除卡片 */
  removeCard: (id: string) => void
  /** 删除某来源的全部卡片（用于"清空再生成"） */
  removeCardsBySource: (kind: CardKind, id: string) => number
  /** 用 SM-2 更新卡片 */
  rateCard: (id: string, rating: Rating) => void

  // ---------- Queries（不带订阅） ----------
  /** 获取所有到期卡片（nextReviewAt <= now） */
  getDueCards: () => Card[]
  /** 按 SM-2 间隔桶取卡（不论 due 与否，主动复习任意桶） */
  getCardsByBucket: (bucket: 'today' | 'soon' | 'week' | 'mastered' | 'longterm') => Card[]
  /** 把某桶所有卡的 nextReviewAt 设为 now（强制到期复习） */
  markBucketDue: (bucket: 'today' | 'soon' | 'week' | 'mastered' | 'longterm') => number
  /** 取单张卡片 */
  getCard: (id: string) => Card | undefined
  /** 取某 source 关联的所有卡片 */
  getCardsBySource: (kind: CardKind, id: string) => Card[]
  /** 取全部卡片 */
  getAllCards: () => Card[]
  /** 按 kind 分组统计 */
  getStats: () => {
    total: number
    due: number
    new: number
    mastered: number
    byKind: Record<CardKind, number>
  }
}

/** 同一 source+front 的卡片判定为重复 */
function isDuplicate(existing: Card[], input: { source: { kind: CardKind; id: string }; front: string }): boolean {
  return existing.some(c =>
    c.source.kind === input.source.kind &&
    c.source.id === input.source.id &&
    c.front === input.front
  )
}

export const useCardsStore = create<CardsState>()(
  persist(
    (set, get) => ({
      cards: {},

      addCard: (input) => {
        const all = Object.values(get().cards)
        if (isDuplicate(all, input)) return null

        const card = createCard(input.source)
        const full: Card = {
          ...card,
          front: input.front,
          back: input.back,
          meta: input.meta,
          template: input.template,
          imageKeyword: input.imageKeyword,
        }
        set(s => ({ cards: { ...s.cards, [full.id]: full } }))
        return full.id
      },

      addCards: (inputs) => {
        const all = Object.values(get().cards)
        const newCards: Card[] = []
        for (const input of inputs) {
          if (isDuplicate([...all, ...newCards], input)) continue
          const card = createCard(input.source)
          newCards.push({
            ...card,
            front: input.front,
            back: input.back,
            meta: input.meta,
            template: input.template,
            imageKeyword: input.imageKeyword,
          })
        }
        if (newCards.length === 0) return []
        const ids = newCards.map(c => c.id)
        set(s => {
          const next = { ...s.cards }
          newCards.forEach(c => { next[c.id] = c })
          return { cards: next }
        })
        return ids
      },

      removeCard: (id) =>
        set(s => {
          if (!s.cards[id]) return s
          const { [id]: _, ...rest } = s.cards
          return { cards: rest }
        }),

      removeCardsBySource: (kind, id) => {
        const all = get().cards
        const before = Object.keys(all).length
        const next: Record<string, Card> = {}
        for (const [k, v] of Object.entries(all)) {
          if (v.source.kind === kind && v.source.id === id) continue
          next[k] = v
        }
        set({ cards: next })
        return before - Object.keys(next).length
      },

      rateCard: (id, rating) =>
        set(s => {
          const existing = s.cards[id]
          if (!existing) return s
          const updated = sm2(existing, rating)
          return { cards: { ...s.cards, [id]: updated } }
        }),

      getDueCards: () => {
        const now = Date.now()
        return Object.values(get().cards)
          .filter(c => isDue(c, now))
          .sort((a, b) => a.nextReviewAt - b.nextReviewAt)
      },

      /** 按 SM-2 interval 分桶取卡（不论 due 与否，主动复习任意桶） */
      getCardsByBucket: (bucket: 'today' | 'soon' | 'week' | 'mastered' | 'longterm') => {
        const now = Date.now()
        return Object.values(get().cards).filter(c => {
          if (bucket === 'today') return c.nextReviewAt <= now
          if (bucket === 'soon') return c.nextReviewAt > now && c.interval >= 1 && c.interval <= 6
          if (bucket === 'week') return c.interval >= 7 && c.interval <= 20
          if (bucket === 'mastered') return c.interval >= 21 && c.interval <= 60
          return c.interval > 60  // longterm
        })
      },

      /** 把某桶所有卡片的 nextReviewAt 设为 now（强制加入"今日到期"复习队列） */
      markBucketDue: (bucket) => {
        const now = Date.now()
        const cards = get().cards
        const targets = Object.values(cards).filter(c => {
          if (bucket === 'today') return c.nextReviewAt <= now
          if (bucket === 'soon') return c.nextReviewAt > now && c.interval >= 1 && c.interval <= 6
          if (bucket === 'week') return c.interval >= 7 && c.interval <= 20
          if (bucket === 'mastered') return c.interval >= 21 && c.interval <= 60
          return c.interval > 60
        })
        if (targets.length === 0) return 0
        const next = { ...cards }
        for (const c of targets) {
          next[c.id] = { ...c, nextReviewAt: now }
        }
        set({ cards: next })
        return targets.length
      },

      getCard: (id) => get().cards[id],

      getCardsBySource: (kind, id) =>
        Object.values(get().cards).filter(c => c.source.kind === kind && c.source.id === id),

      getAllCards: () => Object.values(get().cards),

      getStats: () => {
        const cards = Object.values(get().cards)
        const now = Date.now()
        const byKind: Record<CardKind, number> = {
          era: 0, event: 0, figure: 0, poem: 0, myth: 0, thought: 0,
          religion: 0, technology: 0, war: 0, culture: 0, art: 0,
          worldHistory: 0, place: 0, civilization: 0, tradition: 0, music: 0,
          quickEvent: 0,
        }
        for (const c of cards) byKind[c.source.kind] = (byKind[c.source.kind] || 0) + 1
        return {
          total: cards.length,
          due: cards.filter(c => isDue(c, now)).length,
          new: cards.filter(c => c.repetitions === 0).length,
          mastered: cards.filter(c => c.interval >= 21).length,
          byKind,
        }
      },
    }),
    {
      name: 'history-explorer-cards:v2',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({ cards: state.cards }),
      migrate: (persisted, fromVersion) => {
        const data = persisted as CardsState
        if (fromVersion < 2 && data.cards) {
          // v1 → v2：旧卡只有 target，没有 front/back。
          // 自动 derive：尝试用 cardGenerator 生成；若 source 不再有效则标记为缺失。
          const migrated: Record<string, Card> = {}
          for (const [id, c] of Object.entries(data.cards)) {
            const legacy = c as any
            // 旧字段是 target，新字段是 source
            const legacyKind = legacy.target?.kind
            const legacyId = legacy.target?.id
            const kind: CardKind = legacyKind
            const srcId: string = legacyId
            if (kind && srcId && (kind === 'era' || kind === 'event' || kind === 'figure')) {
              // 尝试 derive front/back
              const generated = generateCards({ kind, id: srcId })
              const first = generated[0]
              migrated[id] = {
                ...legacy,
                source: { kind, id: srcId },
                front: legacy.front || first?.front || `（旧卡：${id.slice(0, 8)}）`,
                back: legacy.back || first?.back || '（迁移自旧版，请删除此卡并重新生成）',
              } as Card
            } else {
              // 未知 kind —— 标记为缺失
              migrated[id] = {
                ...legacy,
                source: { kind: 'era', id: legacy.id || 'unknown' },
                front: '（旧卡：数据已删除，请移除）',
                back: '（旧卡：此卡片关联的来源已不存在）',
              } as Card
            }
          }
          return { cards: migrated } as CardsState
        }
        return data
      },
    },
  ),
)