/**
 * LearningCenterOverview —— 学习中心首页
 *
 * 5 个 tab：
 *   - 总览：18 板块 MasteryRing + 连续打卡 + 最近活动
 *   - 推荐：跨板块 next-to-study 列表（含理由）
 *   - 掌握度：所有 item 按板块分组（按 mastery 等级筛选）
 *   - 收藏：全局收藏夹聚合（按板块）
 *   - 统计：ActivityChart + 关键指标
 *
 * 设计原则：
 *   - 不破坏 7 个原 store，只是聚合展示
 *   - 所有数据从 useLearningActivityStore + useFavoritesStore + useLearningPathStore 派生
 */
import { useMemo, useState, useEffect } from 'react'
import OverviewLayout from '@/components/ui/OverviewLayout'
import { audioEngine } from '@/utils/audioEngine'
import ModalShell from '@/components/ui/Modal'
import { useLearningActivityStore } from '@/store/useLearningActivityStore'
import { useFavoritesStore, type FavoriteKind } from '@/store/useFavoritesStore'
import { useLearningPathStore, type PathId } from '@/store/useLearningPathStore'
import { THINKERS } from '@/data/allThoughts'
import { RELIGIONS } from '@/data/allReligion'
import { TECHNOLOGIES } from '@/data/allTechnology'
import { MUSIC } from '@/data/allMusic'
import poemsData from '@/data/poems.json'
import { MYTHOLOGIES } from '@/data/mythologies'
import { TRADITIONS } from '@/data/traditions'
import erasData from '@/data/eras.json'
import peopleData from '@/data/people.json'
import eventsData from '@/data/events.json'
import cultureEventsData from '@/data/culture-events.json'
import civilizationsData from '@/data/civilizations-comparison.json'
import artData from '@/data/western-art-60-lessons.json'
import worldHistoryData from '@/data/youth-world-history.json'
import questionsData from '@/data/questions.json'
import { MAJOR_WARS } from '@/data/majorWars'
import { ALL_GEO_FEATURES } from '@/data/geographic-features'
import { HISTORIC_PLACES } from '@/data/historic-places'
import MasteryRing from './MasteryRing'
import ActivityChart from './ActivityChart'
import { useCrossSectorRecommendation } from '@/hooks/useCrossSectorRecommendation'
import { useJumpToItem } from '@/hooks/useJumpToItem'
import { useCardsStore } from '@/store/useCardsStore'
import { generateAllForKind } from '@/utils/cardGenerator'
import { CARD_KIND_LABELS, CARD_KIND_EMOJI, type CardKind } from '@/types/flashcards'
import { isDue } from '@/utils/sm2'

interface Props {
  isActive: boolean
  onClose: () => void
}

type TabId = 'overview' | 'recommend' | 'mastery' | 'favorites' | 'stats' | 'cards'

const TAB_LIST: { id: TabId; label: string; icon: string }[] = [
  { id: 'overview',   label: '总览',   icon: '📊' },
  { id: 'recommend',  label: '推荐',   icon: '🎯' },
  { id: 'mastery',    label: '掌握度', icon: '🎓' },
  { id: 'favorites',  label: '收藏',   icon: '⭐' },
  { id: 'cards',      label: '复习卡', icon: '🃏' },
  { id: 'stats',      label: '统计',   icon: '📈' },
]

const VALID_TABS = new Set<string>(TAB_LIST.map(t => t.id))
const TAB_STORAGE_KEY = 'history-explorer:learning-center:tab'

/** 从 sessionStorage 读取上次活跃 tab，无效值时回退到 'overview' */
function loadSavedTab(): TabId {
  if (typeof window === 'undefined') return 'overview'
  const saved = sessionStorage.getItem(TAB_STORAGE_KEY)
  if (saved && VALID_TABS.has(saved)) return saved as TabId
  return 'overview'
}

const POEMS = (poemsData as unknown as { poems: { id: string; title: string }[] }).poems

// ====================== itemId → 中文名 解析器 ======================
// 单例 Map：构建一次，所有 tab 复用 O(1) 查询

interface TitleEntry { id: string; name?: string; title?: string }

const TITLE_MAPS: Record<string, Map<string, string>> = {
  timeline:        new Map<string, string>(),
  crossReference:  new Map<string, string>(),
  eraDetail:       new Map<string, string>(),
  review:          new Map<string, string>(),
  allFigures:      new Map<string, string>(),
  allWars:         new Map<string, string>(),
  allCultures:     new Map<string, string>(),
  allGeography:    new Map<string, string>(),
  allPoems:        new Map<string, string>(),
  civilizations:   new Map<string, string>(),
  allArts:         new Map<string, string>(),
  worldHistory:    new Map<string, string>(),
  timeTravel:      new Map<string, string>(),
  allQuestions:    new Map<string, string>(),
  allMythologies:  new Map<string, string>(),
  allTraditions:   new Map<string, string>(),
  allMusic:        new Map<string, string>(),
  allThoughts:     new Map<string, string>(),
  allReligion:     new Map<string, string>(),
  allTechnology:   new Map<string, string>(),
  learningCenter:  new Map<string, string>(),
}

/** 把 [{id, name}] 或 [{id, title}] 灌进指定 Map */
function fillMap(map: Map<string, string>, items: TitleEntry[], key: 'name' | 'title' = 'name') {
  for (const it of items) {
    const v = it[key] ?? it.name ?? it.title
    if (v) map.set(it.id, v)
  }
}

// 朝代
fillMap(TITLE_MAPS.timeline, erasData as unknown as TitleEntry[])
// eraDetail 也用朝代数据
fillMap(TITLE_MAPS.eraDetail, erasData as unknown as TitleEntry[])
// crossReference = events.json
fillMap(TITLE_MAPS.crossReference, eventsData as unknown as TitleEntry[], 'title')
// 人物
fillMap(TITLE_MAPS.allFigures, peopleData as unknown as TitleEntry[])
// 战争（MajorWar 用 key 作为 id）
for (const w of MAJOR_WARS) TITLE_MAPS.allWars.set(w.key, w.title)
// 文化（culture-events.json → title）
fillMap(TITLE_MAPS.allCultures, cultureEventsData as unknown as TitleEntry[], 'title')
// 地理（SEAS/LAKES/RIVERS/...）
for (const arr of Object.values(ALL_GEO_FEATURES)) {
  for (const g of arr) TITLE_MAPS.allGeography.set(g.id, g.name)
}
// 诗词
fillMap(TITLE_MAPS.allPoems, POEMS as unknown as TitleEntry[], 'title')
// 文明对比（sections）
for (const s of (civilizationsData as { sections: { id: string; title: string }[] }).sections) {
  TITLE_MAPS.civilizations.set(s.id, s.title)
}
// 艺术（western-art-60-lessons.lessons）
for (const l of (artData as { lessons: { id: string; title: string }[] }).lessons) {
  TITLE_MAPS.allArts.set(l.id, l.title)
}
// 世界史（youth-world-history.lessons）
for (const l of (worldHistoryData as { lessons: { id: string; title: string }[] }).lessons) {
  TITLE_MAPS.worldHistory.set(l.id, l.title)
}
// 题目
fillMap(TITLE_MAPS.allQuestions, questionsData as unknown as TitleEntry[], 'title')
// 神话
fillMap(TITLE_MAPS.allMythologies, MYTHOLOGIES as unknown as TitleEntry[], 'title')
// 传统
fillMap(TITLE_MAPS.allTraditions, TRADITIONS as unknown as TitleEntry[], 'title')
// 音乐
fillMap(TITLE_MAPS.allMusic, MUSIC as unknown as TitleEntry[])
// 思想
fillMap(TITLE_MAPS.allThoughts, THINKERS as unknown as TitleEntry[])
// 宗教
fillMap(TITLE_MAPS.allReligion, RELIGIONS as unknown as TitleEntry[])
// 科技
fillMap(TITLE_MAPS.allTechnology, TECHNOLOGIES as unknown as TitleEntry[])
// timeTravel 复用 historic-places
for (const p of HISTORIC_PLACES) TITLE_MAPS.timeTravel.set(p.id, p.name)

/** 给定 sector + itemId，返回中文标题；找不到时回退到原始 id */
function resolveTitle(sector: string, itemId: string): string {
  return TITLE_MAPS[sector]?.get(itemId) ?? itemId
}

/** 旧 store 里用的 itemId 集合 → 板块 id（用于 FavoritesTab 的 kind 解析） */
const KIND_TO_SECTOR: Record<FavoriteKind, PathId> = {
  thinker:    'allThoughts',
  religion:   'allReligion',
  technology: 'allTechnology',
  musicItem:  'allMusic',
  poem:       'allPoems',
  tradition:  'allTraditions',
  myth:       'allMythologies',
  art:        'allArts',
  war:        'allWars',
  figure:     'allFigures',
  era:        'timeline',
  event:      'crossReference',
}

/** PathId → 板块显示信息 */
interface SectorMeta { label: string; color: string; emoji: string; kind?: FavoriteKind }

const SECTOR_INFO: Record<string, SectorMeta> = {
  timeline:        { label: '朝代',     color: '#c89a5b', emoji: '📜' },
  allFigures:      { label: '人物',     color: '#9b7eb6', emoji: '👥', kind: 'figure' },
  allWars:         { label: '战争',     color: '#b85450', emoji: '⚔️', kind: 'war' },
  allCultures:     { label: '文化',     color: '#5b9bc8', emoji: '🏛️', kind: 'art' },
  allGeography:    { label: '地理',     color: '#5bc89a', emoji: '🗺️' },
  allPoems:        { label: '诗词',     color: '#c89a8a', emoji: '📜', kind: 'poem' },
  civilizations:   { label: '文明',     color: '#d4a85b', emoji: '🏛️' },
  allArts:         { label: '艺术',     color: '#e879b9', emoji: '🎨', kind: 'art' },
  allMythologies:  { label: '神话',     color: '#a07050', emoji: '🐉', kind: 'myth' },
  allTraditions:   { label: '传统',     color: '#d4856a', emoji: '🏮', kind: 'tradition' },
  worldHistory:    { label: '世界史',   color: '#d4a85b', emoji: '🌍' },
  allMusic:        { label: '音乐',     color: '#9c5bb8', emoji: '🎵', kind: 'musicItem' },
  allThoughts:     { label: '思想',     color: '#9b7eb6', emoji: '💡', kind: 'thinker' },
  allReligion:     { label: '宗教',     color: '#5b9bc8', emoji: '🛕', kind: 'religion' },
  allTechnology:   { label: '科技',     color: '#d4a85b', emoji: '⚙️', kind: 'technology' },
  review:          { label: '复习',     color: '#9bc89a', emoji: '🔁' },
  timeTravel:      { label: '穿越',     color: '#d4856a', emoji: '🎭' },
  allQuestions:    { label: '题目',     color: '#9b7eb6', emoji: '💭' },
  learningCenter:  { label: '学习',     color: '#6b46c1', emoji: '🎓' },
}

/** 用于 Overview tab：15 个有数据板块 */
const VISIBLE_SECTORS: { id: PathId; total: number }[] = [
  { id: 'timeline',       total: 36 },
  { id: 'allFigures',     total: 26 },
  { id: 'allWars',        total: 56 },
  { id: 'allCultures',    total: 176 },
  { id: 'allGeography',   total: 72 },
  { id: 'allPoems',       total: 100 },
  { id: 'civilizations',  total: 15 },
  { id: 'allArts',        total: 60 },
  { id: 'allMythologies', total: 78 },
  { id: 'allTraditions',  total: 98 },
  { id: 'worldHistory',   total: 161 },
  { id: 'allMusic',       total: 130 },
  { id: 'allThoughts',    total: THINKERS.length },
  { id: 'allReligion',    total: RELIGIONS.length },
  { id: 'allTechnology',  total: TECHNOLOGIES.length },
]

function relTime(at: number): string {
  const diff = Date.now() - at
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  return `${Math.floor(diff / 86_400_000)} 天前`
}

export default function LearningCenterOverview({ isActive, onClose }: Props) {
  const [tab, setTab] = useState<TabId>(loadSavedTab)

  // tab 切换时持久化到 sessionStorage（用户从"推荐"跳转出去再回来时能恢复）
  useEffect(() => {
    sessionStorage.setItem(TAB_STORAGE_KEY, tab)
  }, [tab])

  const toolbar = (
    <div className="flex flex-wrap items-center gap-1">
      {TAB_LIST.map(t => (
        <button
          key={t.id}
          onClick={() => {
            audioEngine.playSelect()
            setTab(t.id)
          }}
          className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
            tab === t.id
              ? 'bg-vermilion-700/40 text-vermilion-300 border border-bronze-600/40'
              : 'bg-ink-700/40 text-ink-300 hover:bg-ink-600/60'
          }`}
        >
          {t.icon} {t.label}
        </button>
      ))}
    </div>
  )

  return (
    <ModalShell
      isOpen={isActive}
      onClose={onClose}
      innerClassName="!max-w-6xl !w-full !bg-ink-900 !border-vermilion-500/40"
      ariaLabel="学习中心"
    >
      <OverviewLayout
        emoji="🎓"
        title="学习中心"
        subtitle="18 板块学习总览 · 智能推荐 · 掌握度 · 收藏 · 活动统计"
        onClose={onClose}
        toolbar={toolbar}
        headerBorderClass="border-vermilion-500/40"
      >
        {tab === 'overview' && <OverviewTab />}
        {tab === 'recommend' && <RecommendTab />}
        {tab === 'mastery' && <MasteryTab />}
        {tab === 'favorites' && <FavoritesTab />}
        {tab === 'cards' && <CardsTab />}
        {tab === 'stats' && <StatsTab />}
      </OverviewLayout>
    </ModalShell>
  )
}

// ====================== Tabs ======================

function OverviewTab() {
  const events = useLearningActivityStore(s => s.events)
  const getSectorProgress = useLearningActivityStore(s => s.getSectorProgress)
  const streak = useLearningActivityStore(s => s.getStreak)()

  const sectorStats = VISIBLE_SECTORS.map(s => {
    const progress = getSectorProgress(s.id, s.total)
    return { id: s.id, ...progress, meta: SECTOR_INFO[s.id] }
  })

  const recent = events.slice(-8).reverse()

  return (
    <div className="space-y-6">
      {/* 顶部指标卡 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard label="连续打卡" value={`🔥 ${streak}`} sub="天" />
        <MetricCard label="总活动" value={String(events.length)} sub="次事件" />
        <MetricCard
          label="已学板块"
          value={String(sectorStats.filter(s => s.viewed > 0).length)}
          sub={`/ ${sectorStats.length}`}
        />
        <MetricCard
          label="总掌握"
          value={String(sectorStats.reduce((sum, s) => sum + s.mastered, 0))}
          sub={`/ ${sectorStats.reduce((sum, s) => sum + s.total, 0)}`}
        />
      </div>

      {/* 板块掌握度环形图 */}
      <section>
        <h3 className="font-serif text-bone text-lg mb-3 tracking-wider">🎯 板块掌握度</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {sectorStats.map(s => (
            <div key={s.id} className="flex flex-col items-center">
              <MasteryRing
                percent={s.percent}
                label={s.meta?.label ?? s.id}
                color={s.meta?.color ?? '#9b7eb6'}
                emoji={s.meta?.emoji}
                size={84}
              />
              <div className="text-[10px] text-ink-400 mt-1 tabular-nums">
                {s.mastered}/{s.total}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 最近活动 */}
      <section>
        <h3 className="font-serif text-bone text-lg mb-3 tracking-wider">📜 最近活动</h3>
        {recent.length === 0 ? (
          <div className="text-sm text-ink-400 py-4 text-center">还没有学习活动 · 浏览任意板块后这里会出现记录</div>
        ) : (
          <div className="space-y-1">
            {recent.map(e => {
              const meta = SECTOR_INFO[e.sector]
              return (
                <div key={e.id} className="flex items-baseline gap-3 text-xs px-2 py-1.5 rounded hover:bg-ink-700/40">
                  <span className="text-ink-400 tabular-nums w-20 shrink-0">{relTime(e.at)}</span>
                  <span className="shrink-0">{meta?.emoji ?? '📚'}</span>
                  <span className="text-ink-300">{meta?.label ?? e.sector}</span>
                  <span className="text-ink-500 shrink-0">·</span>
                  <span className="text-parchment-50 truncate">{resolveTitle(e.sector, e.itemId)}</span>
                  <span className="ml-auto text-[10px] text-ink-500 uppercase">{e.kind}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

function RecommendTab() {
  const rec = useCrossSectorRecommendation()
  const jumpToItem = useJumpToItem({ fromLearningCenter: true })

  // 多条候选（用 sector 池但挑出 3-5 个不同板块的代表）
  const candidates = useMemo(() => {
    if (!rec) return []
    const items: { sector: PathId; itemId: string; title: string; reason: string }[] = [rec]
    // 简单拼接：每个其他板块挑第 1 个未掌握 item 作为补充
    const sectors: { sector: PathId; pool: { id: string; title: string }[] }[] = [
      { sector: 'allThoughts', pool: THINKERS.map(t => ({ id: t.id, title: t.name })) },
      { sector: 'allReligion', pool: RELIGIONS.map(r => ({ id: r.id, title: r.name })) },
      { sector: 'allTechnology', pool: TECHNOLOGIES.map(t => ({ id: t.id, title: t.name })) },
      { sector: 'allMusic', pool: MUSIC.map(m => ({ id: m.id, title: m.name })) },
      { sector: 'allPoems', pool: POEMS.map(p => ({ id: p.id, title: p.title })) },
      { sector: 'allMythologies', pool: MYTHOLOGIES.map(m => ({ id: m.id, title: m.title })) },
      { sector: 'allTraditions', pool: TRADITIONS.map(t => ({ id: t.id, title: t.title })) },
    ]
    for (const s of sectors) {
      if (items.length >= 6) break
      if (items.some(i => i.sector === s.sector)) continue
      const pick = s.pool[Math.floor(Math.random() * Math.min(8, s.pool.length))]
      if (pick) items.push({ sector: s.sector, itemId: pick.id, title: pick.title, reason: `${SECTOR_INFO[s.sector]?.label ?? s.sector} 入门推荐` })
    }
    return items
  }, [rec])

  if (candidates.length === 0) {
    return <div className="text-sm text-ink-400 py-8 text-center">暂无推荐 · 开始浏览任意板块后这里会出现智能推荐</div>
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-ink-400 mb-2">基于近期学习活动智能生成 · 点击进入对应板块详情</p>
      {candidates.map((c, i) => {
        const meta = SECTOR_INFO[c.sector]
        return (
          <button
            key={`${c.sector}-${c.itemId}-${i}`}
            onClick={() => jumpToItem(c.sector, c.itemId)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-ink-700/40 hover:bg-ink-600/60 border border-ink-600/40 hover:border-vermilion-500/60 transition-all text-left"
          >
            <span className="text-2xl shrink-0">{meta?.emoji ?? '🎯'}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-[10px] px-1.5 py-0.5 rounded-lg shrink-0" style={{
                  background: (meta?.color ?? '#9b7eb6') + '20',
                  color: meta?.color ?? '#9b7eb6',
                  border: `1px solid ${meta?.color ?? '#9b7eb6'}60`,
                }}>{meta?.label ?? c.sector}</span>
                <span className="font-serif text-bone text-base truncate">{c.title}</span>
              </div>
              <div className="text-xs text-ink-300 truncate">{c.reason}</div>
            </div>
            <span className="text-vermilion-400 shrink-0">→</span>
          </button>
        )
      })}
    </div>
  )
}

function MasteryTab() {
  const events = useLearningActivityStore(s => s.events)
  const getMastery = useLearningActivityStore(s => s.getMastery)
  const [filter, setFilter] = useState<'all' | 'unseen' | 'viewed' | 'reviewed' | 'mastered'>('all')

  const sectorsWithItems: { id: PathId; pool: { id: string; title: string }[] }[] = useMemo(() => [
    { id: 'allThoughts', pool: THINKERS.map(t => ({ id: t.id, title: t.name })) },
    { id: 'allReligion', pool: RELIGIONS.map(r => ({ id: r.id, title: r.name })) },
    { id: 'allTechnology', pool: TECHNOLOGIES.map(t => ({ id: t.id, title: t.name })) },
    { id: 'allMusic', pool: MUSIC.map(m => ({ id: m.id, title: m.name })) },
    { id: 'allPoems', pool: POEMS.map(p => ({ id: p.id, title: p.title })) },
    { id: 'allMythologies', pool: MYTHOLOGIES.map(m => ({ id: m.id, title: m.title })) },
    { id: 'allTraditions', pool: TRADITIONS.map(t => ({ id: t.id, title: t.title })) },
  ], [])

  const grouped = useMemo(() => {
    return sectorsWithItems.map(s => {
      const items = s.pool.map(it => ({
        id: it.id,
        title: it.title,
        mastery: getMastery(s.id, it.id),
      }))
      return { ...s, items }
    })
  }, [sectorsWithItems, getMastery, events])

  const filtered = filter === 'all' ? grouped : grouped.map(g => ({
    ...g,
    items: g.items.filter(i => i.mastery === filter),
  })).filter(g => g.items.length > 0)

  const filterBtn = (id: typeof filter, label: string, color: string) => (
    <button
      key={id}
      onClick={() => setFilter(id)}
      className={`px-2.5 py-1 rounded-full text-[10px] transition-colors ${
        filter === id ? 'border' : 'bg-ink-700/40 text-ink-300 hover:bg-ink-600/60'
      }`}
      style={filter === id ? { background: color + '20', color, borderColor: color + '60' } : undefined}
    >
      {label}
    </button>
  )

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-4 flex-wrap">
        {filterBtn('all', '全部', '#9b7eb6')}
        {filterBtn('unseen', '未见过', '#9ca3af')}
        {filterBtn('viewed', '仅浏览', '#5b9bc8')}
        {filterBtn('reviewed', '复习过', '#d4a85b')}
        {filterBtn('mastered', '已掌握', '#5bc89a')}
      </div>
      <div className="space-y-4">
        {filtered.map(g => {
          const meta = SECTOR_INFO[g.id]
          return (
            <section key={g.id}>
              <h4 className="font-serif text-sm text-bone mb-2 flex items-center gap-2">
                <span>{meta?.emoji}</span>
                <span>{meta?.label}</span>
                <span className="text-ink-500 text-xs">· {g.items.length} 项</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                {g.items.slice(0, 16).map(it => {
                  const c = it.mastery === 'mastered' ? '#5bc89a'
                    : it.mastery === 'reviewed' ? '#d4a85b'
                    : it.mastery === 'viewed' ? '#5b9bc8'
                    : '#4b5563'
                  return (
                    <div
                      key={it.id}
                      className="px-2 py-1.5 rounded text-xs truncate flex items-center gap-1.5"
                      style={{ background: c + '15', color: c, border: `1px solid ${c}40` }}
                      title={`${it.title} · ${it.mastery}`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: c }} />
                      <span className="truncate text-parchment-50">{it.title}</span>
                    </div>
                  )
                })}
                {g.items.length > 16 && (
                  <div className="text-xs text-ink-500 px-2 py-1.5">+{g.items.length - 16} 更多</div>
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function FavoritesTab() {
  const totalCount = useFavoritesStore(s => s.totalCount())
  const listByKind = useFavoritesStore(s => s.listByKind)

  // 12 kinds
  const KINDS: FavoriteKind[] = ['thinker', 'religion', 'technology', 'musicItem', 'poem', 'tradition', 'myth', 'art', 'war', 'figure', 'era', 'event']

  if (totalCount === 0) {
    return (
      <div className="text-sm text-ink-400 py-8 text-center">
        还没有收藏 · 在任意板块详情页点 ⭐ 即可加入收藏
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="text-xs text-ink-400">共 {totalCount} 项收藏 · 按板块分组</div>
      <div className="space-y-3">
        {KINDS.map(k => {
          const ids = listByKind(k)
          if (ids.length === 0) return null
          const labelByKind: Record<FavoriteKind, string> = {
            thinker: '思想家', religion: '宗教', technology: '科技',
            musicItem: '音乐', poem: '诗词', tradition: '传统',
            myth: '神话', art: '艺术', war: '战争',
            figure: '人物', era: '朝代', event: '事件',
          }
          return (
            <section key={k}>
              <h4 className="font-serif text-sm text-bone mb-1.5 flex items-center gap-2">
                <span>⭐</span>
                <span>{labelByKind[k]}</span>
                <span className="text-ink-500 text-xs">· {ids.length}</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {ids.map(id => (
                  <span key={id} className="px-2 py-1 rounded-full text-xs bg-ink-700/60 border border-ink-600 text-parchment-50/85" title={id}>
                    {resolveTitle(KIND_TO_SECTOR[k], id)}
                  </span>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function StatsTab() {
  const events = useLearningActivityStore(s => s.events)
  const goal = useLearningPathStore(s => s.progressByPath)

  const totalVisited = Object.values(goal).reduce(
    (sum, p: any) => {
      const arr = p.visitedEraIds ?? p.visitedFigureIds ?? p.visitedMythIds
        ?? p.visitedLessonIds ?? p.visitedWorldLessonIds ?? p.visitedSectionIds
        ?? p.visitedItemIds ?? []
      return sum + arr.length
    }, 0,
  )

  return (
    <div className="space-y-6">
      <ActivityChart days={14} />
      <ActivityChart days={30} color="#9b7eb6" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-4 border-t border-ink-700/40">
        <MetricCard label="总事件" value={String(events.length)} sub="activity stream" />
        <MetricCard label="累计浏览 item" value={String(totalVisited)} sub="跨板块合计" />
        <MetricCard label="板块参与" value={String(Object.values(events.reduce((acc, e) => {
          acc[e.sector] = (acc[e.sector] ?? 0) + 1
          return acc
        }, {} as Record<string, number>)).length)} sub="个板块有活动" />
      </div>
    </div>
  )
}

function CardsTab() {
  // 13 种 kind 的卡片统计
  const allCards = useCardsStore(s => s.cards)
  const addCards = useCardsStore(s => s.addCards)
  const removeCard = useCardsStore(s => s.removeCard)

  // 列表 / 鞋盒视图切换
  const [view, setView] = useState<'list' | 'box'>('box')

  // 当前展开的卡片 id（用于显示答案 —— Nicky Case: 先回忆再看答案）
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set())
  const toggleReveal = (id: string) => {
    setRevealedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const cardList = Object.values(allCards)
  const totalCount = cardList.length
  // isDue 现在依赖 now，但 since Date.now 每次 render 都不一样，
  // 改成基于 card.nextReviewAt 静态判断（nextReviewAt <= 上次锁定的"现在"）；
  // 这里把"现在"用最近一张卡的 nextReviewAt 上界估算，简单起见用 max(0) 即到期即新卡
  const dueCount = cardList.filter(c => c.nextReviewAt <= Date.now()).length
  const masteredCount = cardList.filter(c => c.interval >= 21).length  // 21+ 天算掌握

  // 按 kind 聚合
  const byKind = useMemo(() => {
    const acc: Record<CardKind, number> = {
      era: 0, event: 0, figure: 0,
      poem: 0, myth: 0, thought: 0, religion: 0, technology: 0,
      war: 0, culture: 0, art: 0, worldHistory: 0, place: 0, civilization: 0, tradition: 0, music: 0,
      quickEvent: 0,
    }
    for (const c of cardList) acc[c.source.kind]++
    return acc
  }, [cardList])

  const handleFillKind = (kind: CardKind) => {
    const inputs = generateAllForKind(kind)
    if (inputs.length === 0) {
      alert(`${CARD_KIND_LABELS[kind]} 暂无数据可生成`)
      return
    }
    addCards(inputs)
  }

  /** 一键清空所有卡（用于重新生成新模板的卡） */
  const handleClearAll = () => {
    if (cardList.length === 0) {
      alert('卡片库为空，无需清空')
      return
    }
    if (!confirm(`确定清空所有 ${cardList.length} 张卡？\n\n清空后需要重新点击各 kind 的"🪄 补全"按钮重新生成。`)) return
    // 逐个删除（store 没有批量删所有）
    for (const c of cardList) removeCard(c.id)
  }

  return (
    <div className="space-y-4">
      {/* 顶部指标 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard label="总卡片" value={String(totalCount)} sub="已生成" />
        <MetricCard label="今日到期" value={String(dueCount)} sub="待复习" />
        <MetricCard label="已掌握" value={String(masteredCount)} sub="≥21 天" />
        <MetricCard label="覆盖 kind" value={String(Object.values(byKind).filter(v => v > 0).length)} sub={`/ 13`} />
      </div>

      {cardList.length > 0 && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-900/20 border border-amber-700/40">
          <div className="text-xs text-amber-200">
            💡 卡片模板已升级为"小卡片"原则（答 = 一句话 / 一个时间 / 一个地点）· 旧的整段描述卡建议清空后重新生成
          </div>
          <button
            onClick={handleClearAll}
            className="px-3 py-1 text-xs rounded bg-red-900/40 hover:bg-red-900/60 border border-red-700/50 text-red-200 transition-colors"
            title="清空所有卡以便用新模板重新生成"
          >
            🗑 清空所有卡
          </button>
        </div>
      )}

      <div className="text-xs text-ink-400 leading-relaxed px-1">
        💡 应用 <a className="text-vermilion-300 underline" href="https://ncase.me/remember/zh.html" target="_blank" rel="noreferrer">Nicky Case 间隔重复法</a>：
        点击"补全"可一键为该板块生成 Q→A 卡片；回到 Dashboard 点"🎯 今日复习"卡片即可按 SM-2 算法复习。
      </div>

      {/* 13 种 kind 分组 */}
      <section>
        <h3 className="font-serif text-bone text-lg mb-3 tracking-wider">📚 13 种 kind 卡片库</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {(Object.keys(CARD_KIND_LABELS) as CardKind[]).map(kind => {
            const count = byKind[kind]
            const label = CARD_KIND_LABELS[kind]
            const emoji = CARD_KIND_EMOJI[kind]
            return (
              <div
                key={kind}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-ink-700/40 border border-ink-600/40 hover:border-vermilion-500/40 transition-colors"
              >
                <span className="text-2xl shrink-0">{emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-bone font-serif">{label}</div>
                  <div className="text-[10px] text-ink-400">{count > 0 ? `${count} 张卡片` : '暂无'}</div>
                </div>
                <button
                  onClick={() => handleFillKind(kind)}
                  className="px-2.5 py-1 text-xs rounded bg-violet-700/30 hover:bg-violet-700/50 border border-violet-600/50 text-violet-200 transition-colors"
                  title="批量生成所有该 kind 的 Q→A 卡片"
                >
                  🪄 补全
                </button>
              </div>
            )
          })}
        </div>
      </section>

      {/* 视图切换 */}
      {cardList.length > 0 && (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setView('box')}
            className={`px-2.5 py-1 rounded-full text-[10px] transition-colors ${
              view === 'box'
                ? 'bg-violet-700/40 border border-violet-600/40 text-violet-200'
                : 'bg-ink-700/40 text-ink-300 hover:bg-ink-600/60 border border-transparent'
            }`}
          >
            🗳️ 鞋盒视图
          </button>
          <button
            onClick={() => setView('list')}
            className={`px-2.5 py-1 rounded-full text-[10px] transition-colors ${
              view === 'list'
                ? 'bg-violet-700/40 border border-violet-600/40 text-violet-200'
                : 'bg-ink-700/40 text-ink-300 hover:bg-ink-600/60 border border-transparent'
            }`}
          >
            📃 列表视图
          </button>
          <span className="text-[10px] text-ink-500 ml-2">
            {view === 'box' ? 'Nicky Case 鞋盒法：按 SM-2 间隔分箱 · 答对右移，答错左移' : '按生成时间倒序'}
          </span>
        </div>
      )}

      {/* 鞋盒视图 */}
      {cardList.length > 0 && view === 'box' && (
        <ShoeboxView
          cards={cardList}
          revealedIds={revealedIds}
          onToggleReveal={toggleReveal}
          onRemove={(id) => { const n = new Set(revealedIds); n.delete(id); setRevealedIds(n); removeCard(id) }}
          onReviewBucket={(bucketKey, label) => {
            const moved = useCardsStore.getState().markBucketDue(bucketKey)
            if (moved > 0) {
              alert(`已把 ${moved} 张"${label}"卡片加入"今日到期"格。\n请去"复习"tab 一键清空它们！`)
            }
          }}
        />
      )}

      {/* 最近生成的卡 */}
      {cardList.length > 0 && view === 'list' && (
        <section>
          <h3 className="font-serif text-bone text-lg mb-3 tracking-wider">📇 最近卡片（按时间）</h3>
          <p className="text-[10px] text-ink-400 mb-2">提示：先在心里回忆答案，再点"显示答案"对照 · 列表中不直接显示答案，强迫主动回忆</p>
          <div className="space-y-1 max-h-[400px] overflow-y-auto scrollbar-thin">
            {cardList
              .slice()
              .sort((a, b) => b.createdAt - a.createdAt)
              .slice(0, 30)
              .map(c => {
                const revealed = revealedIds.has(c.id)
                return (
                  <div
                    key={c.id}
                    className="flex items-start gap-2 px-3 py-2 rounded-lg bg-ink-800/40 border border-ink-700/40 hover:border-ink-600 group"
                  >
                    <span className="text-lg shrink-0">{CARD_KIND_EMOJI[c.source.kind]}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-ink-300">
                        <span className="px-1.5 py-0.5 rounded bg-violet-700/30 border border-violet-600/40 text-violet-200 mr-1.5">
                          {CARD_KIND_LABELS[c.source.kind]}
                        </span>
                        <span className="text-ink-400">{c.template ?? '手动'}</span>
                        <span className="text-ink-500 ml-2">
                          {c.interval === 0 && c.repetitions === 0 ? '新卡' :
                            c.interval === 1 ? '明天复习' :
                            `${c.interval} 天后复习`}
                        </span>
                      </div>
                      <div className="text-sm text-bone mt-0.5">{c.front}</div>
                      {revealed ? (
                        <div className="text-xs text-emerald-300 mt-1 px-2 py-1 rounded bg-emerald-900/20 border border-emerald-700/40">
                          ✅ {c.back}
                        </div>
                      ) : (
                        <button
                          onClick={() => toggleReveal(c.id)}
                          className="text-[11px] text-ink-400 hover:text-vermilion-300 transition-colors mt-1 px-2 py-0.5 rounded border border-dashed border-ink-600 hover:border-vermilion-500/60"
                        >
                          👁️ 显示答案
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        const next = new Set(revealedIds)
                        next.delete(c.id)
                        setRevealedIds(next)
                        removeCard(c.id)
                      }}
                      className="opacity-0 group-hover:opacity-100 text-ink-400 hover:text-red-400 transition-all text-sm shrink-0"
                      title="删除"
                    >
                      ✕
                    </button>
                  </div>
                )
              })}
            {cardList.length > 30 && (
              <div className="text-xs text-ink-500 text-center py-1">+{cardList.length - 30} 更多</div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

/**
 * ShoeboxView —— Nicky Case 鞋盒法的可视化呈现
 *
 * 6 个箱子按 SM-2 间隔分桶（不是按日历）：
 *  - 📥 今日到期（due = now）：到期 / 新卡
 *  - ⏰ 1~6 天内到期（间隔 1~6）：近期复习
 *  - 📅 7~20 天内到期（间隔 7~20）：本周复习
 *  - ✅ 21~60 天（间隔 21~60）：已掌握
 *  - 🏆 60+ 天：长期掌握
 *  - ❓ 未生成：所有数据源但还没生成卡的（提示可补全）
 *
 * 每张卡显示 front 摘要；hover/click 显示答案（参考 Nicky Case 主动回忆原则）
 */
function ShoeboxView({ cards, revealedIds, onToggleReveal, onRemove, onReviewBucket }: {
  cards: ReturnType<typeof useCardsStore.getState>['cards'][string][]
  revealedIds: Set<string>
  onToggleReveal: (id: string) => void
  onRemove: (id: string) => void
  /** 主动复习某桶：把该桶所有卡的 nextReviewAt 设为 now（强制到期） */
  onReviewBucket: (bucketKey: 'today' | 'soon' | 'week' | 'mastered' | 'longterm', label: string) => void
}) {
  const now = Date.now()

  // 按 SM-2 interval 分桶（每桶存的是 string id 数组）
  const buckets = useMemo(() => {
    const acc: Record<string, string[]> = {
      today: [], soon: [], week: [], mastered: [], longterm: [],
    }
    for (const c of cards) {
      if (c.nextReviewAt <= now) acc.today.push(c.id)
      else if (c.interval <= 6) acc.soon.push(c.id)
      else if (c.interval <= 20) acc.week.push(c.id)
      else if (c.interval <= 60) acc.mastered.push(c.id)
      else acc.longterm.push(c.id)
    }
    return acc
  }, [cards, now])

  // 卡片快速查找
  const cardMap = useMemo(() => {
    const m = new Map<string, typeof cards[number]>()
    for (const c of cards) m.set(c.id, c)
    return m
  }, [cards])

  type BucketKey = 'today' | 'soon' | 'week' | 'mastered' | 'longterm'
  const boxes: { key: BucketKey; label: string; emoji: string; color: string; intervalLabel: string }[] = [
    { key: 'today',     label: '今日到期',  emoji: '📥', color: '#b85450', intervalLabel: '现在复习' },
    { key: 'soon',      label: '1~6 天',   emoji: '⏰', color: '#d4856a', intervalLabel: '近期复习' },
    { key: 'week',      label: '7~20 天',  emoji: '📅', color: '#d4a85b', intervalLabel: '本周复习' },
    { key: 'mastered',  label: '21~60 天', emoji: '✅', color: '#5bc89a', intervalLabel: '已掌握' },
    { key: 'longterm',  label: '60+ 天',   emoji: '🏆', color: '#5b9bc8', intervalLabel: '长期掌握' },
  ]

  return (
    <section>
      <div className="text-xs text-ink-400 mb-2">
        按 SM-2 interval 分箱 · 答对往右移一格，答错回到"今日到期" · 格子越多 = 掌握越牢
      </div>
      <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
        {boxes.map(box => {
          const ids = buckets[box.key]
          return (
            <div
              key={box.key}
              className="rounded-lg border-2 overflow-hidden"
              style={{ borderColor: box.color + '60', background: box.color + '10' }}
            >
              {/* 格子标题 */}
              <div
                className="px-2.5 py-2 flex items-center justify-between"
                style={{ background: box.color + '30' }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-base">{box.emoji}</span>
                  <span className="text-xs font-serif text-bone">{box.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded tabular-nums"
                    style={{ background: box.color + '40', color: box.color }}
                  >
                    {ids.length}
                  </span>
                  {ids.length > 0 && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onReviewBucket(box.key, box.label) }}
                      className="text-[10px] px-1.5 py-0.5 rounded border bg-ink-800/80 hover:bg-ink-700 text-bone border-ink-600 hover:border-vermilion-500/60 transition-colors"
                      title={`把本箱 ${ids.length} 张卡片立即加入复习队列`}
                    >
                      ▶ 复习
                    </button>
                  )}
                </div>
              </div>
              <div className="text-[9px] text-ink-400 px-2.5 py-1 border-b border-ink-700/40">
                {box.intervalLabel}
              </div>

              {/* 卡片堆（迷你） */}
              <div className="p-1.5 space-y-1 min-h-[80px] max-h-[260px] overflow-y-auto scrollbar-thin">
                {ids.length === 0 ? (
                  <div className="text-[10px] text-ink-500 italic px-2 py-2 text-center">
                    （空）
                  </div>
                ) : (
                  ids.slice(0, 8).map(id => {
                    const c = cardMap.get(id)
                    if (!c) return null
                    const revealed = revealedIds.has(id)
                    return (
                      <div
                        key={id}
                        className="group rounded px-2 py-1.5 bg-ink-800/80 border border-ink-700/60 hover:border-vermilion-500/60 transition-all cursor-pointer"
                        onClick={() => onToggleReveal(id)}
                        title={c.front}
                      >
                        <div className="flex items-baseline gap-1">
                          <span className="text-[10px] shrink-0">{CARD_KIND_EMOJI[c.source.kind]}</span>
                          <div className="text-[11px] text-bone truncate flex-1">
                            {c.front}
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); onRemove(id) }}
                            className="opacity-0 group-hover:opacity-100 text-ink-500 hover:text-red-400 text-[10px] transition-all shrink-0"
                            title="删除"
                          >
                            ✕
                          </button>
                        </div>
                        {revealed && (
                          <div className="text-[10px] text-emerald-300 mt-1 px-1.5 py-0.5 rounded bg-emerald-900/30 border border-emerald-700/40">
                            {c.back}
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
                {ids.length > 8 && (
                  <div className="text-[10px] text-ink-500 text-center py-0.5">+{ids.length - 8}</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="px-4 py-3 rounded-lg bg-ink-700/40 border border-ink-600/40">
      <div className="text-[10px] text-ink-400 uppercase tracking-wider mb-1">{label}</div>
      <div className="flex items-baseline gap-1">
        <span className="font-serif text-2xl text-bone tabular-nums">{value}</span>
        {sub && <span className="text-[10px] text-ink-400">{sub}</span>}
      </div>
    </div>
  )
}