/**
 * lookupSectorByItemId —— 全板块 itemId → sector 单例 Map
 *
 * 应用启动时懒加载一次（首次调用时构建），后续 O(1) 查询。
 *
 * 覆盖 7 个主板块：
 *   - allThoughts    (THINKERS)
 *   - allReligion    (RELIGIONS)
 *   - allTechnology  (TECHNOLOGIES)
 *   - allMusic       (MUSIC)
 *   - allPoems       (poemsData.poems)
 *   - allMythologies (MYTHOLOGIES)
 *   - allTraditions  (TRADITIONS)
 *
 * 其它板块（allFigures/allWars/allCultures/allGeography/...）未在此映射，
 * 因为它们通过 useHistoryStore 直接选中，不需要"打开板块 modal"流程。
 */
import { THINKERS } from '@/data/allThoughts'
import { RELIGIONS } from '@/data/allReligion'
import { TECHNOLOGIES } from '@/data/allTechnology'
import { MUSIC } from '@/data/allMusic'
import poemsData from '@/data/poems.json'
import { MYTHOLOGIES } from '@/data/mythologies'
import { TRADITIONS } from '@/data/traditions'

export type ModalSector =
  | 'allThoughts' | 'allReligion' | 'allTechnology' | 'allMusic'
  | 'allPoems' | 'allMythologies' | 'allTraditions'

let _cache: Map<string, ModalSector> | null = null

function buildCache(): Map<string, ModalSector> {
  const m = new Map<string, ModalSector>()
  for (const t of THINKERS) m.set(t.id, 'allThoughts')
  for (const r of RELIGIONS) m.set(r.id, 'allReligion')
  for (const t of TECHNOLOGIES) m.set(t.id, 'allTechnology')
  for (const item of MUSIC) m.set(item.id, 'allMusic')
  for (const p of (poemsData as unknown as { poems: { id: string }[] }).poems) m.set(p.id, 'allPoems')
  for (const myth of MYTHOLOGIES) m.set(myth.id, 'allMythologies')
  for (const t of TRADITIONS) m.set(t.id, 'allTraditions')
  return m
}

/** itemId 查 sector（未知返回 null） */
export function lookupSectorByItemId(itemId: string): ModalSector | null {
  if (!_cache) _cache = buildCache()
  return _cache.get(itemId) ?? null
}

/** 仅在测试或特殊场景用：重置缓存 */
export function _resetLookupCache(): void {
  _cache = null
}