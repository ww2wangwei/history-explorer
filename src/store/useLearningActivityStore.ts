/**
 * 学习活动事件流 store
 *
 * 核心抽象：所有学习行为（浏览/测验/笔记/收藏/闪卡）都汇聚为统一事件流，
 * 派生出「掌握度 / 板块进度 / 全局进度 / 推荐 / 连续打卡」等指标。
 *
 * 设计原则：
 *   - 不破坏现有 7 个 store（useLearningPathStore / useCardsStore / useQuizStore /
 *     useQuestionsStore / useNotesStore / useGoalStore / usePoemStore），
 *     新 store 只是**订阅 + 镜像**它们的事件。
 *   - 事件环形缓冲：最多保留 2000 条（FIFO 淘汰最旧），避免 localStorage 膨胀。
 *   - 持久化键：history-explorer:activity:v1
 *   - 持久化字段：events 数组 + lastOpenedSector（最近打开的板块，重启时恢复）
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { PathId } from './useLearningPathStore'

export type ActivityKind =
  | 'view'           // 浏览 item 详情
  | 'review'         // 复习 item
  | 'master'         // 标记掌握
  | 'quiz'           // 答题（payload.correct 判定）
  | 'note'           // 添加/更新笔记
  | 'favorite'       // 收藏/取消收藏
  | 'flashcard-rate' // 闪卡评分（payload.rating 0-3, payload.interval days）

export type ItemType =
  | 'era' | 'event' | 'figure' | 'thinker' | 'religion'
  | 'technology' | 'musicItem' | 'poem' | 'tradition'
  | 'myth' | 'art' | 'war' | 'culture' | 'place'

export interface Activity {
  id: string
  at: number
  kind: ActivityKind
  sector: PathId
  itemId: string
  itemType: ItemType
  payload?: Record<string, unknown>
}

export type MasteryLevel = 'unseen' | 'viewed' | 'reviewed' | 'mastered'

export interface SectorProgress {
  viewed: number
  reviewed: number
  mastered: number
  total: number
  percent: number
}

export interface GlobalProgress {
  totalMastered: number
  totalItems: number
  percent: number
  bySector: Record<PathId, SectorProgress>
}

export interface Recommendation {
  sector: PathId
  itemId: string
  title: string
  reason: string
}

interface ActivityState {
  events: Activity[]
  /** 上次打开的板块（用于刷新恢复） */
  lastOpenedSector: PathId | null

  // ===== Actions =====
  /** 记录一条活动 */
  record: (a: Omit<Activity, 'id' | 'at'>) => void
  /** 记录浏览事件（快捷 API） */
  recordView: (sector: PathId, itemId: string, itemType: ItemType) => void
  /** 记录测验结果 */
  recordQuiz: (sector: PathId, itemId: string, correct: boolean) => void
  /** 记录笔记 */
  recordNote: (sector: PathId, itemId: string) => void
  /** 记录收藏 */
  recordFavorite: (sector: PathId, itemId: string, isFavorite: boolean) => void
  /** 记录闪卡评分 */
  recordFlashcard: (
    sector: PathId, itemId: string,
    rating: 0 | 1 | 2 | 3, interval: number,
  ) => void
  /** 显式标记掌握 */
  markMastered: (sector: PathId, itemId: string) => void
  /** 持久化最近打开的板块 */
  setLastOpenedSector: (sector: PathId | null) => void

  // ===== Selectors =====
  /** 某个 item 的掌握度等级 */
  getMastery: (sector: PathId, itemId: string) => MasteryLevel
  /** 某个板块的整体进度（需要外部提供 total） */
  getSectorProgress: (sector: PathId, total: number) => SectorProgress
  /** 全局学习进度（需要外部提供 sector → total 表） */
  getGlobalProgress: (totalsBySector: Record<PathId, number>) => GlobalProgress
  /** 跨板块 next-to-study 智能推荐（基于最近活动 + 掌握度） */
  getRecommendedNext: (
    candidatePool: Array<{ sector: PathId; itemId: string; title: string }>,
  ) => Recommendation | null
  /** 连续学习天数（按自然日，活动流中有任意事件算一天） */
  getStreak: () => number
  /** 清空所有事件 */
  clear: () => void
}

const MAX_EVENTS = 2000

const MASTERY_RULES: Record<PathId, {
  /** 'viewed' = 仅浏览；'reviewed' = 满足下面任一深度互动；'mastered' = reviewed + 满足掌握门槛 */
  reviewedRequires:
    | 'note'                  // 至少 1 条 note
    | 'quiz'                  // 至少 1 次 quiz 通过
    | 'flashcard'             // 至少 1 次 flashcard rating >= good
    | 'either-note-or-quiz'   // 笔记 或 测验通过
    | 'any-engagement'        // 笔记 / 测验 / flashcard 任何一个
    | 'quiz-with-accuracy'    // 测验通过 + 总次数 >= 2 + 准确率 >= 60%
  masteredRequires:
    | 'flashcard-interval'    // flashcard interval >= 7 天（SM-2 成熟）
    | 'favorite'              // 收藏
    | 'three-views'           // 浏览 >= 3 次
    | 'either'                // flashcard-interval / three-views / favorite 任一
    | 'review-plus-mastery'   // reviewed (笔记/测验) + 任一掌握信号
    | 'compound'              // 浏览 >= 2 + (笔记 或 收藏) + (测验或 flashcard-mature)
}> = {
  timeline:        { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  crossReference:  { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  eraDetail:       { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  review:          { reviewedRequires: 'flashcard',            masteredRequires: 'flashcard-interval' },
  allFigures:      { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'either' },
  allWars:         { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  allCultures:     { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  allGeography:    { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  allPoems:        { reviewedRequires: 'any-engagement',      masteredRequires: 'favorite' },
  civilizations:   { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  allArts:         { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  worldHistory:    { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  timeTravel:      { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'flashcard-interval' },
  allQuestions:    { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
  allMythologies:  { reviewedRequires: 'any-engagement',      masteredRequires: 'favorite' },
  allTraditions:   { reviewedRequires: 'any-engagement',      masteredRequires: 'favorite' },
  allMusic:        { reviewedRequires: 'any-engagement',      masteredRequires: 'favorite' },
  allThoughts:     { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'review-plus-mastery' },
  allReligion:     { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'review-plus-mastery' },
  allTechnology:   { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'review-plus-mastery' },
  learningCenter:  { reviewedRequires: 'either-note-or-quiz', masteredRequires: 'three-views' },
}

/** 简 UUID（无依赖） */
function uuid(): string {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
}

/** 把 timestamp 转成 YYYY-MM-DD（本地时区） */
function dateKey(at: number): string {
  const d = new Date(at)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const useLearningActivityStore = create<ActivityState>()(
  persist(
    (set, get) => ({
      events: [],
      lastOpenedSector: null,

      record: (a) =>
        set(s => {
          const event: Activity = {
            ...a,
            id: uuid(),
            at: Date.now(),
          }
          const events = [...s.events, event]
          // FIFO 淘汰：保留最新 MAX_EVENTS 条
          const trimmed = events.length > MAX_EVENTS
            ? events.slice(events.length - MAX_EVENTS)
            : events
          return { events: trimmed }
        }),

      recordView: (sector, itemId, itemType) =>
        get().record({ kind: 'view', sector, itemId, itemType }),

      recordQuiz: (sector, itemId, correct) =>
        get().record({ kind: 'quiz', sector, itemId, itemType: 'figure', payload: { correct } }),

      recordNote: (sector, itemId) =>
        get().record({ kind: 'note', sector, itemId, itemType: 'figure' }),

      recordFavorite: (sector, itemId, isFavorite) =>
        get().record({ kind: 'favorite', sector, itemId, itemType: 'figure', payload: { isFavorite } }),

      recordFlashcard: (sector, itemId, rating, interval) =>
        get().record({
          kind: 'flashcard-rate', sector, itemId, itemType: 'figure',
          payload: { rating, interval },
        }),

      markMastered: (sector, itemId) =>
        get().record({ kind: 'master', sector, itemId, itemType: 'figure' }),

      setLastOpenedSector: (sector) => set({ lastOpenedSector: sector }),

      getMastery: (sector, itemId) => {
        const events = get().events.filter(
          a => a.sector === sector && a.itemId === itemId,
        )
        if (events.length === 0) return 'unseen'

        // 显式标记的掌握永远生效
        const hasMaster = events.some(a => a.kind === 'master')
        if (hasMaster) return 'mastered'

        const rules = MASTERY_RULES[sector] ?? MASTERY_RULES.learningCenter

        // ===== 计算各种深度互动指标 =====
        const viewCount = events.filter(a => a.kind === 'view').length
        const hasNote = events.some(a => a.kind === 'note')

        const quizAttempts = events.filter(a => a.kind === 'quiz')
        const correctQuizCount = quizAttempts.filter(a => a.payload?.correct === true).length
        const totalQuiz = quizAttempts.length
        const quizAccuracy = totalQuiz > 0 ? correctQuizCount / totalQuiz : 0

        const flashcardAttempts = events.filter(a => a.kind === 'flashcard-rate')
        const goodFlashcard = flashcardAttempts.some(a => (a.payload?.rating as number) >= 2)
        const matureFlashcard = flashcardAttempts.some(
          a => (a.payload?.interval as number) >= 7,
        )

        const hasFavorite = events.some(a => a.kind === 'favorite' && a.payload?.isFavorite === true)

        // ===== reviewed 判定 =====
        let reviewed = false
        switch (rules.reviewedRequires) {
          case 'note':                 reviewed = hasNote; break
          case 'quiz':                 reviewed = correctQuizCount > 0; break
          case 'flashcard':            reviewed = goodFlashcard; break
          case 'either-note-or-quiz':  reviewed = hasNote || correctQuizCount > 0; break
          case 'any-engagement':       reviewed = hasNote || correctQuizCount > 0 || goodFlashcard; break
          case 'quiz-with-accuracy':
            reviewed = correctQuizCount > 0 && totalQuiz >= 2 && quizAccuracy >= 0.6
            break
          default:                     reviewed = hasNote || correctQuizCount > 0
        }

        if (!reviewed) return 'viewed'

        // ===== mastered 判定 =====
        let mastered = false
        switch (rules.masteredRequires) {
          case 'flashcard-interval':
            mastered = matureFlashcard
            break
          case 'favorite':
            mastered = hasFavorite
            break
          case 'three-views':
            mastered = viewCount >= 3
            break
          case 'either':
            mastered = matureFlashcard || viewCount >= 3 || hasFavorite
            break
          case 'review-plus-mastery':
            mastered = (hasNote || correctQuizCount > 0) && (matureFlashcard || viewCount >= 3 || hasFavorite)
            break
          case 'compound':
            mastered = viewCount >= 2 && (hasNote || hasFavorite) && (correctQuizCount > 0 || matureFlashcard)
            break
          default:
            mastered = matureFlashcard || viewCount >= 3 || hasFavorite
        }

        return mastered ? 'mastered' : 'reviewed'
      },

      getSectorProgress: (sector, total) => {
        const events = get().events.filter(a => a.sector === sector)
        const seenIds = new Set(events.filter(a => a.kind === 'view' || a.kind === 'master').map(a => a.itemId))
        let viewed = 0, reviewed = 0, mastered = 0
        for (const id of seenIds) {
          const m = get().getMastery(sector, id)
          if (m === 'viewed' || m === 'reviewed' || m === 'mastered') viewed++
          if (m === 'reviewed' || m === 'mastered') reviewed++
          if (m === 'mastered') mastered++
        }
        return {
          viewed, reviewed, mastered, total,
          percent: total > 0 ? Math.round((mastered / total) * 100) : 0,
        }
      },

      getGlobalProgress: (totalsBySector) => {
        const bySector = {} as Record<PathId, SectorProgress>
        let totalMastered = 0
        let totalItems = 0
        for (const sector of Object.keys(totalsBySector) as PathId[]) {
          const total = totalsBySector[sector]
          const p = get().getSectorProgress(sector, total)
          bySector[sector] = p
          totalMastered += p.mastered
          totalItems += total
        }
        return {
          totalMastered,
          totalItems,
          percent: totalItems > 0 ? Math.round((totalMastered / totalItems) * 100) : 0,
          bySector,
        }
      },

      getRecommendedNext: (candidatePool) => {
        if (candidatePool.length === 0) return null
        const events = get().events

        // 优先级 1：最近浏览板块的同类延伸
        const recent = [...events].reverse().find(a => a.kind === 'view')
        if (recent) {
          const same = candidatePool.find(
            c => c.sector === recent.sector && c.itemId !== recent.itemId,
          )
          if (same) {
            return {
              sector: same.sector, itemId: same.itemId, title: same.title,
              reason: `继续学习「${recent.sector}」板块`,
            }
          }
        }

        // 优先级 2：未掌握 + 最早 candidate
        const unseen = candidatePool.find(
          c => get().getMastery(c.sector, c.itemId) === 'unseen',
        )
        if (unseen) {
          return {
            sector: unseen.sector, itemId: unseen.itemId, title: unseen.title,
            reason: '新内容待学习',
          }
        }

        // 优先级 3：随机一个未掌握项
        const nonMastered = candidatePool.filter(
          c => get().getMastery(c.sector, c.itemId) !== 'mastered',
        )
        if (nonMastered.length > 0) {
          const pick = nonMastered[Math.floor(Math.random() * nonMastered.length)]
          return {
            sector: pick.sector, itemId: pick.itemId, title: pick.title,
            reason: '随机复习',
          }
        }

        // 全掌握 → 推荐第一个
        const first = candidatePool[0]
        return {
          sector: first.sector, itemId: first.itemId, title: first.title,
          reason: '全部掌握 · 回顾',
        }
      },

      getStreak: () => {
        const events = get().events
        if (events.length === 0) return 0
        // 取所有有活动的日期集合
        const days = new Set(events.map(a => dateKey(a.at)))
        // 从今天往前数连续天数（如果今天没有，往昨天数）
        const today = new Date()
        const todayKey = dateKey(today.getTime())
        let cursor = today
        if (!days.has(todayKey)) {
          // 今天没活动，从昨天开始算（lenient）
          cursor = new Date(today.getTime() - 24 * 60 * 60 * 1000)
        }
        let streak = 0
        while (days.has(dateKey(cursor.getTime()))) {
          streak++
          cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000)
        }
        return streak
      },

      clear: () => set({ events: [] }),
    }),
    {
      name: 'history-explorer:activity:v1',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({
        events: state.events,
        lastOpenedSector: state.lastOpenedSector,
      }),
    },
  ),
)
