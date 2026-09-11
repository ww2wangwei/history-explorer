/**
 * 全局收藏夹 store
 *
 * 统一管理 11 类实体的收藏：
 *   thinker / religion / technology / musicItem / poem / tradition / myth /
 *   art / war / figure / era / event
 *
 * 持久化到 localStorage（key: history-explorer:favorites:v1）。
 *
 * 迁移：
 *   - 启动时从 `usePoemStore` 的 `favorites` 数组读旧数据，迁移到 `poems` 分类
 *     并清空旧字段（避免重复存储）。
 *   - 启动时从 `traditions.favorites` localStorage 读旧数据，迁移到 `traditions` 分类
 *     并删除旧 key。
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { usePoemStore } from './usePoemStore'

export type FavoriteKind =
  | 'thinker' | 'religion' | 'technology' | 'musicItem'
  | 'poem' | 'tradition' | 'myth' | 'art' | 'war'
  | 'figure' | 'era' | 'event'

export const FAVORITE_KIND_LABELS: Record<FavoriteKind, string> = {
  thinker: '思想家', religion: '宗教', technology: '科技', musicItem: '音乐',
  poem: '诗词', tradition: '传统', myth: '神话', art: '艺术', war: '战争',
  figure: '人物', era: '朝代', event: '事件',
}

interface FavoritesState {
  /** kind → 已收藏 id 集合（持久化时序列化为数组） */
  byKind: Record<FavoriteKind, string[]>

  // ===== Actions =====
  toggle: (kind: FavoriteKind, id: string) => void
  add: (kind: FavoriteKind, id: string) => void
  remove: (kind: FavoriteKind, id: string) => void
  clearKind: (kind: FavoriteKind) => void
  clearAll: () => void

  // ===== 查询 =====
  isFavorite: (kind: FavoriteKind, id: string) => boolean
  listByKind: (kind: FavoriteKind) => string[]
  totalCount: () => number
  exportJSON: () => string
}

const emptyByKind = (): Record<FavoriteKind, string[]> => ({
  thinker: [], religion: [], technology: [], musicItem: [],
  poem: [], tradition: [], myth: [], art: [], war: [],
  figure: [], era: [], event: [],
})

/** 从 usePoemStore 迁移旧 favorites 数组 */
function migratePoemFavorites(target: Record<FavoriteKind, string[]>): boolean {
  try {
    const oldFavs = usePoemStore.getState().favorites
    if (oldFavs && oldFavs.length > 0 && target.poem.length === 0) {
      target.poem = [...oldFavs]
      // 清空旧 store 中的 favorites（避免重复存储）
      // 只清空 favorites，保留 userTranslations / viewedAt
      const raw = localStorage.getItem('history-explorer:poems:v1')
      if (raw) {
        try {
          const parsed = JSON.parse(raw)
          if (parsed.state) {
            parsed.state.favorites = []
            localStorage.setItem('history-explorer:poems:v1', JSON.stringify(parsed))
          }
        } catch {/* 忽略解析失败 */}
      }
      return true
    }
  } catch {/* PoemStore 可能尚未初始化 */}
  return false
}

/** 从 localStorage 'traditions.favorites' 迁移旧 Set */
function migrateTraditionFavorites(target: Record<FavoriteKind, string[]>): boolean {
  try {
    const raw = localStorage.getItem('traditions.favorites')
    if (raw && target.tradition.length === 0) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr) && arr.length > 0) {
        target.tradition = [...arr]
        localStorage.removeItem('traditions.favorites')
        return true
      }
    }
  } catch {/* 忽略 */}
  return false
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      byKind: emptyByKind(),

      toggle: (kind, id) =>
        set(s => {
          const cur = s.byKind[kind] ?? []
          const exists = cur.includes(id)
          return {
            byKind: {
              ...s.byKind,
              [kind]: exists ? cur.filter(x => x !== id) : [...cur, id],
            },
          }
        }),

      add: (kind, id) =>
        set(s => {
          const cur = s.byKind[kind] ?? []
          if (cur.includes(id)) return s
          return {
            byKind: { ...s.byKind, [kind]: [...cur, id] },
          }
        }),

      remove: (kind, id) =>
        set(s => {
          const cur = s.byKind[kind] ?? []
          return {
            byKind: { ...s.byKind, [kind]: cur.filter(x => x !== id) },
          }
        }),

      clearKind: (kind) =>
        set(s => ({ byKind: { ...s.byKind, [kind]: [] } })),

      clearAll: () => set({ byKind: emptyByKind() }),

      isFavorite: (kind, id) => (get().byKind[kind] ?? []).includes(id),

      listByKind: (kind) => get().byKind[kind] ?? [],

      totalCount: () => {
        const all = get().byKind
        return Object.values(all).reduce((sum, arr) => sum + arr.length, 0)
      },

      exportJSON: () => JSON.stringify(get().byKind, null, 2),
    }),
    {
      name: 'history-explorer:favorites:v1',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({ byKind: state.byKind }),
      // 首次加载时执行旧数据迁移
      onRehydrateStorage: () => (state) => {
        if (!state) return
        const cur = state.byKind ?? emptyByKind()
        let migrated = false
        // 确保所有 12 个 kind 都存在（旧版本可能缺）
        const merged = { ...emptyByKind(), ...cur }
        if (migratePoemFavorites(merged)) migrated = true
        if (migrateTraditionFavorites(merged)) migrated = true
        if (migrated) {
          state.byKind = merged
        }
      },
    },
  ),
)
