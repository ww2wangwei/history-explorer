/**
 * sectorRegistry.ts — App 版导航的板块注册表
 *
 * Web 版靠 Dashboard 的大卡片流 + 顶栏切换；手机上前者要滚动很久，
 * 后者顶栏塞不下 20 个板块。App 版改为底部 Tab + 分类列表。
 *
 * 本表是 App 导航的唯一事实来源：
 *   - 分组（group）决定分类列表页的呈现
 *   - pathId 对应 layoutReducer 的 Action，用于路由跳转
 *
 * Web 版不使用本表（保持现状），仅 App 版读取。
 */
import type { LayoutAction } from '@/components/Layout/layoutReducer'
import type { PathId } from '@/store/useLearningPathStore'

export type SectorGroupId = 'story' | 'conflict' | 'idea' | 'art' | 'world' | 'practice'

/**
 * 板块标识
 *
 * 基本等同于 store 的 PathId，但额外包含 'ladder'（文史天梯）——
 * 它在 store 里不是学习路径，而是独立的页面模式，有自己的 LayoutAction。
 */
export type SectorId = PathId | 'ladder'

export interface SectorGroup {
  id: SectorGroupId
  title: string
  subtitle: string
  emoji: string
  color: string
}

export interface SectorEntry {
  /** 板块标识，用于生成跳转 Action */
  pathId: SectorId
  /** 显示名 */
  title: string
  emoji: string
  /** 一句话说明 */
  desc: string
  color: string
  group: SectorGroupId
  /** 封面图（沿用 Dashboard 的图源） */
  imageUrl?: string
  /** 该板块的内容规模，用于列表副标题 */
  count?: string
}

export const SECTOR_GROUPS: SectorGroup[] = [
  { id: 'story',     title: '人物与故事', subtitle: '帝王将相、才子佳人的人生轨迹', emoji: '👤', color: '#9b7eb6' },
  { id: 'conflict',  title: '战争与风云', subtitle: '刀兵相见与朝堂博弈',           emoji: '⚔️', color: '#b85450' },
  { id: 'idea',      title: '思想与信仰', subtitle: '诸子百家、宗教哲思、科技文明',   emoji: '💡', color: '#5b9bc8' },
  { id: 'art',       title: '文学与艺术', subtitle: '诗词歌赋、绘画音乐、神话传统',   emoji: '🎨', color: '#e879b9' },
  { id: 'world',     title: '地理与世界', subtitle: '山川疆域、中西对照、世界通史',   emoji: '🌍', color: '#5bc89a' },
  { id: 'practice',  title: '学习工具',   subtitle: '复习闯关、沉浸扮演、深度问答',   emoji: '🎯', color: '#d4a85b' },
]

export const SECTORS: SectorEntry[] = [
  // ── 人物与故事 ──
  { pathId: 'timeline',        title: '朝代时间线',   emoji: '🏛️', desc: '从夏商到明清，67 个朝代逐一走一遍', color: '#c89a5b', group: 'story', count: '67 个朝代' },
  { pathId: 'allFigures',      title: '全人物',       emoji: '👥', desc: '帝王将相、学者名士的人生与关系图谱',   color: '#9b7eb6', group: 'story', count: '300+ 位人物' },
  { pathId: 'allQuestions',    title: '全问题',       emoji: '💭', desc: '趣味与思辨题，AI 逐步深挖并打分',       color: '#e07b9b', group: 'story' },
  { pathId: 'ladder',          title: '文史天梯',     emoji: '🪜', desc: '史·诗·人三条天梯，四步闭环闯关',       color: '#b8433a', group: 'story' },

  // ── 战争与风云 ──
  { pathId: 'allWars',         title: '全战争',       emoji: '⚔️', desc: '从武王伐纣到近代的关键战役',           color: '#b85450', group: 'conflict', count: '75 场战争' },
  { pathId: 'timeTravel',      title: '穿越历史',     emoji: '🎭', desc: '化身历史人物，在关键节点做选择',       color: '#9b7eb6', group: 'conflict', count: '20 个剧本' },

  // ── 思想与信仰 ──
  { pathId: 'allThoughts',     title: '全思想',       emoji: '💡', desc: '老子孔子苏格拉底，全人类思想精华',     color: '#9b7eb6', group: 'idea' },
  { pathId: 'allReligion',     title: '全宗教',       emoji: '🛕', desc: '从古至今的重要宗教与教义脉络',         color: '#5b9bc8', group: 'idea' },
  { pathId: 'allTechnology',   title: '全科技',       emoji: '⚙️', desc: '火·农业·文字·纸·印刷·蒸汽·电力',       color: '#d4a85b', group: 'idea' },

  // ── 文学与艺术 ──
  { pathId: 'allCultures',     title: '全文化',       emoji: '📚', desc: '思想家、文学家、宗教人物的代表作品',     color: '#5b9bc8', group: 'art' },
  { pathId: 'allPoems',        title: '全诗词',       emoji: '📜', desc: '百首名篇，含注解、注音与白话翻译',     color: '#c89a8a', group: 'art', count: '100 首' },
  { pathId: 'allArts',         title: '全艺术',       emoji: '🎨', desc: '西方艺术 60 节，从史前壁画到当代',     color: '#e879b9', group: 'art', count: '60 节' },
  { pathId: 'allMusic',        title: '全音乐',       emoji: '🎵', desc: '古典·流行·摇滚，代表人物与名曲',        color: '#9c5bb8', group: 'art' },
  { pathId: 'allMythologies',  title: '全神话',       emoji: '🔱', desc: '七大文明的创世诸神与神祇家族',         color: '#a07050', group: 'art', count: '78 篇' },
  { pathId: 'allTraditions',   title: '全传统',       emoji: '🪷', desc: '中国人的衣食住行、礼制节气与民俗',     color: '#d4856a', group: 'art' },

  // ── 地理与世界 ──
  { pathId: 'allGeography',    title: '全地理',       emoji: '🗺️', desc: '自然地理特征与历代疆域变迁',           color: '#5bc89a', group: 'world' },
  { pathId: 'civilizations',   title: '中西文明对照', emoji: '⚖️', desc: '两种截然不同的历史路径，同台对照',     color: '#d4a85b', group: 'world', count: '15 节' },
  { pathId: 'worldHistory',    title: '世界通史',     emoji: '🌍', desc: '少年世界史，从人类起源到现代世界',       color: '#d4a85b', group: 'world', count: '161 节' },

  // ── 学习工具 ──
  { pathId: 'review',          title: '今日复习',     emoji: '🎯', desc: '基于间隔重复算法，智能安排复习',       color: '#9bc89a', group: 'practice' },
]

/** 按分组归类 */
export function sectorsByGroup(): Array<{ group: SectorGroup; items: SectorEntry[] }> {
  return SECTOR_GROUPS.map(group => ({
    group,
    items: SECTORS.filter(s => s.group === group.id),
  })).filter(g => g.items.length > 0)
}

/** 查单个板块 */
export function findSector(pathId: SectorId): SectorEntry | undefined {
  return SECTORS.find(s => s.pathId === pathId)
}

/**
 * 板块 → 布局 Action
 *
 * 与 layoutReducer.pathEntryToAction 保持一致，但额外覆盖了 Web 版
 * 走 Dashboard 内部弹窗的板块（思想/宗教/科技/音乐）——
 * App 版需要显式的路由跳转。
 */
export function sectorAction(pathId: SectorId): LayoutAction {
  switch (pathId) {
    case 'review':        return { type: 'OPEN_FLASHCARDS' }
    case 'allFigures':    return { type: 'OPEN_FIGURES', initialPersonId: null }
    case 'allWars':       return { type: 'OPEN_WARS' }
    case 'allCultures':   return { type: 'OPEN_CULTURES' }
    case 'allGeography':  return { type: 'OPEN_GEOGRAPHY' }
    case 'allPoems':      return { type: 'OPEN_POEMS' }
    case 'civilizations': return { type: 'OPEN_CIVILIZATIONS' }
    case 'allArts':       return { type: 'OPEN_ARTS' }
    case 'worldHistory':  return { type: 'OPEN_WORLD_HISTORY' }
    case 'timeTravel':    return { type: 'OPEN_TIME_TRAVEL' }
    case 'allQuestions':  return { type: 'OPEN_QUESTIONS' }
    case 'allMythologies':return { type: 'OPEN_MYTHOLOGIES' }
    case 'allTraditions': return { type: 'OPEN_TRADITIONS' }
    case 'ladder':        return { type: 'OPEN_LADDER' }
    case 'timeline':      return { type: 'OPEN_HOME' }
    default:              return { type: 'OPEN_HOME' }
  }
}
