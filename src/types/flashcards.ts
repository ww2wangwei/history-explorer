/**
 * 间隔重复学习卡片类型定义
 *
 * 算法：经典 SM-2（SuperMemo 2）
 * - 评级 4 档：忘记 / 犹豫 / 记得 / 轻松
 * - 间隔重复：quality >= 3 时延长；quality < 3 时重置
 * - 难度因子 EF：初始 2.5，最小 1.3
 *
 * 每张卡片 = 一道 Q→A（正面问题 + 背面答案）。
 * 应用 Nicky Case 的间隔重复法（ncase.me/remember/zh.html）：
 * 卡片要"小、相互联系、富有意义"——一张卡片只问一个问题。
 */

/** 评级（4 档） */
export type Rating = 'forgot' | 'hard' | 'good' | 'easy'

/** 评级对应的中文标签 */
export const RATING_LABELS: Record<Rating, string> = {
  forgot: '忘了',
  hard: '犹豫',
  good: '记得',
  easy: '轻松',
}

/** 评级对应的 SM-2 quality 值（0-5） */
export const RATING_TO_QUALITY: Record<Rating, number> = {
  forgot: 0,  // 完全忘记
  hard: 3,    // 正确但很犹豫
  good: 4,    // 正确但需要思考
  easy: 5,    // 轻松完美
}

/** 卡片关联的数据种类（17 种） */
export type CardKind =
  | 'era' | 'event' | 'figure'      // 现有（朝代/事件/人物）
  | 'poem' | 'myth' | 'thought' | 'religion' | 'technology'  // 新增
  | 'war' | 'culture' | 'art' | 'worldHistory' | 'place'    // 新增
  | 'civilization'                  // 新增（中西方文明对比）
  | 'tradition'                     // 新增（全传统）
  | 'music'                         // 新增（全音乐）
  | 'quickEvent'                    // 新增（朝代/文明嵌入的关键大事）

/** 17 种 kind 的中文标签（UI 显示） */
export const CARD_KIND_LABELS: Record<CardKind, string> = {
  era: '朝代',
  event: '事件',
  figure: '人物',
  poem: '诗词',
  myth: '神话',
  thought: '思想',
  religion: '宗教',
  technology: '科技',
  war: '战争',
  culture: '文化',
  art: '艺术',
  worldHistory: '世界史',
  place: '地理',
  civilization: '文明对比',
  tradition: '传统',
  music: '音乐',
  quickEvent: '大事',
}

/** 17 种 kind 的兜底 emoji（数据无 emoji 字段时用） */
export const CARD_KIND_EMOJI: Record<CardKind, string> = {
  era: '📜',
  event: '⚡',
  figure: '👤',
  poem: '📖',
  myth: '🐉',
  thought: '💡',
  religion: '🛕',
  technology: '⚙️',
  war: '⚔️',
  culture: '🏛️',
  art: '🎨',
  worldHistory: '🌍',
  place: '🗺️',
  civilization: '⚖️',
  tradition: '🪷',
  music: '🎵',
  quickEvent: '🎯',
}

/** 一次复习记录 */
export interface CardReview {
  /** 复习时间 */
  at: number
  /** 评级 */
  rating: Rating
  /** 复习后的间隔（天） */
  interval: number
}

/** 一张学习卡片（应用：每张卡内嵌一道 Q→A） */
export interface Card {
  id: string
  /** 来源实体（用于去重 + 跳回原详情） */
  source: { kind: CardKind; id: string }
  /** 卡片正面：问题 / 提示 */
  front: string
  /** 卡片背面：答案 / 详细解释 */
  back: string
  /** 可选元数据（如"前 259 — 前 210"） */
  meta?: string
  /** 模板名（生成器用于追踪/debug） */
  template?: string
  /** 加入时间 */
  createdAt: number
  /** 下次复习时间（ms 时间戳） */
  nextReviewAt: number
  /** 当前间隔（天）。0 表示新卡片 */
  interval: number
  /** 重复次数。0 表示新卡片 */
  repetitions: number
  /** 难度因子（Easiness Factor）。初始 2.5，最小 1.3 */
  easiness: number
  /** 复习历史 */
  reviews: CardReview[]
  /** 配图关键词（用于在卡片背面自动配图，可选） */
  imageKeyword?: string
}

/** 新增卡片输入（生成器产出） */
export interface NewCardInput {
  source: { kind: CardKind; id: string }
  front: string
  back: string
  meta?: string
  template?: string
  /** 配图关键词（用于在卡片背面自动配图，可选） */
  imageKeyword?: string
}