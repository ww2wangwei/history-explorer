/**
 * allMusic.ts — 全音乐数据（4 级导航版）
 *
 * 结构：
 *   L1 主类（3 类）：古典 / 流行 / 摇滚
 *   L2 子分类（14 类）：主类下的时期/流派细分
 *   L3 条目（46 项）：代表人物 / 名曲
 *
 * 字段形态与 allReligion / allTechnology 共用 OverviewRichContent
 * 的 KeyFact / RichSection / TimelineEvent / RelatedItem。
 *
 * 音频：bgmUrl 默认指向 public/bgm/chinese-theme.mp3（全站共用一首 MP3），
 * bgmMood 控制 audioEngine 的合成层听感。
 */
import type { KeyFact, RichSection, TimelineEvent, RelatedItem } from '@/types'
import { resolveAsset } from '@/utils/asset'

// ============================================================
// 类型定义
// ============================================================

export type MusicCategoryId = 'classical' | 'pop' | 'rock'

/**
 * 子分类 id —— 用连字符区分主类与子分类，便于数据校验。
 *   classical-* ：古典音乐下的西方时期
 *   pop-*       ：流行音乐下的流派 / 地区
 *   rock-*      ：摇滚乐下的时期 / 流派
 */
export type MusicSubCategoryId =
  | 'classical-baroque' | 'classical-classicalism' | 'classical-romantic'
  | 'classical-impressionist' | 'classical-modern'
  // Pop 按音乐类型 / 流派分（含 4 个未来扩展槽位）
  | 'pop-jazz' | 'pop-blues' | 'pop-soul-rnb' | 'pop-oldies'
  | 'pop-folk' | 'pop-rock-mainstream' | 'pop-mandopop'
  | 'pop-country' | 'pop-reggae' | 'pop-electronic' | 'pop-hiphop'
  // Rock 按音乐类型 / 流派分（朋克 / 后朋克 / 后摇 等独立）
  | 'rock-rock-roll' | 'rock-british-invasion'
  | 'rock-hard-rock' | 'rock-heavy-metal' | 'rock-punk' | 'rock-post-punk'
  | 'rock-progressive' | 'rock-glam'
  | 'rock-alternative' | 'rock-grunge' | 'rock-post-rock'
  | 'rock-chinese'

export interface MusicItem {
  id: string
  name: string
  westernName?: string
  /** 与 MUSIC_CATEGORIES[i].id 对齐 */
  category: MusicCategoryId
  /** 与 MUSIC_SUBCATEGORIES[i].id 对齐 */
  subCategory: MusicSubCategoryId
  era: string
  region: string
  /** 「代表作品」「代表乐器」等一行字 */
  representative?: string
  summary: string

  /** 富内容（L4 详情 modal 用） */
  facts: KeyFact[]
  sections: RichSection[]
  timeline: TimelineEvent[]
  related: RelatedItem[]
  source: string

  /** 兜底图片关键词（bingImage） */
  imageKeyword: string
  bgmUrl?: string
  bgmMood: 'tense' | 'calm' | 'epic' | 'mysterious' | 'triumphant'
  tags: string[]

  /**
   * 代表作品/曲目列表（L4 详情页可播放）
   * audioUrl 可选 —— 有 URL 时 MusicDetail 会渲染 ▶ 按钮并接入 audioEngine
   */
  tracks?: MusicTrack[]
}

/**
 * MusicTrack —— 条目下的代表作品
 * audioUrl 必须是公共可访问的音频文件（建议 Wikimedia Commons 的 OGG）
 */
export interface MusicTrack {
  /** 曲目中文名 */
  title: string
  /** 原文曲名（拉丁/英文等） */
  original?: string
  /** 时长估计 */
  duration?: string
  /** 作品号/编号（如 BWV 1004、Op. 27） */
  opus?: string
  /** 一句话点评 */
  note?: string
  /** 免费音频 URL —— 有则可播放 */
  audioUrl?: string
  /** 听感 mood —— 不同时长可不同 */
  bgmMood?: 'tense' | 'calm' | 'epic' | 'mysterious' | 'triumphant'
}

// ============================================================
// 主类配置（L1）
// ============================================================

export const MUSIC_CATEGORIES: {
  id: MusicCategoryId; label: string; color: string; emoji: string; tagline: string
}[] = [
  { id: 'classical', label: '古典音乐', color: '#c89a5b', emoji: '🎼', tagline: '西方古典正典 · 从巴洛克到现代派' },
  { id: 'pop',       label: '流行音乐', color: '#e07b9b', emoji: '🎤', tagline: '20 世纪的声音 · 面向大众的商业音乐' },
  { id: 'rock',      label: '摇滚乐',   color: '#b85450', emoji: '🎸', tagline: '节奏 · 反叛 · 青年文化之声' },
]

/**
 * MusicCategoryIntro —— 主类总览（L2 子分类网格顶部展示）
 * 不再承担富内容（已下放到子分类），只保留一句话 + 子分类列表。
 */
export interface MusicCategoryIntro {
  id: MusicCategoryId
  label: string
  emoji: string
  color: string
  tagline: string
  /** 2-3 句话介绍（在 L2 顶部展示） */
  summary: string
  /** 该主类下的子分类 id 列表（决定 L2 网格渲染哪些子分类卡） */
  subCategoryIds: MusicSubCategoryId[]
  /** 兜底图 */
  imageKeyword: string
}

// ============================================================
// 子分类配置（L2）
// ============================================================

export interface MusicSubCategory {
  id: MusicSubCategoryId
  /** 父主类 */
  parentId: MusicCategoryId
  label: string
  emoji: string
  /** 颜色：与主类色调区分，便于一眼看出属于哪类 */
  color: string
  /** 时期 / 范围 */
  period: string
  /** 一句话介绍 */
  tagline: string
  /** 兜底图关键词 */
  imageKeyword: string
  bgmMood: 'tense' | 'calm' | 'epic' | 'mysterious' | 'triumphant'
}

/**
 * MusicSubCategoryIntro —— 子分类详情（L3 顶部展示）
 * 字段与 MusicItem 类似，复用 OverviewRichContent 渲染。
 */
export interface MusicSubCategoryIntro extends MusicSubCategory {
  summary: string
  facts: KeyFact[]
  sections: RichSection[]
  timeline: TimelineEvent[]
  /** 关联到的 MUSIC 条目 id 列表（按时间或重要性排序） */
  representativeItemIds: string[]
  source: string
}

// ============================================================
// 数据：主类总览
// ============================================================

export const MUSIC_CATEGORY_INTROS: MusicCategoryIntro[] = [
  {
    id: 'classical',
    label: '古典音乐',
    emoji: '🎼',
    color: '#c89a5b',
    tagline: '西方艺术音乐正典 —— 从巴洛克到现代派的 400 年历程',
    summary: '古典音乐（Classical Music）指有**作曲家-乐谱**传承传统的西方艺术音乐体系。它从 1600 年巴洛克时期开始，经过古典主义、浪漫主义、印象派，演变到 20 世纪现代派，是人类音乐文明的瑰宝。下方按时期细分。',
    subCategoryIds: [
      'classical-baroque',
      'classical-classicalism',
      'classical-romantic',
      'classical-impressionist',
      'classical-modern',
    ],
    imageKeyword: 'classical music orchestra concert grand piano',
  },
  {
    id: 'pop',
    label: '流行音乐',
    emoji: '🎤',
    color: '#e07b9b',
    tagline: '20 世纪的声音 —— 唱片业、广播、流媒体推动的商业音乐',
    summary: '流行音乐（Popular Music）是面向大众、由商业体系推动的现代音乐。起源于 19 世纪末美国黑人爵士与蓝调，二战后通过电台、MTV、互联网全球化。下方按音乐类型 / 流派细分。',
    subCategoryIds: [
      'pop-jazz',
      'pop-blues',
      'pop-soul-rnb',
      'pop-oldies',
      'pop-folk',
      'pop-rock-mainstream',
      'pop-mandopop',
      'pop-country',
      'pop-reggae',
      'pop-electronic',
      'pop-hiphop',
    ],
    imageKeyword: 'pop music concert microphone stage lights',
  },
  {
    id: 'rock',
    label: '摇滚乐',
    emoji: '🎸',
    color: '#b85450',
    tagline: '20 世纪的青年之声 —— 节奏、反叛与文化态度',
    summary: '摇滚乐（Rock Music）诞生于 1950 年代美国南方，融合节奏布鲁斯 + 乡村音乐 + 福音音乐。它从诞生起就带着反叛与青年文化的基因，60 年代全球化后衍生无数子流派。下方按音乐类型 / 流派细分。',
    subCategoryIds: [
      'rock-rock-roll',
      'rock-british-invasion',
      'rock-hard-rock',
      'rock-heavy-metal',
      'rock-punk',
      'rock-post-punk',
      'rock-progressive',
      'rock-glam',
      'rock-alternative',
      'rock-grunge',
      'rock-post-rock',
      'rock-chinese',
    ],
    imageKeyword: 'rock music electric guitar concert amplifier',
  },
]

// ============================================================
// 数据：子分类（L2 网格 + L3 详情）
// ============================================================

export const MUSIC_SUBCATEGORIES: MusicSubCategory[] = [
  // -------- 古典音乐：5 个西方时期 --------
  {
    id: 'classical-baroque', parentId: 'classical',
    label: '巴洛克时期', emoji: '🏛️', color: '#a67c52',
    period: '1600 ~ 1750',
    tagline: '复调艺术巅峰 · 大小调体系建立',
    imageKeyword: 'baroque music church ornament',
    bgmMood: 'mysterious',
  },
  {
    id: 'classical-classicalism', parentId: 'classical',
    label: '古典主义', emoji: '🎻', color: '#c89a5b',
    period: '1750 ~ 1820',
    tagline: '奏鸣曲式 · 交响乐体裁确立',
    imageKeyword: 'classical era mozart haydn concert',
    bgmMood: 'calm',
  },
  {
    id: 'classical-romantic', parentId: 'classical',
    label: '浪漫主义', emoji: '🔥', color: '#d97c4a',
    period: '1820 ~ 1900',
    tagline: '情感、个性、民族色彩',
    imageKeyword: 'romantic era piano beethoven chopin',
    bgmMood: 'triumphant',
  },
  {
    id: 'classical-impressionist', parentId: 'classical',
    label: '印象派 / 民族乐派', emoji: '🌅', color: '#7e9cb0',
    period: '1890 ~ 1920',
    tagline: '打破调性 · 描绘光与色彩',
    imageKeyword: 'impressionist music debussy ravel',
    bgmMood: 'mysterious',
  },
  {
    id: 'classical-modern', parentId: 'classical',
    label: '20 世纪现代派', emoji: '🔬', color: '#5e8c8b',
    period: '1900 ~ 1975',
    tagline: '无调性 · 序列音乐 · 新古典',
    imageKeyword: 'modern classical stravinsky schoenberg',
    bgmMood: 'tense',
  },

  // -------- 流行音乐：11 个音乐类型 / 流派（含 4 个未来扩展槽位） --------
  {
    id: 'pop-jazz', parentId: 'pop',
    label: '爵士乐', emoji: '🎷', color: '#a86860',
    period: '1900 ~ 当代',
    tagline: '即兴 · 切分 · 摇摆 (Swing)',
    imageKeyword: 'jazz saxophone new orleans performance',
    bgmMood: 'calm',
  },
  {
    id: 'pop-blues', parentId: 'pop',
    label: '蓝调', emoji: '🎸', color: '#7b6a8b',
    period: '19 世纪末 ~ 当代',
    tagline: '12 小节和声 · 灵魂与摇滚之母',
    imageKeyword: 'blues guitar mississippi delta',
    bgmMood: 'mysterious',
  },
  {
    id: 'pop-soul-rnb', parentId: 'pop',
    label: '灵魂 / R&B / 放克', emoji: '🪘', color: '#c95c7e',
    period: '1950 ~ 当代',
    tagline: '黑人福音节奏 · Groove 律动',
    imageKeyword: 'soul rnb funk michael jackson',
    bgmMood: 'triumphant',
  },
  {
    id: 'pop-oldies', parentId: 'pop',
    label: '老派流行 (Oldies)', emoji: '🎩', color: '#b8845a',
    period: '1940 ~ 1980',
    tagline: 'Rat Pack · 早期摇滚金曲 · 成人抒情',
    imageKeyword: 'vintage oldies frank sinatra microphone',
    bgmMood: 'calm',
  },
  {
    id: 'pop-folk', parentId: 'pop',
    label: '民谣 / 创作型', emoji: '🪕', color: '#a89568',
    period: '1960 ~ 当代',
    tagline: '吉他 + 人文叙事 · 独立抒情',
    imageKeyword: 'folk singer guitar bob dylan adele',
    bgmMood: 'calm',
  },
  {
    id: 'pop-rock-mainstream', parentId: 'pop',
    label: '主流流行摇滚', emoji: '✌️', color: '#d97c7c',
    period: '1960 ~ 1990',
    tagline: '披头士与英伦入侵后的主流流行',
    imageKeyword: 'mainstream pop rock beatles',
    bgmMood: 'triumphant',
  },
  {
    id: 'pop-mandopop', parentId: 'pop',
    label: '华语流行', emoji: '🏮', color: '#d97c8b',
    period: '1970 ~ 当代',
    tagline: '国语 · 粤语 · 闽南语流行金曲',
    imageKeyword: 'chinese pop cantopop mandopop',
    bgmMood: 'calm',
  },
  // ----- 4 个未来扩展槽位（暂无条目，但保留位置便于后续添加） -----
  {
    id: 'pop-country', parentId: 'pop',
    label: '乡村音乐', emoji: '🤠', color: '#b8945b',
    period: '1920 ~ 当代',
    tagline: '美式乡村 · 牛仔 · 钢弦吉他 · 待扩充',
    imageKeyword: 'country music cowboy guitar nashville',
    bgmMood: 'calm',
  },
  {
    id: 'pop-reggae', parentId: 'pop',
    label: '雷鬼', emoji: '🇯🇲', color: '#5e8c5e',
    period: '1960 ~ 当代',
    tagline: '反拍律动 · 拉斯塔文化 · 待扩充',
    imageKeyword: 'reggae jamaica bob marley',
    bgmMood: 'calm',
  },
  {
    id: 'pop-electronic', parentId: 'pop',
    label: '电子舞曲', emoji: '🎛️', color: '#7b6acb',
    period: '1980 ~ 当代',
    tagline: '合成器 · DJ · House · 待扩充',
    imageKeyword: 'electronic dance music dj synth',
    bgmMood: 'tense',
  },
  {
    id: 'pop-hiphop', parentId: 'pop',
    label: '嘻哈 / 说唱', emoji: '🎤', color: '#8a7b5b',
    period: '1973 ~ 当代',
    tagline: '说唱 · DJ · 涂鸦 · 街舞 · 待扩充',
    imageKeyword: 'hiphop rap dj graffiti',
    bgmMood: 'tense',
  },

  // -------- 摇滚乐：7 个音乐类型 / 流派 --------
  {
    id: 'rock-rock-roll', parentId: 'rock',
    label: '经典摇滚 (Rock & Roll)', emoji: '🎙️', color: '#d97c4a',
    period: '1950 ~ 1960',
    tagline: '节奏布鲁斯 + 乡村 + 福音 → Rock and Roll',
    imageKeyword: '1950s rock and roll chuck berry vintage',
    bgmMood: 'triumphant',
  },
  {
    id: 'rock-british-invasion', parentId: 'rock',
    label: '英伦入侵', emoji: '🇬🇧', color: '#a86840',
    period: '1960 ~ 1970',
    tagline: '披头士 + 滚石 + The Who —— 摇滚全球化',
    imageKeyword: 'british invasion 1960s beatles stones',
    bgmMood: 'epic',
  },
  {
    id: 'rock-hard-rock', parentId: 'rock',
    label: '硬摇滚 (Hard Rock)', emoji: '⚡', color: '#b85450',
    period: '1968 ~ 1980',
    tagline: '强力 Riff · 双吉他 · 失真 · 蓝调根基',
    imageKeyword: 'hard rock led zeppelin acdc guitar riff',
    bgmMood: 'epic',
  },
  {
    id: 'rock-heavy-metal', parentId: 'rock',
    label: '重金属 (Heavy Metal)', emoji: '🛡️', color: '#7a3030',
    period: '1970 ~ 当代',
    tagline: '降调 · 更快 · 更暗 · 待扩充',
    imageKeyword: 'heavy metal black sabbath iron maiden metallica',
    bgmMood: 'tense',
  },
  {
    id: 'rock-punk', parentId: 'rock',
    label: '朋克 (Punk)', emoji: '🧨', color: '#c8504a',
    period: '1974 ~ 1980',
    tagline: '三和弦 · 反叛 · DIY · 待扩充',
    imageKeyword: 'punk rock sex pistols ramones mohawk',
    bgmMood: 'tense',
  },
  {
    id: 'rock-post-punk', parentId: 'rock',
    label: '后朋克 (Post-Punk)', emoji: '🌑', color: '#5a4a6a',
    period: '1978 ~ 1990',
    tagline: '冷峻 · 极简 · 艺术化反叛',
    imageKeyword: 'post punk joy division talking heads bauhaus',
    bgmMood: 'mysterious',
  },
  {
    id: 'rock-progressive', parentId: 'rock',
    label: '前卫摇滚 (Prog)', emoji: '🌌', color: '#7a4c5e',
    period: '1965 ~ 1980',
    tagline: '长篇概念专辑 · 古典 + 摇滚 + 电子',
    imageKeyword: 'progressive rock pink floyd concept album',
    bgmMood: 'mysterious',
  },
  {
    id: 'rock-glam', parentId: 'rock',
    label: '华丽摇滚 (Glam)', emoji: '💄', color: '#b8607a',
    period: '1970 ~ 1980',
    tagline: '戏剧化装扮 · 华丽吉他 · 反讽',
    imageKeyword: 'glam rock queen bowie makeup',
    bgmMood: 'epic',
  },
  {
    id: 'rock-alternative', parentId: 'rock',
    label: '另类摇滚 (Alternative)', emoji: '🌿', color: '#6a7a5a',
    period: '1985 ~ 当代',
    tagline: '地下 · 实验 · 独立厂牌',
    imageKeyword: 'alternative rock radiohead indie 1990s',
    bgmMood: 'mysterious',
  },
  {
    id: 'rock-grunge', parentId: 'rock',
    label: '垃圾摇滚 (Grunge)', emoji: '🖤', color: '#7a4848',
    period: '1988 ~ 1996',
    tagline: '脏吉他 · 焦虑 · 西雅图之声',
    imageKeyword: 'grunge nirvana pearl jam soundgarden flannel',
    bgmMood: 'tense',
  },
  {
    id: 'rock-post-rock', parentId: 'rock',
    label: '后摇 (Post-Rock)', emoji: '🌫️', color: '#5a6a7a',
    period: '1990 ~ 当代',
    tagline: '无主唱 · 器乐 · 渐变情绪 · 待扩充',
    imageKeyword: 'post rock sigur ros mogwai instrumental atmospheric',
    bgmMood: 'mysterious',
  },
  {
    id: 'rock-chinese', parentId: 'rock',
    label: '华语摇滚', emoji: '🀄', color: '#a04848',
    period: '1986 ~ 当代',
    tagline: '崔健、Beyond、黑豹与中文摇滚',
    imageKeyword: 'chinese rock cui jian beyond heibao',
    bgmMood: 'tense',
  },
]

// ============================================================
// 数据：子分类详情（L3 顶部富内容）
// ============================================================

export const MUSIC_SUBCATEGORY_INTROS: MusicSubCategoryIntro[] = [
  // ---- 巴洛克时期 ----
  {
    id: 'classical-baroque', parentId: 'classical',
    label: '巴洛克时期', emoji: '🏛️', color: '#a67c52',
    period: '1600 ~ 1750',
    tagline: '复调艺术巅峰 · 大小调体系建立',
    imageKeyword: 'baroque music church ornament',
    bgmMood: 'mysterious',
    summary: '巴洛克（Baroque）一词原指形状不规则的珍珠，19 世纪后用于形容 1600-1750 年欧洲音乐艺术。这一时期**大小调体系建立**，**通奏低音**成为作曲核心，**复调对位**技术登峰造极。音乐从文艺复兴的纯人声扩展到器乐独奏、协奏曲、歌剧——它奠定了西方古典音乐的所有语法。',
    facts: [
      { label: '时间', value: '**1600 ~ 1750 · 约 150 年**' },
      { label: '核心', value: '**大小调 · 通奏低音 · 复调**' },
      { label: '形式', value: '**协奏曲 · 奏鸣曲 · 歌剧 · 赋格**' },
      { label: '代表', value: '**巴赫 · 亨德尔 · 维瓦尔第**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '什么是巴洛克？',
        body: '巴洛克音乐的特征是**装饰性**——密集的音符、对比的强弱、华丽的音色。从蒙特威尔第开创歌剧，到科雷利的小提琴协奏曲，到维瓦尔第的《四季》，到巴赫与亨德尔的复调高峰——巴洛克把音乐从宗教合唱扩展到所有能想到的形式。',
      },
      {
        type: 'callout',
        heading: '通奏低音 —— 巴洛克的"底色"',
        body: '通奏低音（Basso Continuo）是巴洛克音乐的核心——低音线持续走，左手演奏大键琴或管风琴**即兴和声**填充。这种"持续低音 + 即兴装饰"的手法让巴洛克音乐听起来庄严、流动、神秘。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1607', era: '起源', event: '蒙特威尔第《奥菲欧》——第一部保留歌剧' },
      { year: 'AD 1722', era: '巅峰', event: '巴赫《平均律钢琴曲集》第一卷' },
      { year: 'AD 1725', era: '巅峰', event: '亨德尔《弥赛亚》首演（含《哈利路亚》大合唱）' },
      { year: 'AD 1750', era: '终结', event: '巴赫逝世 · 巴洛克时代结束' },
    ],
    representativeItemIds: ['mu-bach', 'mu-handel', 'mu-vivaldi'],
    source: '《巴洛克音乐》（布鲁克赫斯特）·《牛津西方音乐史》',
  },
  // ---- 古典主义 ----
  {
    id: 'classical-classicalism', parentId: 'classical',
    label: '古典主义', emoji: '🎻', color: '#c89a5b',
    period: '1750 ~ 1820',
    tagline: '奏鸣曲式 · 交响乐体裁确立',
    imageKeyword: 'classical era mozart haydn',
    bgmMood: 'calm',
    summary: '古典主义（Classical Period）是巴洛克之后、巴赫去世（1750）到贝多芬成熟（1820）之间的 70 年。这时期**奏鸣曲式**与**交响乐体裁**确立，作曲家追求**清晰、平衡、对称、优雅**的音乐语言。海顿、莫扎特、贝多芬早期是这一时期的"维也纳三巨头"。',
    facts: [
      { label: '时间', value: '**1750 ~ 1820 · 约 70 年**' },
      { label: '中心', value: '**维也纳**' },
      { label: '核心', value: '**奏鸣曲式 · 交响乐 · 室内乐**' },
      { label: '代表', value: '**海顿 · 莫扎特 · 贝多芬（早期）**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '什么是奏鸣曲式？',
        body: '奏鸣曲式（Sonata Form）是古典主义最核心的作曲结构：**呈示-展开-再现**。一个主题先呈现（A），再在另一个调上呈现（B），然后通过"展开"对主题进行各种变形与转调，最后"再现"回到原调。这个结构影响了之后 300 年的交响乐、室内乐、协奏曲创作。',
      },
      {
        type: 'callout',
        heading: '"古典主义"不是"古典音乐"',
        body: '中文翻译容易混淆：**Classical Period（古典主义）**指 1750-1820 的特定时期；**Classical Music（古典音乐）**指整个西方艺术音乐体系，包括巴洛克、古典主义、浪漫主义、印象派、现代派。海顿、莫扎特只是"古典主义时期"的代表，巴赫是巴洛克时期，肖邦是浪漫主义时期。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1756', era: '古典', event: '莫扎特出生于萨尔茨堡' },
      { year: 'AD 1791', era: '古典', event: '莫扎特逝世；《安魂曲》未完成' },
      { year: 'AD 1809', era: '古典', event: '海顿逝世 · "古典三巨头"陨落两位' },
      { year: 'AD 1820', era: '古典', event: '贝多芬晚期进入浪漫主义 · 古典时代结束' },
    ],
    representativeItemIds: ['mu-mozart', 'mu-haydn', 'mu-beethoven'],
    source: '《古典主义音乐》（罗森）·《新格罗夫音乐与音乐家词典》',
  },
  // ---- 浪漫主义 ----
  {
    id: 'classical-romantic', parentId: 'classical',
    label: '浪漫主义', emoji: '🔥', color: '#d97c4a',
    period: '1820 ~ 1900',
    tagline: '情感、个性、民族色彩',
    imageKeyword: 'romantic era piano beethoven chopin',
    bgmMood: 'triumphant',
    summary: '浪漫主义（Romantic Period）从 1820 年前后开始，到 1900 年左右结束。它打破古典主义的对称与克制，把音乐变成表达**强烈情感、个人英雄、民族认同**的工具。贝多芬晚期、舒伯特、舒曼、肖邦、李斯特、勃拉姆斯、柴可夫斯基、瓦格纳——每一个人都是这个时代的巨人。',
    facts: [
      { label: '时间', value: '**1820 ~ 1900 · 约 80 年**' },
      { label: '核心', value: '**情感 · 个性 · 民族 · 标题音乐**' },
      { label: '形式', value: '**艺术歌曲 · 标题交响曲 · 钢琴特性曲**' },
      { label: '代表', value: '**贝多芬（晚期） · 肖邦 · 柴可夫斯基 · 李斯特 · 勃拉姆斯**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '从古典到浪漫：贝多芬的桥梁作用',
        body: '贝多芬横跨古典与浪漫两个时期。他 1808 年的《命运》交响曲、1824 年的《合唱》交响曲把音乐从"形式美"推到"情感宣言"。他的第五交响曲开头四个音"**哒-哒-哒-哒**"被后世称为"**命运的敲门声**"——这正是浪漫主义的精神：音乐不只是好听，还要讲述、呐喊、表达。',
      },
      {
        type: 'callout',
        heading: '民族乐派 —— 浪漫主义的分支',
        body: '19 世纪欧洲民族意识觉醒，波兰、俄国、捷克、匈牙利、挪威都出现了**用本民族民间音乐素材创作的音乐流派**。肖邦把波兰舞曲升华为艺术、柴可夫斯基写出俄罗斯灵魂的《天鹅湖》、斯美塔那的《我的祖国》描绘捷克山河——这就是**民族乐派**。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1824', era: '浪漫', event: '贝多芬《第九"合唱"交响曲》首演' },
      { year: 'AD 1827', era: '浪漫', event: '贝多芬逝世' },
      { year: 'AD 1849', era: '浪漫', event: '肖邦逝世（39 岁）' },
      { year: 'AD 1893', era: '浪漫', event: '柴可夫斯基《第六"悲怆"交响曲》首演后逝世' },
    ],
    representativeItemIds: ['mu-beethoven', 'mu-chopin', 'mu-tchaikovsky', 'mu-liszt', 'mu-brahms', 'mu-schubert', 'mu-strauss', 'mu-wagner', 'mu-mahler', 'mu-dvorak'],
    source: '《浪漫主义音乐》（达尔豪斯）·《新格罗夫音乐与音乐家词典》',
  },
  // ---- 印象派 / 民族乐派 ----
  {
    id: 'classical-impressionist', parentId: 'classical',
    label: '印象派 / 民族乐派', emoji: '🌅', color: '#7e9cb0',
    period: '1890 ~ 1920',
    tagline: '打破调性 · 描绘光与色彩',
    imageKeyword: 'impressionist music debussy ravel',
    bgmMood: 'mysterious',
    summary: '印象派音乐（Musical Impressionism）由法国作曲家德彪西开创，1894 年《曼陀林》与 1894 年《牧神午后》是其开山之作。印象派音乐拒绝 19 世纪宏大叙事，转而**描绘瞬间的感觉、光影、氛围**——它和印象派绘画（莫奈、雷诺阿）共享美学。',
    facts: [
      { label: '时间', value: '**1890 ~ 1920 · 约 30 年**' },
      { label: '中心', value: '**法国巴黎 · 后期俄罗斯**' },
      { label: '核心', value: '**打破大小调 · 全音阶 · 五声音阶**' },
      { label: '代表', value: '**德彪西 · 拉威尔 · 斯美塔那 · 穆索尔斯基**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '印象派音乐 vs 印象派绘画',
        body: '印象派绘画（1870s 莫奈、雷诺阿）捕捉**光在物体表面的瞬间变化**。印象派音乐则捕捉**声音在耳朵里的瞬间印象**——和声不再走向解决，旋律变得片段化、模糊化。德彪西 1905 年的《贝加摩组曲》第三乐章"**月光**"是印象派钢琴的最高典范。',
      },
      {
        type: 'callout',
        heading: '民族乐派在印象派时期继续发展',
        body: '19 世纪后期到 20 世纪初，民族乐派与印象派并行发展。捷克的**斯美塔那**（1824-1884）写下交响诗《沃尔塔瓦河》；俄罗斯的**穆索尔斯基**（1839-1881）写下钢琴组曲《图画展览会》；挪威的**格里格**写下《培尔·金特》组曲。它们共同丰富了浪漫晚期与印象派的色彩。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1894', era: '印象', event: '德彪西《牧神午后前奏曲》——印象派开山之作' },
      { year: 'AD 1905', era: '印象', event: '德彪西《贝加摩组曲》（含《月光》）' },
      { year: 'AD 1918', era: '印象', event: '德彪西逝世（一战期间）' },
      { year: 'AD 1937', era: '印象', event: '拉威尔逝世 · 印象派时代结束' },
    ],
    representativeItemIds: ['mu-debussy', 'mu-ravel'],
    source: '《印象主义音乐》（保罗·格里菲斯）·《德彪西传》',
  },
  // ---- 20 世纪现代派 ----
  {
    id: 'classical-modern', parentId: 'classical',
    label: '20 世纪现代派', emoji: '🔬', color: '#5e8c8b',
    period: '1900 ~ 1975',
    tagline: '无调性 · 序列音乐 · 新古典',
    imageKeyword: 'modern classical stravinsky schoenberg',
    bgmMood: 'tense',
    summary: '20 世纪初古典音乐发生**根本性革命**——勋伯格（Schoenberg）发明**十二音序列音乐**，彻底抛弃大小调；斯特拉文斯基（Stravinsky）掀起**新古典主义**；巴托克（Bartók）吸收匈牙利民歌。这些作曲家把音乐推向**抽象、不和谐、实验性**的边界。',
    facts: [
      { label: '时间', value: '**1900 ~ 1975**' },
      { label: '核心', value: '**无调性 · 序列音乐 · 节奏革命 · 民族融合**' },
      { label: '流派', value: '**表现主义 · 新古典 · 序列音乐 · 具体音乐**' },
      { label: '代表', value: '**斯特拉文斯基 · 勋伯格 · 巴托克**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '什么是"无调性"？',
        body: '19 世纪音乐都基于大小调——所有旋律最终回到主音。20 世纪初，勋伯格等作曲家意识到大小调体系已经被用到极致，开始**抛弃调性**，让 12 个半音平等出现，这就是**无调性（Atonality）**。1921 年后他进一步发展出**十二音序列音乐**，让 12 个半音按固定顺序排列，完全打破传统。',
      },
      {
        type: 'callout',
        heading: '《春之祭》——现代音乐的分水岭',
        body: '1913 年斯特拉文斯基《春之祭》在巴黎首演引发了**音乐史上最著名的骚乱**——观众分成两派，古典派与先锋派当场争吵。这部作品使用**不规则节奏**、**异国情调旋律**、**原始主义**美学，被视为现代音乐的起点。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1913', era: '现代', event: '斯特拉文斯基《春之祭》首演骚乱' },
      { year: 'AD 1921', era: '现代', event: '勋伯格发明十二音序列' },
      { year: 'AD 1936', era: '现代', event: '巴托克《为弦乐、打击乐与钢片琴的音乐》' },
      { year: 'AD 1971', era: '现代', event: '斯特拉文斯基逝世 · 现代派第一代结束' },
    ],
    representativeItemIds: ['mu-stravinsky', 'mu-schoenberg', 'mu-bartok'],
    source: '《二十世纪音乐概论》（摩根斯特恩）·《新格罗夫音乐与音乐家词典》',
  },

  // ---- 流行：爵士 ----
  {
    id: 'pop-jazz', parentId: 'pop',
    label: '爵士乐', emoji: '🎷', color: '#a86860',
    period: '1900 ~ 当代',
    tagline: '即兴 · 切分 · 摇摆 (Swing)',
    imageKeyword: 'jazz saxophone new orleans performance',
    bgmMood: 'calm',
    summary: '爵士（Jazz）诞生于 20 世纪初美国新奥尔良，融合非洲节奏传统、布鲁斯哀歌、欧洲古典和声。它最大的特点是**即兴演奏**——演奏者每次表演都不一样。1930 年代"摇摆时代"（Swing Era）让爵士成为美国主流音乐。1940 年代"比波普"（Bebop）把爵士推向艺术高度。',
    facts: [
      { label: '时间', value: '**1900 ~ 当代**' },
      { label: '中心', value: '**美国新奥尔良 · 纽约 · 芝加哥**' },
      { label: '核心', value: '**即兴 · 切分 · 摇摆 · 调式 (Modal)**' },
      { label: '代表', value: '**Louis Armstrong · Billie Holiday · Miles Davis · John Coltrane**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '从贫民窟到全世界',
        body: '19 世纪末，美国南方黑人融合非洲节奏传统、布鲁斯哀歌、欧洲古典和声，诞生了爵士乐。1917 年 Original Dixieland Jazz Band 录下第一张爵士唱片。"**爵士时代**"（Jazz Age）成为那个时代的代名词。',
      },
      {
        type: 'callout',
        heading: '为什么爵士改变了音乐史？',
        body: '爵士第一次让**即兴演奏**成为流行音乐的核心；第一次让**节奏切分**成为主流——重拍放在反拍上，创造出"摇摆"感。这两点直接催生了摇滚、节奏布鲁斯、嘻哈。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1890s', era: '起源', event: '新奥尔良贫民窟诞生' },
      { year: 'AD 1917', era: '萌芽', event: '第一张爵士唱片发行' },
      { year: 'AD 1920s', era: '黄金', event: '"爵士时代"，蔓延全美' },
      { year: 'AD 1959', era: '成熟', event: 'Miles Davis《Kind of Blue》——最畅销爵士专辑' },
    ],
    representativeItemIds: ['mu-jazz', 'mu-billie'],
    source: '《爵士乐史》（泰德·焦亚）·《爵士圣经》',
  },
  // ---- 流行：蓝调 ----
  {
    id: 'pop-blues', parentId: 'pop',
    label: '蓝调', emoji: '🎸', color: '#7b6a8b',
    period: '19 世纪末 ~ 当代',
    tagline: '12 小节和声 · 灵魂与摇滚之母',
    imageKeyword: 'blues guitar mississippi delta',
    bgmMood: 'mysterious',
    summary: '蓝调（Blues）19 世纪末诞生于美国南方密西西比三角洲，是非洲奴隶的劳动号子与灵歌的融合。它最标志性的结构是 **12 小节蓝调和声**（I-I-I-I-IV-IV-I-V-I-I-I-V-I）。它直接催生了节奏布鲁斯、灵魂乐、摇滚乐——是 20 世纪流行音乐的"母体"。',
    facts: [
      { label: '时间', value: '**19 世纪末 ~ 当代**' },
      { label: '中心', value: '**密西西比三角洲 · 孟菲斯 · 芝加哥**' },
      { label: '核心', value: '**蓝调音 · 12 小节 · 走句 (Riff)**' },
      { label: '代表', value: '**Robert Johnson · B.B. King · Billie Holiday**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '什么是蓝调音（Blue Notes）？',
        body: '蓝调音是西方音乐里被降低约半音的"蓝"音——把自然大调的三度、五度、七度都降低。听起来像是**在正经音的旁边哀叹**。这种音程源自非洲传统音乐与奴隶的劳动号子。它是后来所有 R&B、灵魂乐、摇滚的"灵魂"。',
      },
      {
        type: 'callout',
        heading: '"把灵魂卖给魔鬼"的神话',
        body: '传说 1930 年代蓝调传奇 Robert Johnson 在密西西比十字路口把灵魂卖给了魔鬼，换来无与伦比的吉他技巧。他录下 29 首歌后神秘身亡，年仅 27。这成为摇滚史上最著名的"魔鬼交易"叙事。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1892', era: '起源', event: 'W.C. Handy《St. Louis Blues》——第一首出版蓝调' },
      { year: 'AD 1936', era: '古典', event: 'Robert Johnson 录制十字路口蓝调' },
      { year: 'AD 1950s', era: '电声化', event: 'Muddy Waters 把蓝调带到芝加哥电吉他化' },
      { year: 'AD 1969', era: '巅峰', event: 'B.B. King《The Thrill Is Gone》——蓝调进入主流' },
    ],
    representativeItemIds: ['mu-blues', 'mu-bbking'],
    source: '《蓝调往事》（泰德·焦亚）·《B.B. King: King of the Blues》',
  },
  // ---- 流行：灵魂 / R&B ----
  {
    id: 'pop-soul-rnb', parentId: 'pop',
    label: '灵魂 / R&B / 放克', emoji: '🪘', color: '#c95c7e',
    period: '1950 ~ 当代',
    tagline: '黑人福音节奏 · Groove 律动',
    imageKeyword: 'soul rnb funk michael jackson',
    bgmMood: 'triumphant',
    summary: '灵魂（Soul）、R&B（节奏布鲁斯）、放克（Funk）是 1960-1980 年代从蓝调与福音音乐分化出的**黑人节奏型音乐**。灵魂乐把福音唱腔带入流行，R&B 强调律动与切分，放克把贝斯与鼓做成"律动机器"。**迈克尔·杰克逊** 把这一传统推向全球。',
    facts: [
      { label: '时间', value: '**1950 ~ 当代**' },
      { label: '中心', value: '**美国底特律 · 费城 · 孟菲斯**' },
      { label: '核心', value: '**Groove · 福音人声 · 切分 · 即兴**' },
      { label: '代表', value: '**Michael Jackson · Stevie Wonder · Prince**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '从摩城（Motown）到放克（Funk）',
        body: '1959 年 Berry Gordy 在底特律创立摩城唱片（Motown），把黑人福音音乐工业化包装成流行金曲。1960-70 年代 Stevie Wonder、Marvin Gaye、Aretha Franklin 让灵魂乐登上主流。1970 年代詹姆斯·布朗（James Brown）开创**放克**——"让一个节奏重复到底"。',
      },
    ],
    timeline: [
      { year: 'AD 1959', era: '起源', event: 'Berry Gordy 创立 Motown 唱片' },
      { year: 'AD 1967', era: '巅峰', event: 'Aretha Franklin《Respect》——灵魂女权圣歌' },
      { year: 'AD 1971', era: '放克', event: 'James Brown《Sex Machine》——放克开山' },
      { year: 'AD 1982', era: '全球', event: 'MJ《Thriller》——史上最畅销专辑' },
    ],
    representativeItemIds: ['mu-michael'],
    source: '《To Be Loved》MJ 自传 ·《Where Did Our Love Go》摩城史',
  },
  // ---- 流行：老派流行 ----
  {
    id: 'pop-oldies', parentId: 'pop',
    label: '老派流行 (Oldies)', emoji: '🎩', color: '#b8845a',
    period: '1940 ~ 1980',
    tagline: 'Rat Pack · 早期摇滚金曲 · 成人抒情',
    imageKeyword: 'vintage oldies frank sinatra microphone',
    bgmMood: 'calm',
    summary: '老派流行（Oldies）泛指 1950-1970 年代主流流行金曲——Sinatra 的"老派情歌"、猫王的"早期摇滚金曲"、大乐队（Big Band）的成人抒情。它的特征是**歌词浪漫、编曲精致、旋律流畅**。这一时期的金曲至今仍是卡拉 OK 必点。',
    facts: [
      { label: '时间', value: '**1940 ~ 1980**' },
      { label: '中心', value: '**美国纽约 · 拉斯维加斯**' },
      { label: '核心', value: '**大乐队 · 成人抒情 · 摇摆节奏**' },
      { label: '代表', value: '**Frank Sinatra · Elvis Presley · Nat King Cole**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Sinatra 与"鼠帮"（Rat Pack）',
        body: '1960 年代 Frank Sinatra 携 Dean Martin、Sammy Davis Jr. 组成"鼠帮"（Rat Pack）——他们把拉斯维加的歌舞表演推向巅峰，也成为"老派流行"的代名词。Sinatra 唱了 1500+ 首歌曲，40 张专辑冠榜单——"**Chairman of the Board**"（董事会主席）是他的外号。',
      },
    ],
    timeline: [
      { year: 'AD 1942', era: '起步', event: 'Sinatra 首张专辑' },
      { year: 'AD 1953', era: '高峰', event: 'Sinatra 凭《From Here to Eternity》获奥斯卡' },
      { year: 'AD 1956', era: '入侵', event: '猫王《Hound Dog》——早期摇滚金曲' },
      { year: 'AD 1966', era: '歌曲', event: 'Sinatra《Strangers in the Night》——全球热单' },
    ],
    representativeItemIds: ['mu-frank', 'mu-elvis'],
    source: '《Sinatra! The Man and the Myth》·《Careless Love》猫王传',
  },
  // ---- 流行：民谣 / 创作型 ----
  {
    id: 'pop-folk', parentId: 'pop',
    label: '民谣 / 创作型', emoji: '🪕', color: '#a89568',
    period: '1960 ~ 当代',
    tagline: '吉他 + 人文叙事 · 独立抒情',
    imageKeyword: 'folk singer guitar bob dylan adele',
    bgmMood: 'calm',
    summary: '民谣（Folk）音乐源自欧洲传统民间歌谣，1960 年代经 **Bob Dylan** 革命后进入主流。Adele、Taylor Swift 等当代流行歌手继承民谣的**叙事性与抒情性**，加上流行制作工艺，成为当代主流。2016 年 Bob Dylan 获**诺贝尔文学奖**——音乐人首次获此殊荣。',
    facts: [
      { label: '时间', value: '**1960 ~ 当代**' },
      { label: '核心', value: '**叙事 · 抒情 · 木吉他 · 钢琴 ballad**' },
      { label: '代表', value: '**Bob Dylan · Adele · Taylor Swift · Ed Sheeran**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Bob Dylan —— 1960 年代民谣革命',
        body: '1960 年代美国民谣复兴，Bob Dylan 用《Blowin\' in the Wind》（1962）成为民谣之王。1965 年他"插电"，引发民谣界分裂。2016 年瑞典学院授予他诺贝尔文学奖——"**他在伟大的美国歌曲传统中创造了新的诗歌表达**"。',
      },
    ],
    timeline: [
      { year: 'AD 1962', era: '民谣', event: 'Bob Dylan《Blowin\' in the Wind》' },
      { year: 'AD 1965', era: '转型', event: 'Bob Dylan《Like a Rolling Stone》——民谣摇滚化' },
      { year: 'AD 2008', era: '当代', event: 'Adele《21》——当代抒情流行巅峰' },
      { year: 'AD 2016', era: '荣誉', event: 'Bob Dylan 获诺贝尔文学奖' },
    ],
    representativeItemIds: ['mu-bobdylan', 'mu-adele'],
    source: '《Bob Dylan 传》（霍华德·桑恩斯）·《当代流行音乐研究》',
  },
  // ---- 流行：主流流行摇滚 ----
  {
    id: 'pop-rock-mainstream', parentId: 'pop',
    label: '主流流行摇滚', emoji: '✌️', color: '#d97c7c',
    period: '1960 ~ 1990',
    tagline: '披头士与英伦入侵后的主流流行',
    imageKeyword: 'mainstream pop rock beatles',
    bgmMood: 'triumphant',
    summary: '主流流行摇滚（Pop Rock）是 1960 年代披头士开创的、介于纯流行与摇滚之间的最大众化形态。它旋律上口、编曲精致、歌词亲切——是英伦入侵后整个西方青年文化的基础音调。披头士是这一流派的绝对代表。',
    facts: [
      { label: '时间', value: '**1960 ~ 1990**' },
      { label: '核心', value: '**旋律上口 · 概念专辑 · 偶像乐队**' },
      { label: '代表', value: '**The Beatles · Bee Gees · ABBA**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '披头士如何改变了流行音乐？',
        body: '披头士证明了**专辑可以是艺术品**而不只是单曲集合。《Sgt. Pepper\'s Lonely Hearts Club Band》（1967）开创了"**概念专辑**"——一张专辑讲一个完整故事、有完整概念。从那以后，流行音乐不再是 3 分钟单曲的集合，而是可以承载哲学、政治、文化的艺术形式。',
      },
    ],
    timeline: [
      { year: 'AD 1963', era: '起步', event: '披头士首张单曲《Love Me Do》' },
      { year: 'AD 1967', era: '巅峰', event: '《Sgt. Pepper\'s》——概念专辑巅峰' },
      { year: 'AD 1970', era: '解散', event: '披头士解散 · 但影响全球' },
    ],
    representativeItemIds: ['mu-beatles'],
    source: '《Tune In》马克·刘易森 · The Beatles Anthology',
  },
  // ---- 流行：华语 ----
  {
    id: 'pop-mandopop', parentId: 'pop',
    label: '华语流行', emoji: '🏮', color: '#d97c8b',
    period: '1970 ~ 当代',
    tagline: '国语 · 粤语 · 闽南语流行金曲',
    imageKeyword: 'chinese pop cantopop mandopop',
    bgmMood: 'calm',
    summary: '华语流行音乐指用中文（普通话、粤语、闽南语）演唱的流行歌曲，1970 年代在台湾、香港兴起。邓丽君、罗大佑开启华语流行黄金时代；1990 年代"四大天王"现象让粤语流行席卷亚洲；2000 年代周杰伦开创"中国风"，把传统文化融入 R&B。',
    facts: [
      { label: '时间', value: '**1970 ~ 当代**' },
      { label: '核心', value: '**甜歌 · 民歌运动 · 中国风**' },
      { label: '中心', value: '**台湾 · 香港 · 大陆**' },
      { label: '代表', value: '**邓丽君 · 罗大佑 · 周杰伦 · 王菲**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '民歌运动与现代华语流行',
        body: '1970 年代台湾"民歌运动"催生了现代华语流行——校园民歌取代了上海老歌。1980 年代罗大佑的《之乎者也》开启华语音乐的社会批判传统。1990 年代"四大天王"（张学友、刘德华、黎明、郭富城）让粤语流行席卷亚洲。2000 年代周杰伦用 R&B + 五声音阶开创"中国风"。',
      },
    ],
    timeline: [
      { year: 'AD 1977', era: '华语', event: '邓丽君《月亮代表我的心》风靡华人圈' },
      { year: 'AD 1982', era: '华语', event: '罗大佑《之乎者也》——华语音乐社会批判的开端' },
      { year: 'AD 1990s', era: '华语', event: '"四大天王"现象 · 粤语流行黄金期' },
      { year: 'AD 2000', era: '华语', event: '周杰伦首张专辑《Jay》出道' },
      { year: 'AD 2003', era: '华语', event: '《东风破》——"中国风"开山之作' },
    ],
    representativeItemIds: ['mu-deng', 'mu-jay', 'mu-lotayu', 'mu-faye'],
    source: '《华语流行音乐简史》（陆哗崝）·《永远的歌后》（邓丽君）',
  },
  // ---- 流行：4 个未来扩展槽位 ----
  {
    id: 'pop-country', parentId: 'pop',
    label: '乡村音乐', emoji: '🤠', color: '#b8945b',
    period: '1920 ~ 当代',
    tagline: '美式乡村 · 牛仔 · 钢弦吉他 · 待扩充',
    imageKeyword: 'country music cowboy guitar nashville',
    bgmMood: 'calm',
    summary: '**乡村音乐（Country Music）** 1920 年代诞生于美国南方阿巴拉契亚山区，融合了英国民谣、爱尔兰民歌、福音音乐。**钢弦吉他 + 小提琴 + 口琴** 是其标志。田纳西州纳什维尔（Nashville）是乡村音乐之都，**约翰尼·卡什（Johnny Cash）、多莉·帕顿（Dolly Parton）、泰勒·斯威夫特（Taylor Swift）** 是代表人物。',
    facts: [
      { label: '时间', value: '**1920 ~ 当代**' },
      { label: '中心', value: '**美国纳什维尔 · 田纳西州**' },
      { label: '乐器', value: '**钢弦吉他 · 小提琴 · 口琴 · 班卓琴**' },
      { label: '代表', value: '**Johnny Cash · Dolly Parton · Taylor Swift · Garth Brooks**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '从纳什维尔之声到乡村流行',
        body: '1940-50 年代"**纳什维尔之声**"（Nashville Sound）让乡村音乐主流化。1980-90 年代"**新传统主义**"复兴。2010 年代后**乡村流行（Country Pop）**与流行音乐融合，泰勒·斯威夫特正是从乡村转向流行并征服世界的代表。',
      },
    ],
    timeline: [
      { year: 'AD 1925', era: '广播', event: '纳什维尔 WSM 电台开始播出"老式大篷车"' },
      { year: 'AD 1927', era: '录音', event: 'Carter Family 录下第一首乡村唱片' },
      { year: 'AD 1955', era: '跨界', event: 'Johnny Cash 加入 Sun Records' },
      { year: 'AD 1989', era: '主流', event: 'Garth Brooks 复兴乡村流行' },
      { year: 'AD 2000s ~', era: '当代', event: 'Taylor Swift 从乡村转型为全球流行天后' },
    ],
    representativeItemIds: ['mu-johnnycash', 'mu-dollyparton', 'mu-taylorswift'],
    source: '《Country Music: A Biographical History》·《Getting to Know Country Music》',
  },
  {
    id: 'pop-reggae', parentId: 'pop',
    label: '雷鬼', emoji: '🇯🇲', color: '#5e8c5e',
    period: '1960 ~ 当代',
    tagline: '反拍律动 · 拉斯塔文化 · 待扩充',
    imageKeyword: 'reggae jamaica bob marley',
    bgmMood: 'calm',
    summary: '**雷鬼（Reggae）** 1960 年代晚期诞生于牙买加金斯敦，融合美国节奏布鲁斯 + 非洲加力鼓（Kalimba）传统 + 当地"ska 斯卡"音乐。它的标志是**反拍重音**（第二、四拍）——而摇滚强调第一、三拍。鲍勃·马利（Bob Marley）是雷鬼的全球代言人。',
    facts: [
      { label: '时间', value: '**1960 末 ~ 当代**' },
      { label: '中心', value: '**牙买加金斯敦**' },
      { label: '核心', value: '**反拍律动 · 拉斯塔色彩 · 社会批判**' },
      { label: '代表', value: '**Bob Marley · Peter Tosh · Jimmy Cliff**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '拉斯塔法运动与雷鬼哲学',
        body: '**拉斯塔法运动（Rastafari）** 是 1930 年代牙买加兴起的宗教运动，把埃塞俄比亚前皇帝海尔·塞拉西一世视为神。雷鬼音乐自诞生起就承载拉斯塔色彩：反对巴比伦（西方殖民）、主张回到非洲（" Zion 锡安"）、吸食大麻作为宗教仪式。鲍勃·马利把这一整套哲学音乐化，成为全球第三世界青年的精神偶像。',
      },
    ],
    timeline: [
      { year: 'AD 1968', era: '起源', event: 'Toots & the Maytals《Do the Reggay》——"雷鬼"一词诞生' },
      { year: 'AD 1973', era: '全球', event: 'Bob Marley《Catch a Fire》——雷鬼走向世界' },
      { year: 'AD 1977', era: '代言', event: 'Bob Marley《Exodus》——牙买加最伟大专辑' },
      { year: 'AD 1981', era: '陨落', event: 'Bob Marley 逝世，年仅 36' },
    ],
    representativeItemIds: ['mu-bobmarley', 'mu-jimmycliff'],
    source: '《Catch a Fire: The Life of Bob Marley》·《Reggae: The Rough Guide》',
  },
  {
    id: 'pop-electronic', parentId: 'pop',
    label: '电子舞曲', emoji: '🎛️', color: '#7b6acb',
    period: '1980 ~ 当代',
    tagline: '合成器 · DJ · House · 待扩充',
    imageKeyword: 'electronic dance music dj synth',
    bgmMood: 'tense',
    summary: '**电子舞曲（EDM / Electronic Dance Music）** 1980 年代诞生，合成器、采样器、鼓机逐步取代传统乐器。1980s House（芝加哥）、1990s Techno（底特律）、Trance（德国）、Dubstep（英国）、Trap（亚特兰大）——无数子流派共同构成电子舞曲世界。',
    facts: [
      { label: '时间', value: '**1980 ~ 当代**' },
      { label: '核心', value: '**合成器 · DJ · 节拍 · 夜店文化**' },
      { label: '流派', value: '**House · Techno · Trance · Dubstep · Trap**' },
      { label: '代表', value: '**Kraftwerk · Daft Punk · Avicii · Calvin Harris**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Kraftwerk —— 电子音乐的"披头士"',
        body: '1970 年代德国乐队**发电站（Kraftwerk）** 开创电子流行音乐——他们用合成器与鼓机做出"机器人"般精准的音乐，被尊为电子音乐的"披头士"。从 House 到 Techno 到 EDM，**几乎所有现代电子舞曲流派都可以追溯到 Kraftwerk**。',
      },
    ],
    timeline: [
      { year: 'AD 1974', era: '起源', event: 'Kraftwerk《Autobahn》——电子流行开山' },
      { year: 'AD 1985', era: 'House', event: '芝加哥 House 音乐诞生' },
      { year: 'AD 1997', era: '电子化', event: 'Daft Punk《Homework》——法国电子走向全球' },
      { year: 'AD 2010s', era: '主流', event: 'EDM 进入 Billboard 主榜 · Avicii 等' },
    ],
    representativeItemIds: ['mu-kraftwerk', 'mu-daftpunk', 'mu-avicii'],
    source: '《Energy Flash》Simon Reynolds ·《Last Night a DJ Saved My Life》',
  },
  {
    id: 'pop-hiphop', parentId: 'pop',
    label: '嘻哈 / 说唱', emoji: '🎤', color: '#8a7b5b',
    period: '1973 ~ 当代',
    tagline: '说唱 · DJ · 涂鸦 · 街舞 · 待扩充',
    imageKeyword: 'hiphop rap dj graffiti',
    bgmMood: 'tense',
    summary: '**嘻哈（Hip-Hop）** 1973 年诞生于美国纽约布朗克斯黑人社区，由四大元素组成：**说唱（MC / Rap）、DJ 打碟、涂鸦（Graffiti）、街舞（Breaking）**。它从"派对音乐"演化为全球最大流行音乐形态——2017 年后 Billboard Hot 100 大半是嘻哈/说唱。',
    facts: [
      { label: '时间', value: '**1973 ~ 当代**' },
      { label: '中心', value: '**美国纽约布朗克斯 · 洛杉矶 · 亚特兰大**' },
      { label: '四大元素', value: '**说唱 · DJ · 涂鸦 · 街舞**' },
      { label: '代表', value: '**Grandmaster Flash · Tupac · Jay-Z · Eminem · Drake**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '从 Bronx 派对到 Billboard 主榜',
        body: '1973 年 8 月 11 日，**DJ Kool Herc** 在布朗克斯 1520 Sedgwick Avenue 公寓楼举办"Back to School Jam"，用两台唱机把放克唱片节奏延长，MC 在旁说唱——**嘻哈的诞生日**。1979 年 Sugarhill Gang《Rapper\'s Delight》是第一首 Billboard 上榜的嘻哈单曲。',
      },
    ],
    timeline: [
      { year: 'AD 1973.8.11', era: '起源', event: 'DJ Kool Herc 布朗克斯派对 —— 嘻哈诞生' },
      { year: 'AD 1979', era: '商业', event: 'Sugarhill Gang《Rapper\'s Delight》——第一首商业嘻哈' },
      { year: 'AD 1986', era: '成熟', event: 'Run-DMC 与 Aerosmith 合作《Walk This Way》' },
      { year: 'AD 1996', era: '巅峰', event: 'Tupac、Notorious B.I.G. 双双陨落' },
      { year: 'AD 2000s ~', era: '主流', event: 'Jay-Z、Kanye、Drake 让嘻哈成为主流' },
    ],
    representativeItemIds: ['mu-tupac', 'mu-biggie', 'mu-jayz'],
    source: '《The Hip Hop Wars》Joan Morgan ·《Check the Technique》',
  },

  // ---- 摇滚：经典摇滚 Rock & Roll ----
  {
    id: 'rock-rock-roll', parentId: 'rock',
    label: '经典摇滚 (Rock & Roll)', emoji: '🎙️', color: '#d97c4a',
    period: '1950 ~ 1960',
    tagline: '节奏布鲁斯 + 乡村 + 福音 → Rock and Roll',
    imageKeyword: '1950s rock and roll chuck berry vintage',
    bgmMood: 'triumphant',
    summary: '1950 年代美国南方黑人创造了"节奏布鲁斯"（Rhythm and Blues）。白人青少年迷上了这种节奏，但唱片公司不愿意把"种族音乐"卖给白人。白人乐队与黑人蓝调艺人开始融合"白人乡村音乐 + 黑人节奏布鲁斯"——**Rock and Roll** 诞生。1951 年 Cleveland 电台 DJ Alan Freed 创造了"Rock and Roll"这个词。',
    facts: [
      { label: '时间', value: '**1950 ~ 1960**' },
      { label: '源头', value: '**节奏布鲁斯 + 乡村音乐 + 福音**' },
      { label: '核心', value: '**节奏 · 失真 · 青年文化**' },
      { label: '代表', value: '**Chuck Berry · Little Richard · Buddy Holly · Bill Haley**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Chuck Berry —— "摇滚之父"',
        body: 'Chuck Berry 1955 年的《Johnny B. Goode》是摇滚乐史上最重要的单曲之一。这首歌讲述一个贫穷黑人孩子成为摇滚明星的故事——**它就是摇滚乐自身的起源神话**。他说："**任何一首歌也没这么改变过世界**"。',
      },
      {
        type: 'callout',
        heading: '"The Day the Music Died"',
        body: '1959 年 2 月 3 日，Buddy Holly、Big Bopper、Ritchie Valens 三位早期摇滚明星在巡演途中因飞机失事逝世——年仅 22、28、17。Don McLean 1972 年的《American Pie》开头"**Bye-bye Miss American Pie · The Day the Music Died**" 让这一天成为摇滚史的代名词。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1951', era: '起源', event: 'DJ Alan Freed 创造"Rock and Roll"一词' },
      { year: 'AD 1954', era: '起源', event: 'Bill Haley《Rock Around the Clock》' },
      { year: 'AD 1955', era: '起源', event: 'Chuck Berry《Johnny B. Goode》、Little Richard《Tutti Frutti》' },
      { year: 'AD 1959.2.3', era: '陨落', event: '"The Day the Music Died" —— Buddy Holly 空难' },
    ],
    representativeItemIds: ['mu-chuckberry', 'mu-littlerichard', 'mu-buddy'],
    source: '《摇滚编年史》（马克·菲利普斯）·《Chuck Berry: The Autobiography》',
  },
  // ---- 摇滚：英伦入侵 ----
  {
    id: 'rock-british-invasion', parentId: 'rock',
    label: '英伦入侵', emoji: '🇬🇧', color: '#a86840',
    period: '1960 ~ 1970',
    tagline: '披头士 + 滚石 + The Who —— 摇滚全球化',
    imageKeyword: 'british invasion 1960s beatles stones',
    bgmMood: 'epic',
    summary: '1960 年代英国乐队（披头士、滚石、The Who）横扫北美——**英伦入侵**。这是摇滚从美国本土文化变成全球文化的重要转折点。这一时期摇滚音乐也变得更复杂、更艺术化——从舞曲变成艺术。',
    facts: [
      { label: '时间', value: '**1960 ~ 1970**' },
      { label: '代表', value: '**披头士 · 滚石 · The Who**' },
      { label: '意义', value: '**摇滚全球化 · 概念专辑出现**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '披头士 1964 年登陆美国',
        body: '1964 年 2 月 7 日，披头士出现在 CBS 电视《艾德·苏利文秀》上，**7300 万美国人观看**——那是美国电视史上最大观众数之一。从此摇滚不再是美国独家文化，它变成了全球青年的共同语言。',
      },
    ],
    timeline: [
      { year: 'AD 1964', era: '入侵', event: '披头士《艾德·苏利文秀》——英伦入侵美国' },
      { year: 'AD 1965', era: '扩展', event: '滚石《(I Can\'t Get No) Satisfaction》' },
      { year: 'AD 1967', era: '巅峰', event: '披头士《Sgt. Pepper\'s》——概念专辑巅峰' },
      { year: 'AD 1969', era: '乌托邦', event: 'Woodstock 音乐节 · 20 万青年' },
    ],
    representativeItemIds: ['mu-rollingstones', 'mu-thewho'],
    source: '《Tune In》马克·刘易森 · The Beatles Anthology',
  },
  // ---- 摇滚：硬摇滚 ----
  {
    id: 'rock-hard-rock', parentId: 'rock',
    label: '硬摇滚 (Hard Rock)', emoji: '⚡', color: '#b85450',
    period: '1968 ~ 1980',
    tagline: '强力 Riff · 双吉他 · 失真 · 蓝调根基',
    imageKeyword: 'hard rock led zeppelin acdc guitar riff',
    bgmMood: 'epic',
    summary: '**硬摇滚（Hard Rock）** 1960 年代末兴起，是从蓝调摇滚演化来的"重型化摇滚"。它**保留蓝调旋律与传统歌曲结构**（主歌-副歌），但加入高失真吉他、强力 Riff、双吉他编排与爆炸音量。代表是 Led Zeppelin、AC/DC、Deep Purple——他们既是硬摇滚的奠基者，也是后来整个"金属家族"的开端。',
    facts: [
      { label: '时间', value: '**1968 ~ 1980**' },
      { label: '源头', value: '**蓝调摇滚 + 布鲁斯摇滚 + 迷幻摇滚**' },
      { label: '核心', value: '**强力 Riff · 双吉他 · 失真 · 蓝调旋律**' },
      { label: '代表', value: '**Led Zeppelin · AC/DC · Deep Purple · Jimi Hendrix · Cream**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Led Zeppelin —— "硬摇滚的开山乐队"',
        body: '1968 年英国伦敦 **Led Zeppelin** 由 Jimmy Page 与 Robert Plant 创立。1971 年《IV》（含《Stairway to Heaven》）成为硬摇滚圣歌——8 分钟从原声民谣到失真爆发的渐进式结构，至今仍是摇滚编曲教科书的经典案例。',
      },
    ],
    timeline: [
      { year: 'AD 1968', era: '诞生', event: 'Led Zeppelin 成立 · 硬摇滚成型' },
      { year: 'AD 1971', era: '巅峰', event: 'Led Zeppelin《IV》——含《Stairway to Heaven》' },
      { year: 'AD 1980', era: '黄金', event: 'AC/DC《Back in Black》——史上最畅销硬摇滚' },
    ],
    representativeItemIds: ['mu-ledzeppelin', 'mu-acdc'],
    source: '《When Giants Walked the Earth》Mick Wall ·《AC/DC: The Encyclopaedia》',
  },
  // ---- 摇滚：重金属 ----
  {
    id: 'rock-heavy-metal', parentId: 'rock',
    label: '重金属 (Heavy Metal)', emoji: '🛡️', color: '#7a3030',
    period: '1970 ~ 当代',
    tagline: '降调 · 更暗 · 更快 · 极端音色 · 待扩充',
    imageKeyword: 'heavy metal black sabbath iron maiden metallica',
    bgmMood: 'tense',
    summary: '**重金属（Heavy Metal）** 1970 年从硬摇滚中分化出来。它比硬摇滚**更慢、更暗、更重、更技术化**——降调（drop tuning）让和弦变厚，"雷鸣般"的鼓点成为标志。后来分裂为无数子流派：**激流金属（Thrash）**、**死亡金属（Death）**、**黑金属（Black）**、**力量金属（Power）** 等——这些统称"**金属家族（Metal Family）**"。',
    facts: [
      { label: '时间', value: '**1970 ~ 当代**' },
      { label: '中心', value: '**英国伯明翰 · 美国洛杉矶 · 德国鲁尔区 · 斯堪的纳维亚**' },
      { label: '核心', value: '**降调 · 雷鸣鼓 · 双底鼓 · 极限速度 · 黑暗主题**' },
      { label: '代表', value: '**Black Sabbath · Iron Maiden · Judas Priest · Metallica · Megadeth · Slayer**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Black Sabbath —— "重金属的创世乐队"',
        body: '1970 年英国伯明翰 **Black Sabbath** 发行同名专辑，被公认为**第一张重金属专辑**。他们用降调（drop tuning）、慢节奏、阴暗歌词（战争、撒旦、毒品）打破硬摇滚的蓝调传统——直接开创了整个**重金属**流派。Ozzy Osbourne 的嗓音 + Tony Iommi 的失真 Riff 成为后世模板。',
      },
    ],
    timeline: [
      { year: 'AD 1970', era: '起源', event: 'Black Sabbath 同名专辑 —— 重金属诞生' },
      { year: 'AD 1980', era: '新浪潮', event: 'Iron Maiden、Def Leppard 推动"新英国重金属新浪潮"' },
      { year: 'AD 1981', era: '激进', event: 'Venom《Welcome to Hell》——极端金属起点' },
      { year: 'AD 1986', era: '激流', event: 'Metallica《Master of Puppets》——激流金属巅峰' },
    ],
    representativeItemIds: ['mu-blacksabbath', 'mu-ironmaiden', 'mu-metallica'],
    source: '《Sound of the Beast》Ian Christe ·《Black Sabbath: Symptom of the Universe》',
  },
  // ---- 摇滚：朋克 ----
  {
    id: 'rock-punk', parentId: 'rock',
    label: '朋克 (Punk)', emoji: '🧨', color: '#c8504a',
    period: '1974 ~ 1980',
    tagline: '三和弦 · 反叛 · DIY · 待扩充',
    imageKeyword: 'punk rock sex pistols ramones mohawk',
    bgmMood: 'tense',
    summary: '**朋克（Punk）** 1974-1976 年诞生于美国纽约（Ramones）与英国伦敦（Sex Pistols）——是对当时"过度技术化"的摇滚的反叛。它刻意回归**最简单的三和弦、最短的歌、最粗糙的录音**——表达"我不会弹吉他，但我要摇滚"的反主流态度。**DIY（Do It Yourself）精神**成为朋克最重要的遗产，影响后世整个独立音乐文化。',
    facts: [
      { label: '时间', value: '**1974 ~ 1980**' },
      { label: '中心', value: '**美国纽约 CBGB · 英国伦敦**' },
      { label: '核心', value: '**三和弦 · 短歌 · 反叛 · DIY · 反主流**' },
      { label: '代表', value: '**Ramones · Sex Pistols · The Clash · Dead Kennedys · Buzzcocks**' },
    ],
    sections: [
      {
        type: 'callout',
        heading: '"Never Mind the Bollocks, Here\'s the Sex Pistols"',
        body: '1977 年 Sex Pistols 发行唯一一张录音室专辑——**27 分钟、12 首歌、平均时长 2 分钟**，全英愤怒青年之声。从封面到歌词到表演，全部刻意激怒公众，**它是有史以来最具挑衅性的专辑**。同年单曲《God Save the Queen》被英国广播公司禁播，恰好在伊丽莎白二世登基 25 周年。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1974', era: '美国', event: 'Ramones 纽约 CBGB 同名专辑——2 分钟短歌 + 垃圾美学' },
      { year: 'AD 1975', era: '英国', event: 'Sex Pistols 成立 · Malcolm McLaren 主导' },
      { year: 'AD 1976', era: '高峰', event: 'Sex Pistols 在曼彻斯特"上电视"事件——朋克正式进入英国主流' },
      { year: 'AD 1977', era: '巅峰', event: 'Sex Pistols《Never Mind the Bollocks》+ The Clash 首专' },
    ],
    representativeItemIds: ['mu-ramones', 'mu-sexpistols', 'mu-theclash'],
    source: '《England\'s Dreaming》Jon Savage ·《Please Kill Me》Legs McNeil',
  },
  // ---- 摇滚：后朋克 ----
  {
    id: 'rock-post-punk', parentId: 'rock',
    label: '后朋克 (Post-Punk)', emoji: '🌑', color: '#5a4a6a',
    period: '1978 ~ 1990',
    tagline: '冷峻 · 极简 · 艺术化反叛',
    imageKeyword: 'post punk joy division talking heads bauhaus',
    bgmMood: 'mysterious',
    summary: '**后朋克（Post-Punk）** 1978 年从朋克中分化出来，**保留了朋克的反叛精神，但去掉了朋克的简单粗糙**。它把艺术摇滚的实验性、电子乐的冷峻感、爵士的复杂节奏引入朋克——形成**冷峻、极简、阴郁、艺术化**的全新声音。**U2** 的"史诗摇滚"、**Joy Division** 的"冰点情绪"、**Talking Heads** 的"艺术怪诞"都是这一流派的标志。',
    facts: [
      { label: '时间', value: '**1978 ~ 1990**' },
      { label: '中心', value: '**英国曼彻斯特 · 伦敦 · 爱尔兰都柏林**' },
      { label: '核心', value: '**冷峻 · 极简 · 电子融合 · 艺术化 · 阴郁美学**' },
      { label: '代表', value: '**Joy Division · U2 · Talking Heads · Siouxsie · Bauhaus · The Cure**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Joy Division —— "后朋克的开山乐队"',
        body: '1976 年英国曼彻斯特 **Joy Division** 由 Ian Curtis 创立，1980 年 Ian 27 岁自杀后乐队解散——他们只留下两张专辑，但**重新定义了摇滚的阴郁美学**。1979 年《Unknown Pleasures》封面是脉冲星 CP1919 的累积脉冲图——成为摇滚史上最经典的封面之一，也是科学美学进入摇滚的代表。',
      },
    ],
    timeline: [
      { year: 'AD 1977', era: '过渡', event: 'Joy Division 成立（原 Warsaw）' },
      { year: 'AD 1979', era: '诞生', event: 'Joy Division《Unknown Pleasures》——后朋克命名' },
      { year: 'AD 1980', era: '高潮', event: 'Joy Division《Closer》发布 + Ian Curtis 自杀' },
      { year: 'AD 1987', era: '史诗', event: 'U2《The Joshua Tree》——后朋克进入主流最大专辑' },
    ],
    representativeItemIds: ['mu-u2'],
    source: '《Unknown Pleasures: The Story of Joy Division》·《Postpunk: A Documentary》',
  },
  // ---- 摇滚：前卫摇滚 ----
  {
    id: 'rock-progressive', parentId: 'rock',
    label: '前卫摇滚 (Prog)', emoji: '🌌', color: '#7a4c5e',
    period: '1965 ~ 1980',
    tagline: '长篇概念专辑 · 古典 + 摇滚 + 电子',
    imageKeyword: 'progressive rock pink floyd concept album',
    bgmMood: 'mysterious',
    summary: '**前卫摇滚（Progressive Rock / Prog）** = 摇滚 + 古典 + 电子 + 哲学。Pink Floyd、Yes、Genesis、King Crimson 把专辑做成长篇艺术作品——一首歌 20 分钟，一张专辑讲一个完整故事。它是 1970 年代最具艺术野心的摇滚形态。',
    facts: [
      { label: '时间', value: '**1965 ~ 1980**' },
      { label: '核心', value: '**概念专辑 · 长篇结构 · 古典融合**' },
      { label: '代表', value: '**Pink Floyd · Yes · Genesis · King Crimson**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Pink Floyd —— 概念专辑的巅峰',
        body: 'Pink Floyd 的《The Dark Side of the Moon》1973 年登顶 Billboard 200，停留 937 周（约 18 年）——**Billboard 历史上停留最久的专辑**。1979 年的《The Wall》讲述摇滚明星的精神崩溃，半自传性质，整张专辑是 26 首连续歌曲的双专辑。',
      },
    ],
    timeline: [
      { year: 'AD 1967', era: '起源', event: 'Procol Harum、 Moody Blues 早期 Prog 实验' },
      { year: 'AD 1969', era: '成型', event: 'King Crimson《In the Court of the Crimson King》——前卫摇滚命名' },
      { year: 'AD 1973', era: '巅峰', event: 'Pink Floyd《The Dark Side of the Moon》' },
      { year: 'AD 1979', era: '高峰', event: 'Pink Floyd《The Wall》——双专辑戏剧' },
    ],
    representativeItemIds: ['mu-pinkfloyd'],
    source: '《Pigs Might Fly》Mark Blake ·《Prog Rock FAQ》',
  },
  // ---- 摇滚：华丽摇滚 ----
  {
    id: 'rock-glam', parentId: 'rock',
    label: '华丽摇滚 (Glam)', emoji: '💄', color: '#b8607a',
    period: '1970 ~ 1980',
    tagline: '戏剧化装扮 · 华丽吉他 · 反讽',
    imageKeyword: 'glam rock queen bowie makeup',
    bgmMood: 'epic',
    summary: '**华丽摇滚（Glam Rock / Glitter Rock）** 1970 年代兴起于英国，以**华丽装扮、戏剧化舞台、性别模糊**为标志。David Bowie 的"Ziggy Stardust"形象、Queen 的 Freddie Mercury 雄狮头装扮都是这一流派的视觉标志。它对后世**视觉摇滚、流行偶像文化**影响深远。',
    facts: [
      { label: '时间', value: '**1970 ~ 1980**' },
      { label: '核心', value: '**戏剧装扮 · 性别模糊 · 夸张舞台**' },
      { label: '代表', value: '**David Bowie · Queen · T. Rex · Roxy Music**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'David Bowie —— "摇滚变色龙"',
        body: 'David Bowie 是摇滚史上最多变的艺术家——他从 1969 年"太空人汤姆少校"到 1972 年"Ziggy Stardust"外星人摇滚明星，再到 1983 年"严肃的月光白面"哥特形象，**每一次变身都是一次艺术实验**。他也开了"概念人设"的先河——Lady Gaga、Beyoncé 都直接继承他的"角色化艺名"传统。',
      },
    ],
    timeline: [
      { year: 'AD 1970', era: '起源', event: 'Marc Bolan T. Rex《Ride a White Swan》——英国Glam 雏形' },
      { year: 'AD 1972', era: '标志', event: 'David Bowie《Ziggy Stardust》——华丽摇滚旗帜' },
      { year: 'AD 1975', era: '巅峰', event: 'Queen《Bohemian Rhapsody》——歌剧摇滚' },
      { year: 'AD 1977', era: '政治', event: 'David Bowie《"Heroes"》——柏林墙背景' },
    ],
    representativeItemIds: ['mu-queen', 'mu-bowie'],
    source: '《Stardust: The David Bowie Story》·《Somebody to Love: The Life of Freddie Mercury》',
  },
  // ---- 摇滚：另类摇滚 ----
  {
    id: 'rock-alternative', parentId: 'rock',
    label: '另类摇滚 (Alternative)', emoji: '🌿', color: '#6a7a5a',
    period: '1985 ~ 当代',
    tagline: '地下 · 实验 · 独立厂牌',
    imageKeyword: 'alternative rock radiohead indie 1990s',
    bgmMood: 'mysterious',
    summary: '**另类摇滚（Alternative Rock）** 1980 年代从美国地下与英国独立厂牌（indie label）兴起。它是一**"大伞"流派**——涵盖 Britpop（Oasis）、Shoegaze（My Bloody Valentine）、Jangle Pop（R.E.M.）、噪音流行（Pixies）、实验摇滚（Radiohead）等无数细分。它的核心精神是**拒绝主流唱片公司、坚持地下美学**。**Radiohead** 是这一流派的当代最高代表。',
    facts: [
      { label: '时间', value: '**1985 ~ 当代**' },
      { label: '中心', value: '**美国西雅图 · 曼彻斯特 · 伦敦 · 牛津**' },
      { label: '核心', value: '**独立厂牌 · 实验美学 · 反主流 · 多风格融合**' },
      { label: '代表', value: '**Radiohead · R.E.M. · The Smiths · Pixies · Sonic Youth · Oasis**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: 'Radiohead —— "另类摇滚的最高峰"',
        body: '**Radiohead** 1993 年以《Creep》一炮而红，1997 年《OK Computer》成为另类摇滚圣歌，2000 年《Kid A》直接**抛弃吉他走向电子与实验**——他们证明了另类摇滚不必讨好大众。后世无数乐队（Muse、Coldplay、The National）都直接模仿他们的路径。',
      },
    ],
    timeline: [
      { year: 'AD 1980', era: '起源', event: 'R.E.M.、The Smiths 早期独立厂牌推动' },
      { year: 'AD 1993', era: '突破', event: 'Radiohead《Creep》——首次进入主流' },
      { year: 'AD 1997', era: '巅峰', event: 'Radiohead《OK Computer》——另类摇滚圣歌' },
      { year: 'AD 2000', era: '转型', event: 'Radiohead《Kid A》——抛弃吉他，全面走向电子' },
    ],
    representativeItemIds: ['mu-radiohead'],
    source: '《Radiohead: The Story》Dan O\'Hara ·《Our Band Could Be Your Life》Michael Azerrad',
  },
  // ---- 摇滚：垃圾摇滚 Grunge ----
  {
    id: 'rock-grunge', parentId: 'rock',
    label: '垃圾摇滚 (Grunge)', emoji: '🖤', color: '#7a4848',
    period: '1988 ~ 1996',
    tagline: '脏吉他 · 焦虑 · 西雅图之声',
    imageKeyword: 'grunge nirvana pearl jam soundgarden flannel',
    bgmMood: 'tense',
    summary: '**垃圾摇滚（Grunge）** 1988 年前后从美国西雅图兴起——也叫"西雅图之声"。它的标志是**重失真 + 脏音色 + 旋律性副歌 + 焦虑歌词**（失业、孤立、药物）。Nirvana、Pearl Jam、Soundgarden、Alice in Chains 被称为"**西雅图四大**"。Kurt Cobain 1994 年自杀成为这一流派的悲情终曲——商业大潮在 Cobain 死后把 Grunge 推上 Billboard 主榜，但也宣告其精神的终结。',
    facts: [
      { label: '时间', value: '**1988 ~ 1996**' },
      { label: '中心', value: '**美国西雅图 · Sub Pop 厂牌**' },
      { label: '核心', value: '**脏失真 · 焦虑 · 反精英 · 格子衬衫**' },
      { label: '代表', value: '**Nirvana · Pearl Jam · Soundgarden · Alice in Chains · Mudhoney**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '1991 年：Grunge 革命',
        body: '1991 年 9 月 24 日，Nirvana《Smells Like Teen Spirit》MV 在 MTV 首播。第二天这首歌登上 Billboard 现代摇滚榜冠军，把 Michael Jackson《Dangerous》赶下台——**标志着一个时代的结束和另一个时代的开始**。1994 年 4 月 5 日 Kurt Cobain 自杀身亡，**Grunge 时代结束**。',
      },
    ],
    timeline: [
      { year: 'AD 1988', era: '起源', event: 'Sub Pop 厂牌推动 Soundgarden、Mudhoney' },
      { year: 'AD 1991', era: '爆发', event: 'Nirvana《Nevermind》——X 世代圣歌' },
      { year: 'AD 1991', era: '商业', event: 'Pearl Jam《Ten》——Grunge 进入主流' },
      { year: 'AD 1994.4.5', era: '陨落', event: 'Kurt Cobain 自杀 · Grunge 时代结束' },
    ],
    representativeItemIds: ['mu-nirvana'],
    source: '《Heavier Than Heaven》Charles Cross ·《Everybody Loves Our Town》Mark Yarm',
  },
  // ---- 摇滚：后摇 ----
  {
    id: 'rock-post-rock', parentId: 'rock',
    label: '后摇 (Post-Rock)', emoji: '🌫️', color: '#5a6a7a',
    period: '1990 ~ 当代',
    tagline: '无主唱 · 器乐 · 渐变情绪 · 待扩充',
    imageKeyword: 'post rock sigur ros mogwai instrumental atmospheric',
    bgmMood: 'mysterious',
    summary: '**后摇（Post-Rock）** 1990 年代由英国记者 Simon Reynolds 命名。它**完全抛弃传统摇滚的"人声-吉他-鼓"结构**——用人声仅为氛围器乐元素之一，**用渐变（build-up）、层次叠加、长时间铺垫**创造情绪。后摇没有主唱，没有歌词，没有副歌——**它把摇滚带回了"纯音乐"**。冰岛的 Sigur Rós（用冰岛语与 Hopelandic 自创语言）、苏格兰 Mogwai 是这一流派的代表。',
    facts: [
      { label: '时间', value: '**1990 ~ 当代**' },
      { label: '中心', value: '**冰岛 · 苏格兰 · 加拿大蒙特利尔 · 美国芝加哥**' },
      { label: '核心', value: '**器乐 · 渐变 · 氛围 · 长铺垫 · 无歌词**' },
      { label: '代表', value: '**Sigur Rós · Mogwai · Explosions in the Sky · Godspeed You! Black Emperor**' },
    ],
    sections: [
      {
        type: 'callout',
        heading: '"我们不需要歌词"',
        body: '后摇是少数**完全以"无人声"为主流的摇滚子流派**。一首歌可以长达 20 分钟，前 8 分钟几乎没有"旋律"，只是在层层叠加的音墙中"缓慢爬升"——直到 10 分钟突然爆发出失真高潮（crescendo）。这种"延迟满足"的体验让后摇成为**电影配乐、游戏配乐、独立游戏**最爱借鉴的风格之一。',
        variant: 'info',
      },
    ],
    timeline: [
      { year: 'AD 1994', era: '命名', event: 'Simon Reynolds 用"post-rock"一词描述 Bark Psychosis、Stereolab' },
      { year: 'AD 1997', era: '成型', event: 'Tortoise《Millions Now Living Will Never Die》——后摇经典' },
      { year: 'AD 1999', era: '突破', event: 'Sigur Rós《Ágætis byrjun》——冰岛后摇走向世界' },
      { year: 'AD 2001', era: '电影', event: 'Explosions in the Sky《Those Who Tell the Truth...》——成为《Friday Night Lights》电影原声' },
    ],
    representativeItemIds: ['mu-sigurros', 'mu-mogwai', 'mu-explosionsinthesky'],
    source: '《Post-Rock: The Definitive Guide》·《Sigur Rós: Route One》',
  },
  // ---- 摇滚：华语摇滚 ----
  {
    id: 'rock-chinese', parentId: 'rock',
    label: '华语摇滚', emoji: '🀄', color: '#a04848',
    period: '1986 ~ 当代',
    tagline: '崔健、Beyond、黑豹与中文摇滚',
    imageKeyword: 'chinese rock cui jian beyond heibao',
    bgmMood: 'tense',
    summary: '1986 年崔健在北京工人体育馆唱出《一无所有》，被公认为"**中国摇滚元年**"。此后 30 年间，崔健、Beyond、黑豹、汪峰、窦唯等人让中文摇滚从地下走向主流。Beyond 黄家驹 1993 年在日本意外逝世，年仅 31，留下《海阔天空》成为华语摇滚的不朽绝唱。',
    facts: [
      { label: '时间', value: '**1986 ~ 当代**' },
      { label: '元年', value: '**1986 年崔健《一无所有》**' },
      { label: '代表', value: '**崔健 · Beyond · 黑豹 · 汪峰**' },
      { label: '影响', value: '**几代华语青年文化**' },
    ],
    sections: [
      {
        type: 'paragraph',
        heading: '1986：中国摇滚元年',
        body: '1986 年 5 月 9 日，北京工人体育馆"让世界充满爱"百名歌星演唱会上，崔健穿着一件半截褂子、背着吉他上台，唱出了《一无所有》——**中国摇滚乐的第一声呐喊**。这首歌标志着 1980 年代中国年轻人对个体、爱情、自由的表达。',
      },
    ],
    timeline: [
      { year: 'AD 1986.5.9', era: '元年', event: '崔健《一无所有》——"中国摇滚元年"' },
      { year: 'AD 1988', era: '成名', event: 'Beyond《大地》——香港乐队主流化' },
      { year: 'AD 1993.6.30', era: '陨落', event: '黄家驹在日本意外逝世，年仅 31' },
      { year: 'AD 1994', era: '经典', event: '黑豹《无地自容》、窦唯《黑梦》' },
      { year: 'AD 2000s ~', era: '持续', event: '汪峰、二手玫瑰、痛仰等持续创作' },
    ],
    representativeItemIds: ['mu-cui', 'mu-beyond', 'mu-heibao', 'mu-wangfeng'],
    source: '《崔健：在一无所有中呐喊》李宏杰 ·《光辉岁月黄家驹与 Beyond 的传奇》',
  },
]

const DEFAULT_BGM = resolveAsset('/bgm/chinese-theme.mp3')

// ============================================================
// 数据：MUSIC 条目（L3 网格 + L4 详情）
// ============================================================

export const MUSIC: MusicItem[] = [
  // ====================================================================
  // 古典音乐 · Classical
  // ====================================================================
  // -------- 巴洛克时期 --------
  {
    id: 'mu-bach',
    name: '约翰·塞巴斯蒂安·巴赫',
    westernName: 'Johann Sebastian Bach',
    category: 'classical', subCategory: 'classical-baroque',
    era: 'AD 1685 ~ 1750', region: '德国·莱比锡',
    representative: '《平均律钢琴曲集》《马太受难曲》《勃兰登堡协奏曲》',
    summary: '巴洛克音乐集大成者——"音乐之父"，复调艺术的巅峰。',
    facts: [
      { label: '时期', value: '**巴洛克晚期**' },
      { label: '作品', value: '**1000+ 部 · 留存 1100+**' },
      { label: '头衔', value: '**"音乐之父"**' },
      { label: '代表', value: '**《平均律》《马太受难曲》《b 小调弥撒》**' },
    ],
    sections: [
      { type: 'paragraph', heading: '巴赫是谁？', body: '巴赫出生于德国爱森纳赫的一个音乐世家（前后 300 年出了 50 多位音乐家）。他一生未离开德语区，却用复调技术把音乐的可能性推到了难以企及的高度。贝多芬说："**尼采应该叫做巴赫**"——意思是巴赫是音乐的源头。' },
      { type: 'callout', heading: '《平均律钢琴曲集》—— 钢琴文献的"旧约圣经"', body: '巴赫 1722 年完成《平均律钢琴曲集》第一卷，1742 年完成第二卷，共 48 首前奏曲与赋格。肖邦说："**《平均律》是钢琴演奏的试金石**"。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1685', era: '巴洛克', event: '出生于德国爱森纳赫' },
      { year: 'AD 1722', era: '巴洛克', event: '《平均律钢琴曲集》第一卷' },
      { year: 'AD 1727', era: '巴洛克', event: '《马太受难曲》首演' },
      { year: 'AD 1750', era: '巴洛克', event: '逝世于莱比锡' },
      { year: 'AD 1829', era: '复兴', event: '门德尔松指挥《马太受难曲》重演，巴赫复兴' },
    ],
    related: [
      { id: 'mu-mozart', title: '莫扎特', reason: '直接受巴赫影响' },
      { id: 'mu-handel', title: '亨德尔', reason: '同时代巴洛克大师' },
    ],
    source: '《巴赫传》（沃尔夫）· 巴赫故居博物馆档案',
    imageKeyword: 'bach baroque composer portrait engraving',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['巴洛克','复调','平均律','音乐之父'],
    tracks: [
      {
        title: 'G 大调第 3 号勃兰登堡协奏曲 · 第一乐章',
        original: 'Brandenburg Concerto No. 3 in G major, BWV 1048 — I. Allegro',
        opus: 'BWV 1048',
        duration: '约 6 分钟',
        note: '巴赫 6 首勃兰登堡协奏曲中最受欢迎的一首——群组协奏曲（无主奏）的典范。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Bach_-_Brandenburg_Concerto_No._3_-_1._Allegro.ogg',
        bgmMood: 'triumphant',
      },
      {
        title: 'D 大调第 3 号管弦乐组曲 ·「G 弦上的咏叹调」',
        original: 'Orchestral Suite No. 3 in D major, BWV 1068 — Air ("Air on the G String")',
        opus: 'BWV 1068',
        duration: '约 5 分钟',
        note: '被改编为无数版本的小提琴名曲——"人类文明最熟悉的旋律之一"。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/1e/Air_%28Bach%29.ogg',
        bgmMood: 'calm',
      },
      {
        title: '《平均律钢琴曲集》第一卷 · C 大调前奏曲',
        original: 'The Well-Tempered Clavier, Book 1 — Prelude in C major, BWV 846',
        opus: 'BWV 846',
        duration: '约 2 分钟',
        note: '巴赫 48 首前奏曲与赋格中的开篇——"音乐旧约圣经"的第一句。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b6/Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier%2C_Book_1_-_01_Prelude_No._1_in_C_major%2C_BWV_846.ogg',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-handel',
    name: '乔治·弗里德里希·亨德尔',
    westernName: 'George Frideric Handel',
    category: 'classical', subCategory: 'classical-baroque',
    era: 'AD 1685 ~ 1759', region: '德国·哈雷 → 英国·伦敦',
    representative: '《弥赛亚》《水上音乐》《皇家烟火》',
    summary: '巴洛克时期最伟大的英语音乐家——《弥赛亚》中的《哈利路亚》大合唱家喻户晓。',
    facts: [
      { label: '时期', value: '**巴洛克晚期**' },
      { label: '作品', value: '**600+ 部 · 歌剧 40+ · 清唱剧 30+**' },
      { label: '代表', value: '**《弥赛亚》《水上音乐》**' },
      { label: '影响', value: '**英国国王乔治二世为之起立' },
    ],
    sections: [
      { type: 'paragraph', heading: '从德国到英国', body: '亨德尔与巴赫同年出生（1685），都生于德国——但亨德尔在意大利学习歌剧后定居英国，把意大利歌剧与英语合唱融合，创造出独特的英语清唱剧传统。' },
      { type: 'callout', heading: '《哈利路亚》—— 让国王起立', body: '1743 年《弥赛亚》在伦敦首演。当合唱团唱到《哈利路亚》时，**国王乔治二世感动起立**——全场观众跟着起立。从此英国演出《弥赛亚》时，"**哈利路亚**"段落全场必须站立，这一传统延续至今。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1685', era: '巴洛克', event: '与巴赫同年出生于德国' },
      { year: 'AD 1710', era: '巴洛克', event: '移居伦敦 · 创作意大利歌剧' },
      { year: 'AD 1741', era: '巴洛克', event: '24 天内写出《弥赛亚》' },
      { year: 'AD 1743', era: '巴洛克', event: '《弥赛亚》首演 · 国王起立' },
      { year: 'AD 1759', era: '巴洛克', event: '逝世于伦敦 · 国葬安葬于威斯敏斯特教堂' },
    ],
    related: [
      { id: 'mu-bach', title: '巴赫', reason: '同年出生的巴洛克双雄' },
      { id: 'mu-mozart', title: '莫扎特', reason: '继承清唱剧传统' },
    ],
    source: '《亨德尔传》（H.C. 罗宾斯·兰登）·《弥赛亚》乐谱版本研究',
    imageKeyword: 'handel baroque composer portrait wig',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['巴洛克','弥赛亚','清唱剧','亨德尔'],
    tracks: [
      {
        title: '《弥赛亚》第 44 曲「哈利路亚」大合唱',
        original: 'Messiah, HWV 56 — No. 44 "Hallelujah" Chorus',
        opus: 'HWV 56',
        duration: '约 4 分钟',
        note: '1743 年首演时英王乔治二世感动起立——"哈利路亚"自此成为西方合唱圣品。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/ce/Handel_-_messiah_-_44_hallelujah.ogg',
        bgmMood: 'triumphant',
      },
      {
        title: '《水上音乐组曲》第 1 号',
        original: 'Water Music Suite No. 1, HWV 348',
        opus: 'HWV 348',
        duration: '约 12 分钟',
        note: '1717 年为英王乔治一世巡游泰晤士河而作——户外庆典音乐典范。',
      },
      {
        title: '《皇家烟火音乐》',
        original: 'Music for the Royal Fireworks, HWV 351',
        opus: 'HWV 351',
        duration: '约 20 分钟',
        note: '1749 年为庆祝《艾克斯拉沙佩勒条约》而作——户外礼炮配乐。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1340754046.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },
  {
    id: 'mu-vivaldi',
    name: '安东尼奥·维瓦尔第',
    westernName: 'Antonio Vivaldi',
    category: 'classical', subCategory: 'classical-baroque',
    era: 'AD 1678 ~ 1741', region: '意大利·威尼斯',
    representative: '《四季》《和声与创意的尝试》',
    summary: '"**红发神父**"——巴洛克协奏曲之王，《四季》是全世界最常被演奏的古典音乐。',
    facts: [
      { label: '时期', value: '**巴洛克中期**' },
      { label: '身份', value: '**神父 · 小提琴家 · 作曲家**' },
      { label: '绰号', value: '**"红发神父" (Il Prete Rosso)**' },
      { label: '代表', value: '**《四季》（小提琴协奏曲集）**' },
      { label: '影响', value: '**巴赫受其启发改编协奏曲**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《四季》—— 自然主义的音乐', body: '1725 年《四季》（Le Quattro Stagioni）是 4 首小提琴协奏曲，分别代表春夏秋冬——每首前都附有一首十四行诗，描绘鸟鸣、雷电、蝉鸣、冰面。这是**音乐史上最早的"标题音乐"**之一，也是程序化音乐的源头。' },
    ],
    timeline: [
      { year: 'AD 1678', era: '巴洛克', event: '出生于威尼斯' },
      { year: 'AD 1703', era: '巴洛克', event: '受神职 · 担任孤儿院音乐教师' },
      { year: 'AD 1725', era: '巴洛克', event: '《四季》出版' },
      { year: 'AD 1741', era: '巴洛克', event: '逝世于维也纳' },
    ],
    related: [
      { id: 'mu-bach', title: '巴赫', reason: '巴赫改编其协奏曲' },
      { id: 'mu-handel', title: '亨德尔', reason: '同时代意大利巴洛克' },
    ],
    source: '《维瓦尔第传》（迈克尔·塔尔伯特）·《四季》乐谱',
    imageKeyword: 'vivaldi four seasons baroque violin',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['巴洛克','协奏曲','四季','威尼斯'],
    tracks: [
      {
        title: '《四季》「春」第 1 乐章',
        original: 'The Four Seasons — "Spring" (La primavera), Op. 8 No. 1, RV 269 — I. Allegro',
        opus: 'Op. 8 / RV 269',
        duration: '约 3 分钟',
        note: '小提琴协奏曲最经典的开篇——春天鸟鸣、溪水、雷雨尽在其中。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/18/The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Spring%2C_RV_269_-_I._Allegro.ogg',
        bgmMood: 'triumphant',
      },
      {
        title: '《四季》「冬」第 2 乐章',
        original: 'The Four Seasons — "Winter" (L\'inverno), Op. 8 No. 4, RV 297 — II. Largo',
        opus: 'Op. 8 / RV 297',
        duration: '约 2 分钟',
        note: '窗边烤火、雪中踱步的冬日意象——古典音乐里最温暖的"寒意"。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/9c/The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Winter%2C_RV_297_-_I._Allegro_non_molto.ogg',
        bgmMood: 'mysterious',
      },
    ],
  },

  // -------- 古典主义 --------
  {
    id: 'mu-mozart',
    name: '沃尔夫冈·阿玛多伊斯·莫扎特',
    westernName: 'Wolfgang Amadeus Mozart',
    category: 'classical', subCategory: 'classical-classicalism',
    era: 'AD 1756 ~ 1791', region: '奥地利·萨尔茨堡',
    representative: '《费加罗的婚礼》《唐璜》《安魂曲》',
    summary: '古典主义巅峰——"音乐神童"，35 年人生留下 600+ 部作品。',
    facts: [
      { label: '寿命', value: '**仅 35 年**' },
      { label: '作品', value: '**600+ 部（编号 626）**' },
      { label: '代表', value: '**《费加罗》《唐璜》《魔笛》《安魂曲》**' },
      { label: '影响', value: '**贝多芬、舒伯特、柴可夫斯基的偶像**' },
    ],
    sections: [
      { type: 'paragraph', heading: '神童与凡人', body: '莫扎特 4 岁学琴、5 岁作曲、6 岁巡演欧洲——是历史上最著名的"神童"。但他一生贫困、35 岁早逝。临终时仍在口授《安魂曲》（未完成）。' },
      { type: 'callout', heading: '《安魂曲》—— "未完成"的绝响', body: '1791 年，一位神秘的"灰衣使者"匿名委托莫扎特作《安魂曲》。莫扎特病重时坚持口授完成开头部分。临终前夜，他对朋友说："**这首曲子是写给我的**"。', variant: 'info' },
      { type: 'quote', text: '**上帝把音乐放在莫扎特心里，不是为了让他受苦，而是为了让我们听到。**', cite: '卡尔·巴赫评莫扎特' },
    ],
    timeline: [
      { year: 'AD 1756', era: '古典', event: '出生于萨尔茨堡' },
      { year: 'AD 1763 ~ 1766', era: '古典', event: '神童巡演欧洲' },
      { year: 'AD 1786', era: '古典', event: '《费加罗的婚礼》首演' },
      { year: 'AD 1787', era: '古典', event: '《唐璜》布拉格首演' },
      { year: 'AD 1791', era: '古典', event: '逝世；《安魂曲》未完成' },
    ],
    related: [
      { id: 'mu-bach', title: '巴赫', reason: '直接继承巴赫复调' },
      { id: 'mu-haydn', title: '海顿', reason: '古典主义同代人' },
    ],
    source: '《莫扎特传》（梅纳德·所罗门）· 萨尔茨堡莫扎特出生地博物馆',
    imageKeyword: 'mozart portrait 18th century powdered wig',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['古典主义','神童','歌剧','安魂曲'],
    tracks: [
      {
        title: '《G 大调弦乐小夜曲》第一乐章',
        original: 'Eine kleine Nachtmusik, K. 525 — I. Allegro',
        opus: 'K. 525',
        duration: '约 6 分钟',
        note: '1787 年作曲的"小夜曲"——古典主义最脍炙人口的器乐作品。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/24/Mozart_-_Eine_kleine_Nachtmusik_-_1._Allegro.ogg',
        bgmMood: 'triumphant',
      },
      {
        title: '《g 小调第 40 号交响曲》第一乐章',
        original: 'Symphony No. 40 in G minor, K. 550 — I. Molto allegro',
        opus: 'K. 550',
        duration: '约 7 分钟',
        note: '莫扎特最后的三大交响曲之一——主题曲"dědědě dě"几乎人人能哼。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/99/Wolfgang_Amadeus_Mozart_-_Symphony_40_g-moll_-_1._Molto_allegro.ogg',
        bgmMood: 'tense',
      },
      {
        title: '《安魂曲》「落泪之日」(Lacrimosa)',
        original: 'Requiem in D minor, K. 626 — III. Sequentia: Lacrimosa',
        opus: 'K. 626',
        duration: '约 3 分钟',
        note: '莫扎特临终前口授的最后乐章——"泪水之日"开篇仅 8 小节便戛然而止。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Mozart%2C_Requiem_in_D_minor%2C_%27Lacrimosa%27_%E2%80%93_piano_arrangement.ogg',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-haydn',
    name: '弗朗茨·约瑟夫·海顿',
    westernName: 'Franz Joseph Haydn',
    category: 'classical', subCategory: 'classical-classicalism',
    era: 'AD 1732 ~ 1809', region: '奥地利· Rohrau',
    representative: '《伦敦交响曲》《惊愕交响曲》《四季》清唱剧',
    summary: '"**交响乐之父**"与"**弦乐四重奏之父**"——莫扎特、贝多芬的先驱者。',
    facts: [
      { label: '时期', value: '**古典主义**' },
      { label: '头衔', value: '**"交响乐之父" "弦乐四重奏之父"**' },
      { label: '作品', value: '**104 部交响曲 · 68 部弦乐四重奏**' },
      { label: '影响', value: '**莫扎特、贝多芬均尊其为师**' },
    ],
    sections: [
      { type: 'paragraph', heading: '"惊愕"交响曲的趣事', body: '《惊愕交响曲》（G 大调第 94）第二乐章，海顿在轻柔的旋律后突然加入一个巨大的乐队全奏——据说是有一次伦敦音乐会，**海顿想用这个手法惊醒打瞌睡的贵族听众**。从此"surprise"成了这部作品的代名词。' },
    ],
    timeline: [
      { year: 'AD 1732', era: '古典', event: '出生于奥地利 Rohrau' },
      { year: 'AD 1761', era: '古典', event: '担任 Esterházy 亲王宫廷乐长' },
      { year: 'AD 1791 ~ 1795', era: '古典', event: '两度赴伦敦 · 创作《伦敦交响曲》12 部' },
      { year: 'AD 1809', era: '古典', event: '逝世于维也纳 · 莫扎特《安魂曲》为其演奏' },
    ],
    related: [
      { id: 'mu-mozart', title: '莫扎特', reason: '古典主义双杰' },
      { id: 'mu-beethoven', title: '贝多芬', reason: '从海顿学作曲' },
    ],
    source: '《海顿传》（H.C. 罗宾斯·兰登）· 海顿研究协会档案',
    imageKeyword: 'haydn classical composer portrait',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['古典主义','交响曲','海顿','惊愕'],
    tracks: [
      {
        title: '《G 大调第 94 号「惊愕」交响曲》第二乐章',
        original: 'Symphony No. 94 in G major "Surprise" — II. Andante',
        opus: 'Hob. I:94',
        duration: '约 6 分钟',
        note: '恬静主题突然一个 forte 全乐队重击——海顿对打瞌睡听众的小小恶作剧。',
      },
      {
        title: '《D 大调第 104「伦敦」交响曲》',
        original: 'Symphony No. 104 in D major "London"',
        opus: 'Hob. I:104',
        duration: '约 28 分钟',
        note: '海顿 12 首伦敦交响曲的终篇——"告别"前最后一次辉煌。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=444480870.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-beethoven',
    name: '路德维希·凡·贝多芬',
    westernName: 'Ludwig van Beethoven',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1770 ~ 1827', region: '德国·波恩',
    representative: '《英雄交响曲》《命运》《第九交响曲》《合唱》',
    summary: '古典→浪漫的桥梁——"乐圣"。失聪之后仍写出最伟大作品。',
    facts: [
      { label: '听障', value: '**约 28 岁开始失聪**' },
      { label: '代表', value: '**9 部交响曲 · 32 首钢琴奏鸣曲**' },
      { label: '名号', value: '**"乐圣"**' },
      { label: '遗言', value: '**"我要扼住命运的咽喉"**' },
    ],
    sections: [
      { type: 'paragraph', heading: '失聪的作曲家', body: '贝多芬约 28 岁开始失聪，到 50 岁时几乎全聋。但他写出《英雄交响曲》（1804）、《命运》（1808）、《合唱》（1824）——这些是音乐史上最伟大的作品。他在海里林根遗嘱中写下："**我要扼住命运的咽喉**"。' },
      { type: 'callout', heading: '《第九交响曲》—— 人类大同之声', body: '1824 年 5 月 7 日，《第九交响曲》首演于维也纳。第四乐章以德国诗人席勒《欢乐颂》为词，合唱"**亿万人民，团结起来，大家永远相爱**"。这部作品被联合国教科文列入《世界记忆遗产名录》，是欧盟盟歌蓝本。', variant: 'info' },
      { type: 'quote', text: '**我要扼住命运的咽喉。它绝不能使我完全屈服。**', cite: '贝多芬《海里林根遗嘱》1802' },
    ],
    timeline: [
      { year: 'AD 1770', era: '古典', event: '出生于德国波恩' },
      { year: 'AD 1802', era: '古典', event: '海里林根遗嘱——正视失聪' },
      { year: 'AD 1808', era: '浪漫', event: '《第五"命运"交响曲》' },
      { year: 'AD 1824', era: '浪漫', event: '《第九"合唱"交响曲》首演' },
      { year: 'AD 1827', era: '浪漫', event: '逝世于维也纳' },
    ],
    related: [
      { id: 'muz-mozart', title: '莫扎特', reason: '贝多芬少年时拜访偶像' } as any,  // placeholder
      { id: 'mu-chopin', title: '肖邦', reason: '浪漫主义同代人' },
    ] as any,
    source: '《贝多芬传》（罗曼·罗兰）·《贝多芬书信集》',
    imageKeyword: 'beethoven portrait stormy',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['浪漫主义','命运','第九交响曲','乐圣'],
    tracks: [
      {
        title: '《升 c 小调第 14 号钢琴奏鸣曲「月光」》第一乐章',
        original: 'Piano Sonata No. 14 in C-sharp minor "Moonlight Sonata", Op. 27 No. 2 — I. Adagio sostenuto',
        opus: 'Op. 27 No. 2',
        duration: '约 6 分钟',
        note: '1801 年献给学生朱丽叶塔·圭齐奥蒂——夜曲般的连绵三连音被形容为"月光"。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/eb/Beethoven_Moonlight_1st_movement.ogg',
        bgmMood: 'mysterious',
      },
      {
        title: '《c 小调第 5 号「命运」交响曲》第一乐章',
        original: 'Symphony No. 5 in C minor, Op. 67 — I. Allegro con brio',
        opus: 'Op. 67',
        duration: '约 7 分钟',
        note: '"命运的敲门声"——短短 4 个音符 dě dě dě dě 开宗明义，史上最著名的开场。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5b/Ludwig_van_Beethoven_-_Symphonie_5_c-moll_-_1._Allegro_con_brio.ogg',
        bgmMood: 'tense',
      },
      {
        title: '《d 小调第 9 号「合唱」交响曲》第四乐章 · 欢乐颂',
        original: 'Symphony No. 9 in D minor "Choral", Op. 125 — IV. "Ode to Joy"',
        opus: 'Op. 125',
        duration: '约 25 分钟',
        note: '席勒《欢乐颂》谱曲——联合国教科文世界记忆遗产、欧盟盟歌蓝本。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/f/f7/Ode_to_Joy.ogg',
        bgmMood: 'triumphant',
      },
    ],
  },

  // -------- 浪漫主义 --------
  {
    id: 'mu-chopin',
    name: '弗雷德里克·肖邦',
    westernName: 'Frédéric François Chopin',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1810 ~ 1849', region: '波兰·华沙 → 法国·巴黎',
    representative: '《夜曲》《圆舞曲》《叙事曲》《波兰舞曲》',
    summary: '"**钢琴诗人**"——把钢琴变成诗人喉舌，39 年人生几乎只为钢琴写作。',
    facts: [
      { label: '专一', value: '**几乎全部作品为钢琴**' },
      { label: '代表', value: '**21 首夜曲 · 19 首圆舞曲 · 4 首叙事曲**' },
      { label: '名号', value: '**"钢琴诗人"**' },
      { label: '伴侣', value: '**与法国女作家乔治·桑同居 9 年**' },
    ],
    sections: [
      { type: 'paragraph', heading: '浪漫主义的钢琴化身', body: '肖邦 1810 年生于波兰华沙近郊，20 岁移居巴黎。在巴黎他与李斯特、柏辽兹、德拉克洛瓦、乔治·桑过从甚密，把沙龙钢琴音乐推向极致。舒曼称其音乐"**藏在花丛中的大炮**"。' },
      { type: 'callout', heading: '《夜曲》—— 钢琴上的抒情诗', body: '肖邦一生作 21 首夜曲。"夜曲"（Nocturne）原是宗教仪式中的晚祷歌，肖邦把它变成钢琴上最深情的倾诉：左手稳定的三连音伴奏，右手唱出如歌的旋律线。钢琴家鲁宾斯坦说："**肖邦的夜曲是钢琴独奏的最高境界**"。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1810', era: '浪漫', event: '出生于波兰 Zelazowa Wola' },
      { year: 'AD 1831', era: '浪漫', event: '移居巴黎' },
      { year: 'AD 1838 ~ 1847', era: '浪漫', event: '主要作品期' },
      { year: 'AD 1849', era: '浪漫', event: '逝世于巴黎，年仅 39' },
    ],
    related: [
      { id: 'mu-beethoven', title: '贝多芬', reason: '浪漫主义先驱' },
      { id: 'mu-debussy', title: '德彪西', reason: '继承钢琴抒情传统' },
    ],
    source: '《肖邦书信集》·《肖邦传》（吉·阿兰）',
    imageKeyword: 'chopin portrait piano romantic',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['浪漫主义','钢琴','夜曲','波兰'],
    tracks: [
      {
        title: '《降 E 大调华丽大圆舞曲》',
        original: 'Grande Valse brillante in E-flat major, Op. 18',
        opus: 'Op. 18',
        duration: '约 5 分钟',
        note: '肖邦 1831 年离别波兰时所作——"告别故乡"的华丽与忧伤。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/18/Chopin_-_Grande_valse_brillante_in_E_flat_major%2C_Op._18.ogg',
        bgmMood: 'calm',
      },
      {
        title: '《升 c 小调波兰舞曲「英雄」》',
        original: 'Polonaise No. 6 in C-sharp minor "Heroic", Op. 53',
        opus: 'Op. 53',
        duration: '约 7 分钟',
        note: '肖邦最雄浑的钢琴作品——左手"马蹄"节奏贯穿全曲，气势磅礴。',
      },
      {
        title: '《降 D 大调「雨滴」前奏曲》',
        original: 'Prelude in D-flat major "Raindrop", Op. 28 No. 15',
        opus: 'Op. 28 No. 15',
        duration: '约 6 分钟',
        note: '1838 年与乔治·桑在马略卡岛时所作——持续 As 的雨滴声贯穿全曲。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/d8/Chopin_Prelude_Op_28_N_15_Giorgi_Latsabidze_performs.ogg',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-tchaikovsky',
    name: '彼得·伊里奇·柴可夫斯基',
    westernName: 'Pyotr Ilyich Tchaikovsky',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1840 ~ 1893', region: '俄国',
    representative: '《天鹅湖》《胡桃夹子》《1812 序曲》《第六悲怆交响曲》',
    summary: '俄罗斯音乐大师——把交响乐变成俄罗斯灵魂的诗。',
    facts: [
      { label: '时期', value: '**浪漫主义晚期**' },
      { label: '代表', value: '**3 部芭蕾舞剧 · 6 部交响曲**' },
      { label: '命名', value: '**第六交响曲"悲怆"**' },
    ],
    sections: [
      { type: 'paragraph', heading: '俄罗斯的灵魂', body: '柴可夫斯基毕业于圣彼得堡音乐学院。1866 年结识富孀梅克夫人，她以 14 年匿名资助让他摆脱经济压力专心创作。柴可夫斯基在旋律与和声上极具天赋。' },
      { type: 'callout', heading: '《天鹅湖》—— 芭蕾舞剧的"圣经"', body: '1877 年首演的《天鹅湖》首演失败，1895 年彼季帕与伊万诺夫重新编舞后大获成功。**"天鹅主题"**（双簧管独奏的 4/4 拍旋律）是有史以来最著名的旋律之一。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1840', era: '浪漫', event: '出生于俄国维亚特卡' },
      { year: 'AD 1866', era: '浪漫', event: '结识梅克夫人' },
      { year: 'AD 1877', era: '浪漫', event: '《天鹅湖》首演（失败）' },
      { year: 'AD 1892', era: '浪漫', event: '《胡桃夹子》首演，大获成功' },
      { year: 'AD 1893', era: '浪漫', event: '《第六"悲怆"交响曲》首演后逝世' },
    ],
    related: [
      { id: 'mu-beethoven', title: '贝多芬', reason: '交响曲传统的继承者' },
      { id: 'mu-chopin', title: '肖邦', reason: '浪漫主义同代人' },
    ],
    source: '《柴可夫斯基传》（亚历山大·普伦）· 梅克夫人书信集',
    imageKeyword: 'tchaikovsky swan lake ballet',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['浪漫主义','俄国','芭蕾','天鹅湖'],
    tracks: [
      {
        title: '《天鹅湖》"场景"+ 第四幕「天鹅主题」',
        original: 'Swan Lake, Op. 20 — Scene & "Swan Theme"',
        opus: 'Op. 20',
        duration: '约 3 分钟',
        note: '1875-76 年作曲——双簧管主题"天鹅奥黛特"是芭蕾史上最著名的旋律之一。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/03/Peter_Ilyich_Tchaikovsky-Swan_Lake-_Extract_from_Act_3.ogg',
        bgmMood: 'mysterious',
      },
      {
        title: '《胡桃夹子》"花之圆舞曲"',
        original: 'The Nutcracker, Op. 71 — "Waltz of the Flowers"',
        opus: 'Op. 71',
        duration: '约 7 分钟',
        note: '1892 年圣诞节首演——每年圣诞节各剧院必备演出的芭蕾音乐。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/2d/Pyotr_Ilyich_Tchaikovsky_Valzer_dei_fiori.ogg',
        bgmMood: 'triumphant',
      },
      {
        title: '《1812 序曲》',
        original: '1812 Overture, Op. 49',
        opus: 'Op. 49',
        duration: '约 16 分钟',
        note: '1880 年纪念俄国击败拿破仑——终曲包含 11 次炮声和完整钟声齐鸣。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/04/Pyotr_Ilyich_Tchaikovsky_-_1812_overture.ogg',
        bgmMood: 'triumphant',
      },
    ],
  },
  {
    id: 'mu-liszt',
    name: '弗朗茨·李斯特',
    westernName: 'Franz Liszt',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1811 ~ 1886', region: '匈牙利· Raiding',
    representative: '《匈牙利狂想曲》《超级练习曲》《B 小调奏鸣曲》',
    summary: '"**钢琴之王**"——开创钢琴独奏会的演奏形式，让钢琴技巧达到前所未有的高度。',
    facts: [
      { label: '时期', value: '**浪漫主义**' },
      { label: '头衔', value: '**"钢琴之王"**' },
      { label: '创新', value: '**开创钢琴独奏会 · 首创背谱演奏**' },
      { label: '代表', value: '**19 首匈牙利狂想曲**' },
    ],
    sections: [
      { type: 'paragraph', heading: '钢琴演奏的革命者', body: '李斯特把钢琴独奏从沙龙带入音乐厅——他首创**背谱演奏**、**侧身演奏**、**面对观众的独奏会**形式。他的炫技影响了后世所有钢琴家。他还与肖邦、柏辽兹、瓦格纳同是浪漫主义的核心人物。' },
    ],
    timeline: [
      { year: 'AD 1811', era: '浪漫', event: '出生于匈牙利 Raiding' },
      { year: 'AD 1839 ~ 1847', era: '浪漫', event: '欧洲巡演 · "钢琴之王"名声确立' },
      { year: 'AD 1865', era: '浪漫', event: '接受低阶神职 · 转向宗教音乐' },
      { year: 'AD 1886', era: '浪漫', event: '逝世于德国拜罗伊特（瓦格纳同年逝世）' },
    ],
    related: [
      { id: 'mu-chopin', title: '肖邦', reason: '同代浪漫主义钢琴家' },
      { id: 'mu-wagner', title: '瓦格纳' } as any,
    ] as any,
    source: '《李斯特传》（艾伦·沃克）· 李斯特音乐学院档案',
    imageKeyword: 'liszt piano romantic portrait',
    bgmUrl: DEFAULT_BGM, bgmMood: 'epic',
    tags: ['浪漫主义','钢琴之王','匈牙利','狂想曲'],
    tracks: [
      {
        title: '《匈牙利狂想曲第 2 号》',
        original: 'Hungarian Rhapsody No. 2 in C-sharp minor',
        duration: '约 10 分钟',
        note: '李斯特最著名的钢琴独奏——" lassan 慢板 → friss 快板"的两段结构。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/20/Franz_Liszt_-_Second_Hungarian_Rhapsody.ogg',
        bgmMood: 'epic',
      },
      {
        title: '《爱之梦》第 3 首',
        original: 'Liebestraum No. 3 in A-flat major, S. 541',
        opus: 'S. 541',
        duration: '约 5 分钟',
        note: '改编自歌曲《崇高的爱》——李斯特三首《爱之梦》中最脍炙人口的一首。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/02/Franz_Liszt_-_Liebestraum%2C_Ab_Major.ogg',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-brahms',
    name: '约翰内斯·勃拉姆斯',
    westernName: 'Johannes Brahms',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1833 ~ 1897', region: '德国·汉堡',
    representative: '《德意志安魂曲》《匈牙利舞曲》《第四交响曲》',
    summary: '浪漫主义中的"古典主义者"——坚守古典形式，作品深沉、内敛、厚重。',
    facts: [
      { label: '时期', value: '**浪漫主义晚期**' },
      { label: '头衔', value: '**"古典主义的最后守护者"**' },
      { label: '代表', value: '**4 部交响曲 ·《德意志安魂曲》**' },
      { label: '"贝多芬继承者"', value: '**从舒曼处继承衣钵**' },
    ],
    sections: [
      { type: 'paragraph', heading: '为什么是"贝多芬的继承者"？', body: '勃拉姆斯被认为是贝多芬之后最伟大的交响曲作曲家。他花了 21 年（1855-1876）才写出《第一交响曲》，被戏称为"贝多芬第十"。他的音乐追求**古典的对称与厚重**，与同时代的瓦格纳（华丽、革命）形成鲜明对比。' },
    ],
    timeline: [
      { year: 'AD 1833', era: '浪漫', event: '出生于德国汉堡' },
      { year: 'AD 1853', era: '浪漫', event: '结识舒曼夫妇 · 受其大力推荐' },
      { year: 'AD 1876', era: '浪漫', event: '《第一交响曲》首演 · 21 年磨一剑' },
      { year: 'AD 1897', era: '浪漫', event: '逝世于维也纳' },
    ],
    related: [
      { id: 'mu-beethoven', title: '贝多芬', reason: '"贝多芬的继承者"' },
      { id: 'mu-schubert', title: '舒伯特', reason: '同为维也纳古典延续者' },
    ],
    source: '《勃拉姆斯传》（迈克尔·穆西卡特）· 勃拉姆斯研究所档案',
    imageKeyword: 'brahms portrait romantic composer',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['浪漫主义','交响曲','德国','勃拉姆斯'],
    tracks: [
      {
        title: '《匈牙利舞曲第 5 号》',
        original: 'Hungarian Dance No. 5 in F-sharp minor',
        duration: '约 2 分钟',
        note: '勃拉姆斯 21 首匈牙利舞曲中最著名的一首——节奏明快的匈牙利查尔达什。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/ea/Hungarian_Dances_-_No._5_in_F_Sharp_Minor_%28Collections_in_piano%29_JMC%2CHan.ogg',
        bgmMood: 'triumphant',
      },
      {
        title: '《摇篮曲》(Wiegenlied)',
        original: 'Wiegenlied, Op. 49 No. 4',
        opus: 'Op. 49 No. 4',
        duration: '约 2 分钟',
        note: '1868 年所作——全世界最常被演唱的摇篮曲，"睡吧睡吧我亲爱的宝贝"。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/cf/Lullaby_wound_up_clock_guten_abend_gute_nacht.ogg',
        bgmMood: 'calm',
      },
      {
        title: '《c 小调第 1 号交响曲》第四乐章',
        original: 'Symphony No. 1 in C minor, Op. 68 — IV. Adagio — Più andante — Allegro',
        opus: 'Op. 68',
        duration: '约 17 分钟',
        note: '勃拉姆斯 21 年磨一剑——终章主题据说化用了"贝多芬"动机。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/98/Brahms%2C_Symphony_No._1_in_C_Minor%2C_Op._68_-_IV._Adagio_-_Pi%C3%B9_andante_-_Allegro_non_troppo%2C_ma_con_brio.ogg',
        bgmMood: 'triumphant',
      },
    ],
  },
  {
    id: 'mu-schubert',
    name: '弗朗茨·舒伯特',
    westernName: 'Franz Schubert',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1797 ~ 1828', region: '奥地利·维也纳',
    representative: '《魔王》《冬之旅》《未完成交响曲》《鳟鱼五重奏》',
    summary: '"**艺术歌曲之王**"——31 年人生写出 600+ 首艺术歌曲，是浪漫主义抒情性的化身。',
    facts: [
      { label: '时期', value: '**早期浪漫主义**' },
      { label: '寿命', value: '**仅 31 年**' },
      { label: '头衔', value: '**"艺术歌曲之王"**' },
      { label: '产量', value: '**600+ 首艺术歌曲（Lied）**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《魔王》—— 一夜成名的天才之作', body: '1815 年，18 岁的舒伯特读了一首歌德的诗《魔王》，在朋友家中**用一个晚上谱成了一首艺术歌曲**。这首 4 分钟的歌曲讲述父亲抱着生病的儿子骑马穿越森林、魔王诱惑孩子灵魂的故事——它成为艺术歌曲的代名词。' },
      { type: 'callout', heading: '《冬之旅》—— 声乐套曲的巅峰', body: '《冬之旅》（Winterreise）是 24 首艺术歌曲的声乐套曲，讲述一个失恋者冬天漫游的孤独旅程。它被称为"**声乐艺术所能达到的最高峰**"。舒曼说："**听了《冬之旅》之后，再听别的歌，都会觉得索然无味**"。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1797', era: '浪漫', event: '出生于维也纳' },
      { year: 'AD 1814 ~ 1815', era: '浪漫', event: '一年写出 144 首艺术歌曲' },
      { year: 'AD 1822', era: '浪漫', event: '《冬之旅》创作' },
      { year: 'AD 1828', era: '浪漫', event: '逝世于维也纳，年仅 31' },
    ],
    related: [
      { id: 'mu-brahms', title: '勃拉姆斯', reason: '继承维也纳传统' },
      { id: 'mu-chopin', title: '肖邦', reason: '同代浪漫主义' },
    ],
    source: '《舒伯特传》（O. 比奇）· 维也纳舒伯特博物馆',
    imageKeyword: 'schubert portrait romantic composer',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['浪漫主义','艺术歌曲','冬之旅','魔王'],
    tracks: [
      {
        title: '《魔王》',
        original: 'Erlkönig, D. 328',
        opus: 'D. 328',
        duration: '约 4 分钟',
        note: '1815 年舒伯特 17 岁所作——1 人分饰 4 角的叙事歌巅峰。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/13/Schubert_-_Schumann-Heink_-_Erlk%C3%B6nig.ogg',
        bgmMood: 'mysterious',
      },
      {
        title: '《菩提树》(冬之旅 第 5 首)',
        original: 'Der Lindenbaum (Winterreise, D. 911 No. 5)',
        opus: 'D. 911',
        duration: '约 5 分钟',
        note: '冬之旅 24 首中最脍炙人口的一首——门前那棵菩提树。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/75/F._Schubert._Der_Lindenbaum_%28Ukrainian%29.ogg',
        bgmMood: 'calm',
      },
      {
        title: '《鳟鱼五重奏》第四乐章',
        original: 'Piano Quintet in A major "Trout" — IV. Theme & Variations',
        opus: 'D. 667',
        duration: '约 8 分钟',
        note: '1819 年舒伯特以自己的歌曲《鳟鱼》为主题写下变奏曲——主题简单到"近乎童稚"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1345369.mp3',
        bgmMood: 'calm',
      },
    ],
  },

  // -------- 印象派 / 民族乐派 --------
  {
    id: 'mu-debussy',
    name: '克劳德·德彪西',
    westernName: 'Achille-Claude Debussy',
    category: 'classical', subCategory: 'classical-impressionist',
    era: 'AD 1862 ~ 1918', region: '法国',
    representative: '《月光》《大海》《牧神午后》《意象集》',
    summary: '印象派音乐开山——用声音描绘光线、色彩与意境。',
    facts: [
      { label: '时期', value: '**印象主义音乐开山**' },
      { label: '代表', value: '**《月光》《大海》《牧神午后》**' },
      { label: '突破', value: '**打破传统调性，引入全音阶、五声音阶**' },
    ],
    sections: [
      { type: 'paragraph', heading: '什么是印象派音乐？', body: '印象派原本是绘画流派（莫奈、雷诺阿），德彪西 1894 年以《牧神午后》开创了音乐上的印象派——不再追求宏大叙事，而是描绘**瞬间的感觉、光影、氛围**。' },
      { type: 'callout', heading: '《月光》—— 钢琴上的银色月光', body: '《月光》是《贝加摩组曲》（1905 年）的第三乐章。左手三连音贯穿全曲，右手如歌如诉——这是钢琴文献中"音色"塑造的最高典范之一。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1862', era: '印象', event: '出生于巴黎近郊' },
      { year: 'AD 1894', era: '印象', event: '《牧神午后前奏曲》——印象派开山之作' },
      { year: 'AD 1905', era: '印象', event: '《贝加摩组曲》（含《月光》）' },
      { year: 'AD 1918', era: '印象', event: '逝世于巴黎（一战期间）' },
    ],
    related: [
      { id: 'mu-chopin', title: '肖邦', reason: '钢琴抒情传统的继承' },
      { id: 'mu-ravel', title: '拉威尔', reason: '印象派同代人' },
    ],
    source: '《德彪西》（爱德华·洛克斯特罗）·《印象主义音乐》（保罗·格里菲斯）',
    imageKeyword: 'debussy impressionist moonlight piano',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['印象派','月光','德彪西','法国'],
    tracks: [
      {
        title: '《贝加摩组曲》第三乐章「月光」(Clair de Lune)',
        original: 'Suite bergamasque — III. "Clair de Lune"',
        duration: '约 5 分钟',
        note: '1905 年组曲中最著名的一章——"比月光更月光"的钢琴音色塑造。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg',
        bgmMood: 'calm',
      },
      {
        title: '《牧神午后前奏曲》',
        original: 'Prélude à l\'après-midi d\'un faune',
        duration: '约 10 分钟',
        note: '1894 年印象派开山之作——长笛独奏开场"吹出一个慵懒的午后"。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/43/Columbia-dwx1550ix-c-wlx1289.ogg',
        bgmMood: 'mysterious',
      },
      {
        title: '《大海》第一乐章「海上——从黎明到中午」',
        original: 'La Mer — I. "De l\'aube à midi sur la mer"',
        duration: '约 9 分钟',
        note: '1905 年"三幅交响素描"——三乐章描绘大海从晨光到正午的变化。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=553266024.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-ravel',
    name: '莫里斯·拉威尔',
    westernName: 'Maurice Ravel',
    category: 'classical', subCategory: 'classical-impressionist',
    era: 'AD 1875 ~ 1937', region: '法国· Basque',
    representative: '《波莱罗》《鹅妈妈组曲》《西班牙时光》',
    summary: '印象派最后一位大师——把色彩、节奏、异国情调融为一体。',
    facts: [
      { label: '时期', value: '**印象主义晚期**' },
      { label: '代表', value: '**《波莱罗》《西班牙时光》《鹅妈妈》**' },
      { label: '风格', value: '**精密 · 异国情调 · 节奏鲜明**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《波莱罗》—— 一首旋律重复 17 分钟的奇作', body: '1928 年拉威尔应舞蹈家 Ida Rubinstein 之邀创作《波莱罗》。**全曲只有一个旋律、一个节奏、一个调性**——同样的 17 小节旋律和 3/4 拍节奏在中音域上重复 17 分钟，音量从 pp 逐渐增至 fff。这种**极简的极致**让它成为人类音乐史最独特的作品之一。' },
    ],
    timeline: [
      { year: 'AD 1875', era: '印象', event: '出生于法国 Basque 地区' },
      { year: 'AD 1905', era: '印象', event: '《镜子》钢琴组曲' },
      { year: 'AD 1922', era: '印象', event: '完成《鹅妈妈组曲》' },
      { year: 'AD 1928', era: '印象', event: '《波莱罗》——同名芭蕾舞剧首演' },
      { year: 'AD 1937', era: '印象', event: '逝世于巴黎' },
    ],
    related: [
      { id: 'mu-debussy', title: '德彪西', reason: '印象派双杰' },
    ],
    source: '《拉威尔传》（罗杰·尼科尔斯）·《波莱罗》乐谱版本研究',
    imageKeyword: 'ravel bolero impressionist',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['印象派','波莱罗','法国','拉威尔'],
    tracks: [
      {
        title: '《波莱罗》',
        original: 'Boléro, M. 81 (1929 recording)',
        duration: '约 17 分钟',
        note: '1928 年同名芭蕾舞剧——同一旋律重复 17 分钟的"极简主义"极致。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/c3/Bolero-Maurice_Ravel-1930.ogg',
        bgmMood: 'epic',
      },
      {
        title: '《鹅妈妈组曲》',
        original: 'Ma mère l\'Oye (Mother Goose Suite), M. 60',
        duration: '约 17 分钟',
        note: '1910 年钢琴四手联弹组曲——5 首童话：睡美人、小拇指、瓷偶女王、美女与野兽、魔法花园。',
      },
      {
        title: '《西班牙时光》',
        original: 'Rapsodie espagnole, M. 54',
        duration: '约 16 分钟',
        note: '1908 年西班牙主题——融合马拉加舞曲、哈巴涅拉、塞维利亚舞曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=563677672.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },

  // -------- 20 世纪现代派 --------
  {
    id: 'mu-stravinsky',
    name: '伊戈尔·斯特拉文斯基',
    westernName: 'Igor Stravinsky',
    category: 'classical', subCategory: 'classical-modern',
    era: 'AD 1882 ~ 1971', region: '俄罗斯·圣彼得堡',
    representative: '《春之祭》《火鸟》《彼得鲁什卡》《浪子历程》',
    summary: '现代音乐的"**三巨头**"之一——《春之祭》首演引发音乐史上最著名的骚乱。',
    facts: [
      { label: '时期', value: '**20 世纪现代派**' },
      { label: '代表', value: '**《春之祭》《火鸟》《彼得鲁什卡》**' },
      { label: '影响', value: '**现代音乐的奠基者之一**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《春之祭》首演骚乱', body: '1913 年 5 月 29 日，巴黎香榭丽舍剧院首演《春之祭》。这部描绘俄罗斯远古异教仪式的芭蕾舞剧，使用**不规则节奏**、**异国情调旋律**、**原始主义**美学。首演当晚**古典派与先锋派观众当场争吵**，警笛声、跺脚声、尖叫声与音乐混在一起——这成为 20 世纪音乐史最戏剧性的一幕。' },
    ],
    timeline: [
      { year: 'AD 1882', era: '现代', event: '出生于俄国圣彼得堡' },
      { year: 'AD 1910', era: '现代', event: '《火鸟》——为俄罗斯舞团创作' },
      { year: 'AD 1913.5.29', era: '现代', event: '《春之祭》首演骚乱' },
      { year: 'AD 1951', era: '现代', event: '加入美国籍 · 转向序列音乐' },
      { year: 'AD 1971', era: '现代', event: '逝世于纽约 · 国葬安葬于威尼斯' },
    ],
    related: [
      { id: 'mu-debussy', title: '德彪西', reason: '同时代巴黎' },
      { id: 'mu-schoenberg', title: '勋伯格', reason: '现代派双雄' },
    ],
    source: '《斯特拉文斯基传》（罗伯特·克拉夫特）·《春之祭》研究',
    imageKeyword: 'stravinsky modern classical composer',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['现代派','春之祭','俄罗斯','斯特拉文斯基'],
    tracks: [
      {
        title: '《春之祭》"大地崇拜"',
        original: 'The Rite of Spring (Le Sacre du printemps) — "Augurs of Spring"',
        duration: '约 35 分钟（全曲）',
        note: '1913 年首演引发骚乱的芭蕾舞剧——不规则节奏与异教主题开创现代派。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/c4/Sacre_du_Printemps.ogg',
        bgmMood: 'tense',
      },
      {
        title: '《火鸟组曲》',
        original: 'Firebird Suite (1919 version)',
        duration: '约 20 分钟',
        note: '1910 年为俄罗斯舞团创作——斯特拉文斯基的"入门级"作品。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Infernal_Dance_from_The_Firebird_by_Stravinsky.ogg',
        bgmMood: 'epic',
      },
    ],
  },
  {
    id: 'mu-schoenberg',
    name: '阿诺尔德·勋伯格',
    westernName: 'Arnold Schoenberg',
    category: 'classical', subCategory: 'classical-modern',
    era: 'AD 1874 ~ 1951', region: '奥地利·维也纳 → 美国·洛杉矶',
    representative: '《升华之夜》《沃采克》《摩西与亚伦》',
    summary: '十二音序列音乐的发明者——彻底改变了 20 世纪音乐的语法。',
    facts: [
      { label: '时期', value: '**20 世纪现代派**' },
      { label: '创新', value: '**发明十二音序列音乐（1921）**' },
      { label: '代表', value: '**《升华之夜》《沃采克》**' },
      { label: '影响', value: '**整个 20 世纪严肃音乐的奠基人**' },
    ],
    sections: [
      { type: 'paragraph', heading: '什么是"十二音序列音乐"？', body: '勋伯格 1921 年发明的十二音序列音乐（Twelve-tone technique）是 20 世纪最激进的音乐创新。他让 12 个半音按固定顺序排列（如 E♭-B-A-G-C#-F-D-...），**完全抛弃传统调性**。这套系统后来影响了整整一代严肃音乐作曲家。' },
    ],
    timeline: [
      { year: 'AD 1874', era: '现代', event: '出生于维也纳' },
      { year: 'AD 1911', era: '现代', event: '《升华之夜》—— 弦乐六重奏' },
      { year: 'AD 1921', era: '现代', event: '发明十二音序列' },
      { year: 'AD 1933', era: '现代', event: '因纳粹迫害移居美国' },
      { year: 'AD 1951', era: '现代', event: '逝世于洛杉矶' },
    ],
    related: [
      { id: 'mu-stravinsky', title: '斯特拉文斯基', reason: '现代派双雄' },
      { id: 'mu-debussy', title: '德彪西', reason: '同时代维也纳' },
    ],
    source: '《勋伯格传》（哈维·李）·《十二音音乐》研究',
    imageKeyword: 'schoenberg twelve tone serial',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['现代派','十二音','序列音乐','勋伯格'],
    tracks: [
      {
        title: '《升华之夜》(弦乐六重奏)',
        original: 'Verklärte Nacht, Op. 4 (string sextet)',
        opus: 'Op. 4',
        duration: '约 30 分钟',
        note: '1899 年晚期浪漫主义杰作——单乐章 30 分钟叙事诗 (德默版诗改编)。',
      },
      {
        title: '《五首管弦乐曲》第三首"色彩的早晨"',
        original: 'Five Pieces for Orchestra, Op. 16 — III. "Farben" (Summer Morning by a Lake)',
        opus: 'Op. 16',
        duration: '约 5 分钟',
        note: '1909 年"色彩事件"——5 个音色层同时流动，无传统旋律与节奏。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=565733673.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-bartok',
    name: '贝拉·巴托克',
    westernName: 'Béla Bartók',
    category: 'classical', subCategory: 'classical-modern',
    era: 'AD 1881 ~ 1945', region: '匈牙利·纳吉森特米克洛什',
    representative: '《为弦乐、打击乐与钢片琴的音乐》《管弦乐协奏曲》《乐队协奏曲》',
    summary: '20 世纪民族乐派的代表——把匈牙利民歌与现代和声融合，创造出独特的"野蛮"音色。',
    facts: [
      { label: '时期', value: '**20 世纪现代派**' },
      { label: '特色', value: '**匈牙利民歌 + 现代和声 + 节奏革命**' },
      { label: '代表', value: '**《管弦乐协奏曲》《第三钢琴协奏曲》**' },
    ],
    sections: [
      { type: 'paragraph', heading: '民歌田野调查与现代音乐', body: '巴托克从 1905 年起深入匈牙利、罗马尼亚、土库曼乡村，**采集了上万首民歌录音**。他把这些田野调查与现代作曲技法融合，写出了既"野蛮"又"精密"的现代音乐。' },
    ],
    timeline: [
      { year: 'AD 1881', era: '现代', event: '出生于匈牙利' },
      { year: 'AD 1905 ~ 1918', era: '现代', event: '匈牙利民歌田野调查' },
      { year: 'AD 1936', era: '现代', event: '《为弦乐、打击乐与钢片琴的音乐》' },
      { year: 'AD 1940', era: '现代', event: '因纳粹迫害移居美国' },
      { year: 'AD 1945', era: '现代', event: '逝世于纽约' },
    ],
    related: [
      { id: 'mu-stravinsky', title: '斯特拉文斯基', reason: '同时代现代派' },
    ],
    source: '《巴托克传》（汉兹·史蒂文斯）· 巴托克档案馆',
    imageKeyword: 'bartok hungarian modern composer',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['现代派','匈牙利','民族','巴托克'],
    tracks: [
      {
        title: '《管弦乐协奏曲》第五乐章',
        original: 'Concerto for Orchestra — V. Finale (Pesante)',
        duration: '约 40 分钟（全曲）',
        note: '1943 年病中恢复后写下的"生命礼赞"——融合匈牙利民歌与现代配器。',
      },
      {
        title: '《为弦乐、打击乐与钢片琴的音乐》第一乐章',
        original: 'Music for Strings, Percussion and Celesta — I. Andante tranquillo',
        duration: '约 35 分钟（全曲）',
        note: '1936 年"夜声"——电影配乐（《忽必烈传奇》《异形》）的灵感来源。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1372766.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },

  // ====================================================================
  // 流行音乐 · Pop
  // ====================================================================
  // -------- 爵士与蓝调 --------
  {
    id: 'mu-jazz',
    name: '爵士乐',
    westernName: 'Jazz',
    category: 'pop', subCategory: 'pop-jazz',
    era: '20 世纪初 ~ 当代', region: '美国·新奥尔良',
    representative: '路易斯·阿姆斯特朗 / 迈尔斯·戴维斯 / 约翰·柯川',
    summary: '20 世纪最具影响力的流行音乐形态——即兴 + 切分 + 摇摆。',
    facts: [
      { label: '起源', value: '**19 世纪末 20 世纪初 · 美国新奥尔良**' },
      { label: '核心', value: '**即兴 · 切分 · 摇摆 (Swing)**' },
      { label: '代表', value: '**Louis Armstrong / Duke Ellington / Miles Davis**' },
    ],
    sections: [
      { type: 'paragraph', heading: '从贫民窟到全世界', body: '19 世纪末，美国南方黑人融合非洲节奏传统、布鲁斯哀歌、欧洲古典和声，诞生了爵士乐。1917 年 Original Dixieland Jazz Band 录下第一张爵士唱片。"**爵士时代**"（Jazz Age）成为那个时代的代名词。' },
      { type: 'callout', heading: '为什么爵士改变了音乐史？', body: '爵士第一次让**即兴演奏**成为流行音乐的核心——演奏者每次表演都不一样。爵士第一次让**节奏切分**成为主流——重拍放在反拍上，创造出"摇摆"感。这两点直接催生了摇滚、节奏布鲁斯、嘻哈。', variant: 'info' },
      { type: 'list', heading: '爵士主要流派', items: ['Dixieland（新奥尔良早期）', 'Swing（30s ~ 40s 摇摆乐）', 'Bebop（40s 比波普）', 'Cool Jazz（50s 冷爵士）', 'Hard Bop（60s 硬波普）'] },
    ],
    timeline: [
      { year: 'AD 1890s', era: '起源', event: '新奥尔良贫民窟诞生' },
      { year: 'AD 1917', era: '萌芽', event: '第一张爵士唱片发行' },
      { year: 'AD 1920s', era: '黄金', event: '"爵士时代"，蔓延全美' },
      { year: 'AD 1959', era: '成熟', event: '迈尔斯·戴维斯《Kind of Blue》——最畅销爵士专辑' },
    ],
    related: [
      { id: 'mu-blues', title: '蓝调', reason: '爵士的核心源头' },
    ],
    source: '《爵士乐史》（泰德·焦亚）',
    imageKeyword: 'jazz saxophone new orleans performance',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['爵士','即兴','蓝调','摇摆乐'],
    tracks: [
      {
        title: '《Take the "A" Train》',
        original: 'Billy Strayhorn / Duke Ellington 经典曲',
        note: '1941 年 Duke Ellington 乐队代表作——"通往哈莱姆的快线"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=27302423.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《So What》(Miles Davis)',
        original: 'Kind of Blue (1959) — Modal Jazz 里程碑',
        note: '1959 年最畅销爵士专辑——用"调式"代替"和弦"的开创。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21335863.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《My Favorite Things》(John Coltrane)',
        original: '1961 年翻唱自《音乐之声》',
        note: 'Coltrane 把一首儿童歌剧改编成 13 分钟的即兴萨克斯独白。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1486507.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-blues',
    name: '蓝调',
    westernName: 'Blues',
    category: 'pop', subCategory: 'pop-blues',
    era: '19 世纪末 ~ 当代', region: '美国·密西西比',
    representative: 'B.B. King · Muddy Waters · Robert Johnson',
    summary: '12 小节蓝调和声——摇滚与灵魂乐之母。',
    facts: [
      { label: '结构', value: '**12 小节 · I-IV-V 和声进行**' },
      { label: '音阶', value: '**"蓝调音" (blue notes)**' },
      { label: '源头', value: '**非洲奴隶的劳动号子 + 灵歌**' },
    ],
    sections: [
      { type: 'paragraph', heading: '"蓝调音"是什么意思？', body: '蓝调的灵魂是**蓝调音**——把自然大调的三度、五度、七度都降低约半音。听起来像是"在正经音的旁边哀叹"。' },
    ],
    timeline: [
      { year: 'AD 1860s', era: '起源', event: '美国南方黑人奴隶的劳动号子' },
      { year: 'AD 1912', era: '成型', event: 'W.C. Handy《St. Louis Blues》' },
      { year: 'AD 1948', era: '电化', event: 'Muddy Waters 在芝加哥开创电蓝调' },
    ],
    related: [
      { id: 'mu-jazz', title: '爵士', reason: '共享美国黑人音乐根源' },
    ],
    source: '《蓝调往事》（泰德·焦亚）',
    imageKeyword: 'blues guitar mississippi delta',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['蓝调','12小节','灵魂乐','黑人音乐'],
    tracks: [
      {
        title: '《Cross Road Blues》(1936)',
        original: 'Robert Johnson 1936 年同名单曲',
        note: '1936 年 Robert Johnson 录制——传说在十字路口把灵魂卖给魔鬼换来琴艺。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21555798.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Sweet Home Chicago》(1936)',
        original: 'Robert Johnson 1936 年',
        note: '"回芝加哥老家"——布鲁斯"芝加哥风格"的源头。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21555854.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Stormy Monday》(1947)',
        original: 'T-Bone Walker 1947 年',
        note: '"Tuesday 同样糟糕，甚至 Wednesday 更糟"——慢布鲁斯经典。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1373426885.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-billie',
    name: '比莉·哈乐黛',
    westernName: 'Billie Holiday',
    category: 'pop', subCategory: 'pop-jazz',
    era: 'AD 1915 ~ 1959', region: '美国·费城',
    representative: '《Strange Fruit》《God Bless the Child》《Summertime》',
    summary: '"**爵士第一夫人**"——爵士乐史上最伟大的女声，把爵士从舞曲变成诗。',
    facts: [
      { label: '时期', value: '**1930s ~ 1950s 爵士**' },
      { label: '昵称', value: '**"Lady Day"**' },
      { label: '代表', value: '**《Strange Fruit》《God Bless the Child》**' },
      { label: '影响', value: '**所有爵士女歌手的榜样**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《Strange Fruit》—— 抗议歌曲的起源', body: '1939 年哈乐黛首唱《Strange Fruit》——一首描写美国南方私刑绞死黑人的诗。**这是历史上最早的抗议歌曲之一**。它把爵士从"舞曲"变成"社会宣言"，影响了后世所有音乐与社会运动的结合。' },
    ],
    timeline: [
      { year: 'AD 1915', era: '爵士', event: '出生于费城' },
      { year: 'AD 1933', era: '爵士', event: '首次录音 · 开始职业生涯' },
      { year: 'AD 1939', era: '爵士', event: '首唱《Strange Fruit》' },
      { year: 'AD 1959', era: '爵士', event: '逝世于纽约，年仅 44' },
    ],
    related: [
      { id: 'mu-jazz', title: '爵士乐', reason: '爵士乐史代表' },
      { id: 'mu-bbking', title: 'B.B. King', reason: '同代蓝调' },
    ],
    source: '《Lady Day: The Many Faces of Billie Holiday》',
    imageKeyword: 'billie holiday lady day portrait',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['爵士','抗议歌曲','Lady Day','比莉·哈乐黛'],
    tracks: [
      {
        title: '《Strange Fruit》(1939)',
        original: 'Strange Fruit — Abel Meeropol 词',
        note: '1939 年首唱"美国南方树上挂着的奇怪果实"——爵士史上第一首抗议歌曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=473197112.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《God Bless the Child》',
        original: '1941 年 Billie Holiday 词曲',
        note: '哈乐黛与阿灵顿·赫尔维合作——"上帝保佑拥有的人"，爵士标准曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=2189220.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Summertime》(1936)',
        original: '盖希文《波基与贝丝》中的摇篮曲',
        note: '1936 年歌剧《波基与贝丝》——哈乐黛把它变成爵士标准曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=2189087.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-bbking',
    name: 'B.B. King',
    westernName: 'B.B. King',
    category: 'pop', subCategory: 'pop-blues',
    era: 'AD 1925 ~ 2015', region: '美国·密西西比 → 孟菲斯',
    representative: '《The Thrill Is Gone》《Every Day I Have the Blues》',
    summary: '"**蓝调之王**"——把蓝调从黑人地下文化带到主流舞台，影响所有现代电吉他手。',
    facts: [
      { label: '时期', value: '**1950s ~ 2015 蓝调**' },
      { label: '头衔', value: '**"King of the Blues"**' },
      { label: '代表', value: '**《The Thrill Is Gone》**' },
      { label: '荣誉', value: '**15 项格莱美 · 摇滚名人堂**' },
    ],
    sections: [
      { type: 'paragraph', heading: '"Lucille"—— B.B. King 的吉他', body: 'B.B. King 给自己的 Gibson ES-355 吉他命名为"**Lucille**"——这个名字源自 1949 年他在阿肯色州一家酒馆演出时，为救一个名叫 Lucille 的女人把吉他扔进了炉子。从此他每一把吉他都叫"Lucille"。**这把琴就是蓝调本身的象征**。' },
    ],
    timeline: [
      { year: 'AD 1925', era: '蓝调', event: '出生于密西西比 Berclair' },
      { year: 'AD 1949', era: '蓝调', event: '"Lucille"事件' },
      { year: 'AD 1964', era: '蓝调', event: '《The Thrill Is Gone》——蓝调经典' },
      { year: 'AD 1980', era: '蓝调', event: '入选摇滚名人堂' },
      { year: 'AD 2015', era: '蓝调', event: '逝世于拉斯维加斯' },
    ],
    related: [
      { id: 'mu-blues', title: '蓝调', reason: '蓝调之王' },
      { id: 'mu-billie', title: '比莉·哈乐黛', reason: '同代蓝调' },
    ],
    source: '《B.B. King: King of the Blues》',
    imageKeyword: 'bb king lucille blues guitar',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['蓝调','Lucille','蓝调之王','B.B. King'],
    tracks: [
      {
        title: '《The Thrill Is Gone》(1969)',
        original: 'B.B. King 改编 Roy Hawkins 原作',
        note: '1969 年获格莱美——弦乐版蓝调标准曲，电吉他独奏范本。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1409800154.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Every Day I Have the Blues》',
        original: '1949 年 Lowell Fulson 原版，B.B. King 1955 年版',
        note: 'B.B. King 现场版标志——"every day, every day..."。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=559791403.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Sweet Sixteen》',
        original: 'B.B. King 1963 年代表曲',
        note: '对身边 16 岁少女的"老男人独白"——节奏舒缓、情绪内敛。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=488767434.mp3',
        bgmMood: 'tense',
      },
    ],
  },

  // -------- 欧美流行 --------
  {
    id: 'mu-frank',
    name: '法兰克·辛纳屈',
    westernName: 'Frank Sinatra',
    category: 'pop', subCategory: 'pop-oldies',
    era: 'AD 1915 ~ 1998', region: '美国·新泽西',
    representative: '《My Way》《New York, New York》《Fly Me to the Moon》',
    summary: '"**老派**"流行标杆——Rat Pack 老大，9 次格莱美。',
    facts: [
      { label: '代表', value: '**《My Way》《New York, New York》**' },
      { label: '昵称', value: '**"Chairman of the Board"**' },
      { label: '荣誉', value: '**9 次格莱美 · 奥斯卡终身成就奖**' },
    ],
    sections: [
      { type: 'paragraph', heading: '一个时代的嗓音', body: '辛纳屈 1915 年生于意大利移民家庭，1935 年在广播节目中崭露头角。1950s 单飞后成为"老派流行"标杆。' },
      { type: 'callout', heading: '《My Way》—— 老派的告别', body: '1969 年 Paul Anka 重新填词的《My Way》是辛纳屈的告别曲。辛纳屈唱出"**And now the end is near, and so I face the final curtain**"——这首歌成了他 1998 年葬礼上的主题曲。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1915', era: '老派', event: '出生于新泽西 Hoboken' },
      { year: 'AD 1953', era: '老派', event: '电影《乱世忠魂》获奥斯卡' },
      { year: 'AD 1969', era: '老派', event: '《My Way》发行' },
      { year: 'AD 1998', era: '老派', event: '逝世于洛杉矶' },
    ],
    related: [
      { id: 'mu-jazz', title: '爵士', reason: '嗓音源自爵士传统' },
    ],
    source: '《My Way: An Autobiography》辛纳屈自传',
    imageKeyword: 'frank sinatra vintage microphone fedora',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['老派','情歌','Rat Pack','辛纳屈'],
    tracks: [
      {
        title: '《My Way》(1969)',
        original: '改编自法国歌曲《Comme d\'habitude》',
        note: '1969 年辛纳屈"谢幕曲"——"我用我自己的方式走完了这条路"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=2087949490.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《New York, New York》',
        original: '1979 年辛纳屈翻唱自同名电影主题曲',
        note: '成为纽约市非官方市歌——"我想在纽约醒来"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=31517846.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《Fly Me to the Moon》',
        original: '1964 年辛纳屈翻唱 Bart Howard 1954 年原曲',
        note: '阿波罗登月时代"飞向月球"——NASA 太空任务播放版本。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1349880.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-elvis',
    name: '猫王 · 埃尔维斯·普雷斯利',
    westernName: 'Elvis Presley',
    category: 'pop', subCategory: 'pop-oldies',
    era: 'AD 1935 ~ 1977', region: '美国·孟菲斯',
    representative: '《Hound Dog》《Jailhouse Rock》《Love Me Tender》',
    summary: '"**摇滚之王**"——把黑人节奏布鲁斯带给白人主流。',
    facts: [
      { label: '荣誉', value: '**3 次格莱美 · 唱片销量 5 亿 +**' },
      { label: '名号', value: '**"The King of Rock and Roll"**' },
      { label: '影响', value: '**把黑人音乐带入白人主流**' },
    ],
    sections: [
      { type: 'paragraph', heading: '一个南方白人男孩与黑人音乐', body: '猫王 1954 年录制第一张唱片《That\'s All Right》，把黑人节奏布鲁斯变成白人听得懂的版本。MTV 称"**他一个人打破了种族隔离**"。' },
      { type: 'callout', heading: '《Hound Dog》—— 第一首百万销量单曲', body: '1956 年《Hound Dog》卖出 1000 万张，是历史上第一首销量过百万的摇滚单曲。猫王标志性的扭胯动作当时引发巨大争议——电视台只拍他上半身。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1935', era: '摇滚', event: '出生于密西西比州图珀洛' },
      { year: 'AD 1954', era: '摇滚', event: '录制第一张单曲' },
      { year: 'AD 1956', era: '摇滚', event: '《Hound Dog》《Love Me Tender》' },
      { year: 'AD 1977', era: '摇滚', event: '逝世于孟菲斯格雷斯兰' },
    ],
    related: [
      { id: 'mu-blues', title: '蓝调', reason: '猫王音乐的直接源头' },
    ],
    source: '《Careless Love: The Unmaking of Elvis Presley》',
    imageKeyword: 'elvis presley 1950s pompadour',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['猫王','摇滚之王','节奏布鲁斯','孟菲斯'],
    tracks: [
      {
        title: '《Hound Dog》(1956)',
        original: '改编自 Big Mama Thornton 1952 年原版',
        note: '1956 年同名电影插曲——"你只是个猎犬而已"的粗粝摇滚。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=20866969.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Jailhouse Rock》(1957)',
        original: '1957 年电影《Jailhouse Rock》主题曲',
        note: '猫王 1957 年同名电影主题曲——"监狱摇滚"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=572893791.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Love Me Tender》(1956)',
        original: '改编自内战民歌《Aura Lee》',
        note: '猫王 1956 年翻唱——同名电影主题曲，"温柔地爱我"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=26401570.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },
  {
    id: 'mu-beatles',
    name: '披头士',
    westernName: 'The Beatles',
    category: 'pop', subCategory: 'pop-rock-mainstream',
    era: 'AD 1960 ~ 1970', region: '英国·利物浦',
    representative: '《Yesterday》《Hey Jude》《Let It Be》《Come Together》',
    summary: '流行音乐史上最伟大乐队——摇滚乐全球化的起点。',
    facts: [
      { label: '成员', value: '**John · Paul · George · Ringo**' },
      { label: '销量', value: '**全球 6 亿 + · 历史第一**' },
      { label: '荣誉', value: '**15 次格莱美 · 7 次 #1 单曲**' },
      { label: '解散', value: '**1970 年 · 仅活跃 8 年**' },
    ],
    sections: [
      { type: 'paragraph', heading: '从利物浦到全世界', body: '1960 年，John Lennon 在利物浦组建"披头士"。1964 年 2 月 7 日，他们出现在《艾德·苏利文秀》上，**7300 万美国观众观看**——英伦入侵正式开始。' },
      { type: 'callout', heading: '披头士如何改变了流行音乐？', body: '披头士证明了**专辑可以是艺术品**而不只是单曲集合。《Sgt. Pepper\'s Lonely Hearts Club Band》（1967）开创了"**概念专辑**"——一张专辑讲一个完整故事、有完整概念。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1960', era: '起源', event: '披头士在利物浦组建' },
      { year: 'AD 1964', era: '入侵', event: '《艾德·苏利文秀》——英伦入侵美国' },
      { year: 'AD 1967', era: '巅峰', event: '《Sgt. Pepper\'s》——概念专辑巅峰' },
      { year: 'AD 1970', era: '解散', event: '披头士解散' },
    ],
    related: [
      { id: 'mu-michael', title: '迈克尔·杰克逊', reason: '流行之王' },
    ],
    source: '《Tune In》马克·刘易森 · The Beatles Anthology',
    imageKeyword: 'beatles abbey road crossing',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['披头士','英伦入侵','概念专辑','利物浦'],
    tracks: [
      {
        title: '《Yesterday》(1965)',
        original: 'Paul McCartney 1965 年作曲',
        note: '史上被翻唱次数最多的歌曲——单声道吉他 + 弦乐四重奏。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4337372.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《Let It Be》(1970)',
        original: 'Paul McCartney 1970 年同名专辑',
        note: '披头士解散前最后专辑——"母亲玛丽为我指引"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4336098.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Come Together》(1969)',
        original: 'John Lennon 1969 年《Abbey Road》开场曲',
        note: '披头士最后录音专辑开场曲——"都聚在一起"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4336298.mp3',
        bgmMood: 'epic',
      },
    ],
  },
  {
    id: 'mu-michael',
    name: '迈克尔·杰克逊',
    westernName: 'Michael Jackson',
    category: 'pop', subCategory: 'pop-soul-rnb',
    era: 'AD 1958 ~ 2009', region: '美国·印第安纳',
    representative: '《Thriller》《Billie Jean》《Beat It》《Black or White》',
    summary: '"**流行之王**"——8 张格莱美、13 首 Billboard #1、"太空步"震撼世界。',
    facts: [
      { label: '荣誉', value: '**15 项格莱美 · 26 项全美音乐奖**' },
      { label: '销量', value: '**全球 4 亿 +**' },
      { label: '代表', value: '**《Thriller》（史上最畅销专辑）**' },
      { label: '舞蹈', value: '**"太空步" / Moonwalk**' },
    ],
    sections: [
      { type: 'paragraph', heading: '"流行之王"的诞生', body: 'MJ 6 岁加入家庭乐队 The Jackson 5，11 岁单飞。1982 年专辑《Thriller》是人类音乐史上最畅销的专辑——**全球 7000 万张以上**。' },
      { type: 'callout', heading: '《Thriller》—— 人类音乐史的巅峰', body: '《Thriller》1982 年发行，1983 年 MV 以 14 分钟长度、近乎电影的形态震惊世界。它融合了放克、灵魂乐、摇滚、流行、迪斯科——它不只是唱片，更是一个**文化事件**。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1958', era: '起源', event: '出生于印第安纳州加里市' },
      { year: 'AD 1982', era: '巅峰', event: '《Thriller》——史上最畅销专辑' },
      { year: 'AD 2009', era: '陨落', event: '逝世于洛杉矶，年仅 50' },
    ],
    related: [
      { id: 'mu-beatles', title: '披头士', reason: '流行音乐的双峰之一' },
    ],
    source: '《Moonwalk》MJ 自传',
    imageKeyword: 'michael jackson thriller jacket',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['流行之王','Thriller','太空步','R&B'],
    tracks: [
      {
        title: '《Thriller》(1982)',
        original: 'Rod Temperton 作曲，Michael Jackson 1982 年《Thriller》专辑',
        note: '史上最畅销专辑——同名歌曲 14 分钟版含 Vincent Price 念白。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21178260.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Billie Jean》(1982)',
        original: 'Michael Jackson 自作自唱，1982 年《Thriller》',
        note: '"妈妈，我不是那种人"——28 个低音弦乐打击音色定义 80s 流行。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21178262.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Beat It》(1982)',
        original: 'Michael Jackson 自作曲，Eddie Van Halen 电吉他客串',
        note: '1982 年格莱美最佳摇滚男歌手——"走出去，避免麻烦"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21177626.mp3',
        bgmMood: 'epic',
      },
    ],
  },

  // -------- 华语流行 --------
  {
    id: 'mu-deng',
    name: '邓丽君',
    westernName: 'Teresa Teng',
    category: 'pop', subCategory: 'pop-mandopop',
    era: 'AD 1953 ~ 1995', region: '中国·台湾',
    representative: '《月亮代表我的心》《小城故事》《甜蜜蜜》《我只在乎你》',
    summary: '华语流行音乐奠基人——"有华人的地方就有邓丽君"。',
    facts: [
      { label: '时期', value: '**1970s ~ 1990s 华语流行**' },
      { label: '金曲', value: '**《甜蜜蜜》《月亮代表我的心》《小城故事》**' },
      { label: '影响', value: '**整个华语流行音乐的奠基**' },
    ],
    sections: [
      { type: 'paragraph', heading: '甜美嗓音与文化破冰', body: '邓丽君 1953 年出生于台湾云林，14 岁出道。她的嗓音甜美、温柔、婉转，把传统民歌与日本演歌、欧美流行融合，开创了华语"甜歌"流派。' },
      { type: 'callout', heading: '《月亮代表我的心》—— 华语情歌的代名词', body: '1977 年发行的《月亮代表我的心》由陈芬兰首唱，1977 年由邓丽君重新演绎后成为华语情歌的代名词。几乎所有华人都能唱出"**你问我爱你有多深，我爱你有几分**"。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1953', era: '华语', event: '出生于台湾云林' },
      { year: 'AD 1977', era: '华语', event: '《月亮代表我的心》风靡华人圈' },
      { year: 'AD 1979', era: '华语', event: '赴日本发展 · 日语专辑连续 3 周#1' },
      { year: 'AD 1995', era: '华语', event: '逝世于泰国清迈，年仅 42' },
    ],
    related: [
      { id: 'mu-jay', title: '周杰伦', reason: '华语流行传承' },
    ],
    source: '《邓丽君之梦》庄奴',
    imageKeyword: 'teresa teng deng lijun vintage',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['华语','甜歌','小城故事','邓丽君'],
    tracks: [
      {
        title: '《月亮代表我的心》(1973)',
        original: '1973 年陈芬词·孙仪曲·邓丽君首唱',
        note: '邓丽君代表作——"月亮代表我的心，你代表我的心"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1847408145.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《小城故事》(1979)',
        original: '1979 年同名电影主题曲',
        note: '庄奴词·翁清溪曲——"小城故事多，充满喜和乐"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=487003860.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《甜蜜蜜》(1979)',
        original: '1979 年同名电影主题曲',
        note: '庄奴词·印度尼西亚民谣旋律——华语流行音乐的甜蜜标杆。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=204666.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-jay',
    name: '周杰伦',
    westernName: 'Jay Chou',
    category: 'pop', subCategory: 'pop-mandopop',
    era: 'AD 1979 ~ 当代', region: '中国·台湾',
    representative: '《青花瓷》《稻香》《双截棍》《七里香》《夜曲》',
    summary: '2000 年代华语流行天花板——"**中国风**"开创者，R&B + 古典融合。',
    facts: [
      { label: '代表', value: '**《青花瓷》《稻香》《七里香》**' },
      { label: '荣誉', value: '**15 座金曲奖（历史最多）**' },
      { label: '开创', value: '**"中国风"流派**' },
    ],
    sections: [
      { type: 'paragraph', heading: '"中国风"是什么？', body: '周杰伦与词人方文山合作，开创了"中国风"流派——以 R&B、嘻哈的现代节拍为基础，融入五声音阶、传统乐器、古典意象（如青花瓷、菊花台、东风破）。' },
      { type: 'callout', heading: '《青花瓷》—— 现代国风美学', body: '2007 年《青花瓷》由方文山作词、周杰伦作曲。"**素胚勾勒出青花，瓶底书汉隶隶**"——这首歌把元代青花瓷、雨过天青的釉色、仕女图的意境融入 R&B 节拍。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1979', era: '华语', event: '出生于台湾新北' },
      { year: 'AD 2000', era: '华语', event: '首张专辑《Jay》出道' },
      { year: 'AD 2003', era: '华语', event: '《东风破》——中国风开山之作' },
      { year: 'AD 2007', era: '华语', event: '《青花瓷》——中国风巅峰' },
    ],
    related: [
      { id: 'mu-deng', title: '邓丽君', reason: '华语流行传承' },
    ],
    source: '《周杰伦的床边故事》专辑文案',
    imageKeyword: 'jay chou 周杰伦 周董',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['中国风','周杰伦','R&B','青花瓷'],
    tracks: [
      {
        title: '《青花瓷》(2008)',
        original: '方文山词·周杰伦曲',
        note: '2007 年首唱——"瓶身描绘的牡丹一如你初妆"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=185811.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《稻香》(2008)',
        original: '方文山词·周杰伦曲',
        note: '2008 年《魔杰座》专辑——"对这个世界如果你有太多的抱怨，跌倒了就不敢继续往前走"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=185709.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《双截棍》(2001)',
        original: '方文山词·周杰伦曲',
        note: '2001 年《范特西》专辑——"快使用双截棍"开启中国风说唱。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=186137.mp3',
        bgmMood: 'epic',
      },
    ],
  },
  {
    id: 'mu-luoday',
    name: '罗大佑',
    westernName: 'Lo Ta-yu',
    category: 'pop', subCategory: 'pop-mandopop',
    era: 'AD 1954 ~ 当代', region: '中国·台湾',
    representative: '《之乎者也》《恋曲1990》《童年》《光阴的故事》',
    summary: '"**华语音乐教父**"——1982 年《之乎者也》开启华语音乐社会批判传统。',
    facts: [
      { label: '时期', value: '**1980s ~ 当代 华语流行**' },
      { label: '头衔', value: '**"华语音乐教父"**' },
      { label: '金曲', value: '**《之乎者也》《恋曲 1990》《童年》**' },
    ],
    sections: [
      { type: 'paragraph', heading: '1982 年《之乎者也》—— 华语音乐的转折', body: '1982 年罗大佑首张专辑《之乎者也》打破台湾校园民歌的温柔风格，**把摇滚乐、社会批判、黑色幽默融入华语音乐**。专辑同名歌曲"**之乎者也 · 一笔一划 · 古老的故事 · 没完没了的功课**"——它宣告华语音乐从"情歌时代"进入"思想时代"。' },
    ],
    timeline: [
      { year: 'AD 1954', era: '华语', event: '出生于台湾台北' },
      { year: 'AD 1970s', era: '华语', event: '担任电影配乐与乐手' },
      { year: 'AD 1982', era: '华语', event: '《之乎者也》——华语音乐转折点' },
      { year: 'AD 1990s', era: '华语', event: '移居香港、北京继续创作' },
    ],
    related: [
      { id: 'mu-jay', title: '周杰伦', reason: '华语流行传承' },
    ],
    source: '《华语流行音乐简史》（陆哗崝）',
    imageKeyword: 'lo ta-yu 罗大佑',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['华语','教父','社会批判','罗大佑'],
    tracks: [
      {
        title: '《之乎者也》(1982)',
        original: '罗大佑 1982 年首张专辑同名曲',
        note: '1982 年"华语教父"开山曲——"之乎者也，老的故事，没完没了的功课"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=109536.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《童年》(1981)',
        original: '罗大佑 1981 年《之乎者也》',
        note: '1981 年校园民歌经典——"池塘边的榕树上，知了在声声叫着夏天"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=109530.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《恋曲1990》(1991)',
        original: '罗大佑 1991 年同名专辑',
        note: '1991 年情歌代表作——"乌溜溜的黑眼珠和你的笑脸"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=109198.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-wangfe',
    name: '王菲',
    westernName: 'Faye Wong',
    category: 'pop', subCategory: 'pop-mandopop',
    era: 'AD 1969 ~ 当代', region: '中国·北京 → 香港',
    representative: '《红豆》《匆匆那年》《梦中人》《矜持》',
    summary: '"**华语天后**"——把另类音乐与主流流行融合，定义 1990s 华语流行审美。',
    facts: [
      { label: '时期', value: '**1990s ~ 2010s 华语流行**' },
      { label: '头衔', value: '**"华语天后"**' },
      { label: '金曲', value: '**《红豆》《梦中人》**' },
    ],
    sections: [
      { type: 'paragraph', heading: '另类与流行的完美结合', body: '王菲 1989 年出道于北京，1990s 移居香港。她把**英伦另类（Cocteau Twins、Björk）、梦幻流行、神游电音**融入粤语与国语流行。《浮躁》专辑（1996）几乎是华语独立音乐的开山之作。' },
    ],
    timeline: [
      { year: 'AD 1969', era: '华语', event: '出生于北京' },
      { year: 'AD 1989', era: '华语', event: '北京出道' },
      { year: 'AD 1994', era: '华语', event: '移居香港 · 《迷》专辑' },
      { year: 'AD 1996', era: '华语', event: '《浮躁》——另类音乐巅峰' },
      { year: 'AD 1998', era: '华语', event: '《红豆》——华语天后确立' },
    ],
    related: [
      { id: 'mu-jay', title: '周杰伦', reason: '华语流行同代人' },
    ],
    source: '《王菲：永远的王菲》',
    imageKeyword: 'faye wong 王菲 portrait',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['华语','另类','天后','王菲'],
    tracks: [
      {
        title: '《红豆》(1998)',
        original: '林夕词 · 柳重言曲 · 王菲 1998 年《唱游》',
        note: '1998 年情歌——"等到风景都看透，也许你会陪我看细水长流"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=299936.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《梦中人》(1994)',
        original: '王菲 1994 年翻唱 Cocteau Twins《Sea, Swallow Me》',
        note: '1994 年粤语翻唱英伦另类——"梦中人，一分钟抱紧，接十分钟的吻"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=68350.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《浮躁》(1996)',
        original: '王菲 1996 年同名专辑',
        note: '1996 年同名专辑——华语独立音乐的开山之作。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=300148.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },

  // -------- 民谣 / 当代 --------
  {
    id: 'mu-bobdylan',
    name: '鲍勃·迪伦',
    westernName: 'Bob Dylan',
    category: 'pop', subCategory: 'pop-folk',
    era: 'AD 1941 ~ 当代', region: '美国·明尼苏达',
    representative: '《Blowin\' in the Wind》《Like a Rolling Stone》《Knockin\' on Heaven\'s Door》',
    summary: '"**民谣摇滚之父**"——2016 年诺贝尔文学奖获得者，音乐史上唯一获此殊荣的人。',
    facts: [
      { label: '时期', value: '**1960s ~ 当代 民谣 / 摇滚**' },
      { label: '荣誉', value: '**2016 年诺贝尔文学奖**' },
      { label: '金曲', value: '**《Blowin\' in the Wind》《Like a Rolling Stone》**' },
    ],
    sections: [
      { type: 'callout', heading: '诺贝尔文学奖——第一位音乐人', body: '2016 年瑞典学院授予迪伦诺贝尔文学奖——**理由是"他在伟大的美国歌曲传统中创造了新的诗歌表达"**。他是第一位获此殊荣的音乐人。颁奖词说他："**在 55 年的音乐生涯中，不断重塑自己**"。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1941', era: '民谣', event: '出生于美国明尼苏达 Duluth' },
      { year: 'AD 1962', era: '民谣', event: '《Blowin\' in the Wind》——民谣经典' },
      { year: 'AD 1965', era: '民谣摇滚', event: '《Like a Rolling Stone》——民谣摇滚' },
      { year: 'AD 2016', era: '荣誉', event: '诺贝尔文学奖' },
    ],
    related: [
      { id: 'mu-jazz', title: '爵士', reason: '共享美国黑人音乐根源' },
    ],
    source: '《Bob Dylan 传》（霍华德·桑恩斯）',
    imageKeyword: 'bob dylan folk singer portrait',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['民谣','摇滚','诺贝尔','迪伦'],
    tracks: [
      {
        title: '《Blowin\' in the Wind》(1962)',
        original: 'Bob Dylan 1962 年《The Freewheelin\' Bob Dylan》',
        note: '1962 年民权运动圣歌——"要多少炮弹才会被禁飞？"',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22088505.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《Like a Rolling Stone》(1965)',
        original: 'Bob Dylan 1965 年《Highway 61 Revisited》',
        note: '1965 年 6 分钟民谣摇滚——"当你一无所有时，就像一个滚石"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22088550.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《Knockin\' on Heaven\'s Door》(1973)',
        original: 'Bob Dylan 1973 年《Pat Garrett & Billy the Kid》',
        note: '1973 年电影主题曲——枪口下的平静"妈妈，帮我把我那条徽章摘下来"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1079348.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-adele',
    name: '阿黛尔',
    westernName: 'Adele',
    category: 'pop', subCategory: 'pop-folk',
    era: 'AD 1988 ~ 当代', region: '英国·伦敦',
    representative: '《Rolling in the Deep》《Hello》《Someone Like You》',
    summary: '"**当代抒情天后**"——以声音的力量横扫全球，三张专辑每张都打破销量纪录。',
    facts: [
      { label: '时期', value: '**2008 ~ 当代 当代流行**' },
      { label: '荣誉', value: '**16 项格莱美 · 奥斯卡奖**' },
      { label: '销量', value: '**全球 1.2 亿 +**' },
      { label: '代表', value: '**《21》《25》《30》三大专辑**' },
    ],
    sections: [
      { type: 'paragraph', heading: '声音就是一切', body: '阿黛尔 2008 年以首张专辑《19》出道。三张以年龄命名的专辑《19》《21》《25》每张都打破销售纪录。**她没有舞蹈、没有 MV 噱头、没有社交媒体炒作——只有声音**。这就是 21 世纪抒情流行的力量。' },
    ],
    timeline: [
      { year: 'AD 1988', era: '当代', event: '出生于伦敦 Tottenham' },
      { year: 'AD 2008', era: '当代', event: '《19》出道 · 格莱美最佳新女歌手' },
      { year: 'AD 2011', era: '当代', event: '《21》——全球最畅销专辑之一' },
      { year: 'AD 2015', era: '当代', event: '《25》——回归专辑' },
      { year: 'AD 2021', era: '当代', event: '《30》——离婚后专辑' },
    ],
    related: [
      { id: 'mu-bobdylan', title: '鲍勃·迪伦', reason: '抒情传统的延续' },
    ],
    source: '《阿黛尔传》（夏洛特·格兰杰）',
    imageKeyword: 'adele singer portrait contemporary',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['当代','流行','英国','阿黛尔'],
    tracks: [
      {
        title: '《Rolling in the Deep》(2010)',
        original: 'Adele & Paul Epworth 2010 年《21》',
        note: '2011 年格莱美年度歌曲——"你让火焰重新燃起"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=16435051.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Someone Like You》(2011)',
        original: 'Adele & Dan Wilson 2011 年《21》',
        note: '钢琴+人声——"有时候爱情会从头再来，但是不会再遇见像你这样的人"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=16435049.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Hello》(2015)',
        original: 'Adele & Greg Kurstin 2015 年《25》',
        note: '2015 年回归单曲——"喂，你好吗？我赌你很高兴听说我已经走出阴影"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=35847388.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },

  // ====================================================================
  // 摇滚乐 · Rock
  // ====================================================================
  // -------- 50s 起源 --------
  {
    id: 'mu-chuckberry',
    name: '查克·贝瑞',
    westernName: 'Chuck Berry',
    category: 'rock', subCategory: 'rock-rock-roll',
    era: 'AD 1926 ~ 2017', region: '美国·密苏里·圣路易斯',
    representative: '《Johnny B. Goode》《Roll Over Beethoven》《Maybellene》',
    summary: '"**摇滚之父**"——他发明了摇滚吉他 solo 的标准语言，影响了所有后来的摇滚吉他手。',
    facts: [
      { label: '头衔', value: '**"摇滚之父" (Father of Rock and Roll)**' },
      { label: '金曲', value: '**《Johnny B. Goode》**' },
      { label: '影响', value: '**The Beatles、Rolling Stones、几乎所有摇滚吉他手**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《Johnny B. Goode》—— 摇滚乐自身的起源神话', body: 'Chuck Berry 1955 年的《Johnny B. Goode》是摇滚乐史上最重要的单曲之一。这首歌讲述一个贫穷黑人孩子成为摇滚明星的故事——**它就是摇滚乐自身的起源神话**。吉尼斯纪录说："**任何一首歌也没这么改变过世界**"。' },
    ],
    timeline: [
      { year: 'AD 1926', era: '摇滚', event: '出生于圣路易斯' },
      { year: 'AD 1955', era: '摇滚', event: '《Maybellene》——首支单曲' },
      { year: 'AD 1958', era: '摇滚', event: '《Johnny B. Goode》' },
      { year: 'AD 2017', era: '陨落', event: '逝世于密苏里，年仅 90' },
    ],
    related: [
      { id: 'mu-buddy', title: '巴迪·霍利', reason: '同代 50s 摇滚' },
    ],
    source: '《Chuck Berry: The Autobiography》',
    imageKeyword: 'chuck berry duck walk rock',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['50s','起源','Chuck Berry','吉他'],
    tracks: [
      {
        title: '《Johnny B. Goode》(1958)',
        original: 'Chuck Berry 1958 年自创曲',
        note: '1958 年摇滚奠基曲——电吉他独奏模板，"乡村男孩也能弹吉他"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=544389693.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Roll Over Beethoven》(1956)',
        original: 'Chuck Berry 1956 年原版',
        note: '"告诉贝多芬滚蛋"——把古典摇滚化的口吻。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=529021701.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Maybellene》(1955)',
        original: 'Chuck Berry 1955 年首支单曲',
        note: 'Chuck Berry 第一首畅销单曲——融合乡村音乐与节奏布鲁斯。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22078165.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },
  {
    id: 'mu-littlerichard',
    name: '小理查德',
    westernName: 'Little Richard',
    category: 'rock', subCategory: 'rock-rock-roll',
    era: 'AD 1932 ~ 2020', region: '美国·佐治亚·Macon',
    representative: '《Tutti Frutti》《Long Tall Sally》《Good Golly Miss Molly》',
    summary: '"**摇滚的建造师**"——1955 年《Tutti Frutti》让摇滚拥有了它的声音：尖叫、节奏、能量。',
    facts: [
      { label: '头衔', value: '**"摇滚的建造师" (Architect of Rock and Roll)**' },
      { label: '金曲', value: '**《Tutti Frutti》《Long Tall Sally》**' },
      { label: '影响', value: '**Beatles、Prince、几乎所有节奏导向摇滚**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《Tutti Frutti》—— 摇滚的诞生', body: '1955 年 9 月，小理查德录下《Tutti Frutti》——这首歌的原始歌词太露骨，被迫重写。但**他尖叫的唱法、钢琴 riff、节奏感**成为后世所有摇滚乐的基础。' },
    ],
    timeline: [
      { year: 'AD 1932', era: '摇滚', event: '出生于佐治亚 Macon' },
      { year: 'AD 1955', era: '摇滚', event: '《Tutti Frutti》——摇滚诞生' },
      { year: 'AD 1956', era: '摇滚', event: '《Long Tall Sally》' },
      { year: 'AD 2020', era: '陨落', event: '逝世于田纳西' },
    ],
    related: [
      { id: 'mu-chuckberry', title: '查克·贝瑞', reason: '50s 摇滚双雄' },
    ],
    source: '《The Life and Times of Little Richard》',
    imageKeyword: 'little richard tutti frutti rock',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['50s','起源','小理查德','尖叫'],
    tracks: [
      {
        title: '《Tutti Frutti》(1955)',
        original: 'Little Richard 1955 年首支单曲',
        note: '1955 年首支单曲——"a-wop-bop-a-loo-bop-a-wop-bam-boom"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=20997999.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Long Tall Sally》(1956)',
        original: 'Little Richard 1956 年',
        note: '1964 年披头士翻唱——小理查德标志性尖叫代表。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21000386.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Good Golly Miss Molly》(1958)',
        original: 'Little Richard 1958 年',
        note: '"good golly, Miss Molly"——被无数摇滚乐队翻唱。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=401825700.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },
  {
    id: 'mu-buddy',
    name: '巴迪·霍利',
    westernName: 'Buddy Holly',
    category: 'rock', subCategory: 'rock-rock-roll',
    era: 'AD 1936 ~ 1959', region: '美国·德州',
    representative: '《Peggy Sue》《That\'ll Be the Day》《Everyday》',
    summary: '早期摇滚代表——披头士口中的"**摇滚乐的耶稣**"。',
    facts: [
      { label: '影响', value: '**披头士、滚石、Bob Dylan 均受其影响**' },
      { label: '绰号', value: '**"摇滚乐的耶稣"（披头士语）**' },
      { label: '陨落', value: '**22 岁空难早逝**' },
    ],
    sections: [
      { type: 'paragraph', heading: '"摇滚乐的耶稣"', body: '巴迪·霍利戴着黑框眼镜的形象、独特的嗓音、自创的吉他风格影响了几乎所有后来的摇滚吉他手。1959 年 2 月 3 日，他在巡演途中因飞机失事逝世，年仅 22——这一天被称为"**The Day the Music Died**"。' },
      { type: 'callout', heading: '《American Pie》—— 那一天', body: 'Don McLean 1972 年的《American Pie》"**Bye-bye Miss American Pie · The Day the Music Died**" 指的就是 Buddy Holly 离世。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1936', era: '摇滚', event: '出生于德州 Lubbock' },
      { year: 'AD 1956', era: '摇滚', event: '《That\'ll Be the Day》' },
      { year: 'AD 1957', era: '摇滚', event: '《Peggy Sue》' },
      { year: 'AD 1959.2.3', era: '陨落', event: '"The Day the Music Died"' },
    ],
    related: [
      { id: 'mu-chuckberry', title: '查克·贝瑞', reason: '50s 摇滚代表' },
    ],
    source: '《Buddy Holly: A Biography》',
    imageKeyword: 'buddy holly glasses 1950s',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['早期摇滚','Buddy Holly','陨落'],
    tracks: [
      {
        title: '《Peggy Sue》(1957)',
        original: 'Buddy Holly 1957 年自创曲',
        note: '1957 年 Billboard #3——"Peggy Sue 啊，我真是太高兴了"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=16791635.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《That\'ll Be the Day》(1957)',
        original: 'Buddy Holly 1957 年 Crickets 乐队',
        note: '披头士命名源——约翰·列侬 1958 年看到这张唱片才组建乐队。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=16792861.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Not Fade Away》(1957)',
        original: 'Buddy Holly 1957 年 Bo Diddley 节奏改编',
        note: '1957 年滚石乐队 1964 年翻唱——"不会褪色"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=16825096.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },

  // -------- 60s 英伦 --------
  {
    id: 'mu-rollingstones',
    name: '滚石乐队',
    westernName: 'The Rolling Stones',
    category: 'rock', subCategory: 'rock-british-invasion',
    era: 'AD 1962 ~ 当代', region: '英国·伦敦',
    representative: '《(I Can\'t Get No) Satisfaction》《Paint It Black》《Sympathy for the Devil》',
    summary: '"**世界上最伟大的摇滚乐队**"——比披头士更"危险"，比谁都不羁。',
    facts: [
      { label: '成员', value: '**Mick Jagger · Keith Richards · Charlie Watts · Ron Wood**' },
      { label: '时期', value: '**1960s ~ 当代 摇滚**' },
      { label: '金曲', value: '**《Satisfaction》《Paint It Black》《Sympathy》**' },
      { label: '影响', value: '**定义"摇滚态度"' },
    ],
    sections: [
      { type: 'paragraph', heading: '比披头士更"危险"', body: '披头士代表了爱与和平，滚石代表了反叛与不羁。Mick Jagger 雌雄同体的舞台动作、Keith Richards 标志性的"five-string open G"调弦法——他们把摇滚变得更"危险"、更成人化。' },
      { type: 'callout', heading: '《Satisfaction》—— 摇滚的反叛圣歌', body: '1965 年《(I Can\'t Get No) Satisfaction》以 Keith Richards 标志性的失真 riff 开头——这是摇滚史上最具辨识度的吉他 riff 之一。"**I Can\'t Get No Satisfaction**" 成了 1960 年代青年反主流文化的代名词。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1962', era: '起源', event: '滚石在伦敦组建' },
      { year: 'AD 1965', era: '巅峰', event: '《(I Can\'t Get No) Satisfaction》' },
      { year: 'AD 1969', era: '经典', event: '《Let It Bleed》' },
      { year: 'AD 2020', era: '陨落', event: 'Charlie Watts 逝世 · 一代鼓王离世' },
    ],
    related: [
      { id: 'mu-beatles', title: '披头士', reason: '60s 英伦入侵双雄' },
    ],
    source: '《滚石乐队传》（罗伯特·格林菲尔德）',
    imageKeyword: 'rolling stones band 1960s',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['英伦入侵','滚石','反叛','Satisfaction'],
    tracks: [
      {
        title: '《(I Can\'t Get No) Satisfaction》(1965)',
        original: 'Mick Jagger & Keith Richards 1965 年《Out of Our Heads》',
        note: '1965 年摇滚颂歌——"riff"成为动词，"我不能得到满足"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4338914.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Paint It Black》(1966)',
        original: 'Jagger & Richards 1966 年《Aftermath》',
        note: '1966 年同名电影《Full Metal Jacket》主题——"把一切都涂黑"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4335592.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Sympathy for the Devil》(1968)',
        original: 'Jagger & Richards 1968 年《Beggars Banquet》',
        note: '1968 年魔鬼视角叙事——"请允许我自我介绍，我是路西法"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21968611.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-thewho',
    name: 'The Who（谁人乐队）',
    westernName: 'The Who',
    category: 'rock', subCategory: 'rock-british-invasion',
    era: 'AD 1964 ~ 当代', region: '英国·伦敦',
    representative: '《My Generation》《Baba O\'Riley》《Won\'t Get Fooled Again》',
    summary: '"**英国摇滚的破坏者**"——把舞台变成战场，定义了"摇滚破坏"美学。',
    facts: [
      { label: '成员', value: '**Roger Daltrey · Pete Townshend · John Entwistle · Keith Moon**' },
      { label: '时期', value: '**1960s ~ 1970s 摇滚**' },
      { label: '金曲', value: '**《My Generation》《Baba O\'Riley》**' },
      { label: '创新', value: '**摇滚歌剧 · 舞台破坏**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《My Generation》—— "希望我死前变老"', body: '1965 年《My Generation》以 Roger Daltrey 口吃般唱出的"**Hope I die before I get old**"（希望我死前变老）成为青年反主流的标志性歌词。Pete Townshend 在现场用最大音量砸吉他，Keith Moon 在鼓组里装炸药——他们把舞台变成了战场。' },
    ],
    timeline: [
      { year: 'AD 1964', era: '起源', event: 'The Who 在伦敦组建' },
      { year: 'AD 1965', era: '反叛', event: '《My Generation》——青少年反叛圣歌' },
      { year: 'AD 1969', era: '歌剧', event: '《Tommy》——摇滚歌剧开山' },
      { year: 'AD 1978', era: '陨落', event: 'Keith Moon 死于药物过量' },
    ],
    related: [
      { id: 'mu-rollingstones', title: '滚石乐队', reason: '60s 英伦双雄' },
    ],
    source: '《The Who: Maximum R&B》',
    imageKeyword: 'the who band mod 1960s',
    bgmUrl: DEFAULT_BGM, bgmMood: 'epic',
    tags: ['英伦入侵','The Who','舞台破坏','摇滚歌剧'],
    tracks: [
      {
        title: '《My Generation》(1965)',
        original: 'Pete Townshend 1965 年同名专辑',
        note: '1965 年同名单曲——口吃般唱出"希望我死前变老"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4338718.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Baba O\'Riley》(1971)',
        original: 'Pete Townshend 1971 年《Who\'s Next》',
        note: '1971 年合成器 + 民谣钢琴开场——"青少年的美国"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21972611.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Won\'t Get Fooled Again》(1971)',
        original: 'Pete Townshend 1971 年《Who\'s Next》',
        note: '1971 年合成器长音 + "Meet the new boss, same as the old boss"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21973248.mp3',
        bgmMood: 'tense',
      },
    ],
  },

  // -------- 70s 经典 / 前卫 --------
  {
    id: 'mu-ledzeppelin',
    name: '齐柏林飞艇',
    westernName: 'Led Zeppelin',
    category: 'rock', subCategory: 'rock-hard-rock',
    era: 'AD 1968 ~ 1980', region: '英国·伦敦',
    representative: '《Stairway to Heaven》《Black Dog》《Whole Lotta Love》',
    summary: '硬摇滚 / 重金属鼻祖——3 亿 + 销量，史诗级现场。',
    facts: [
      { label: '时期', value: '**1960s ~ 1970s 硬摇滚 / 重金属**' },
      { label: '成员', value: '**Robert Plant · Jimmy Page · John Paul Jones · John Bonham**' },
      { label: '销量', value: '**全球 3 亿 +**' },
      { label: '代表', value: '**《Stairway to Heaven》——史上最多电台播放的歌曲之一**' },
    ],
    sections: [
      { type: 'callout', heading: '《Stairway to Heaven》—— "摇滚圣歌"', body: '1971 年《Stairway to Heaven》长达 8 分钟，从原声民谣吉他缓慢铺陈，到电吉他独奏的高潮。**它是美国电台播放次数最多的歌曲——超过 300 万次**——但乐队从未将其作为单曲发行，因此从未登上 Billboard 榜。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1968', era: '硬摇滚', event: '乐队成立' },
      { year: 'AD 1971', era: '巅峰', event: '《IV》（含《Stairway to Heaven》）' },
      { year: 'AD 1980', era: '陨落', event: 'John Bonham 酗酒去世，乐队解散' },
    ],
    related: [
      { id: 'mu-pinkfloyd', title: '平克·弗洛伊德', reason: '同时代英国摇滚双峰' },
    ],
    source: '《When Giants Walked the Earth》Mick Wall',
    imageKeyword: 'led zeppelin band 1970s',
    bgmUrl: DEFAULT_BGM, bgmMood: 'epic',
    tags: ['硬摇滚','重金属','蓝调摇滚','Stairway'],
    tracks: [
      {
        title: '《Stairway to Heaven》(1971)',
        original: 'Page & Plant 1971 年《Led Zeppelin IV》',
        note: '1971 年《Led Zeppelin IV》开场——"是的，有两件事能通往天堂"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=29719536.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《Whole Lotta Love》(1969)',
        original: '1969 年《Led Zeppelin II》',
        note: '1969 年硬摇滚模板——"整段都是爱"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=405937309.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《Kashmir》(1975)',
        original: '1975 年《Physical Graffiti》',
        note: '1975 年东方风格摇滚——"让我去克什米尔"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1312435016.mp3',
        bgmMood: 'epic',
      },
    ],
  },
  {
    id: 'mu-pinkfloyd',
    name: '平克·弗洛伊德',
    westernName: 'Pink Floyd',
    category: 'rock', subCategory: 'rock-progressive',
    era: 'AD 1965 ~ 1995', region: '英国·伦敦',
    representative: '《The Wall》《The Dark Side of the Moon》《Wish You Were Here》',
    summary: '前卫摇滚 / 概念专辑巅峰——2.5 亿 + 销量，乐队本身就是艺术。',
    facts: [
      { label: '成员', value: '**Roger Waters · David Gilmour · Syd Barrett · Nick Mason**' },
      { label: '销量', value: '**全球 2.5 亿 +**' },
      { label: '代表', value: '**《The Dark Side of the Moon》—— Billboard 200 停留 937 周**' },
    ],
    sections: [
      { type: 'paragraph', heading: '前卫摇滚是什么？', body: '前卫摇滚（Progressive Rock）= 摇滚 + 古典 + 电子 + 哲学。Pink Floyd 把音乐变成了**长篇艺术作品**。' },
      { type: 'callout', heading: '《The Dark Side of the Moon》—— "月光阴影"', body: '1973 年《The Dark Side of the Moon》登顶 Billboard 200，停留 937 周（约 18 年）——**这是 Billboard 历史上停留最久的专辑**。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1965', era: '前卫', event: 'Syd Barrett 组建乐队' },
      { year: 'AD 1973', era: '巅峰', event: '《The Dark Side of the Moon》' },
      { year: 'AD 1979', era: '巅峰', event: '《The Wall》' },
      { year: 'AD 1995', era: '解散', event: '因 Roger Waters 与 David Gilmour 矛盾解散' },
    ],
    related: [
      { id: 'mu-ledzeppelin', title: '齐柏林飞艇', reason: '70s 英国摇滚双峰' },
    ],
    source: '《Pigs Might Fly》Mark Blake',
    imageKeyword: 'pink floyd prism dark side moon',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['前卫摇滚','概念专辑','The Wall'],
    tracks: [
      {
        title: '《Another Brick in the Wall, Part 2》(1979)',
        original: 'Roger Waters 1979 年《The Wall》',
        note: '1979 年概念专辑《The Wall》——"我们不需要教育"，合唱震撼。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4237803.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Comfortably Numb》(1979)',
        original: 'Gilmour & Waters 1979 年《The Wall》',
        note: '吉他独奏被多次评为"史上最伟大吉他 solo"——"舒适地麻木"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4237846.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Time》(1973)',
        original: '1973 年《The Dark Side of the Moon》',
        note: '1973 年 Billboard 200 停留 937 周（约 18 年）——节奏与钟声开场。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4238109.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-queen',
    name: '皇后乐队',
    westernName: 'Queen',
    category: 'rock', subCategory: 'rock-glam',
    era: 'AD 1970 ~ 1991', region: '英国·伦敦',
    representative: '《Bohemian Rhapsody》《We Will Rock You》《We Are the Champions》',
    summary: '华丽摇滚 + 歌剧 + 重金属——3 亿 + 销量，《Bohemian Rhapsody》永垂不朽。',
    facts: [
      { label: '主唱', value: '**Freddie Mercury（1946-1991）**' },
      { label: '代表', value: '**《Bohemian Rhapsody》（6 分钟歌剧摇滚）**' },
      { label: '荣誉', value: '**入选摇滚名人堂 · 全球 3 亿 + 销量**' },
    ],
    sections: [
      { type: 'paragraph', heading: '歌剧 × 摇滚 × 重金属', body: 'Queen 把巴洛克合唱、华丽摇滚、歌剧、重金属融合在一起。《Bohemian Rhapsody》（1975）一首歌中包含民谣、咏叹调、硬摇滚、歌剧合唱——**6 分钟内切换 5 种风格**。' },
      { type: 'callout', heading: '《Bohemian Rhapsody》—— "歌剧摇滚"的诞生', body: '1975 年《Bohemian Rhapsody》连续 9 周登顶英国榜，成为英国史上最伟大的单曲之一。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1970', era: '华丽', event: 'Queen 在伦敦成立' },
      { year: 'AD 1975', era: '巅峰', event: '《A Night at the Opera》' },
      { year: 'AD 1985', era: '经典', event: '《Live Aid》——史上最伟大现场演出' },
      { year: 'AD 1991', era: '陨落', event: 'Freddie Mercury 因艾滋病逝世' },
    ],
    related: [
      { id: 'mu-bowie', title: '大卫·鲍伊', reason: '同代华丽摇滚' },
    ],
    source: '《Somebody to Love: The Life, Death and Legacy of Freddie Mercury》',
    imageKeyword: 'queen band freddie mercury 1980s',
    bgmUrl: DEFAULT_BGM, bgmMood: 'epic',
    tags: ['华丽摇滚','Bohemian Rhapsody','Freddie Mercury'],
    tracks: [
      {
        title: '《Bohemian Rhapsody》(1975)',
        original: 'Freddie Mercury 1975 年《A Night at the Opera》',
        note: '1975 年 6 分钟无重复章节——歌剧 · 谣曲 · 重金属 · 摇滚混搭。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1868553.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《We Are the Champions》(1977)',
        original: 'Freddie Mercury 1977 年《News of the World》',
        note: '1977 年世界体育赛事"主题曲"——"我们是冠军，我们的孩子"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=471968700.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Somebody to Love》(1976)',
        original: '1976 年《A Day at the Races》',
        note: '1976 年福音合唱般的人声和声——"给我找一个人来爱"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1868543.mp3',
        bgmMood: 'epic',
      },
    ],
  },
  {
    id: 'mu-bowie',
    name: '大卫·鲍伊',
    westernName: 'David Bowie',
    category: 'rock', subCategory: 'rock-glam',
    era: 'AD 1947 ~ 2016', region: '英国·伦敦',
    representative: '《Ziggy Stardust》《Heroes》《Let\'s Dance》《Space Oddity》',
    summary: '"**摇滚变色龙**"——华丽摇滚、艺术摇滚、电子融合的先驱。',
    facts: [
      { label: '时期', value: '**1970s ~ 2010s 华丽摇滚 / 艺术摇滚**' },
      { label: '形象', value: '**"Ziggy Stardust"——雌雄同体、太空生物**' },
      { label: '影响', value: '**Gaga、Billy Idol 几乎所有后辈**' },
    ],
    sections: [
      { type: 'paragraph', heading: '摇滚变色龙', body: '1972 年他创造"Ziggy Stardust"——一个虚构的太空摇滚明星，雌雄同体、彩色头发、夸张妆容。这个形象成了**华丽摇滚**的代名词，影响了后世几乎所有以"角色"出现的流行歌手。' },
      { type: 'callout', heading: '《Heroes》—— 一首关于柏林墙的歌', body: '1977 年《"Heroes"》在柏林 Hansa Studios 录制，正是冷战时期柏林墙脚下。"**We can be heroes, just for one day**"后来被用作 1989 年柏林墙倒塌纪念演出。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1947', era: '华丽', event: '出生于伦敦 Brixton' },
      { year: 'AD 1972', era: '巅峰', event: '《The Rise and Fall of Ziggy Stardust》' },
      { year: 'AD 1977', era: '经典', event: '《"Heroes"》——柏林墙落下' },
      { year: 'AD 2016', era: '陨落', event: '逝世于纽约' },
    ],
    related: [
      { id: 'mu-queen', title: '皇后乐队', reason: '华丽摇滚同代人' },
    ],
    source: '《Stardust: The David Bowie Story》',
    imageKeyword: 'david bowie ziggy stardust lightning',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['华丽摇滚','摇滚变色龙','Ziggy'],
    tracks: [
      {
        title: '《Space Oddity》(1969)',
        original: 'David Bowie 1969 年同名专辑',
        note: '1969 年登月前的"宇航员汤姆少校"——人类太空歌谣的开山。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=38392949.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Starman》(1972)',
        original: 'David Bowie 1972 年《The Rise and Fall of Ziggy Stardust》',
        note: '1972 年 Ziggy Stardust 概念——"Starman 在天上等着我们"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=17290777.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Heroes》(1977)',
        original: 'David Bowie 1977 年《"Heroes"》',
        note: '1977 年冷战柏林墙背景——"我们只要一天就够了"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=509612780.mp3',
        bgmMood: 'epic',
      },
    ],
  },
  {
    id: 'mu-acdc',
    name: 'AC/DC',
    westernName: 'AC/DC',
    category: 'rock', subCategory: 'rock-hard-rock',
    era: 'AD 1973 ~ 当代', region: '澳大利亚·悉尼',
    representative: '《Back in Black》《Highway to Hell》《Thunderstruck》',
    summary: '硬摇滚 / 重金属之王——2 亿 + 销量，《Back in Black》是史上第二畅销专辑。',
    facts: [
      { label: '时期', value: '**1973 ~ 当代 硬摇滚**' },
      { label: '成员', value: '**Angus Young · Malcolm Young · Brian Johnson · Bon Scott（已故）**' },
      { label: '销量', value: '**全球 2 亿 +**' },
      { label: '代表', value: '**《Back in Black》——史上第二畅销专辑**' },
    ],
    sections: [
      { type: 'paragraph', heading: '硬摇滚的极致', body: 'AC/DC 把硬摇滚简化到极致——**强力 riff、双吉他、节奏感、少年装**。他们没有前卫摇滚的哲学，没有华丽摇滚的戏剧——只有纯粹的摇滚能量。' },
      { type: 'callout', heading: '《Back in Black》—— 史上最畅销专辑之一', body: '1980 年《Back in Black》是 AC/DC 主唱 Bon Scott 逝世后由新主唱 Brian Johnson 录制的回归专辑。**全球 5000 万张 + 销量，仅次于 Michael Jackson《《Thriller》**。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1973', era: '硬摇滚', event: '乐队在悉尼成立 · 兄弟俩是创始' },
      { year: 'AD 1979', era: '转折', event: '主唱 Bon Scott 酗酒去世' },
      { year: 'AD 1980', era: '巅峰', event: '《Back in Black》——全球最畅销专辑之一' },
      { year: 'AD 2014', era: '转折', event: 'Malcolm Young 离队 · 2023 年逝世' },
    ],
    related: [
      { id: 'mu-ledzeppelin', title: '齐柏林飞艇', reason: '硬摇滚传承' },
    ],
    source: '《AC/DC: Maximum Rock & Roll》',
    imageKeyword: 'acdc back in black hard rock',
    bgmUrl: DEFAULT_BGM, bgmMood: 'epic',
    tags: ['硬摇滚','Back in Black','AC/DC','澳大利亚'],
    tracks: [
      {
        title: '《Back in Black》(1980)',
        original: 'Angus & Malcolm Young 1980 年同名专辑',
        note: '1980 年同名专辑——纪念离世主唱 Bon Scott 的"黑色安魂曲"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=3879508.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Highway to Hell》(1979)',
        original: 'AC/DC 1979 年同名专辑',
        note: '1979 年 Bon Scott 最后专辑——"通往地狱的高速公路"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=3879849.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Thunderstruck》(1990)',
        original: 'AC/DC 1990 年《The Razors Edge》',
        note: '1990 年橄榄球赛事主题曲——"thunder, thunder..."开场电吉他 riff。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=3879510.mp3',
        bgmMood: 'tense',
      },
    ],
  },

  // -------- 80s ~ 90s 另类 --------
  {
    id: 'mu-u2',
    name: 'U2',
    westernName: 'U2',
    category: 'rock', subCategory: 'rock-post-punk',
    era: 'AD 1976 ~ 当代', region: '爱尔兰·都柏林',
    representative: '《With or Without You》《One》《Where the Streets Have No Name》《Sunday Bloody Sunday》',
    summary: '社会摇滚代表——Bono 用摇滚介入国际政治、慈善。',
    facts: [
      { label: '成员', value: '**Bono · The Edge · Adam Clayton · Larry Mullen Jr.**' },
      { label: '荣誉', value: '**22 项格莱美 · 摇滚名人堂**' },
      { label: '公益', value: '**Bono 推动 ONE 运动、Debt Relief 减债**' },
    ],
    sections: [
      { type: 'callout', heading: '《Sunday Bloody Sunday》—— 北爱的呐喊', body: '1983 年《Sunday Bloody Sunday》以 1972 年北爱血色星期日屠杀为背景。歌中反复唱"**Sunday Bloody Sunday**"——既是控诉也是对和平的渴望。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1976', era: '起源', event: '都柏林高中组建' },
      { year: 'AD 1987', era: '巅峰', event: '《The Joshua Tree》——史上最佳专辑之一' },
      { year: 'AD 2000s', era: '公益', event: 'Bono 推动 ONE 运动' },
    ],
    related: [
      { id: 'mu-nirvana', title: '涅槃', reason: '同时代摇滚' },
    ],
    source: '《U2 by U2》乐队自传',
    imageKeyword: 'u2 band bono edge 1980s',
    bgmUrl: DEFAULT_BGM, bgmMood: 'epic',
    tags: ['爱尔兰','社会摇滚','Bono','U2'],
    tracks: [
      {
        title: '《With or Without You》(1987)',
        original: 'Bono 1987 年《The Joshua Tree》',
        note: '1987 年 The Edge 标志性 delay 吉他开场——"with or without you"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=26292652.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《One》(1991)',
        original: 'Bono 1991 年《Achtung Baby》',
        note: '1991 年"我们是一个人，但我们不是同一个"——被译成 100+ 语言。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22003658.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Sunday Bloody Sunday》(1983)',
        original: 'Bono 1983 年《War》',
        note: '1983 年北爱血色星期日主题——"I can\'t believe the news today"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22003762.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-nirvana',
    name: '涅槃乐队',
    westernName: 'Nirvana',
    category: 'rock', subCategory: 'rock-grunge',
    era: 'AD 1987 ~ 1994', region: '美国·西雅图',
    representative: '《Smells Like Teen Spirit》《Come as You Are》《Heart-Shaped Box》',
    summary: 'Grunge 运动旗手——1991 年《Nevermind》改变了 90 年代摇滚。',
    facts: [
      { label: '主唱', value: '**Kurt Cobain（1967-1994）**' },
      { label: '金曲', value: '**《Smells Like Teen Spirit》**' },
      { label: '影响', value: '**整个 1990 年代摇滚转向 Grunge**' },
      { label: '陨落', value: '**Cobain 1994 年自杀，年仅 27**' },
    ],
    sections: [
      { type: 'callout', heading: '《Smells Like Teen Spirit》——"X 世代圣歌"', body: '1991 年《Smells Like Teen Spirit》是史上最具影响力的歌曲之一。粗暴、扭曲、充满焦虑——**这正是 X 世代的心声**。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1987', era: 'Grunge', event: 'Nirvana 在西雅图成立' },
      { year: 'AD 1991', era: 'Grunge', event: '《Nevermind》' },
      { year: 'AD 1992', era: 'Grunge', event: 'MTV Unplugged 现场' },
      { year: 'AD 1994.4.5', era: '陨落', event: 'Cobain 自杀，年仅 27' },
    ],
    related: [
      { id: 'mu-bowie', title: '大卫·鲍伊', reason: '摇滚变色龙精神继承' },
    ],
    source: '《Heavier Than Heaven》Charles Cross',
    imageKeyword: 'nirvana cobain grunge 1990s',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['垃圾摇滚','Grunge','Kurt Cobain','Teen Spirit'],
    tracks: [
      {
        title: '《Smells Like Teen Spirit》(1991)',
        original: 'Kurt Cobain 1991 年《Nevermind》',
        note: '1991 年 Grunge 运动旗帜——"闻到青春气息了吗"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4208530.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Come as You Are》(1991)',
        original: 'Kurt Cobain 1991 年《Nevermind》',
        note: '1991 年重复 riff 与"come as you are"——空洞感的代名词。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21303927.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Heart-Shaped Box》(1993)',
        original: 'Kurt Cobain 1993 年《In Utero》',
        note: '1993 年专辑《In Utero》—— MTV 不插电现场也惊艳。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21304050.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-radiohead',
    name: '电台司令',
    westernName: 'Radiohead',
    category: 'rock', subCategory: 'rock-alternative',
    era: 'AD 1985 ~ 当代', region: '英国·牛津',
    representative: '《Creep》《OK Computer》《Kid A》',
    summary: '把摇滚推向电子与实验——《OK Computer》被公认为 2000 年代最重要的专辑。',
    facts: [
      { label: '时期', value: '**1990s ~ 当代 另类摇滚 / 电子**' },
      { label: '代表', value: '**《OK Computer》《Kid A》**' },
      { label: '荣誉', value: '**6 项格莱美 · 史上最佳专辑之一**' },
    ],
    sections: [
      { type: 'paragraph', heading: '从 Grunge 到电子', body: '1992 年《Creep》让他们以"另类摇滚"出道。1997 年《OK Computer》转向技术悲观主义与不安的预言。2000 年《Kid A》彻底转向电子音乐——他们不断打破自己，永远领先听众一步。' },
    ],
    timeline: [
      { year: 'AD 1985', era: '起源', event: '在牛津的 Abingdon 学校组建' },
      { year: 'AD 1993', era: '另类', event: '《Pablo Honey》（含《Creep》）' },
      { year: 'AD 1997', era: '巅峰', event: '《OK Computer》——2000 年代最佳专辑' },
      { year: 'AD 2000', era: '转型', event: '《Kid A》——转向电子音乐' },
    ],
    related: [
      { id: 'mu-nirvana', title: '涅槃', reason: '同代另类摇滚' },
    ],
    source: '《Radiohead: The Story》',
    imageKeyword: 'radiohead ok computer alternative',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['另类摇滚','电子','OK Computer','Radiohead'],
    tracks: [
      {
        title: '《Creep》(1992)',
        original: 'Thom Yorke 1992 年《Pablo Honey》',
        note: '1992 年另类摇滚开山曲——"I\'m a creep, I\'m a weirdo"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22605222.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《OK Computer》(1997)',
        original: 'Thom Yorke 1997 年同名专辑',
        note: '1997 年同名专辑——技术悲观主义的摇滚巅峰。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22497480.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Idioteque》(2000)',
        original: 'Thom Yorke 2000 年《Kid A》',
        note: '2000 年采样 70s 电子音乐——"this is really happening"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22559041.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },

  // -------- 华语摇滚 --------
  {
    id: 'mu-cui',
    name: '崔健',
    category: 'rock', subCategory: 'rock-chinese',
    era: 'AD 1961 ~ 当代', region: '中国·北京',
    representative: '《一无所有》《新长征路上的摇滚》《花房姑娘》',
    summary: '"**中国摇滚之父**"——1986 年《一无无有》开启中国摇滚元年。',
    facts: [
      { label: '名号', value: '**"中国摇滚之父"**' },
      { label: '金曲', value: '**《一无所有》《花房姑娘》**' },
      { label: '历史', value: '**1986 年"中国摇滚元年"**' },
    ],
    sections: [
      { type: 'paragraph', heading: '1986：中国摇滚元年', body: '1986 年 5 月 9 日，北京工人体育馆"让世界充满爱"百名歌星演唱会上，崔健穿着一件半截褂子、背着吉他上台，唱出了《一无所有》——**中国摇滚乐的第一声呐喊**。' },
      { type: 'callout', heading: '《一无所有》—— "曾经问个不休"的追问', body: '"**我曾经问个不休，你何时跟我走**"——这是 1980 年代中国年轻人第一次在公共场合听到"我爱你"三个字。这是摇滚乐与西北民歌的第一次伟大融合。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1961', era: '起源', event: '出生于北京' },
      { year: 'AD 1986.5.9', era: '元年', event: '《一无所有》——"中国摇滚元年"' },
      { year: 'AD 1989', era: '巅峰', event: '《新长征路上的摇滚》——首张专辑' },
    ],
    related: [
      { id: 'mu-beyond', title: 'Beyond', reason: '同代华语摇滚' },
    ],
    source: '《崔健：在一无所有中呐喊》李宏杰',
    imageKeyword: 'cui jian 一无所有 1986',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['中国摇滚','一无所有','崔健','1986'],
    tracks: [
      {
        title: '《一无所有》(1986)',
        original: '崔健 1986 年同名专辑《新长征路上的摇滚》',
        note: '1986 年"中国摇滚诞生宣言"——"我曾经问个不休"。',
      },
      {
        title: '《花房姑娘》(1989)',
        original: '崔健 1989 年同名专辑',
        note: '1989 年崔健情歌代表作——"我独自走过你身旁"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=63713.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《新长征路上的摇滚》(1989)',
        original: '崔健 1989 年同名专辑',
        note: '1989 年同名专辑——把革命年代口号与摇滚混搭。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=63628.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-beyond',
    name: 'Beyond',
    westernName: 'Beyond',
    category: 'rock', subCategory: 'rock-chinese',
    era: 'AD 1983 ~ 2005', region: '中国·香港',
    representative: '《海阔天空》《光辉岁月》《真的爱你》《大地》',
    summary: '华语摇滚传奇——黄家驹英年早逝，《海阔天空》成绝唱。',
    facts: [
      { label: '主唱', value: '**黄家驹（1962-1993）**' },
      { label: '金曲', value: '**《海阔天空》《光辉岁月》《真的爱你》**' },
      { label: '荣誉', value: '**华语摇滚乐代表队**' },
    ],
    sections: [
      { type: 'paragraph', heading: '黄家驹与 Beyond', body: 'Beyond 1983 年成立于香港地下乐队圈。1993 年黄家驹在日本东京富士电视台录制节目时从高台坠落，6 天后逝世——**年仅 31 岁**。' },
      { type: 'callout', heading: '《海阔天空》—— "原谅我这一生不羁放纵爱自由"', body: '1993 年《海阔天空》是黄家驹的绝唱——"**原谅我这一生不羁放纵爱自由**"。这首歌 5 月发行，6 月黄家驹逝世。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1983', era: '起源', event: 'Beyond 在香港地下乐队圈成立' },
      { year: 'AD 1988', era: '成名', event: '《大地》——成名作' },
      { year: 'AD 1993.6.30', era: '陨落', event: '黄家驹在日本意外逝世，年仅 31' },
    ],
    related: [
      { id: 'mu-cui', title: '崔健', reason: '同代华语摇滚' },
    ],
    source: '《光辉岁月：黄家驹与 Beyond 的传奇》',
    imageKeyword: 'beyond band huang jiaju 1990s',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['华语摇滚','Beyond','黄家驹','海阔天空'],
    tracks: [
      {
        title: '《海阔天空》(1993)',
        original: '黄家驹词曲 · Beyond 1993 年《乐与怒》',
        note: '1993 年黄家驹逝世前最后作品——"原谅我这一生不羁放纵爱自由"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1357375695.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《光辉岁月》(1991)',
        original: '黄家驹 1991 年《光辉岁月》',
        note: '1991 年曼德拉传记主题曲——"风雨中抱紧自由"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=346576.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《真的爱你》(1989)',
        original: '黄家驹 1989 年《Beyond IV》',
        note: '1989 年粤语经典——"无法可修饰的一对手，带出温暖永远在背后"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=346075.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },
  {
    id: 'mu-heipao',
    name: '黑豹乐队',
    westernName: 'Black Panther (Hei Pao)',
    category: 'rock', subCategory: 'rock-chinese',
    era: 'AD 1987 ~ 当代', region: '中国·北京',
    representative: "《无地自容》《Don't Break My Heart》《光芒之神》",
    summary: '中国摇滚第一商业乐队——1991 年专辑《黑豹》是中国摇滚销量最高的专辑之一。',
    facts: [
      { label: '时期', value: '**1987 ~ 当代 华语摇滚**' },
      { label: '代表', value: "**《无地自容》《Don't Break My Heart》**" },
      { label: '主唱', value: '**窦唯（1987-1994）· 秦勇（1994-2013）**' },
    ],
    sections: [
      { type: 'paragraph', heading: '中国摇滚的商业巅峰', body: "1991 年第一张专辑《黑豹》是华语摇滚销量最高的专辑之一。窦唯离开后，黑豹换了多任主唱，但他们的歌曲（如《Don't Break My Heart》《无地自容》）仍是卡拉 OK 必点曲目。" },
    ],
    timeline: [
      { year: 'AD 1987', era: '起源', event: '黑豹在北京成立' },
      { year: 'AD 1991', era: '巅峰', event: '首张专辑《黑豹》——华语摇滚销量纪录' },
      { year: 'AD 1994', era: '转折', event: '主唱窦唯离队 · 单飞后走向另类' },
    ],
    related: [
      { id: 'mu-cui', title: '崔健', reason: '同代华语摇滚' },
      { id: 'mu-beyond', title: 'Beyond', reason: '同代华语摇滚' },
    ],
    source: '《中国摇滚简史》',
    imageKeyword: 'heipao black panther chinese rock band',
    bgmUrl: DEFAULT_BGM, bgmMood: 'epic',
    tags: ['华语摇滚','黑豹','窦唯','无地自容'],
    tracks: [
      {
        title: '《无地自容》(1991)',
        original: '窦唯词·李彤曲 · 黑豹乐队 1991 年同名专辑',
        note: '1991 年同名专辑——"人潮人海中，有你有我"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=357279.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《Don\'t Break My Heart》(1991)',
        original: '窦唯 1991 年同名专辑',
        note: '1991 年粤语经典——"别让我心碎"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=357263.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《光彩岁月》(1991)',
        original: '黑豹 1991 年同名专辑',
        note: '1991 年同名专辑——中国摇滚商业化的代表作。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=357263.mp3',
        bgmMood: 'epic',
      },
    ],
  },
  {
    id: 'mu-wangfeng',
    name: '汪峰',
    westernName: 'Wang Feng',
    category: 'rock', subCategory: 'rock-chinese',
    era: 'AD 1971 ~ 当代', region: '中国·北京',
    representative: '《春天里》《飞得更高》《存在》《怒放的生命》',
    summary: '"**中国摇滚半壁江山**"——把摇滚带入主流电视综艺（好声音、中国新歌声）。',
    facts: [
      { label: '时期', value: '**1990s ~ 当代 华语摇滚**' },
      { label: '代表', value: '**《春天里》《飞得更高》《存在》**' },
      { label: '绰号', value: '**"中国摇滚半壁江山"**' },
    ],
    sections: [
      { type: 'paragraph', heading: '把摇滚带入主流', body: '汪峰 1994 年组建鲍家街 43 号乐队。2010 年代后，他作为《中国好声音》《中国新歌声》导师，**让摇滚乐第一次进入主流电视综艺**。他的歌曲带有强烈的"摇滚励志"色彩，被选为运动会、选秀节目主题曲。' },
    ],
    timeline: [
      { year: 'AD 1971', era: '起源', event: '出生于北京' },
      { year: 'AD 1994', era: '组队', event: '组建鲍家街 43 号乐队' },
      { year: 'AD 2004', era: '单飞', event: '签约华纳 · 单飞发展' },
      { year: 'AD 2012 ~', era: '主流', event: '《中国好声音》《中国新歌声》导师' },
    ],
    related: [
      { id: 'mu-cui', title: '崔健', reason: '华语摇滚传承' },
      { id: 'mu-beyond', title: 'Beyond', reason: '华语摇滚传承' },
    ],
    source: '《汪峰：存在》',
    imageKeyword: 'wang feng 汪峰 rock singer',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['华语摇滚','汪峰','春天里','半壁江山'],
    tracks: [
      {
        title: '《春天里》(2009)',
        original: '汪峰 2009 年《信仰在空中飘扬》',
        note: '2009 年"旭日阳刚"翻唱让歌曲传遍全国——"如果有一天 我老无所依"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=155885.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《飞得更高》(2005)',
        original: '汪峰 2005 年同名专辑',
        note: '2005 年同名专辑——"我要飞得更高，狂风一样舞蹈"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=155961.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《怒放的生命》(2005)',
        original: '汪峰 2005 年同名专辑',
        note: '2005 年同名专辑——"曾经多少次跌倒在路上，曾经多少次折断过翅膀"。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=155910.mp3',
        bgmMood: 'epic',
      },
    ],
  },

  // ====================================================================
  // 补齐：4 位赫赫有名的作曲家（用户要求完整覆盖）
  // ====================================================================

  // -------- 施特劳斯（浪漫主义） --------
  {
    id: 'mu-strauss',
    name: '约翰·施特劳斯二世',
    westernName: 'Johann Strauss II',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1825 ~ 1899', region: '奥地利·维也纳',
    representative: '《蓝色多瑙河》《维也纳森林的故事》《春之声圆舞曲》',
    summary: '"**圆舞曲之王**"——把维也纳圆舞曲从舞厅伴奏提升为艺术音乐。',
    facts: [
      { label: '时期', value: '**浪漫主义晚期**' },
      { label: '头衔', value: '**"圆舞曲之王"**' },
      { label: '代表作', value: '**《蓝色多瑙河》《维也纳森林的故事》**' },
      { label: '产量', value: '**500+ 首圆舞曲、波尔卡、进行曲**' },
      { label: '家庭', value: '**父亲 Johann Strauss I 也是作曲家**' },
    ],
    sections: [
      { type: 'paragraph', heading: '圆舞曲之王', body: '约翰·施特劳斯二世（与父亲、兄弟同名）是 19 世纪维也纳圆舞曲的化身。1867 年《蓝色多瑙河》原本是为维也纳男声合唱协会写的"非正式国歌"，后改编成纯管弦乐圆舞曲——成为全世界最著名的圆舞曲。' },
      { type: 'callout', heading: '为什么他被称为"圆舞曲之王"？', body: '施特劳斯二世把圆舞曲从"舞厅伴奏"提升为艺术音乐。他的圆舞曲有大型管弦乐编制、复杂的对位、丰富的音色变化。**《蓝色多瑙河》每年元旦在维也纳金色大厅由维也纳爱乐乐团演奏，全球 80 多个国家同步转播**——这是圆舞曲的最高规格。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1825', era: '浪漫', event: '出生于维也纳 · 父亲是著名作曲家' },
      { year: 'AD 1844', era: '浪漫', event: '组建自己的乐队 · 与父亲竞争' },
      { year: 'AD 1867', era: '浪漫', event: '《蓝色多瑙河》——最著名的圆舞曲' },
      { year: 'AD 1872', era: '浪漫', event: '赴美巡演 · 14 万人观看' },
      { year: 'AD 1899', era: '浪漫', event: '逝世于维也纳' },
    ],
    related: [
      { id: 'mu-brahms', title: '勃拉姆斯', reason: '同代维也纳作曲家' },
      { id: 'mu-mozart', title: '莫扎特', reason: '前一代维也纳音乐' },
    ],
    source: '《施特劳斯家族》（H.C. 罗宾斯·兰登）· 维也纳爱乐乐团档案',
    imageKeyword: 'strauss blue danube waltz vienna',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['浪漫主义','圆舞曲','蓝色多瑙河','维也纳'],
    tracks: [
      {
        title: '《蓝色多瑙河》圆舞曲',
        original: 'An der schönen blauen Donau, Op. 314',
        opus: 'Op. 314',
        duration: '约 10 分钟',
        note: '1867 年维也纳男声合唱协会委托——"奥地利第二国歌"。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/91/Strauss%2C_An_der_sch%C3%B6nen_blauen_Donau.ogg',
        bgmMood: 'calm',
      },
      {
        title: '《维也纳森林的故事》',
        original: 'Geschichten aus dem Wienerwald, Op. 325',
        opus: 'Op. 325',
        duration: '约 12 分钟',
        note: '1868 年圆舞曲——开篇齐特琴独奏描绘维也纳森林的清晨。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/19/Johann_Strauss_-_G%27schichten_aus_dem_Wienerwald%2C_Op.325.ogg',
        bgmMood: 'calm',
      },
      {
        title: '《蝙蝠》序曲',
        original: 'Die Fledermaus — Overture',
        opus: 'RV 503',
        duration: '约 8 分钟',
        note: '1874 年轻歌剧——新年音乐会必演曲目。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=539031635.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },

  // -------- 瓦格纳（浪漫主义） --------
  {
    id: 'mu-wagner',
    name: '理查德·瓦格纳',
    westernName: 'Richard Wagner',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1813 ~ 1883', region: '德国·莱比锡',
    representative: '《尼伯龙根的指环》《特里斯坦与伊索尔德》《罗恩格林》',
    summary: '"**歌剧改革家**"——开创"乐剧"（Music Drama）概念，让歌剧成为综合艺术。',
    facts: [
      { label: '时期', value: '**浪漫主义晚期**' },
      { label: '创新', value: '**"乐剧" (Gesamtkunstwerk) · 主导动机**' },
      { label: '巨作', value: '**《尼伯龙根的指环》4 部 · 共 15 小时**' },
      { label: '影响', value: '**指挥大师卡拉扬、汉斯·季默均受其影响**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《指环》—— 史上最宏大的歌剧', body: '瓦格纳的《尼伯龙根的指环》（Der Ring des Nibelungen）由 4 部乐剧组成：《莱茵的黄金》《女武神》《齐格弗里德》《众神的黄昏》——**总时长约 15 小时**，需要 4 个晚上才能演完。这部歌剧重新定义了"史诗级艺术作品"的概念。' },
      { type: 'callout', heading: '主导动机 (Leitmotif) —— 瓦格纳的发明', body: '瓦格纳发明了**主导动机**——为每个角色、物件、思想配一个简短的音乐主题，贯穿全剧。例如《指环》中"剑"主题、"命运"主题、"爱情"主题会反复出现、变形、组合。**这一手法后来被好莱坞电影配乐大师直接继承**（《星球大战》《指环王》《哈利波特》）。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1813', era: '浪漫', event: '出生于德国莱比锡' },
      { year: 'AD 1843', era: '浪漫', event: '《漂泊的荷兰人》——崭露头角' },
      { year: 'AD 1865', era: '浪漫', event: '《特里斯坦与伊索尔德》——半音和声革命' },
      { year: 'AD 1876', era: '浪漫', event: '拜罗伊特剧院落成 · 《指环》完整首演' },
      { year: 'AD 1883', era: '浪漫', event: '逝世于威尼斯' },
    ],
    related: [
      { id: 'mu-brahms', title: '勃拉姆斯', reason: '瓦格纳 vs 勃拉姆斯 · 浪漫主义两大阵营' },
      { id: 'mu-chopin', title: '肖邦', reason: '同代浪漫主义' },
    ],
    source: '《瓦格纳传》（巴里·米灵顿）· 拜罗伊特档案馆',
    imageKeyword: 'wagner opera ring cycle viking',
    bgmUrl: DEFAULT_BGM, bgmMood: 'epic',
    tags: ['浪漫主义','歌剧','乐剧','指环','主导动机'],
    tracks: [
      {
        title: '《女武神》第一幕"冬季寒风已退去"（"Winterstürme"）',
        original: 'Die Walküre, Act I — "Winterstürme wichen dem Wonnemond"',
        duration: '约 4 分钟',
        note: '《指环》第二部最著名的咏叹调——齐格蒙德与齐格林德兄妹相爱。',
      },
      {
        title: '《罗恩格林》第一幕前奏曲',
        original: 'Lohengrin, Act I — Prelude',
        duration: '约 9 分钟',
        note: '1850 年歌剧——开篇弦乐从高音区缓缓升起如"圣杯降临"。',
      },
      {
        title: '《特里斯坦与伊索尔德》前奏曲',
        original: 'Tristan und Isolde — Prelude',
        duration: '约 15 分钟',
        note: '1865 年歌剧——开篇"未解决的属七和弦"改变了整个西方音乐走向。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/73/Richard_Wagner_-_Tristan_und_Isolde_-_Vorspiel.ogg',
        bgmMood: 'mysterious',
      },
    ],
  },

  // -------- 马勒（浪漫晚期 / 现代早期） --------
  {
    id: 'mu-mahler',
    name: '古斯塔夫·马勒',
    westernName: 'Gustav Mahler',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1860 ~ 1911', region: '奥地利/波西米亚',
    representative: '《大地之歌》《第5交响曲》《第9交响曲》',
    summary: '"**交响曲最后一位巨匠**"——把交响曲扩展为"一个世界"，融合浪漫主义晚期与现代性。',
    facts: [
      { label: '时期', value: '**浪漫晚期 → 现代早期**' },
      { label: '产量', value: '**10 部交响曲 + 《大地之歌》**' },
      { label: '身份', value: '**作曲家 + 著名指挥家**' },
      { label: '影响', value: '**伯恩斯坦、肖斯塔科维奇的导师**' },
    ],
    sections: [
      { type: 'paragraph', heading: '交响曲的最后巨人', body: '马勒把交响曲从"古典形式"扩展到"一个人类世界的全部体验"。他的《第3交响曲》长达 100 分钟，乐手编制超过 100 人；《第8交响曲》因需要两个完整合唱团、七个独唱演员而被称为"千人交响曲"。' },
      { type: 'callout', heading: '《大地之歌》—— 临终前的绝唱', body: '1909 年马勒被诊断出心脏病，时日无多。他以中国唐诗德文译本为歌词写下《大地之歌》——**用李白、孟浩然、王维的诗作为交响曲的歌词**。这是马勒最个人化的作品，也是浪漫主义晚期与东方文化相遇的奇观。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1860', era: '浪漫', event: '出生于波西米亚（今捷克）' },
      { year: 'AD 1880s', era: '浪漫', event: '担任多家歌剧院指挥' },
      { year: 'AD 1897', era: '浪漫', event: '任维也纳宫廷歌剧院指挥（10 年）' },
      { year: 'AD 1907', era: '现代', event: '任纽约大都会歌剧院指挥' },
      { year: 'AD 1909', era: '现代', event: '《大地之歌》——临终前绝唱' },
      { year: 'AD 1911', era: '现代', event: '逝世于维也纳' },
    ],
    related: [
      { id: 'mu-wagner', title: '瓦格纳', reason: '德语区浪漫主义传统' },
      { id: 'mu-brahms', title: '勃拉姆斯', reason: '同代德国作曲家' },
    ],
    source: '《马勒传》（亨利-路易·德·拉·格兰日）· 马勒研究协会',
    imageKeyword: 'mahler symphony conductor',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['浪漫晚期','交响曲','指挥家','大地之歌'],
    tracks: [
      {
        title: '《D 大调第 9 号交响曲》第四乐章 ·「极缓板」',
        original: 'Symphony No. 9 in D major — IV. Adagio (Sehr langsam)',
        duration: '约 25 分钟',
        note: '马勒绝笔之作（1910 年）——告别尘世的长达 25 分钟的告别乐章。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/0a/Mahler_-_Symphony_N%C2%B0_9_-_IV_%28B._Walter%2C_1938%29.ogg',
        bgmMood: 'mysterious',
      },
      {
        title: '《大地之歌》第一乐章"大地之歌的悲歌"',
        original: 'Das Lied von der Erde — I. "Das Trinklied vom Jammer der Erde"',
        duration: '约 65 分钟（全曲）',
        note: '马勒以李白《悲歌行》德译为歌词——东西方诗歌的交响奇遇。',
      },
      {
        title: '《升 F 大调第 5 号交响曲》第四乐章"小柔板"',
        original: 'Symphony No. 5 in C-sharp minor — IV. Adagietto',
        duration: '约 10 分钟',
        note: '1902 年所作——马勒送给妻子 Alma 的"情书"。电影《魂断威尼斯》用它作主题。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b2/Mahler_Symphony_No._5%2C_IV._Adagietto.ogg',
        bgmMood: 'mysterious',
      },
    ],
  },

  // -------- 德沃夏克（民族乐派 / 浪漫主义） --------
  {
    id: 'mu-dvorak',
    name: '安东宁·德沃夏克',
    westernName: 'Antonín Dvořák',
    category: 'classical', subCategory: 'classical-romantic',
    era: 'AD 1841 ~ 1904', region: '捷克·波西米亚',
    representative: '《自新大陆交响曲》《斯拉夫舞曲》《水仙女》',
    summary: '"**捷克民族音乐之父**"——把波西米亚民歌带入古典音乐殿堂。',
    facts: [
      { label: '时期', value: '**浪漫主义 · 民族乐派**' },
      { label: '代表', value: '**《自新大陆交响曲》——最常演奏的交响曲之一**' },
      { label: '荣誉', value: '**纽约国家音乐学院院长（1892-1895）**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《自新大陆交响曲》—— 横跨两个大陆的灵感', body: '1893 年德沃夏克在美国纽约国家音乐学院担任院长时，写下了《第九交响曲"自新大陆"》。他吸收了美国黑人民歌与印第安音乐素材，但保留了波西米亚的旋律精神。**第二乐章"念故乡"是全世界最著名的旋律之一**——被改编成无数流行歌曲（包括《念故乡》《Going Home》）。' },
    ],
    timeline: [
      { year: 'AD 1841', era: '浪漫', event: '出生于捷克波西米亚 Nelahozeves' },
      { year: 'AD 1878', era: '浪漫', event: '《斯拉夫舞曲》—— 民族音乐进入古典' },
      { year: 'AD 1892', era: '浪漫', event: '赴美任纽约国家音乐学院院长' },
      { year: 'AD 1893', era: '浪漫', event: '《自新大陆交响曲》首演（纽约）' },
      { year: 'AD 1904', era: '浪漫', event: '逝世于布拉格' },
    ],
    related: [
      { id: 'mu-tchaikovsky', title: '柴可夫斯基', reason: '同代斯拉夫民族乐派' },
      { id: 'mu-brahms', title: '勃拉姆斯', reason: '勃拉姆斯是德沃夏克的提携者' },
    ],
    source: '《德沃夏克传》（迈克尔·贝克尔）· 捷克德沃夏克协会',
    imageKeyword: 'dvorak new world symphony czech',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['浪漫主义','民族乐派','捷克','自新大陆'],
    tracks: [
      {
        title: '《e 小调第 9 号「自新大陆」交响曲》第二乐章"念故乡"',
        original: 'Symphony No. 9 "From the New World" — II. Largo',
        opus: 'Op. 95',
        duration: '约 12 分钟',
        note: '1893 年纽约首演——英国管主题"念故乡"改编成《Going Home》。',
        audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/c3/Antonin_Dvorak_-_symphony_no._9_in_e_minor_%27from_the_new_world%27%2C_op._95_-_ii._largo.ogg',
        bgmMood: 'calm',
      },
      {
        title: '《b 小调第 8 号交响曲》第三乐章',
        original: 'Symphony No. 8 in G major — III. Allegretto grazioso',
        opus: 'Op. 88',
        duration: '约 6 分钟',
        note: '1889 年所作——柔板 + 优雅的小快板，含 5 首斯拉夫民歌主题。',
      },
      {
        title: '《斯拉夫舞曲》第 8 号',
        original: 'Slavonic Dance No. 8 in G minor, Op. 46',
        opus: 'Op. 46',
        duration: '约 4 分钟',
        note: '1878 年所作——德沃夏克为勃拉姆斯看过的作品，融合捷克波尔卡节奏。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=434687273.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },

  // ============================================================
  // 流行音乐：补全 4 个空槽位的代表人物
  // ============================================================

  // ---- pop-country：乡村 ----
  {
    id: 'mu-johnnycash',
    name: '约翰尼·卡什',
    westernName: 'Johnny Cash',
    category: 'pop', subCategory: 'pop-country',
    era: 'AD 1932 ~ 2003', region: '美国·阿肯色州',
    representative: '《I Walk the Line》《Folsom Prison Blues》《Ring of Fire》《Hurt》',
    summary: '**"黑衣人"（Man in Black）**——美国乡村音乐的灵魂人物。',
    facts: [
      { label: '时期', value: '**1955 ~ 2003**' },
      { label: '身份', value: '**乡村 · 福音 · 摇滚乐名人堂三冠王**' },
      { label: '代表', value: '**《Folsom Prison Blues》——监狱现场版传唱 50 年**' },
    ],
    sections: [
      { type: 'paragraph', heading: '"黑衣人"的反叛', body: 'Johnny Cash 一生穿黑色服装——他说黑色代表"**穷人的苦难、被囚者的孤独、被遗忘者的心声**"。他经常去美国监狱为囚犯义演，1968 年《At Folsom Prison》是史上最重要的现场专辑之一。' },
    ],
    timeline: [
      { year: 'AD 1955', era: '起步', event: '加入 Sun Records · 第一张单曲发行' },
      { year: 'AD 1956', era: '成名', event: '《I Walk the Line》' },
      { year: 'AD 1968', era: '经典', event: '《At Folsom Prison》现场专辑' },
      { year: 'AD 2002', era: '终曲', event: 'NIN《Hurt》翻唱录影带，全美动容' },
      { year: 'AD 2003', era: '陨落', event: '逝世于糖尿病并发症，享年 71' },
    ],
    related: [
      { id: 'mu-dollyparton', title: '多莉·帕顿', reason: '同代乡村音乐代表' },
    ],
    source: '《Man in Black》Johnny Cash 自传 ·《Cash: The Autobiography》',
    imageKeyword: 'johnny cash black man in black guitar',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['乡村','Man in Black','囚犯义演'],
    tracks: [
      {
        title: '《I Walk the Line》(1956)',
        original: '1956 年单曲 · Sun Records',
        duration: '约 2:45',
        note: '1956 年单曲——"我守住承诺，因为我的承诺会让你坚持"——刚结婚时为妻子 June Carter 而作。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=18828602.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《Folsom Prison Blues》(1955/1968)',
        original: '1968 年《At Folsom Prison》现场版',
        duration: '约 2:45',
        note: '"我在福尔森监狱里烧时间"——史上最有名的乡村现场。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=522701773.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-dollyparton',
    name: '多莉·帕顿',
    westernName: 'Dolly Parton',
    category: 'pop', subCategory: 'pop-country',
    era: 'AD 1946 ~ 当代', region: '美国·田纳西州',
    representative: '《Jolene》《9 to 5》《I Will Always Love You》',
    summary: '**乡村音乐女王**——1 亿 + 销量，《Jolene》被翻唱 100+ 次。',
    facts: [
      { label: '身份', value: '**作曲家 · 演员 · 慈善家 · 商业巨头**' },
      { label: '荣誉', value: '**乡村音乐名人堂 · 格莱美终身成就奖**' },
      { label: '慈善', value: '**"多莉·帕顿想象力图书馆"——迄今捐书 2 亿册**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《Jolene》—— "世界上最常被翻唱的歌"', body: '1973 年《Jolene》节奏简单、歌词却极度深情——一个女人对更漂亮的女人哀求"请不要抢走我的人"。它的结构被无数人模仿，翻唱超过 100 个版本（包括 Beyoncé、Olivia Newton-John、The White Stripes）。' },
    ],
    timeline: [
      { year: 'AD 1946', era: '出生', event: '出生于田纳西州大烟山（12 个孩子中第 4 个）' },
      { year: 'AD 1967', era: '出道', event: '首张专辑' },
      { year: 'AD 1973', era: '巅峰', event: '《Jolene》' },
      { year: 'AD 1980', era: '跨界', event: '《9 to 5》同名电影主题曲' },
      { year: 'AD 1995', era: '经典', event: '《I Will Always Love You》——Whitney Houston 翻唱史上第二畅销单曲' },
    ],
    related: [
      { id: 'mu-johnnycash', title: '约翰尼·卡什', reason: '同代乡村音乐代表' },
    ],
    source: '《Dolly: My Life and Other Unfinished Business》',
    imageKeyword: 'dolly parton blonde country queen',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['乡村','Jolene','9 to 5','慈善'],
    tracks: [
      {
        title: '《Jolene》(1973)',
        original: '1973 年《Jolene》专辑',
        duration: '约 2:42',
        note: '"Jolene, Jolene, Jolene, Jole-e-e-ene"——史上被翻唱次数最多的乡村歌曲之一。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=2423350.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《I Will Always Love You》(1973/1992)',
        original: 'Whitney Houston 1992 年《保镖》电影版',
        duration: '约 4:33（Whitney 版）',
        note: '1973 年原作，1992 年 Whitney Houston 翻唱——史上第二畅销单曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=2423360.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-taylorswift',
    name: '泰勒·斯威夫特',
    westernName: 'Taylor Swift',
    category: 'pop', subCategory: 'pop-country',
    era: 'AD 1989 ~ 当代', region: '美国·宾夕法尼亚州',
    representative: '《Love Story》《Shake It Off》《Blank Space》《Anti-Hero》',
    summary: '**从纳什维尔乡村歌手到全球流行天后**——2 亿 + 销量。',
    facts: [
      { label: '身份', value: '**歌手 · 词曲作者 · 制作人 · 演员**' },
      { label: '荣誉', value: '**14 座格莱美 · 格莱美年度专辑 4 次**' },
      { label: '销量', value: '**全球 2 亿 + · 巡演 The Eras Tour 收入 22 亿美元**' },
    ],
    sections: [
      { type: 'paragraph', heading: '从乡村到流行再到独立', body: 'Taylor Swift 2006 年以乡村歌手身份出道，2014 年《1989》全面转型流行。2021 年《evermore》《folklore》再次转型"独立民谣"。她是**史上唯一 4 次获格莱美年度专辑的艺人**。' },
    ],
    timeline: [
      { year: 'AD 2006', era: '出道', event: '同名首专《Taylor Swift》——乡村歌手' },
      { year: 'AD 2008', era: '突破', event: '《Fearless》——格莱美年度专辑' },
      { year: 'AD 2014', era: '转型', event: '《1989》——从乡村到流行' },
      { year: 'AD 2020', era: '独立', event: '《folklore》《evermore》——独立民谣转向' },
      { year: 'AD 2023 ~ 2024', era: '巡演', event: 'The Eras Tour 巡演（22 亿美元票房）' },
    ],
    related: [],
    source: '《Taylor Swift: The Eras Tour》纪录片',
    imageKeyword: 'taylor swift eras tour pop',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['乡村','流行','Anti-Hero','Eras Tour'],
    tracks: [
      {
        title: '《Love Story》(2008)',
        original: '2008 年《Fearless》',
        duration: '约 3:55',
        note: '"Romeo take me somewhere we can be alone"——首张主流单曲，乡村流行巅峰。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=19292984.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《Shake It Off》(2014)',
        original: '2014 年《1989》',
        duration: '约 3:39',
        note: '"Shake it off, shake it off"——转型流行主打歌，争议中爆红。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=28953033.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },

  // ---- pop-reggae：雷鬼 ----
  {
    id: 'mu-bobmarley',
    name: '鲍勃·马利',
    westernName: 'Bob Marley',
    category: 'pop', subCategory: 'pop-reggae',
    era: 'AD 1945 ~ 1981', region: '牙买加·金斯敦',
    representative: '《One Love》《Redemption Song》《No Woman No Cry》《Get Up Stand Up》',
    summary: '**雷鬼音乐的全球代言人**——第三世界青年的精神偶像。',
    facts: [
      { label: '身份', value: '**歌手 · 词曲作者 · 拉斯塔法运动代言人**' },
      { label: '荣誉', value: '**入选摇滚名人堂 · "20 世纪最重要歌手"票选第 4**' },
      { label: '影响', value: '**雷鬼旗帜 · 第三世界反殖民圣歌**' },
    ],
    sections: [
      { type: 'callout', heading: '《Redemption Song》—— "在自由到来之前"', body: '1977 年 Bob Marley 罹患黑色素瘤（脚趾），1980 年病逝前写下《Redemption Song》——整首歌只有人声与吉他，**"Won\'t you help to sing these songs of freedom"**——成为反殖民与人类解放的永恒圣歌。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1963', era: '起步', event: '成立 The Wailers 三人组' },
      { year: 'AD 1973', era: '全球', event: '《Catch a Fire》——雷鬼走向世界' },
      { year: 'AD 1977', era: '经典', event: '《Exodus》——Rolling Stone 评"20 世纪最佳专辑"' },
      { year: 'AD 1980', era: '终曲', event: '最后一次登台 —— 9 月在匹兹堡' },
      { year: 'AD 1981.5.11', era: '陨落', event: '逝世于黑色素瘤，享年 36' },
    ],
    related: [],
    source: '《Catch a Fire: The Life of Bob Marley》Timothy White',
    imageKeyword: 'bob marley reggae jamaica dreadlocks',
    bgmUrl: DEFAULT_BGM, bgmMood: 'calm',
    tags: ['雷鬼','One Love','拉斯塔法','Redemption'],
    tracks: [
      {
        title: '《One Love》(1977)',
        original: '1977 年《Exodus》',
        duration: '约 2:48',
        note: '"Let\'s get together and feel alright"——雷鬼第一圣歌，联合国采用为和平主题曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1311486591.mp3',
        bgmMood: 'calm',
      },
      {
        title: '《Redemption Song》(1980)',
        original: '1980 年《Uprising》',
        duration: '约 3:47',
        note: '"Emancipate yourselves from mental slavery"——Bob Marley 临终前录制，无伴奏人声 + 木吉他。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22113331.mp3',
        bgmMood: 'calm',
      },
    ],
  },
  {
    id: 'mu-jimmycliff',
    name: '吉米·克里夫',
    westernName: 'Jimmy Cliff',
    category: 'pop', subCategory: 'pop-reggae',
    era: 'AD 1948 ~ 当代', region: '牙买加',
    representative: '《The Harder They Come》《Many Rivers to Cross》',
    summary: '**"雷鬼电影之父"**——《The Harder They Come》定义雷鬼在主流的形象。',
    facts: [
      { label: '身份', value: '**歌手 · 演员 · 雷鬼全球推广大使**' },
      { label: '荣誉', value: '**"雷鬼荣誉大使" · 联合国难民署亲善大使**' },
      { label: '电影', value: '**《The Harder They Come》——雷鬼文化标志**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《The Harder They Come》—— "雷鬼文化的《教父》"', body: '1972 年 Jimmy Cliff 主演兼演唱的电影《The Harder They Come》讲述金斯敦贫民窟青年的挣扎——这首歌成为**雷鬼的"非官方国歌"**，把牙买加文化推到全球视野。' },
    ],
    timeline: [
      { year: 'AD 1948', era: '出生', event: '出生于牙买加 Somerton District' },
      { year: 'AD 1962', era: '起步', event: '首张单曲《Hurricane Hattie》' },
      { year: 'AD 1972', era: '标志', event: '《The Harder They Come》电影与专辑' },
      { year: 'AD 2010', era: '荣誉', event: '入选"摇滚名人堂早期影响奖"' },
    ],
    related: [
      { id: 'mu-bobmarley', title: '鲍勃·马利', reason: '雷鬼双雄' },
    ],
    source: '《The Harder They Come》电影原声',
    imageKeyword: 'jimmy cliff reggae the harder they come',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['雷鬼','牙买加','电影','难民'],
    tracks: [
      {
        title: '《The Harder They Come》(1972)',
        original: '1972 年同名电影原声',
        duration: '约 3:06',
        note: '"The harder they come, the harder they\'ll fall"——雷鬼电影主题曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1509802.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Many Rivers to Cross》(1969/1993)',
        original: '1993 年电影《直到世界尽头》原声',
        duration: '约 4:02',
        note: '"Many rivers to cross, but I can\'t seem to find my way over"——失意者之歌。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1509796.mp3',
        bgmMood: 'calm',
      },
    ],
  },

  // ---- pop-electronic：电子 ----
  {
    id: 'mu-kraftwerk',
    name: '发电站乐队',
    westernName: 'Kraftwerk',
    category: 'pop', subCategory: 'pop-electronic',
    era: 'AD 1970 ~ 当代', region: '德国·杜塞尔多夫',
    representative: '《Autobahn》《The Model》《Computer Love》',
    summary: '**"电子音乐的披头士"**——开创合成器流行的新时代。',
    facts: [
      { label: '成员', value: '**Ralf Hütter · Florian Schneider（已故）**' },
      { label: '荣誉', value: '**"电子音乐发明者" · 摇滚名人堂 2021**' },
      { label: '影响', value: '**House · Techno · EDM · Synth-pop 全部流派源头**' },
    ],
    sections: [
      { type: 'callout', heading: '"我们就是机器人"', body: 'Kraftwerk 用合成器、鼓机、电脑做出"机器人"般精准的音乐，他们台上甚至用仿人机器人代替自己演出——**《The Robots》现场 4 个仿真机器人伴随音乐摆动**。Depeche Mode、Daft Punk 都直接模仿他们的视觉与音乐风格。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1970', era: '起源', event: 'Ralf 与 Florian 在杜塞尔多夫成立' },
      { year: 'AD 1974', era: '突破', event: '《Autobahn》——电子流行开山' },
      { year: 'AD 1978', era: '经典', event: '《The Man-Machine》——合成器流行' },
      { year: 'AD 1981', era: '巅峰', event: '《Computer World》——预测互联网时代' },
    ],
    related: [],
    source: '《Kraftwerk: Man, Machine and Music》Pascal Bussy',
    imageKeyword: 'kraftwerk electronic man machine',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['电子','合成器','机器人','Autobahn'],
    tracks: [
      {
        title: '《Autobahn》(1974)',
        original: '1974 年同名专辑',
        duration: '约 22:43（全曲）/ 3:28（单曲剪辑）',
        note: '1974 年单曲——"我们开车到夜晚"——模拟德国高速公路开车感觉的电子音乐。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1459388981.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《The Model》(1978)',
        original: '1978 年《The Man-Machine》',
        duration: '约 3:39',
        note: '"She\'s a model and she\'s looking good"——英国单曲榜冠军的电子民谣。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1459390394.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-daftpunk',
    name: '蠢朋克',
    westernName: 'Daft Punk',
    category: 'pop', subCategory: 'pop-electronic',
    era: 'AD 1993 ~ 2021', region: '法国·巴黎',
    representative: '《Around the World》《One More Time》《Get Lucky》《Harder Better Faster Stronger》',
    summary: '**戴头盔的电子双雄**——1200 万 + 销量，2021 年解散震动全球。',
    facts: [
      { label: '成员', value: '**Thomas Bangalter · Guy-Manuel de Homem-Christo**' },
      { label: '荣誉', value: '**6 座格莱美 · 戴头盔成为他们的标志**' },
      { label: '影响', value: '**法国电子 + 迪斯科复兴 + 现代 EDM 教父**' },
    ],
    sections: [
      { type: 'paragraph', heading: '两个戴头盔的"机器人"', body: 'Daft Punk 自 1997 年起就以头盔造型出现——早期头盔是廉价摩托车头盔，后期换成镀铬金属机器人头盔。**他们几乎从不在公开场合摘下头盔**——把"自己"藏在角色后面是他们的艺术。2021 年 2 月 22 日通过 YouTube 短片宣布解散，14 分钟视频获 2 亿 + 观看。' },
    ],
    timeline: [
      { year: 'AD 1993', era: '起源', event: '二人组成 · 名字取自《D.I.S.C.O.》歌词' },
      { year: 'AD 1997', era: '成名', event: '《Homework》——"Around the World" MV 循环动画' },
      { year: 'AD 2001', era: '巅峰', event: '《Discovery》——"One More Time" 成派对圣歌' },
      { year: 'AD 2013', era: '复古', event: '《Random Access Memories》——联手 Giorgio Moroder 致敬 70s 迪斯科' },
      { year: 'AD 2021.2.22', era: '解散', event: '《Epilogue》视频宣布解散 · 14 年后重看' },
    ],
    related: [],
    source: '《Daft Punk: We Were the Robots》Pedro Winter',
    imageKeyword: 'daft punk helmets electronic duo',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['电子','头盔','One More Time','Get Lucky'],
    tracks: [
      {
        title: '《One More Time》(2000)',
        original: '2001 年《Discovery》',
        duration: '约 5:20',
        note: '"One more time, we\'re gonna celebrate"——21 世纪迪斯科复兴的开山作。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=17455800.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《Get Lucky》(2013)',
        original: '2013 年《Random Access Memories》',
        duration: '约 6:10',
        note: '联手 Pharrell Williams 与 Nile Rodgers——"Get lucky, we\'ve come too far to give up who we are"——2013 年格莱美年度专辑。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=26349642.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },
  {
    id: 'mu-avicii',
    name: '艾维奇',
    westernName: 'Avicii',
    category: 'pop', subCategory: 'pop-electronic',
    era: 'AD 1989 ~ 2018', region: '瑞典·斯德哥尔摩',
    representative: '《Levels》《Wake Me Up》《Waiting for Love》《The Nights》',
    summary: '**EDM 黄金时代代表**——把电子舞曲推向主流，2018 年逝世震动全球。',
    facts: [
      { label: '本名', value: '**Tim Bergling**' },
      { label: '荣誉', value: '**格莱美最佳舞曲录音 2 次提名**' },
      { label: '影响', value: '**EDM 进入 Billboard 主榜的关键人物**' },
    ],
    sections: [
      { type: 'callout', heading: '2018.4.20 —— "EDM 时代的早逝"', body: '2018 年 4 月 20 日，Avicii 在阿曼马斯喀特自杀，年仅 28。他的死让世界第一次关注 EDM DJ 的心理健康问题——长期睡眠不足、巡演压力、药物依赖。**他的遗产是两支 EP《TIM》和《AVĪCI (01)》**。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 2011', era: '突破', event: '《Levels》——使用 Etta James《Something\'s Got a Hold on Me》采样' },
      { year: 'AD 2013', era: '跨界', event: '《Wake Me Up》——乡村灵魂 + EDM，史诗级跨界' },
      { year: 'AD 2016', era: '退出', event: '宣布无限期退出巡演（健康原因）' },
      { year: 'AD 2018.4.20', era: '陨落', event: '逝世于阿曼，年仅 28' },
      { year: 'AD 2019', era: '遗作', event: '遗作专辑《TIM》发布' },
    ],
    related: [],
    source: '《Avicii: The Life and Music of Tim Bergling》Måns Mosesson',
    imageKeyword: 'avicii edm dj sweden tim bergling',
    bgmUrl: DEFAULT_BGM, bgmMood: 'triumphant',
    tags: ['电子','EDM','Levels','Wake Me Up'],
    tracks: [
      {
        title: '《Levels》(2011)',
        original: '2011 年单曲',
        duration: '约 3:33',
        note: '采样 Etta James "Something\'s Got a Hold on Me"——2011 年派对圣歌。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=28937926.mp3',
        bgmMood: 'triumphant',
      },
      {
        title: '《Wake Me Up》(2013)',
        original: '2013 年《True》',
        duration: '约 4:09',
        note: '"So wake me up when it\'s all over"——联手 Aloe Blacc 的乡村灵魂 + EDM 跨界。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=26546088.mp3',
        bgmMood: 'triumphant',
      },
    ],
  },

  // ---- pop-hiphop：嘻哈 ----
  {
    id: 'mu-tupac',
    name: '图派克·夏库尔',
    westernName: 'Tupac Amaru Shakur',
    category: 'pop', subCategory: 'pop-hiphop',
    era: 'AD 1971 ~ 1996', region: '美国·纽约 / 加利福尼亚',
    representative: '《California Love》《Dear Mama》《Changes》《Hit \'Em Up》',
    summary: '**西海岸说唱之王**——史上最被广泛引用的 rapper。',
    facts: [
      { label: '别称', value: '**2Pac · Makaveli**' },
      { label: '荣誉', value: '**"史上最具影响力 rapper" · 入选摇滚名人堂 2017**' },
      { label: '销量', value: '**全球 7500 万 +**' },
    ],
    sections: [
      { type: 'callout', heading: '1996.9.13 —— "东西海岸之争的标志事件"', body: '1996 年 9 月 7 日图派克在拉斯维加斯被枪击，9 月 13 日不治身亡，年仅 25。**凶手至今未被官方确认**，但粉丝普遍认为是东海岸说唱的策划。**他的死亡标志东西海岸对抗的终结**——嘻哈黄金时代落幕。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1971', era: '出生', event: '出生于纽约东哈莱姆 · 父母均为黑豹党成员' },
      { year: 'AD 1991', era: '出道', event: '首张专辑《2Pacalypse Now》' },
      { year: 'AD 1995', era: '经典', event: '《Me Against the World》——监狱中录制仍登顶 Billboard' },
      { year: 'AD 1996.9.13', era: '陨落', event: '逝世于拉斯维加斯枪击，年仅 25' },
    ],
    related: [
      { id: 'mu-biggie', title: 'Notorious B.I.G.', reason: '东西海岸双雄' },
    ],
    source: '《Tupac: Resurrection》纪录片 ·《LAbyrinth》Randall Sullivan',
    imageKeyword: 'tupac shakur west coast rap',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['嘻哈','西海岸','Dear Mama','Changes'],
    tracks: [
      {
        title: '《California Love》(1995)',
        original: '1995 年《All Eyez on Me》',
        duration: '约 4:45',
        note: '联手 Dr. Dre——"California knows how to party"——加州派对圣歌。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=19375094.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Dear Mama》(1995)',
        original: '1995 年《Me Against the World》',
        duration: '约 4:39',
        note: '"Dear mama, don\'t cry, your baby boy\'s doing fine"——母爱圣歌。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=19375098.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-biggie',
    name: '声名狼藉先生',
    westernName: 'The Notorious B.I.G.',
    category: 'pop', subCategory: 'pop-hiphop',
    era: 'AD 1972 ~ 1997', region: '美国·纽约·布鲁克林',
    representative: '《Juicy》《Big Poppa》《Hypnotize》《Mo Money Mo Problems》',
    summary: '**东海岸说唱之王**——与图派克齐名的"嘻哈黄金时代双雄"。',
    facts: [
      { label: '别称', value: '**Biggie Smalls · Big Poppa**' },
      { label: '荣誉', value: '**《Juicy》《Ready to Die》入选"史上最伟大嘻哈专辑"**' },
      { label: '销量', value: '**全球 2800 万 +**' },
    ],
    sections: [
      { type: 'paragraph', heading: '24 岁早逝的嘻哈诗人', body: 'Biggie 的歌词细节描写能力被誉为"**嘻哈的狄更斯**"——《Juicy》开篇"It was all a dream / I used to read Word Up! magazine"成为最广为人知的说唱开场之一。**他在图派克死后不到 6 个月（1997.3.9）也被枪杀于洛杉矶**，年仅 24。' },
    ],
    timeline: [
      { year: 'AD 1972', era: '出生', event: '出生于纽约布鲁克林' },
      { year: 'AD 1994', era: '出道', event: '首张专辑《Ready to Die》' },
      { year: 'AD 1994', era: '成名', event: '《Juicy》——"It was all a dream"' },
      { year: 'AD 1997.3.9', era: '陨落', event: '被枪杀于洛杉矶，年仅 24' },
      { year: 'AD 1997', era: '遗作', event: '遗作《Life After Death》登顶 Billboard 200' },
    ],
    related: [
      { id: 'mu-tupac', title: '图派克', reason: '东西海岸双雄' },
    ],
    source: '《Ready to Die · An Epic of Survival》Charles Cooper',
    imageKeyword: 'notorious big biggie smalls east coast rap',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['嘻哈','东海岸','Juicy','Big Poppa'],
    tracks: [
      {
        title: '《Juicy》(1994)',
        original: '1994 年《Ready to Die》',
        duration: '约 5:02',
        note: '"It was all a dream"——史上最具标志性开场白之一的说唱歌曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1315168334.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Hypnotize》(1997)',
        original: '1997 年《Life After Death》',
        duration: '约 3:50',
        note: '遗作——"Haaaan, Hypnotize"——BillBoard Hot 100 冠军。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1320329093.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-jayz',
    name: '杰伊-Z',
    westernName: 'Jay-Z',
    category: 'pop', subCategory: 'pop-hiphop',
    era: 'AD 1969 ~ 当代', region: '美国·纽约·布鲁克林',
    representative: '《Empire State of Mind》《99 Problems》《Hard Knock Life》《Crazy in Love》',
    summary: '**嘻哈教父 + 商业帝国**——24 座格莱美，《Empire State of Mind》纽约市歌。',
    facts: [
      { label: '本名', value: '**Shawn Corey Carter**' },
      { label: '荣誉', value: '**24 座格莱美 · 格莱美年度专辑奖**' },
      { label: '商业', value: '**Roc Nation 老板 · Tidal 创始人之一 · 身价 25 亿美元**' },
    ],
    sections: [
      { type: 'paragraph', heading: '从布鲁克林毒贩到亿万富翁', body: 'Jay-Z 童年在布鲁克林 Marcy Projects 长大，11 岁就在街上做小生意。1996 年首张专辑《Reasonable Doubt》让他一举成名。**他老婆 Beyoncé 也是流行天后**——两人合作《Crazy in Love》（2003）。' },
    ],
    timeline: [
      { year: 'AD 1969', era: '出生', event: '出生于布鲁克林 Marcy Projects' },
      { year: 'AD 1996', era: '出道', event: '《Reasonable Doubt》首专' },
      { year: 'AD 2003', era: '巅峰', event: '联手 Beyoncé《Crazy in Love》' },
      { year: 'AD 2009', era: '经典', event: '《Empire State of Mind》——纽约城市之歌' },
      { year: 'AD 2018', era: '传奇', event: '入选摇滚名人堂 · 同年 Meek Mill 案成为抗议象征' },
    ],
    related: [
      { id: 'mu-biggie', title: 'Notorious B.I.G.', reason: '东海岸传承' },
    ],
    source: '《Jay-Z: Decoded》Jay-Z 自传',
    imageKeyword: 'jay-z roc nation brooklyn',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['嘻哈','东海岸','Empire State','商业教父'],
    tracks: [
      {
        title: '《Empire State of Mind》(2009)',
        original: '2009 年《The Blueprint 3》',
        duration: '约 4:36',
        note: '联手 Alicia Keys——"In New York, concrete jungle where dreams are made of"——纽约市歌。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=5103312.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《99 Problems》(2003)',
        original: '2003 年《The Black Album》',
        duration: '约 3:54',
        note: '"I got 99 problems but a [girl] ain\'t one"——美国说唱金曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=18614115.mp3',
        bgmMood: 'tense',
      },
    ],
  },

  // ============================================================
  // 摇滚：补全 3 个空槽位的代表人物
  // ============================================================

  // ---- rock-heavy-metal：重金属 ----
  {
    id: 'mu-blacksabbath',
    name: '黑色安息日',
    westernName: 'Black Sabbath',
    category: 'rock', subCategory: 'rock-heavy-metal',
    era: 'AD 1968 ~ 当代', region: '英国·伯明翰',
    representative: '《Paranoid》《Iron Man》《War Pigs》《Black Sabbath》',
    summary: '**重金属的"创世乐队"**——1970 年同名专辑被公认为第一张重金属专辑。',
    facts: [
      { label: '成员', value: '**Ozzy Osbourne · Tony Iommi · Geezer Butler · Bill Ward**' },
      { label: '荣誉', value: '**"重金属创世乐队" · 摇滚名人堂 2006**' },
      { label: '影响', value: '**几乎所有金属子流派的源头**' },
    ],
    sections: [
      { type: 'callout', heading: '"降调"（Drop Tuning）的发明', body: '1970 年同名专辑录制时吉他手 Tony Iommi 在工厂事故中失去两根指尖，**他被迫把吉他降调半音或全音**，让按弦更容易——这一发明被后人称为"**降调（Drop Tuning）**"，它让吉他音色更厚重、更暗、更"金属"，**成为后世整个重金属家族的音色基础**。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1968', era: '起源', event: '伯明翰 Aston 成立 · 当时叫 Earth' },
      { year: 'AD 1970.2.13', era: '创世', event: '《Black Sabbath》同名专辑发行 —— 第一张重金属专辑' },
      { year: 'AD 1970.9', era: '巅峰', event: '《Paranoid》——首次登顶英国榜' },
      { year: 'AD 1979', era: '转折', event: 'Ozzy 离队 · 重组乐队 Dio 时期' },
    ],
    related: [
      { id: 'mu-ledzeppelin', title: '齐柏林飞艇', reason: '同代英国硬摇滚 / 重金属' },
    ],
    source: '《Black Sabbath: Symptom of the Universe》Mick Wall',
    imageKeyword: 'black sabbath ozzy osbourne 1970',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['重金属','伯明翰','降调','Paranoid'],
    tracks: [
      {
        title: '《Paranoid》(1970)',
        original: '1970 年《Paranoid》专辑',
        duration: '约 2:48',
        note: '"Finished with my woman \'cause she couldn\'t help me with my mind"——重金属首支英国榜冠军。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=16837123.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Iron Man》(1970)',
        original: '1970 年《Paranoid》专辑',
        duration: '约 5:56',
        note: '"I am Iron Man!"——重金属圣歌之一。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=16837173.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-ironmaiden',
    name: '铁娘子',
    westernName: 'Iron Maiden',
    category: 'rock', subCategory: 'rock-heavy-metal',
    era: 'AD 1975 ~ 当代', region: '英国·伦敦',
    representative: '《The Number of the Beast》《Run to the Hills》《Hallowed Be Thy Name》',
    summary: '**"新英国重金属新浪潮"代表**——金属标志 Eddie 是他们的视觉符号。',
    facts: [
      { label: '成员', value: '**Bruce Dickinson（1981-1993, 1999-）· Steve Harris（创始人）**' },
      { label: '荣誉', value: '**全球 1.3 亿 + 销量 · 不插电流行度第一的金属乐队**' },
      { label: '标志', value: '**骷髅吉祥物 Eddie · "三道闪电"' },
    ],
    sections: [
      { type: 'paragraph', heading: '铁娘子的"Eddie"吉祥物', body: 'Iron Maiden 每张专辑封面都出现他们的骷髅吉祥物"**Eddie**"——这个从 1980 年首张专辑开始就伴随他们的"家伙"，让 Iron Maiden 成为**视觉辨识度最高的金属乐队**。' },
    ],
    timeline: [
      { year: 'AD 1975', era: '起源', event: 'Steve Harris 在伦敦成立' },
      { year: 'AD 1982', era: '巅峰', event: '《The Number of the Beast》——首次登顶英国榜' },
      { year: 'AD 1988', era: '标志', event: '《Seventh Son of a Seventh Son》' },
      { year: 'AD 2015', era: '图腾', event: 'Bruce Dickinson《The Book of Souls》——首次登顶美国榜' },
    ],
    related: [],
    source: '《Iron Maiden: The Ultimate Unauthorized History》Neil Daniels',
    imageKeyword: 'iron maiden eddie mascot metal',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['重金属','新英国重金属新浪潮','Eddie','Number of the Beast'],
    tracks: [
      {
        title: '《The Number of the Beast》(1982)',
        original: '1982 年同名专辑',
        duration: '约 4:51',
        note: '"Six six six, the number of the beast"——金属圣歌之一，被宗教右翼攻击。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22449177.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Run to the Hills》(1982)',
        original: '1982 年同名专辑',
        duration: '约 3:54',
        note: '"Run to the hills, run for your lives"——讲述殖民者与原住民冲突的史诗金属。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1462979.mp3',
        bgmMood: 'epic',
      },
    ],
  },
  {
    id: 'mu-metallica',
    name: '金属乐队',
    westernName: 'Metallica',
    category: 'rock', subCategory: 'rock-heavy-metal',
    era: 'AD 1981 ~ 当代', region: '美国·加利福尼亚 / 丹麦',
    representative: '《Enter Sandman》《Master of Puppets》《Nothing Else Matters》《One》',
    summary: '**激流金属 + 全球最卖座的金属乐队**——1.25 亿 + 销量。',
    facts: [
      { label: '成员', value: '**James Hetfield · Lars Ulrich · Kirk Hammett · Robert Trujillo**' },
      { label: '荣誉', value: '**9 座格莱美 · 摇滚名人堂 2009**' },
      { label: '销量', value: '**全球 1.25 亿 + · 1991 年同名黑专辑 3200 万**' },
    ],
    sections: [
      { type: 'paragraph', heading: '1991《Metallica》（黑专辑）—— 金属进入主流', body: '1991 年《Metallica》（黑色封面）首次把节奏与旋律融为一体——**单《Enter Sandman》就成为美国学校音乐课必教的金属作品**。它在 Billboard 200 停留 281 周，但**激流金属老粉骂它"太商业"**——从此 Metallica 内部矛盾不断。' },
    ],
    timeline: [
      { year: 'AD 1981', era: '起源', event: 'Lars Ulrich 与 James Hetfield 在洛杉矶成立' },
      { year: 'AD 1986', era: '巅峰', event: '《Master of Puppets》——激流金属圣杯' },
      { year: 'AD 1991', era: '跨界', event: '《Metallica》（黑专辑）——首次登顶 Billboard' },
      { year: 'AD 1991', era: '争议', event: '《One》MV 首次在 MTV 大量播出 · 引发争议' },
      { year: 'AD 2009', era: '殿堂', event: '入选摇滚名人堂 · 主音吉他手有 30+ 任' },
    ],
    related: [],
    source: '《Metallica: This Monster Lives》Joe Berlinger',
    imageKeyword: 'metallica band 1991 black album',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['重金属','激流金属','Enter Sandman','Master of Puppets'],
    tracks: [
      {
        title: '《Enter Sandman》(1991)',
        original: '1991 年《Metallica》',
        duration: '约 5:31',
        note: '"Exit light, enter night"——重金属进入主流的开门曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1696812.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Master of Puppets》(1986)',
        original: '1986 年同名专辑',
        duration: '约 8:35',
        note: '激流金属的"圣杯"——"Master of puppets I\'m pulling your strings"——8 分钟技术巅峰。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21162407.mp3',
        bgmMood: 'tense',
      },
    ],
  },

  // ---- rock-punk：朋克 ----
  {
    id: 'mu-ramones',
    name: '雷蒙斯',
    westernName: 'Ramones',
    category: 'rock', subCategory: 'rock-punk',
    era: 'AD 1974 ~ 1996', region: '美国·纽约·皇后区',
    representative: '《Blitzkrieg Bop》《Sheena Is a Punk Rocker》《I Wanna Be Sedated》',
    summary: '**美国朋克的开山乐队**——CBGB 舞台上永远的"1-2-3-4"。',
    facts: [
      { label: '成员', value: '**Joey Ramone · Johnny Ramone · Dee Dee Ramone · Tommy Ramone**' },
      { label: '荣誉', value: '**摇滚名人堂 2002**' },
      { label: '影响', value: '**几乎所有美国朋克与流行朋克的源头**' },
    ],
    sections: [
      { type: 'paragraph', heading: '"Hey! Ho! Let\'s Go!"', body: 'Ramones 的舞台美学极其简朴——皮夹克、紧身牛仔裤、运动鞋——**没有任何装饰**。他们的歌平均 2 分钟，全部只有三个和弦，但《Blitzkrieg Bop》（1976）开篇的"**Hey! Ho! Let\'s Go!**"成为**全世界体育场的通用合唱**。' },
    ],
    timeline: [
      { year: 'AD 1974', era: '起源', event: '在纽约皇后区 Forest Hills 成立' },
      { year: 'AD 1976', era: '成名', event: '《Ramones》首专 · "Blitzkrieg Bop"' },
      { year: 'AD 1977', era: '巅峰', event: '《Rocket to Russia》' },
      { year: 'AD 1996', era: '解散', event: 'Joey Ramone 因淋巴瘤逝世，乐队解散' },
      { year: 'AD 2002', era: '殿堂', event: '入选摇滚名人堂' },
    ],
    related: [
      { id: 'mu-sexpistols', title: 'Sex Pistols', reason: '美英朋克双雄' },
    ],
    source: '《Ramones: An American Band》Jim Bessman',
    imageKeyword: 'ramones punk rock queens nyc',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['朋克','CBGB','Blitzkrieg','皮夹克'],
    tracks: [
      {
        title: '《Blitzkrieg Bop》(1976)',
        original: '1976 年同名首专',
        duration: '约 2:12',
        note: '"Hey! Ho! Let\'s Go!"——体育场通用合唱。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=20259898.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《I Wanna Be Sedated》(1978)',
        original: '1978 年《Road to Ruin》',
        duration: '约 2:29',
        note: '"Twenty-twenty-twenty four hours to go"——巡演路上的精神崩溃。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1299125780.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-sexpistols',
    name: '性手枪',
    westernName: 'Sex Pistols',
    category: 'rock', subCategory: 'rock-punk',
    era: 'AD 1975 ~ 1978', region: '英国·伦敦',
    representative: '《Anarchy in the U.K.》《God Save the Queen》《Pretty Vacant》',
    summary: '**英国朋克的反叛旗帜**——2 年内从零到被英国广播公司禁播。',
    facts: [
      { label: '成员', value: '**Johnny Rotten · Steve Jones · Sid Vicious（已故）· Glen Matlock · Paul Cook**' },
      { label: '寿命', value: '**1975-1978 · 仅 2 年半 · 仅 1 张录音室专辑**' },
      { label: '影响', value: '**英国朋克 = Sex Pistols**' },
    ],
    sections: [
      { type: 'callout', heading: '《God Save the Queen》—— 1977 年英国最危险歌曲', body: '1977 年 Sex Pistols 在英国女王登基 25 周年之际发行单曲《God Save the Queen》——歌词"I am the anti-Christ / I am an anarchist"——BBC 全面禁播，**但它仍然冲到英国榜第 2 名**（官方榜第 1 是 Rod Stewart《I Don\'t Want to Talk About It》——但民间认为是 Sex Pistols 才是真正的冠军）。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1975', era: '起源', event: 'Malcolm McLaren 在伦敦组建' },
      { year: 'AD 1976', era: '事件', event: '女王母亲马车经过电视直播时 Johnny 骂脏话——乐队被解雇' },
      { year: 'AD 1977', era: '巅峰', event: '《God Save the Queen》——BBC 禁播 · 实际第 1' },
      { year: 'AD 1977', era: '首专', event: '《Never Mind the Bollocks, Here\'s the Sex Pistols》' },
      { year: 'AD 1978', era: '解散', event: 'Sid Vicious 因谋杀女友入狱 · 乐队解散' },
    ],
    related: [
      { id: 'mu-ramones', title: 'Ramones', reason: '美英朋克双雄' },
    ],
    source: '《England\'s Dreaming》Jon Savage ·《Sex Pistols: The Filth and the Fury》',
    imageKeyword: 'sex pistols punk god save the queen',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['朋克','英国','God Save the Queen','禁播'],
    tracks: [
      {
        title: '《Anarchy in the U.K.》(1976)',
        original: '1976 年首支单曲',
        duration: '约 3:31',
        note: '"I am an antichrist, I am an anarchist"——英国朋克的开篇声明。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21706813.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《God Save the Queen》(1977)',
        original: '1977 年同名专辑',
        duration: '约 3:18',
        note: '"God save the Queen, she ain\'t no human being"——BBC 禁播，但仍冲到英国榜第 2。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22475134.mp3',
        bgmMood: 'tense',
      },
    ],
  },
  {
    id: 'mu-theclash',
    name: '冲撞乐队',
    westernName: 'The Clash',
    category: 'rock', subCategory: 'rock-punk',
    era: 'AD 1976 ~ 1986', region: '英国·伦敦',
    representative: '《London Calling》《Should I Stay or Should I Go》《Rock the Casbah》',
    summary: '**"唯一值得尊敬的朋克乐队"**——把朋克与雷鬼、Ska、摇滚乐融为一体。',
    facts: [
      { label: '成员', value: '**Joe Strummer（已故）· Mick Jones · Paul Simonon · Topper Headon**' },
      { label: '荣誉', value: '**入选摇滚名人堂 2003 · Rolling Stone 评"史上第 28 大艺人"**' },
      { label: '风格', value: '**朋克 + 雷鬼 + Ska + Funk + Hip-Hop**' },
    ],
    sections: [
      { type: 'paragraph', heading: '《London Calling》—— "朋克与摇滚的桥梁"', body: '1979 年《London Calling》被 Rolling Stone 评为"**20 世纪最伟大专辑第 8 名**"——它不只是一张朋克专辑，**它把雷鬼、Ska、Funk、摇滚融为一体**，直接影响了 U2、Green Day、Rage Against the Machine。' },
    ],
    timeline: [
      { year: 'AD 1976', era: '起源', event: '伦敦成立' },
      { year: 'AD 1977', era: '首专', event: '《The Clash》同名首专' },
      { year: 'AD 1979', era: '巅峰', event: '《London Calling》——双专辑 · 20 世纪经典' },
      { year: 'AD 1982', era: '跨界', event: '《Combat Rock》——"Should I Stay or Should I Go"' },
      { year: 'AD 1986', era: '解散', event: 'Joe Strummer 与 Mick Jones 矛盾 · 乐队解散' },
    ],
    related: [
      { id: 'mu-sexpistols', title: 'Sex Pistols', reason: '英国朋克双雄' },
    ],
    source: '《The Clash: The Only Band That Mattered》Jon Wide',
    imageKeyword: 'the clash london calling punk',
    bgmUrl: DEFAULT_BGM, bgmMood: 'tense',
    tags: ['朋克','London Calling','雷鬼融合','Rock the Casbah'],
    tracks: [
      {
        title: '《London Calling》(1979)',
        original: '1979 年同名专辑',
        duration: '约 3:20',
        note: '"London calling to the faraway towns"——朋克经典，史诗开场。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=19578239.mp3',
        bgmMood: 'tense',
      },
      {
        title: '《Should I Stay or Should I Go》(1981)',
        original: '1981 年《Combat Rock》',
        duration: '约 3:08',
        note: '"Should I stay or should I go?"——80 年代末复古回潮再次走红。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=19576970.mp3',
        bgmMood: 'tense',
      },
    ],
  },

  // ---- rock-post-rock：后摇 ----
  {
    id: 'mu-sigurros',
    name: '西格尔·罗斯',
    westernName: 'Sigur Rós',
    category: 'rock', subCategory: 'rock-post-rock',
    era: 'AD 1994 ~ 当代', region: '冰岛·雷克雅未克',
    representative: '《Hoppípolla》《Svefn-g-englar》《Glósóli》《Festival》',
    summary: '**冰岛后摇的天籁之声**——用自创 Hopelandic 语言营造极光般的氛围。',
    facts: [
      { label: '成员', value: '**Jónsi（主唱兼吉他）· Georg Hólm · Orri Páll Dýrason（已离开）**' },
      { label: '荣誉', value: '**冰岛国宝 · 北欧最伟大后摇乐队**' },
      { label: '特色', value: '**Hopelandic 自创语言 · 用小提琴弓拉吉他**' },
    ],
    sections: [
      { type: 'callout', heading: '"Hopelandic" —— 冰岛后摇的"无词之词"', body: 'Sigur Rós 的歌词大部分是**他们自创的"希望语言"（Hopelandic）**——没有具体含义，**只是用冰岛语的发音方式创造氛围**。这意味着他们可以唱日语、英语、韩语听众听不懂的内容，**但感受完全相同**——这是后摇"纯音乐"美学的极致表现。', variant: 'info' },
    ],
    timeline: [
      { year: 'AD 1994', era: '起源', event: 'Jónsi 在冰岛雷克雅未克成立' },
      { year: 'AD 1999', era: '突破', event: '《Ágætis byrjun》——首次国际关注' },
      { year: 'AD 2002', era: '经典', event: '《()》（无名专辑）' },
      { year: 'AD 2005', era: '巅峰', event: '《Takk...》——"Hoppípolla" 成全球广告热门' },
    ],
    related: [],
    source: '《Sigur Rós: Heima》纪录片 ·《Route One》摄影集',
    imageKeyword: 'sigur ros iceland post rock jonsi',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['后摇','冰岛','Hoppípolla','Hopelandic'],
    tracks: [
      {
        title: '《Hoppípolla》(2005)',
        original: '2005 年《Takk...》',
        duration: '约 4:28',
        note: '"Og ég fann þig"（我找到了你）——冰岛最知名流行单曲，世界各地广告片头。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=4278804.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Svefn-g-englar》(1999)',
        original: '1999 年《Ágætis byrjun》',
        duration: '约 10:05',
        note: '"Sleepwalking angels"——10 分钟渐变氛围，后摇经典入门曲。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=22063111.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-mogwai',
    name: '摩艾',
    westernName: 'Mogwai',
    category: 'rock', subCategory: 'rock-post-rock',
    era: 'AD 1995 ~ 当代', region: '苏格兰·格拉斯哥',
    representative: '《Mogwai Fear Satan》《Take Me Somewhere Nice》《Black Spider》《Auto Rock》',
    summary: '**苏格兰后摇的"安静与爆裂"代表**——电影配乐大师。',
    facts: [
      { label: '成员', value: '**Stuart Braithwaite · Barry Burns · Dominic Aitchison · Martin Bulloch**' },
      { label: '荣誉', value: '**苏格兰后摇代表 · 多张电影配乐**' },
      { label: '特色', value: '**"安静-爆裂"动态反差 · 噪音美学**' },
    ],
    sections: [
      { type: 'paragraph', heading: '从《迷幻列车》到《Zidane》', body: 'Mogwai 名字来自电影《小精灵》（Gremlins）的怪生物——意为"莫霍克"。他们给《迷幻列车》（1996）、《迷失》（2007）、《突袭》（2011）、《齐达内》（2006）等无数电影做配乐——**他们是电影配乐领域最被广泛使用的后摇乐队**。' },
    ],
    timeline: [
      { year: 'AD 1995', era: '起源', event: 'Stuart Braithwaite 在格拉斯哥成立' },
      { year: 'AD 1997', era: '首专', event: '《Mogwai Young Team》——苏格尔后摇开山' },
      { year: 'AD 2006', era: '转型', event: '电影《Zidane: A 21st Century Portrait》全 90 分钟配乐' },
      { year: 'AD 2011', era: '巅峰', event: '《Hardcore Will Never Die, But You Will》' },
    ],
    related: [],
    source: '《Mogwai: The Quietus Interview》',
    imageKeyword: 'mogwai glasgow post rock scottish',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['后摇','苏格兰','电影配乐','噪音美学'],
    tracks: [
      {
        title: '《Mogwai Fear Satan》(1997)',
        original: '1997 年《Mogwai Young Team》',
        duration: '约 18:01',
        note: '18 分钟从安静钢琴到失真音墙的爆发——后摇的"教科书级"动态反差。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21257417.mp3',
        bgmMood: 'mysterious',
      },
      {
        title: '《Take Me Somewhere Nice》(1999)',
        original: '1999 年《Come On Die Young》',
        duration: '约 6:57',
        note: '"Take me somewhere nice"——后摇美学 + 失真人声 + 慢板钢琴。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=21257389.mp3',
        bgmMood: 'mysterious',
      },
    ],
  },
  {
    id: 'mu-explosionsinthesky',
    name: '天空中的爆炸',
    westernName: 'Explosions in the Sky',
    category: 'rock', subCategory: 'rock-post-rock',
    era: 'AD 1999 ~ 当代', region: '美国·德克萨斯州',
    representative: '《Your Hand in Mine》《First Breath After Coma》《The Only Moment We Were Alone》《Post Coitum》',
    summary: '**美国后摇的代表**——《Friday Night Lights》电影配乐一举成名。',
    facts: [
      { label: '成员', value: '**Munaf Rayani · Mark T. Smith · Michael James · Chris Hrasky**' },
      { label: '荣誉', value: '**美国后摇代表 · 多部电影电视剧配乐**' },
      { label: '特色', value: '**"纯器乐 + 无主唱" · 延音吉他 · "希望感"' },
    ],
    sections: [
      { type: 'paragraph', heading: '"美国青春的 OST"', body: 'Explosions in the Sky 从不唱一个字——他们用吉他、贝斯、鼓做出**美国青春电影最常用的配乐**。他们的《Your Hand in Mine》被选为电影《Friday Night Lights》（2004）主题曲，**从此成为美国高中体育纪录片"标配"**。' },
    ],
    timeline: [
      { year: 'AD 1999', era: '起源', event: '在德州米德兰（Midland）成立 · 最初叫 Breaker Morant' },
      { year: 'AD 2003', era: '突破', event: '《The Earth Is Not a Cold Dead Place》——美国后摇里程碑' },
      { year: 'AD 2004', era: '标志', event: '《Friday Night Lights》电影原声' },
      { year: 'AD 2007', era: '巅峰', event: '《All of a Sudden I Miss Everyone》' },
    ],
    related: [],
    source: '《Explosions in the Sky: The Earth Is Not a Cold Dead Place (20th Anniversary)》',
    imageKeyword: 'explosions in the sky texas post rock',
    bgmUrl: DEFAULT_BGM, bgmMood: 'mysterious',
    tags: ['后摇','德州','Friday Night Lights','纯器乐'],
    tracks: [
      {
        title: '《Your Hand in Mine》(2003)',
        original: '2003 年《The Earth Is Not a Cold Dead Place》',
        duration: '约 7:08',
        note: '7 分钟延音吉他慢板——美国青春电影主题曲标配。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=1426959448.mp3',
        bgmMood: 'epic',
      },
      {
        title: '《First Breath After Coma》(2003)',
        original: '2003 年《The Earth Is Not a Cold Dead Place》',
        duration: '约 7:21',
        note: '"First breath after coma"——昏迷后第一口呼吸般的渐强。',
        audioUrl: 'https://music.163.com/song/media/outer/url?id=17670028.mp3',
        bgmMood: 'epic',
      },
    ],
  },
]