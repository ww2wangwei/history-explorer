/**
 * MusicOverview — 全音乐板块（4 级导航）
 *
 * L1 主类大卡：3 大类（古典 / 流行 / 摇滚）
 * L2 子分类网格：该主类下的子分类（时期 / 流派 / 地区）
 * L3 子分类详情：子分类介绍 + 该子分类的代表人物/作品网格
 * L4 人物/作品详情：富内容 modal
 *
 * 与 全思想 / 全科技 / 全宗教 风格保持一致：
 *   - ModalShell + OverviewLayout + OverviewSearch + OverviewRichContent
 *   - 复用 audioEngine 触发预览
 */
import { useMemo, useState, useEffect } from 'react'
import OverviewLayout from '@/components/ui/OverviewLayout'
import OverviewSearch from '@/components/ui/OverviewSearch'
import EmptyState from '@/components/ui/EmptyState'
import {
  MUSIC, MUSIC_CATEGORIES, MUSIC_CATEGORY_INTROS,
  MUSIC_SUBCATEGORIES, MUSIC_SUBCATEGORY_INTROS,
  type MusicItem, type MusicTrack, type MusicCategoryId, type MusicCategoryIntro,
  type MusicSubCategoryId, type MusicSubCategoryIntro, type MusicSubCategory,
} from '@/data/allMusic'
import { bingImage } from '@/utils/geoImage'
import { resolveAsset } from '@/utils/asset'
import { audioEngine } from '@/utils/audioEngine'
import ModalShell from '@/components/ui/Modal'
import { OverviewRichContent } from '@/components/ui/OverviewRichContent'
import { useLearningActivityStore } from '@/store/useLearningActivityStore'
import { useLearningPathStore } from '@/store/useLearningPathStore'
import { useFavoritesStore } from '@/store/useFavoritesStore'
import DetailNavButtons from '@/components/ui/DetailNavButtons'
import TTSButton from '@/components/ui/TTSButton'
import BulkGenerateButton from '@/components/Flashcards/BulkGenerateButton'
import CrossSectorRecommendationCard from '@/components/CrossSectorRecommendationCard'
import RelatedChip from '@/components/ui/RelatedChip'
import { lookupSectorByItemId } from '@/utils/lookupSectorByItemId'
import { useJumpToItem } from '@/hooks/useJumpToItem'
import { renderInline } from '@/lib/inlineMd'

/** 把含 **bold** 的字符串解析为 React 节点（与 OverviewRichContent.Md 行为一致） */
function Md({ text }: { text?: string }) {
  if (!text) return null
  return <>{renderInline(text)}</>
}

interface Props {
  isActive: boolean
  onClose: () => void
}

const DEFAULT_BGM = resolveAsset('/bgm/chinese-theme.mp3')

export default function MusicOverview({ isActive, onClose }: Props) {
  // ===== Hooks 必须无条件放在最顶层 =====
  const [selectedCategory, setSelectedCategory] = useState<MusicCategoryId | null>(null)
  const [selectedSubCategory, setSelectedSubCategory] = useState<MusicSubCategoryId | null>(null)
  const [query, setQuery] = useState('')
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)

  // 接收来自全局搜索的 pending item
  useEffect(() => {
    if (!isActive) return
    const pending = sessionStorage.getItem('pendingSelectItemId')
    if (pending) {
      const m = MUSIC.find(x => x.id === pending)
      if (m) {
        // 跳到对应 subCategory + 选中
        setSelectedCategory(m.category as MusicCategoryId)
        if (m.subCategory) setSelectedSubCategory(m.subCategory)
        setSelectedItemId(pending)
        sessionStorage.removeItem('pendingSelectItemId')
      }
    }
  }, [isActive])

  // L3 该子分类下的所有条目（始终计算，避免 hooks 顺序变化）
  const items = useMemo(
    () => (selectedSubCategory ? MUSIC.filter(m => m.subCategory === selectedSubCategory) : []),
    [selectedSubCategory],
  )

  // L3 搜索过滤后的条目
  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    if (!q) return items
    return items.filter(m =>
      m.name.toLowerCase().includes(q) ||
      (m.westernName?.toLowerCase().includes(q) ?? false) ||
      m.summary.toLowerCase().includes(q) ||
      m.region.toLowerCase().includes(q) ||
      m.tags.some(t => t.toLowerCase().includes(q))
    )
  }, [items, query])

  // 派生值（不算 hook，直接计算）
  const categoryIntro = selectedCategory
    ? MUSIC_CATEGORY_INTROS.find(c => c.id === selectedCategory) ?? null
    : null

  const subCategory = selectedSubCategory
    ? MUSIC_SUBCATEGORIES.find(s => s.id === selectedSubCategory) ?? null
    : null

  const subIntro = selectedSubCategory
    ? MUSIC_SUBCATEGORY_INTROS.find(s => s.id === selectedSubCategory) ?? null
    : null

  const selectedItem = selectedItemId ? MUSIC.find(m => m.id === selectedItemId) ?? null : null

  const handleClose = () => {
    if (selectedItemId) {
      audioEngine.playModalClose()
      setSelectedItemId(null)
      return
    }
    if (selectedSubCategory) {
      setSelectedSubCategory(null)
      setQuery('')
      return
    }
    if (selectedCategory) {
      setSelectedCategory(null)
      return
    }
    onClose()
  }

  // ===== L1：主类大卡 =====
  if (!selectedCategory) {
    return (
      <ModalShell
        isOpen={isActive}
        onClose={handleClose}
        innerClassName="!max-w-6xl !w-full !bg-ink-900 !border-vermilion-500/40"
        ariaLabel="全音乐"
      >
        <OverviewLayout
          emoji="🎵"
          title="全音乐"
          subtitle={`古典 · 流行 · 摇滚 — 三大类精选 · 共 ${MUSIC.length} 位人物 / 名曲`}
          onClose={onClose}
          headerBorderClass="border-vermilion-500/40"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {MUSIC_CATEGORIES.map(c => {
              const subCount = MUSIC_SUBCATEGORIES.filter(s => s.parentId === c.id).length
              const itemCount = MUSIC.filter(m => m.category === c.id).length
              return (
                <CategoryHeroCard
                  key={c.id}
                  category={c}
                  subCount={subCount}
                  itemCount={itemCount}
                  onClick={() => {
                    audioEngine.playModalOpen()
                    setSelectedCategory(c.id)
                  }}
                />
              )
            })}
          </div>

          <footer className="mt-8 pt-4 border-t border-ink-700/40 text-center text-xs text-ink-500">
            🎵 全音乐 · 3 大类 · {MUSIC_SUBCATEGORIES.length} 子分类 · 共 {MUSIC.length} 项
          </footer>
        </OverviewLayout>
      </ModalShell>
    )
  }

  // ===== L2：子分类网格 =====
  if (!selectedSubCategory) {
    const subCategoriesOfThisCategory = MUSIC_SUBCATEGORIES.filter(s => s.parentId === selectedCategory)

    return (
      <ModalShell
        isOpen={isActive}
        onClose={handleClose}
        innerClassName="!max-w-6xl !w-full !bg-ink-900 !border-vermilion-500/40"
        ariaLabel={categoryIntro?.label ?? '全音乐'}
      >
        <OverviewLayout
          emoji={categoryIntro?.emoji}
          title={categoryIntro?.label ?? ''}
          subtitle={categoryIntro?.tagline}
          onClose={onClose}
          headerBorderClass="border-vermilion-500/40"
        >
          {/* 主类简介 */}
          {categoryIntro && (
            <div className="mb-6 p-4 rounded-lg bg-ink-700/30 border border-ink-600/40">
              <div className="text-sm text-parchment-50 leading-relaxed">
                <Md text={categoryIntro.summary} />
              </div>
              <div className="mt-3 text-xs text-ink-300">
                下方共 <span className="text-vermilion-300 font-mono">{subCategoriesOfThisCategory.length}</span> 个子分类，
                共 <span className="text-vermilion-300 font-mono">{MUSIC.filter(m => m.category === selectedCategory).length}</span> 位代表人物/作品。
              </div>
            </div>
          )}

          {/* 子分类网格 */}
          <div>
            <h3 className="font-serif text-lg text-vermilion-300 mb-3 tracking-wide">
              📚 子分类
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subCategoriesOfThisCategory.map(s => {
                const count = MUSIC.filter(m => m.subCategory === s.id).length
                return (
                  <SubCategoryHeroCard
                    key={s.id}
                    sub={s}
                    count={count}
                    onClick={() => {
                      audioEngine.playModalOpen()
                      setSelectedSubCategory(s.id)
                    }}
                  />
                )
              })}
            </div>
          </div>

          <footer className="mt-8 pt-4 border-t border-ink-700/40 text-center text-xs text-ink-500">
            🎵 {categoryIntro?.label} · {subCategoriesOfThisCategory.length} 个子分类
          </footer>
        </OverviewLayout>
      </ModalShell>
    )
  }

  // ===== L3：子分类详情（介绍 + 条目网格） =====

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <button
        onClick={() => { setSelectedSubCategory(null); setQuery('') }}
        className="px-3 py-1.5 rounded-full text-xs bg-ink-700/40 text-ink-300 hover:bg-ink-600/60 transition-colors border border-ink-600/40"
      >
        ← 返回子分类
      </button>
      <span className="text-xs text-ink-500">·</span>
      <span className="text-xs text-ink-400">
        {subIntro?.emoji} {subIntro?.label}（{items.length} 项）
      </span>
      <div className="ml-auto flex items-center gap-2">
        <CrossSectorRecommendationCard variant="chip" currentSector="allMusic" />
        <OverviewSearch
          value={query}
          onChange={setQuery}
          placeholder="搜索人物 / 乐曲 / 流派…"
          minWidth={200}
          className="max-w-xs"
        />
      </div>
    </div>
  )

  return (
    <ModalShell
      isOpen={isActive}
      onClose={handleClose}
      innerClassName="!max-w-6xl !w-full !bg-ink-900 !border-vermilion-500/40"
      ariaLabel={subIntro?.label ?? '全音乐'}
    >
      <OverviewLayout
        emoji={subIntro?.emoji}
        title={subIntro?.label ?? ''}
        subtitle={subIntro?.tagline}
        onClose={onClose}
        suppressEsc={!!selectedItemId}
        toolbar={toolbar}
        headerBorderClass="border-vermilion-500/40"
      >
        {/* 子分类介绍区 */}
        {subIntro && (
          <div className="mb-8">
            <SubCategoryIntroBlock intro={subIntro} />
          </div>
        )}

        {/* 该子分类的人物/作品网格 */}
        <div className="mt-2">
          <h3 className="font-serif text-lg text-vermilion-300 mb-3 tracking-wide">
            🎭 代表人物与作品
          </h3>
          {filtered.length === 0 ? (
            <EmptyState
              title="没有匹配的条目"
              hint="试试清空筛选条件"
              emoji="🔍"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map(m => (
                <MusicCard
                  key={m.id}
                  item={m}
                  onClick={() => {
                    audioEngine.playModalOpen()
                    setSelectedItemId(m.id)
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <footer className="mt-8 pt-4 border-t border-ink-700/40 text-center text-xs text-ink-500">
          🎵 {subIntro?.label} · {filtered.length} / {items.length} 项
        </footer>
      </OverviewLayout>

      {/* ===== L4：人物/作品详情 ===== */}
      {selectedItem && (
        <MusicDetail
          item={selectedItem}
          list={filtered}
          onClose={() => {
            audioEngine.playModalClose()
            setSelectedItemId(null)
          }}
          onSelect={(id) => {
            audioEngine.playModalOpen()
            setSelectedItemId(id)
          }}
        />
      )}
    </ModalShell>
  )
}

// ====================================================================
// L1：主类大卡（顶层）
// ====================================================================
function CategoryHeroCard({
  category, subCount, itemCount, onClick,
}: { category: { id: MusicCategoryId; label: string; emoji: string; color: string; tagline: string }; subCount: number; itemCount: number; onClick: () => void }) {
  const intro = MUSIC_CATEGORY_INTROS.find(c => c.id === category.id)
  const cover = bingImage(intro?.imageKeyword ?? `${category.label} music`, 600, 320)

  return (
    <button
      onClick={onClick}
      className="card-hover group relative overflow-hidden rounded-xl bg-ink-700/30 border border-ink-600/40 hover:border-vermilion-500/60 transition-all hover:scale-[1.015] text-left flex flex-col min-h-[320px]"
    >
      {/* 顶图区 */}
      <div
        aria-hidden
        className="relative w-full h-40 bg-cover bg-center"
        style={{
          backgroundColor: category.color + '60',
          backgroundImage: `url(${cover})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/40 to-transparent" />
        <div className="absolute top-3 left-3">
          <span className="text-4xl drop-shadow">{category.emoji}</span>
        </div>
        <div className="absolute bottom-3 left-4 right-4 flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-2xl text-bone leading-tight">{category.label}</h3>
          <span
            className="text-[10px] px-2 py-0.5 rounded-full backdrop-blur"
            style={{ background: category.color + '90', color: '#fdf8f0' }}
          >
            {subCount} 子分类
          </span>
        </div>
      </div>

      {/* 简介区 */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="text-sm text-vermilion-300 font-serif mb-2 italic leading-relaxed">
          <Md text={category.tagline} />
        </div>
        <div className="text-xs text-parchment-50/80 leading-relaxed line-clamp-4 mb-3 flex-1">
          <Md text={intro?.summary} />
        </div>
        <div className="pt-2 border-t border-ink-600/30 flex items-center justify-between">
          <span className="text-[10px] text-ink-400">共 {itemCount} 项</span>
          <span className="text-xs text-vermilion-300 group-hover:text-vermilion-200">
            查看子分类 →
          </span>
        </div>
      </div>
    </button>
  )
}

// ====================================================================
// L2：子分类大卡
// ====================================================================
function SubCategoryHeroCard({
  sub, count, onClick,
}: { sub: MusicSubCategory; count: number; onClick: () => void }) {
  const cover = bingImage(sub.imageKeyword, 500, 280)

  return (
    <button
      onClick={onClick}
      className="card-hover group relative overflow-hidden rounded-xl bg-ink-700/30 border border-ink-600/40 hover:border-vermilion-500/60 transition-all hover:scale-[1.015] text-left flex flex-col min-h-[260px]"
    >
      {/* 顶图区 */}
      <div
        aria-hidden
        className="relative w-full h-32 bg-cover bg-center"
        style={{
          backgroundColor: sub.color + '60',
          backgroundImage: `url(${cover})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/50 to-transparent" />
        <div className="absolute top-2 left-3">
          <span className="text-3xl drop-shadow">{sub.emoji}</span>
        </div>
        <div className="absolute bottom-2 left-3 right-3 flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-xl text-bone leading-tight">{sub.label}</h3>
          <span
            className="text-[10px] px-2 py-0.5 rounded-full backdrop-blur shrink-0"
            style={{ background: sub.color + '90', color: '#fdf8f0' }}
          >
            {count} 项
          </span>
        </div>
      </div>

      {/* 简介区 */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="text-[10px] text-ink-400 mb-1.5 font-mono">📅 {sub.period}</div>
        <div className="text-xs text-vermilion-300 font-serif mb-2 italic leading-relaxed">
          <Md text={sub.tagline} />
        </div>
        <div className="pt-2 mt-auto border-t border-ink-600/30 flex items-center justify-between">
          <span className="text-[10px] text-ink-400">🎵 {count} 代表人物/作品</span>
          <span className="text-xs text-vermilion-300 group-hover:text-vermilion-200">
            查看详情 →
          </span>
        </div>
      </div>
    </button>
  )
}

// ====================================================================
// L3：子分类详情介绍区
// ====================================================================
function SubCategoryIntroBlock({ intro }: { intro: MusicSubCategoryIntro }) {
  const cover = bingImage(intro.imageKeyword, 1200, 360)

  return (
    <div
      className="relative overflow-hidden rounded-xl border border-ink-600/40"
      style={{ borderColor: intro.color + '40' }}
    >
      {/* 顶部封面图 */}
      <div
        aria-hidden
        className="relative w-full h-40 bg-cover bg-center"
        style={{
          backgroundColor: intro.color + '60',
          backgroundImage: `url(${cover})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/70 to-transparent" />
        <div className="absolute bottom-3 left-5 right-5">
          <div className="text-xs text-vermilion-300 mb-1 tracking-wider uppercase">
            {intro.emoji} 分类介绍 · {intro.period}
          </div>
          <h2 className="text-2xl font-serif text-bone leading-tight">
            {intro.label}
            <span
              className="ml-3 text-sm font-normal italic text-parchment-50/80"
              style={{ textShadow: '0 1px 4px rgba(0,0,0,0.7)' }}
            >
              <Md text={intro.tagline} />
            </span>
          </h2>
        </div>
        {/* ▶ 试听按钮 */}
        <button
          onClick={() => audioEngine.playRemoteBGM([DEFAULT_BGM], intro.bgmMood)}
          title={`试听 · mood=${intro.bgmMood}`}
          aria-label="试听"
          className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-vermilion-600/90 hover:bg-vermilion-500 text-bone flex items-center justify-center shadow-md backdrop-blur transition-all hover:scale-110"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
            <path d="M3 1.5v11l9-5.5z" />
          </svg>
        </button>
      </div>

      {/* 内容 */}
      <div className="p-5 space-y-4">
        {/* 摘要 */}
        <div>
          <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">📋 总览</div>
          <div className="text-sm text-parchment-50 leading-relaxed"><Md text={intro.summary} /></div>
        </div>

        {/* 关键事实 */}
        {intro.facts.length > 0 && (
          <div>
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">📊 关键事实</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {intro.facts.map((f, i) => (
                <div key={i} className="p-3 rounded-lg bg-ink-700/30 border border-ink-500/40">
                  <div className="text-[10px] text-ink-300 uppercase tracking-wider mb-1">{f.label}</div>
                  <div className="text-sm text-parchment-50"><Md text={f.value} /></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 富内容（段落/列表/引语） */}
        <OverviewRichContent item={intro as any} />

        {/* 时间线 */}
        {intro.timeline.length > 0 && (
          <div>
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">⏳ 时间线</div>
            <div className="space-y-1.5">
              {intro.timeline.map((t, i) => (
                <div key={i} className="flex gap-3 items-start text-sm">
                  <div className="font-mono text-xs text-vermilion-300 min-w-[100px] shrink-0">
                    {t.year}{t.era && <span className="text-ink-400"> · {t.era}</span>}
                  </div>
                  <div className="text-parchment-50">{t.event}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 来源 */}
        {intro.source && (
          <div className="text-xs text-ink-300 leading-relaxed border-t border-ink-700/40 pt-2">
            📚 {intro.source}
          </div>
        )}
      </div>
    </div>
  )
}

// ====================================================================
// L3：人物/作品卡（网格中的小卡）
// ====================================================================
function MusicCard({ item, onClick }: { item: MusicItem; onClick: () => void }) {
  const coverKw = `${item.name} ${item.westernName ?? ''} music performance`
  const cover = bingImage(coverKw, 400, 400)
  const subColor = MUSIC_SUBCATEGORIES.find(s => s.id === item.subCategory)?.color
    ?? MUSIC_CATEGORIES.find(c => c.id === item.category)?.color
    ?? '#9c5bb8'
  const subLabel = MUSIC_SUBCATEGORIES.find(s => s.id === item.subCategory)?.label
    ?? MUSIC_CATEGORIES.find(c => c.id === item.category)?.label
    ?? ''
  const subEmoji = MUSIC_SUBCATEGORIES.find(s => s.id === item.subCategory)?.emoji
    ?? MUSIC_CATEGORIES.find(c => c.id === item.category)?.emoji
    ?? '🎵'
  const totalModules = item.facts.length + item.sections.length + item.timeline.length + item.related.length

  return (
    <button
      onClick={onClick}
      className="card-hover group relative overflow-hidden rounded-xl bg-ink-700/30 border border-ink-600/40 hover:border-vermilion-500/60 transition-all hover:scale-[1.01] text-left flex flex-col"
    >
      <div
        aria-hidden
        className="relative w-full h-28 bg-cover bg-center"
        style={{
          backgroundColor: subColor + '60',
          backgroundImage: `url(${cover})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/40 to-transparent" />
        <div className="absolute bottom-2 left-3 right-3 flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-lg text-bone leading-tight truncate">{item.name}</h3>
          {item.westernName && (
            <span className="text-[10px] text-ink-300 italic truncate shrink-0">{item.westernName}</span>
          )}
        </div>
      </div>

      <div className="p-3 flex-1 flex flex-col">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span
            className="text-[10px] px-1.5 py-0.5 rounded border"
            style={{
              color: subColor,
              borderColor: subColor + '60',
              background: subColor + '10',
            }}
          >
            {subEmoji} {subLabel}
          </span>
          <span className="text-[10px] text-vermilion-300">📅 {item.era}</span>
        </div>
        {item.representative && (
          <div className="text-xs text-bronze-400 mb-2 truncate">🎤 {item.representative}</div>
        )}
        <div className="text-sm text-parchment-50 leading-relaxed line-clamp-2 mb-2">{item.summary}</div>
        <div className="text-xs text-ink-300 line-clamp-2 mb-3 flex-1">{item.region}</div>
        <div className="pt-2 border-t border-ink-600/30 flex items-center justify-between">
          <span className="text-[10px] text-ink-400">富内容 {totalModules} 模块</span>
          <span className="text-xs text-vermilion-300 group-hover:text-vermilion-200">查看详情 →</span>
        </div>
      </div>
    </button>
  )
}

// ====================================================================
// L4：人物/作品详情 modal
// ====================================================================
function MusicDetail({ item, list, onClose, onSelect }: { item: MusicItem; list: MusicItem[]; onClose: () => void; onSelect: (id: string) => void }) {
  const imgKw = `${item.name} ${item.westernName ?? ''} music performance stage`
  const eventImg = bingImage(imgKw, 800, 450)
  const subColor = MUSIC_SUBCATEGORIES.find(s => s.id === item.subCategory)?.color
    ?? MUSIC_CATEGORIES.find(c => c.id === item.category)?.color
    ?? '#9c5bb8'
  const subLabel = MUSIC_SUBCATEGORIES.find(s => s.id === item.subCategory)?.label
    ?? MUSIC_CATEGORIES.find(c => c.id === item.category)?.label
    ?? ''
  const parentLabel = MUSIC_CATEGORIES.find(c => c.id === item.category)?.label ?? ''
  const jumpToItem = useJumpToItem()

  // 学习活动追踪
  useEffect(() => {
    useLearningActivityStore.getState().recordView('allMusic', item.id, 'musicItem')
    useLearningPathStore.getState().markMusicItemVisited(item.id)
  }, [item.id])

  const isFav = useFavoritesStore(s => s.isFavorite('musicItem', item.id))
  const toggleFav = () => {
    const willFav = !isFav
    useFavoritesStore.getState().toggle('musicItem', item.id)
    useLearningActivityStore.getState().recordFavorite('allMusic', item.id, willFav)
  }

  return (
    <ModalShell isOpen onClose={onClose} innerStyle={{ borderColor: subColor + '60' }}>
      <div className="relative w-full bg-ink-900 max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="relative">
          <div
            className="w-full h-64 bg-cover bg-center"
            style={{
              backgroundColor: subColor + '60',
              backgroundImage: `url(${eventImg})`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/60 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 px-6 pt-8 pb-4">
            <div className="text-xs text-vermilion-300 mb-1 tracking-wider uppercase">
              {parentLabel} · {subLabel} · {item.era}
            </div>
            <h2 className="text-3xl font-serif leading-tight text-bone">
              {item.name}
              {item.westernName && <span className="text-lg text-ink-400 ml-2">{item.westernName}</span>}
            </h2>
          </div>
          <button
            onClick={toggleFav}
            className="absolute top-3 right-[6.5rem] z-20 text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg bg-ink-900/60 hover:bg-ink-900/80 backdrop-blur"
            title={isFav ? '取消收藏' : '收藏'}
            aria-label={isFav ? '取消收藏' : '收藏'}
          >
            {isFav ? '⭐' : '☆'}
          </button>
          <div className="absolute top-3 right-32 z-20">
            {/* 🪄 间隔重复：为本首音乐生成 Q→A 复习卡（music kind） */}
            <BulkGenerateButton source={{ kind: 'music', id: item.id }} variant="compact" />
          </div>
          <div className="absolute top-3 right-14 z-20">
            <TTSButton text={item.summary} title={item.name} accent={subColor} />
          </div>
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-20 text-parchment-50/80 hover:text-parchment-50 text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg bg-ink-900/60 hover:bg-ink-900/80 backdrop-blur"
            title="关闭 (ESC)"
            aria-label="关闭"
          >
            ×
          </button>
        </div>

        <DetailNavButtons list={list} currentId={item.id} onSelect={onSelect} accent={subColor} />

        <div className="p-6 space-y-4">
          <div>
            <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">📋 简介</div>
            <div className="text-sm text-parchment-50 leading-relaxed"><Md text={item.summary} /></div>
          </div>

          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map(t => (
                <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-ink-700/50 text-ink-300 border border-ink-600/40">
                  #{t}
                </span>
              ))}
            </div>
          )}

          {item.tracks && item.tracks.length > 0 && (
            <div>
              <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">🎶 代表作品 / 可试听</div>
              <div className="space-y-2">
                {item.tracks.map((t, i) => (
                  <TrackRow
                    key={i}
                    track={t}
                    subColor={subColor}
                  />
                ))}
              </div>
            </div>
          )}

          <OverviewRichContent item={item as any} />

          {item.related && item.related.length > 0 && (
            <div>
              <div className="text-xs text-ink-300 uppercase tracking-wider mb-2">🔗 相关条目</div>
              <div className="flex flex-wrap gap-2">
                {item.related.map((r, i) => {
                  const sector = lookupSectorByItemId(r.id)
                  const sameSector = sector === 'allMusic'
                  if (sameSector) {
                    return (
                      <RelatedChip
                        key={i}
                        id={r.id}
                        title={r.title}
                        reason={r.reason}
                        onSelect={onSelect}
                        accent={subColor}
                      />
                    )
                  }
                  return (
                    <RelatedChip
                      key={i}
                      id={r.id}
                      title={r.title}
                      reason={r.reason}
                      sector={sector ?? undefined}
                      onJumpToSector={jumpToItem}
                      accent={subColor}
                    />
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  )
}

// ====================================================================
// 曲目行（详情 modal 内）—— 有 audioUrl 时显示 ▶ 按钮，点击调 audioEngine
// ====================================================================
function TrackRow({ track, subColor }: { track: MusicTrack; subColor: string }) {
  const hasAudio = !!track.audioUrl

  const handlePlay = () => {
    if (!hasAudio) return
    audioEngine.playRemoteBGM([track.audioUrl!], track.bgmMood ?? 'mysterious')
  }

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-ink-700/30 border border-ink-600/40 hover:border-vermilion-500/40 transition-colors">
      {hasAudio ? (
        <button
          onClick={handlePlay}
          title={`试听 · mood=${track.bgmMood ?? 'mysterious'}`}
          aria-label={`试听 ${track.title}`}
          className="shrink-0 w-10 h-10 rounded-full bg-vermilion-600/90 hover:bg-vermilion-500 text-bone flex items-center justify-center shadow-md transition-all hover:scale-110"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
            <path d="M3 1.5v11l9-5.5z" />
          </svg>
        </button>
      ) : (
        <div
          className="shrink-0 w-10 h-10 rounded-full bg-ink-600/50 text-ink-400 flex items-center justify-center"
          title="暂无可播放音频"
        >
          <span className="text-lg">♪</span>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap mb-0.5">
          <h4 className="text-sm font-serif text-parchment-50 leading-tight">{track.title}</h4>
          {track.opus && (
            <span
              className="text-[10px] font-mono px-1.5 py-0.5 rounded border"
              style={{
                color: subColor,
                borderColor: subColor + '60',
                background: subColor + '10',
              }}
            >
              {track.opus}
            </span>
          )}
          {track.duration && (
            <span className="text-[10px] text-ink-400">⏱ {track.duration}</span>
          )}
          {hasAudio && (
            <span className="text-[10px] text-vermilion-300 ml-auto">♪ 可播放</span>
          )}
        </div>
        {track.original && (
          <div className="text-[11px] text-ink-300 italic mb-1 truncate">{track.original}</div>
        )}
        {track.note && (
          <div className="text-xs text-parchment-50/85 leading-relaxed">{track.note}</div>
        )}
      </div>
    </div>
  )
}