/**
 * SearchWorker — 全局搜索后台线程
 *
 * 🎯 性能优化：把"跨数据集模糊搜索"放到后台线程，主线程不卡顿。
 *
 * 数据：worker 启动时同步 import 13 个数据集（约 600 KB）：
 *   eras / events / people / thinkers / religions / technologies /
 *   musicItems / poems / myths / traditions / arts / wars / cultures
 *
 * 协议：
 *   主线程 → worker: { type: 'search', query: string, limit?: number }
 *   worker → 主线程: { type: 'results', results: SearchResultItem[], durationMs: number, total: number }
 *   worker → 主线程: { type: 'ready', counts: { [sector]: number } }
 */

import erasData from '@/data/eras.json'
import eventsData from '@/data/events.json'
import peopleData from '@/data/people.json'
import { THINKERS } from '@/data/allThoughts'
import { RELIGIONS } from '@/data/allReligion'
import { TECHNOLOGIES } from '@/data/allTechnology'
import { MUSIC } from '@/data/allMusic'
import poemsData from '@/data/poems.json'
import { MYTHOLOGIES } from '@/data/mythologies'
import { TRADITIONS } from '@/data/traditions'
import type { Era, HistoricalEvent, HistoricalFigure } from '@/types'
import type { Thinker } from '@/data/allThoughts'
import type { Religion } from '@/data/allReligion'
import type { Technology } from '@/data/allTechnology'
import type { MusicItem } from '@/data/allMusic'

// poems/myths/traditions 类型简化为宽松结构（实际字段多于此）
// ⚠️ 字段名必须与真实数据一致：神话/传统用 `title`（不是 `name`），
//    神话正文在 `summary`（不是 `description`）。
//    曾因写成 `name`/`description` 导致 worker 启动即抛
//    "Cannot read properties of undefined (reading 'toLowerCase')"，全局搜索完全失效。
type Poem = { id: string; title: string; author?: string; dynasty?: string; content?: string }
type Myth = { id: string; title: string; summary?: string; category?: string; eraRange?: string }
type Tradition = { id: string; title: string; summary?: string; category?: string }

const eras = erasData as Era[]
const events = eventsData as HistoricalEvent[]
const people = peopleData as HistoricalFigure[]
// poems.json 顶层是 { authors, poems }
const poems = (poemsData as unknown as { poems: Poem[] }).poems
const myths = MYTHOLOGIES as unknown as Myth[]
const traditions = TRADITIONS as unknown as Tradition[]

/** 板块 id（用于跨板块跳转） */
export type SearchSector =
  | 'timeline' | 'allFigures' | 'allWars' | 'allCultures' | 'allGeography'
  | 'allPoems' | 'civilizations' | 'allArts' | 'allMythologies' | 'allTraditions'
  | 'allThoughts' | 'allReligion' | 'allTechnology' | 'allMusic'

export interface SearchResultItem {
  /** 板块 id（跨板块跳转用） */
  sector: SearchSector
  /** 旧 type 字段（保留兼容） */
  type: SearchSector
  id: string
  title: string
  subtitle?: string
  year?: number
  endYear?: number
  color?: string
  /** 匹配字段（高亮用） */
  matchedField?: 'name' | 'westernName' | 'summary' | 'tag' | 'description'
}

interface SearchRequest {
  type: 'search'
  query: string
  limit?: number
}

interface SearchResponse {
  type: 'results'
  results: SearchResultItem[]
  durationMs: number
  total: number
}

// 预归一化（一次，省后续每次查询）
const NORM = (s: string) => s.toLowerCase().trim()
const NORM_ERAS = eras.map(e => ({
  e,
  name: NORM(e.name),
  shortDesc: NORM(e.shortDesc ?? ''),
  desc: NORM(e.description ?? ''),
}))
const NORM_EVENTS = events.map(ev => ({
  ev,
  title: NORM(ev.title),
  desc: NORM(ev.description),
}))
const NORM_PEOPLE = people.map(p => ({
  p,
  name: NORM(p.name),
  role: NORM(p.role),
  desc: NORM(p.description),
}))
const NORM_THINKERS = THINKERS.map((t: Thinker) => ({
  t,
  name: NORM(t.name),
  westernName: NORM(t.westernName ?? ''),
  summary: NORM(t.summary),
  school: NORM(t.school ?? ''),
}))
const NORM_RELIGIONS = RELIGIONS.map((r: Religion) => ({
  r,
  name: NORM(r.name),
  westernName: NORM(r.westernName ?? ''),
  summary: NORM(r.summary),
  category: NORM(r.category ?? ''),
}))
const NORM_TECHNOLOGIES = TECHNOLOGIES.map((t: Technology) => ({
  t,
  name: NORM(t.name),
  westernName: NORM(t.westernName ?? ''),
  summary: NORM(t.summary),
  category: NORM(t.category ?? ''),
}))
const NORM_MUSIC = MUSIC.map((m: MusicItem) => ({
  m,
  name: NORM(m.name),
  westernName: NORM(m.westernName ?? ''),
  summary: NORM(m.summary),
  tags: NORM((m.tags ?? []).join(' ')),
}))
const NORM_POEMS = poems.map(p => ({
  p,
  title: NORM(p.title),
  author: NORM(p.author ?? ''),
  content: NORM(p.content ?? ''),
}))
const NORM_MYTHS = myths.map(m => ({
  m,
  title: NORM(m.title),
  summary: NORM(m.summary ?? ''),
}))
const NORM_TRADITIONS = traditions.map(t => ({
  t,
  title: NORM(t.title),
  summary: NORM(t.summary ?? ''),
}))

function search(query: string, limit: number): SearchResultItem[] {
  const q = NORM(query)
  if (!q) return []
  const results: SearchResultItem[] = []
  const hardStop = limit * 4  // 整体数量上限

  // 1. 朝代（type=timeline）
  for (const { e, name, shortDesc, desc } of NORM_ERAS) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (name.includes(q)) matched = 'name'
    else if (shortDesc.includes(q)) matched = 'description'
    else if (desc.includes(q)) matched = 'description'
    if (matched) {
      results.push({
        sector: 'timeline', type: 'timeline', matchedField: matched,
        id: e.id, title: e.name, subtitle: e.shortDesc ?? '',
        year: e.startYear, endYear: e.endYear, color: e.color,
      })
    }
  }

  // 2. 事件（type=allFigures / timeline 视 era 决定）
  for (const { ev, title, desc } of NORM_EVENTS) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (title.includes(q)) matched = 'name'
    else if (desc.includes(q)) matched = 'description'
    if (matched) {
      results.push({
        sector: 'allFigures', type: 'allFigures', matchedField: matched,
        id: ev.id, title: ev.title,
        subtitle: ev.description.slice(0, 80),
        year: ev.year, endYear: ev.endYear,
      })
    }
  }

  // 3. 人物（type=allFigures）
  for (const { p, name, role, desc } of NORM_PEOPLE) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (name.includes(q)) matched = 'name'
    else if (role.includes(q)) matched = 'description'
    else if (desc.includes(q)) matched = 'description'
    if (matched) {
      results.push({
        sector: 'allFigures', type: 'allFigures', matchedField: matched,
        id: p.id, title: p.name,
        subtitle: `${p.role} · ${p.description.slice(0, 60)}`,
        year: p.birthYear, endYear: p.deathYear,
      })
    }
  }

  // 4. 思想家（type=allThoughts）
  for (const { t, name, westernName, summary, school } of NORM_THINKERS) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (name.includes(q)) matched = 'name'
    else if (westernName.includes(q)) matched = 'westernName'
    else if (school.includes(q)) matched = 'description'
    else if (summary.includes(q)) matched = 'summary'
    if (matched) {
      results.push({
        sector: 'allThoughts', type: 'allThoughts', matchedField: matched,
        id: t.id, title: t.name,
        subtitle: `${t.school ?? ''} · ${t.summary.slice(0, 60)}`,
      })
    }
  }

  // 5. 宗教（type=allReligion）
  for (const { r, name, westernName, summary, category } of NORM_RELIGIONS) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (name.includes(q)) matched = 'name'
    else if (westernName.includes(q)) matched = 'westernName'
    else if (category.includes(q)) matched = 'description'
    else if (summary.includes(q)) matched = 'summary'
    if (matched) {
      results.push({
        sector: 'allReligion', type: 'allReligion', matchedField: matched,
        id: r.id, title: r.name,
        subtitle: `${r.category ?? ''} · ${r.summary.slice(0, 60)}`,
      })
    }
  }

  // 6. 科技（type=allTechnology）
  for (const { t, name, westernName, summary, category } of NORM_TECHNOLOGIES) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (name.includes(q)) matched = 'name'
    else if (westernName.includes(q)) matched = 'westernName'
    else if (category.includes(q)) matched = 'description'
    else if (summary.includes(q)) matched = 'summary'
    if (matched) {
      results.push({
        sector: 'allTechnology', type: 'allTechnology', matchedField: matched,
        id: t.id, title: t.name,
        subtitle: `${t.category ?? ''} · ${t.summary.slice(0, 60)}`,
      })
    }
  }

  // 7. 音乐（type=allMusic）
  for (const { m, name, westernName, summary, tags } of NORM_MUSIC) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (name.includes(q)) matched = 'name'
    else if (westernName.includes(q)) matched = 'westernName'
    else if (tags.includes(q)) matched = 'tag'
    else if (summary.includes(q)) matched = 'summary'
    if (matched) {
      results.push({
        sector: 'allMusic', type: 'allMusic', matchedField: matched,
        id: m.id, title: m.name,
        subtitle: `${m.category} · ${summary.slice(0, 60)}`,
      })
    }
  }

  // 8. 诗词（type=allPoems）
  for (const { p, title, author, content } of NORM_POEMS) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (title.includes(q)) matched = 'name'
    else if (author.includes(q)) matched = 'description'
    else if (content.includes(q)) matched = 'description'
    if (matched) {
      results.push({
        sector: 'allPoems', type: 'allPoems', matchedField: matched,
        id: p.id, title: p.title,
        subtitle: `${p.author ?? ''} · ${p.dynasty ?? ''}`,
      })
    }
  }

  // 9. 神话（type=allMythologies）
  for (const { m, title, summary } of NORM_MYTHS) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (title.includes(q)) matched = 'name'
    else if (summary.includes(q)) matched = 'summary'
    if (matched) {
      results.push({
        sector: 'allMythologies', type: 'allMythologies', matchedField: matched,
        id: m.id, title: m.title,
        subtitle: summary.slice(0, 80),
      })
    }
  }

  // 10. 传统（type=allTraditions）
  for (const { t, title, summary } of NORM_TRADITIONS) {
    if (results.length >= hardStop) break
    let matched: SearchResultItem['matchedField']
    if (title.includes(q)) matched = 'name'
    else if (summary.includes(q)) matched = 'summary'
    if (matched) {
      results.push({
        sector: 'allTraditions', type: 'allTraditions', matchedField: matched,
        id: t.id, title: t.title,
        subtitle: `${t.category ?? ''} · ${summary.slice(0, 60)}`,
      })
    }
  }

  return results.slice(0, limit)
}

self.addEventListener('message', (e: MessageEvent<SearchRequest>) => {
  const msg = e.data
  if (msg.type !== 'search') return
  const start = performance.now()
  const limit = msg.limit ?? 20
  const results = search(msg.query, limit)
  const response: SearchResponse = {
    type: 'results',
    results,
    durationMs: Math.round(performance.now() - start),
    total: results.length,
  }
  ;(self as unknown as Worker).postMessage(response)
})

// 通知主线程 worker 已就绪
;(self as unknown as Worker).postMessage({
  type: 'ready',
  counts: {
    timeline: eras.length,
    allFigures: events.length + people.length,
    allThoughts: THINKERS.length,
    allReligion: RELIGIONS.length,
    allTechnology: TECHNOLOGIES.length,
    allMusic: MUSIC.length,
    allPoems: poems.length,
    allMythologies: myths.length,
    allTraditions: traditions.length,
  },
})
