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
import { useMemo, useState } from 'react'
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
import MasteryRing from './MasteryRing'
import ActivityChart from './ActivityChart'
import { useCrossSectorRecommendation } from '@/hooks/useCrossSectorRecommendation'
import { useJumpToItem } from '@/hooks/useJumpToItem'

interface Props {
  isActive: boolean
  onClose: () => void
}

type TabId = 'overview' | 'recommend' | 'mastery' | 'favorites' | 'stats'

const TAB_LIST: { id: TabId; label: string; icon: string }[] = [
  { id: 'overview',   label: '总览',   icon: '📊' },
  { id: 'recommend',  label: '推荐',   icon: '🎯' },
  { id: 'mastery',    label: '掌握度', icon: '🎓' },
  { id: 'favorites',  label: '收藏',   icon: '⭐' },
  { id: 'stats',      label: '统计',   icon: '📈' },
]

const POEMS = (poemsData as unknown as { poems: { id: string; title: string }[] }).poems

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
  const [tab, setTab] = useState<TabId>('overview')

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
                  <span className="text-parchment-50 truncate">{e.itemId}</span>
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
  const jumpToItem = useJumpToItem()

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
                  <span key={id} className="px-2 py-1 rounded-full text-xs bg-ink-700/60 border border-ink-600 text-parchment-50/85">
                    {id}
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