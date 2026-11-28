/**
 * 卡片生成器：从已有数据自动生成 Q→A 卡片
 *
 * 应用 Nicky Case 方法：每张卡片只问一个问题（"小、相互联系、富有意义"）。
 * 13 种 kind 各有专属模板，缺数据时跳过（不强行生成空白卡）。
 */
import type { CardKind, NewCardInput } from '@/types/flashcards'
import erasData from '@/data/eras.json'
import eventsData from '@/data/events.json'
import peopleData from '@/data/people.json'
import poemsDataJson from '@/data/poems.json'
import { MYTHOLOGIES as mythologies } from '@/data/mythologies'
import { THINKERS } from '@/data/allThoughts'
import { RELIGIONS } from '@/data/allReligion'
import { TECHNOLOGIES } from '@/data/allTechnology'
import { MAJOR_WARS } from '@/data/majorWars'
import cultureEventsData from '@/data/culture-events.json'
import westernArtData from '@/data/western-art-60-lessons.json'
import worldHistoryData from '@/data/youth-world-history.json'
import { ALL_GEO_FEATURES } from '@/data/geographic-features'
import civilizationsComparisonData from '@/data/civilizations-comparison.json'
import { TRADITIONS } from '@/data/traditions'
import { MUSIC } from '@/data/allMusic'

const eras = erasData as any[]
const events = eventsData as any[]
const people = peopleData as any[]
const poems = (poemsDataJson as any).poems as any[]
const cultureEvents = cultureEventsData as any[]
const westernArt = (westernArtData as any).lessons as any[]

/** slugify：把"中文 + 数字"标题变成 id-friendly slug
 *  - 保留中文字符 / 字母 / 数字 / _ / -
 *  - 其他字符变 -
 *  - 首尾 - 去掉
 *  - 截断 40 字符（防止 id 过长）
 */
function slugifyTitle(s: string): string {
  return s
    .replace(/[^\w一-龥-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
}

/** 把 eras.quickEvents[] flatMap 出所有 quickEvent，并为每条附加稳定 id + eraId */
const quickEventsAll = eras.flatMap(e =>
  (e.quickEvents ?? []).map((q: any) => ({
    ...q,
    id: `quickEvent:${e.id}:${q.year}:${slugifyTitle(q.title)}`,
    eraId: e.id,
    eraName: e.name,
  })),
)
const worldHistory = (worldHistoryData as any).lessons as any[]
const civilizations = (civilizationsComparisonData as any).sections as any[]
const traditionsData = TRADITIONS as any[]
const musicItems = MUSIC as any[]

/**
 * 朝代/帝国都城映射表（id → 中文都城名）
 * eras.json 里只有坐标没有城市名，这里补全所有朝代/帝国的核心都城
 */
const CAPITAL_NAMES: Record<string, string> = {
  // 中国主要朝代
  'qin': '咸阳',
  'han-west': '长安',
  'han-east': '洛阳',
  'tang': '长安',
  'song-north': '东京（开封）',
  'song-south': '临安（杭州）',
  'yuan': '大都（北京）',
  'ming': '南京→北京',
  'qing': '北京',
  'spring-autumn': '多国都城（诸侯林立）',
  'three-kingdoms': '洛阳/成都/建业（魏蜀吴各有都城）',
  'jin-west': '洛阳',
  'southern-northern': '多变（平城/洛阳/建康）',
  'sui': '大兴（长安）',
  'five-dynasties': '多变（开封为主）',
  'ming-pre': '南京',
  // 世界主要帝国
  'rome-republic': '罗马',
  'rome-empire': '罗马 / 君士坦丁堡',
  'byzantine': '君士坦丁堡（今伊斯坦布尔）',
  'arab-caliphate': '麦加 / 巴格达',
  'ottoman': '伊斯坦布尔',
  'mongol-empire': '哈拉和林',
  'persia-safavid': '伊斯法罕',
  'british-empire': '伦敦',
  'ancient-egypt': '孟菲斯 / 底比斯',
  'persia': '波斯波利斯',
  'macedonia': '佩拉',
  'france': '巴黎',
  'japan': '京都 → 东京',
  'mughal': '阿格拉 → 德里',
  'aztec': '特诺奇蒂特兰',
  'colonial-america': '费城 / 华盛顿',
  'holy-roman': '维也纳（哈布斯堡）',
  'prussia': '柏林',
  'italy-rome-republic': '罗马',
  'spain': '马德里',
  'netherlands': '阿姆斯特丹',
  'venice': '威尼斯',
  'ghana-empire': '库姆比萨利赫',
}

/** 通用工具：年份格式化（公元前/公元后） */
function fmtYear(y: number): string {
  if (y < 0) return `公元前${Math.abs(y)}年`
  return `公元${y}年`
}
function fmtYearRange(s: number, e: number): string {
  return `${fmtYear(s)} — ${fmtYear(e)}`
}

/** 提取字符串前 N 个字（去除 markdown 标记） */
function trimText(s: string | undefined | null, max = 60): string {
  if (!s) return ''
  return String(s).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim().slice(0, max)
}

/** ========== Era 朝代 ========== */
function genEraCards(era: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, name, shortDesc, description, keyPoints = [], startYear, endYear, capital } = era
  const yearRange = (startYear != null && endYear != null) ? fmtYearRange(startYear, endYear) : ''

  if (yearRange) {
    out.push({ source: { kind: 'era', id }, template: 'era:年份', meta: '时间',
      front: `${name} 始于哪一年？亡于哪一年？`,
      back: yearRange })
  }
  if (capital) {
    // 优先用 CAPITAL_NAMES 表（更准确：城市名而非坐标）
    const capitalName = CAPITAL_NAMES[id] || (Array.isArray(capital) ? null : capital)
    if (capitalName) {
      out.push({
        source: { kind: 'era', id }, template: 'era:都城',
        meta: '都城',
        front: `${name} 的都城是哪里？`,
        back: capitalName,
        imageKeyword: `${name} ${capitalName} 古地图`,
      })
    } else if (Array.isArray(capital)) {
      // 兜底：用坐标 + 地理描述
      const [lng, lat] = capital
      out.push({
        source: { kind: 'era', id }, template: 'era:都城坐标',
        meta: '都城 · 位置',
        front: `${name} 的都城大致位于今天的哪里？`,
        back: `${name} 都城坐标：约 ${lat.toFixed(1)}°N, ${lng.toFixed(1)}°E`,
        imageKeyword: `${name} 都城 古地图`,
      })
    }
  }
  // 短简介（≤ 60 字）作为"一句话定义"卡片
  if (shortDesc) {
    out.push({ source: { kind: 'era', id }, template: 'era:一句话', meta: '一句话',
      front: `${name} 是个什么样的朝代/文明？`,
      back: trimText(shortDesc, 60),
      imageKeyword: `${name} 古画` })
  }
  keyPoints.slice(0, 3).forEach((kp: string, i: number) => {
    const clean = trimText(kp, 60)
    if (!clean) return
    out.push({ source: { kind: 'era', id }, template: `era:要点${i+1}`, meta: `要点 ${i+1}`,
      front: `${name} 的核心要点之一是什么？`,
      back: clean,
      imageKeyword: `${name} 古画` })
  })
  return out
}

/** ========== Event 事件 ========== */
function genEventCards(ev: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, title, year, category, importance, description, country } = ev
  if (year != null) {
    out.push({ source: { kind: 'event', id }, template: 'event:年份', meta: fmtYear(year),
      front: `${title} 发生于哪一年？`,
      back: fmtYear(year) })
  }
  if (category) {
    out.push({ source: { kind: 'event', id }, template: 'event:类别', meta: category,
      front: `${title} 属于哪一类历史事件？`,
      back: `${category} 类事件` })
  }
  if (importance) {
    out.push({ source: { kind: 'event', id }, template: 'event:重要性', meta: '重要性',
      front: `${title} 在历史中的重要性等级？`,
      back: `${importance} / 3（1=一般，3=重要）` })
  }
  if (Array.isArray(country) && country.length > 0) {
    out.push({ source: { kind: 'event', id }, template: 'event:国家', meta: country.join('、'),
      front: `${title} 涉及哪些国家？`,
      back: country.join('、') })
  }
  // 一句话简介（≤ 60 字）作为"事件是什么"卡片
  if (description) {
    out.push({ source: { kind: 'event', id }, template: 'event:一句话', meta: '一句话',
      front: `${title} 是什么事件？`,
      back: trimText(description, 60) })
  }
  return out
}

/** ========== Figure 人物 ========== */
function genFigureCards(fig: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, name, role, eraIds = [], birthYear, deathYear, description, relatedFigureIds = [], culturalWorks = [] } = fig
  const yearRange = (birthYear != null && deathYear != null) ? fmtYearRange(birthYear, deathYear) : ''

  // 所属朝代（用中文名）
  if (eraIds.length > 0) {
    const eraNames = eraIds.map((eid: string) => eras.find((e: any) => e.id === eid)?.name).filter(Boolean)
    if (eraNames.length > 0) {
      out.push({ source: { kind: 'figure', id }, template: 'figure:朝代', meta: eraNames.join('、'),
        front: `${name} 属于哪个朝代/文明？`,
        back: eraNames.join('、') })
    }
  }

  if (yearRange) {
    out.push({ source: { kind: 'figure', id }, template: 'figure:生卒年', meta: yearRange,
      front: `${name} 生于何时、卒于何时？`,
      back: yearRange })
  }

  if (role) {
    out.push({ source: { kind: 'figure', id }, template: 'figure:身份', meta: role,
      front: `${name} 是谁？做什么的？`,
      back: role,
      imageKeyword: `${name} 古画肖像` })
  }

  // 关系：取核心的君臣/师承/对手（最多 2 条）
  relatedFigureIds.slice(0, 2).forEach((rel: any, i: number) => {
    const other = people.find((p: any) => p.id === rel.id)
    if (!other) return
    const relLabel: Record<string, string> = {
      mentor: '师承', subject: '君臣', rival: '对手',
      successor: '传承', contemporary: '同代', family: '家族',
    }
    const label = relLabel[rel.type] || rel.type
    out.push({ source: { kind: 'figure', id }, template: `figure:关系${i+1}`, meta: label,
      front: `${name} 与 ${other.name} 是什么关系？`,
      back: `${label}（${other.name}）` })
  })

  if (culturalWorks.length > 0) {
    out.push({ source: { kind: 'figure', id }, template: 'figure:作品', meta: culturalWorks[0],
      front: `${name} 的代表作品是？`,
      back: culturalWorks.join('、') })
  }
  return out
}

/** ========== Poem 诗词 ========== */
function genPoemCards(poem: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, title, author, dynasty, category, lines = [] } = poem
  if (author) {
    out.push({ source: { kind: 'poem', id }, template: 'poem:作者', meta: author,
      front: `《${title}》的作者是谁？`,
      back: `《${title}》由【${author}】创作，所属朝代：${dynasty || '不详'}。` })
  }
  if (lines[0]) {
    out.push({ source: { kind: 'poem', id }, template: 'poem:首句', meta: '首句',
      front: `《${title}》的第一句是什么？`,
      back: `《${title}》首句：${lines[0]}。` })
  }
  if (category) {
    out.push({ source: { kind: 'poem', id }, template: 'poem:类别', meta: category,
      front: `《${title}》属于哪一类诗？`,
      back: `《${title}》是【${category}】类作品。${author ? `作者 ${author}。` : ''}` })
  }
  if (lines.length > 1) {
    const lastLine = lines[lines.length - 1]
    out.push({ source: { kind: 'poem', id }, template: 'poem:末句', meta: '末句',
      front: `《${title}》的最后一句是什么？`,
      back: `《${title}》末句：${lastLine}。` })
  }
  return out
}

/** ========== Myth 神话 ========== */
function genMythCards(myth: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, title, civilization, category, summary, characters = [] } = myth
  if (civilization) {
    out.push({ source: { kind: 'myth', id }, template: 'myth:文明', meta: civilization,
      front: `${title} 属于哪个文明的神话？`,
      back: `${title} 是【${civilization}】神话，类别：${category || '未分类'}。` })
  }
  if (characters.length > 0) {
    out.push({ source: { kind: 'myth', id }, template: 'myth:角色', meta: characters.slice(0,2).join('、'),
      front: `${title} 中有哪些主要角色？`,
      back: `${title} 的主要角色：${characters.slice(0, 4).join('、')}。` })
  }
  if (summary) {
    out.push({ source: { kind: 'myth', id }, template: 'myth:概要', meta: '概要',
      front: `${title} 是关于什么的？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** ========== Thought 思想家 ========== */
function genThoughtCards(t: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, name, school, era, summary } = t
  if (school) {
    out.push({ source: { kind: 'thought', id }, template: 'thought:学派', meta: school,
      front: `${name} 属于哪个学派？`,
      back: `${name}：【${school}】学派思想家。${trimText(summary, 60)}` })
  }
  if (era) {
    out.push({ source: { kind: 'thought', id }, template: 'thought:时代', meta: era,
      front: `${name} 生活在什么时代？`,
      back: `${name}（${era}）：${school || ''}。${trimText(summary, 50)}` })
  }
  if (summary) {
    out.push({ source: { kind: 'thought', id }, template: 'thought:简述', meta: '简述',
      front: `${name} 的核心主张是什么？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** ========== Religion 宗教 ========== */
function genReligionCards(r: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, name, founder, era, summary } = r
  if (founder) {
    out.push({ source: { kind: 'religion', id }, template: 'religion:创始人', meta: founder,
      front: `${name} 的创始人是谁？`,
      back: `${name} 由【${founder}】创立。${trimText(summary, 60)}` })
  }
  if (era) {
    out.push({ source: { kind: 'religion', id }, template: 'religion:时代', meta: era,
      front: `${name} 创立于什么时代？`,
      back: `${name} 创立于【${era}】。${founder ? `创始人：${founder}。` : ''}` })
  }
  if (summary) {
    out.push({ source: { kind: 'religion', id }, template: 'religion:简述', meta: '简述',
      front: `${name} 的核心教义是什么？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** ========== Technology 科技 ========== */
function genTechCards(t: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, name, inventor, era, summary } = t
  if (inventor) {
    out.push({ source: { kind: 'technology', id }, template: 'tech:发明者', meta: inventor,
      front: `${name} 是谁发明的？`,
      back: `${name} 由【${inventor}】发明（${era || ''}）。${trimText(summary, 60)}` })
  }
  if (era) {
    out.push({ source: { kind: 'technology', id }, template: 'tech:时代', meta: era,
      front: `${name} 发明于什么时代？`,
      back: `${name} 发明于【${era}】。${trimText(summary, 60)}` })
  }
  if (summary) {
    out.push({ source: { kind: 'technology', id }, template: 'tech:简述', meta: '简述',
      front: `${name} 是什么？有什么用途？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** ========== War 战争 ========== */
function genWarCards(war: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, title, key, nodes = [] } = war
  if (nodes[0]?.year != null) {
    const startYear = nodes[0].year
    const endNode = nodes[nodes.length - 1]
    const endYear = endNode?.year ?? startYear
    out.push({ source: { kind: 'war', id }, template: 'war:年份', meta: `${fmtYear(startYear)} — ${fmtYear(endYear)}`,
      front: `${title} 发生于什么时期？`,
      back: `${title}：${fmtYear(startYear)} — ${fmtYear(endYear)}。` })
  }
  if (nodes.length > 0) {
    const countries = new Set<string>()
    nodes.forEach((n: any) => {
      if (Array.isArray(n.country)) n.country.forEach((c: string) => countries.add(c))
    })
    if (countries.size > 0) {
      out.push({ source: { kind: 'war', id }, template: 'war:参战方', meta: Array.from(countries).join('、'),
        front: `${title} 涉及哪些国家？`,
        back: `${title} 的参战方：${Array.from(countries).slice(0, 5).join('、')}。` })
    }
    // 关键节点
    const keyNode = nodes.find((n: any) => n.importance === 3) || nodes[Math.floor(nodes.length / 2)]
    if (keyNode?.title) {
      out.push({ source: { kind: 'war', id }, template: 'war:关键节点', meta: keyNode.title,
        front: `${title} 中哪个节点最关键？`,
        back: `关键节点：${keyNode.title}（${keyNode.year != null ? fmtYear(keyNode.year) : ''}）。${trimText(keyNode.description || keyNode.detail, 60)}` })
    }
  }
  return out
}

/** ========== Culture 文化事件 ========== */
function genCultureCards(c: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, title, year, category, description } = c
  if (year != null) {
    out.push({ source: { kind: 'culture', id }, template: 'culture:年份', meta: fmtYear(year),
      front: `${title} 发生在哪一年？`,
      back: `${title}（${fmtYear(year)}）。${trimText(description, 60)}` })
  }
  if (category) {
    out.push({ source: { kind: 'culture', id }, template: 'culture:类别', meta: category,
      front: `${title} 属于哪类文化事件？`,
      back: `${title} 是【${category}】类文化事件。` })
  }
  if (description) {
    out.push({ source: { kind: 'culture', id }, template: 'culture:简述', meta: '简述',
      front: `${title} 是怎么回事？`,
      back: trimText(description, 120) })
  }
  return out
}

/** ========== Art 艺术 ========== */
function genArtCards(a: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, title, era, style, summary, keyFigures = [], keyWorks = [] } = a
  if (style) {
    out.push({ source: { kind: 'art', id }, template: 'art:风格', meta: style,
      front: `${title} 是什么艺术风格？`,
      back: `${title}：【${style}】风格（${era || ''}）。` })
  }
  if (keyFigures.length > 0) {
    out.push({ source: { kind: 'art', id }, template: 'art:艺术家', meta: keyFigures[0],
      front: `${title} 的代表艺术家是谁？`,
      back: `${title} 的代表艺术家：${keyFigures.slice(0, 3).join('、')}。` })
  }
  if (keyWorks.length > 0) {
    out.push({ source: { kind: 'art', id }, template: 'art:作品', meta: keyWorks[0],
      front: `${title} 的代表作品是什么？`,
      back: `${title} 的代表作品：${keyWorks.slice(0, 3).join('、')}。` })
  }
  if (summary) {
    out.push({ source: { kind: 'art', id }, template: 'art:简述', meta: '简述',
      front: `${title} 是关于什么的？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** ========== WorldHistory 世界史 ========== */
function genWorldHistoryCards(w: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, title, era, summary, keyFigures = [], keyEvents = [] } = w
  if (era) {
    out.push({ source: { kind: 'worldHistory', id }, template: 'worldHistory:时代', meta: era,
      front: `${title} 发生在什么时代？`,
      back: `${title}（${era}）。${trimText(summary, 60)}` })
  }
  if (keyFigures.length > 0) {
    out.push({ source: { kind: 'worldHistory', id }, template: 'worldHistory:人物', meta: keyFigures[0],
      front: `${title} 中有哪些关键人物？`,
      back: `${title} 的关键人物：${keyFigures.slice(0, 4).join('、')}。` })
  }
  if (keyEvents.length > 0) {
    out.push({ source: { kind: 'worldHistory', id }, template: 'worldHistory:事件', meta: keyEvents[0],
      front: `${title} 的关键事件是什么？`,
      back: `${title} 的关键事件：${keyEvents.slice(0, 3).join('、')}。` })
  }
  if (summary) {
    out.push({ source: { kind: 'worldHistory', id }, template: 'worldHistory:简述', meta: '简述',
      front: `${title} 是关于什么的？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** ========== Place 地理 ========== */
function genPlaceCards(p: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, name, kind, type, country, description } = p
  const tag = type || kind || '地点'
  if (country) {
    out.push({ source: { kind: 'place', id }, template: 'place:国家', meta: country,
      front: `${name} 位于哪个国家/地区？`,
      back: `${name}（${tag}）：位于 ${country}。${trimText(description, 50)}` })
  }
  if (description) {
    out.push({ source: { kind: 'place', id }, template: 'place:简述', meta: tag,
      front: `${name} 是什么地方？有什么历史意义？`,
      back: trimText(description, 120) })
  }
  return out
}

/** ========== Civilization 中西方文明对比 ========== */
function genCivilizationCards(c: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, topic, title, summary, east, west, keyPoints = [] } = c
  // 主题
  if (topic) {
    out.push({ source: { kind: 'civilization', id }, template: 'civ:主题', meta: topic,
      front: `中西方对比 · ${title} 属于哪个主题？`,
      back: `${title} 属于【${topic}】主题。` })
  }
  // 东方 vs 西方（一卡东方、一卡西方）
  if (east) {
    out.push({ source: { kind: 'civilization', id }, template: 'civ:东方', meta: '东方 · 中国',
      front: `${title} · 中国（东方）有什么特点？`,
      back: trimText(east, 100) })
  }
  if (west) {
    out.push({ source: { kind: 'civilization', id }, template: 'civ:西方', meta: '西方 · 欧洲',
      front: `${title} · 欧洲（西方）有什么特点？`,
      back: trimText(west, 100) })
  }
  // 关键要点
  if (keyPoints.length > 0) {
    out.push({ source: { kind: 'civilization', id }, template: 'civ:要点', meta: keyPoints[0],
      front: `${title} 的一个核心要点是什么？`,
      back: trimText(keyPoints[0], 100) })
  }
  // 总结
  if (summary) {
    out.push({ source: { kind: 'civilization', id }, template: 'civ:简述', meta: '总结',
      front: `${title} 是关于什么的？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** ========== Tradition 全传统 ========== */
function genTraditionCards(t: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, title, category, summary, era, keyPoints = [], timeline = [], facts = [] } = t
  if (category) {
    out.push({ source: { kind: 'tradition', id }, template: 'tradition:类别', meta: category,
      front: `${title} 属于哪个传统分类？`,
      back: `${title} 属于【${category}】类别${era ? `（${era}）` : ''}。` })
  }
  // key facts（取前 3 条，每条一个问题）
  facts.slice(0, 3).forEach((f: any, idx: number) => {
    if (f.label && f.value) {
      out.push({ source: { kind: 'tradition', id }, template: `tradition:事实${idx}`, meta: f.label,
        front: `${title} · ${f.label} 是什么？`,
        back: `${f.label}: ${trimText(f.value, 80)}` })
    }
  })
  // 关键要点
  if (keyPoints.length > 0) {
    out.push({ source: { kind: 'tradition', id }, template: 'tradition:要点', meta: keyPoints[0],
      front: `${title} 的一个核心要点是什么？`,
      back: trimText(keyPoints[0], 100) })
  }
  // 时间线事件
  if (timeline.length > 0) {
    const firstEv = timeline[0]
    out.push({ source: { kind: 'tradition', id }, template: 'tradition:起源', meta: firstEv.year,
      front: `${title} 起源于何时？`,
      back: `${trimText(firstEv.event, 80)}${firstEv.year ? `（${firstEv.year}）` : ''}` })
  }
  if (summary) {
    out.push({ source: { kind: 'tradition', id }, template: 'tradition:简述', meta: '简述',
      front: `${title} 是什么？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** ========== Music 全音乐 ========== */
function genMusicCards(m: any): NewCardInput[] {
  const out: NewCardInput[] = []
  const { id, name, westernName, category, era, summary, facts = [], tags = [] } = m
  if (category) {
    out.push({ source: { kind: 'music', id }, template: 'music:分类', meta: category,
      front: `${name} 属于哪个音乐分类？`,
      back: `${name} 属于【${category}】分类${era ? `（${era}）` : ''}。` })
  }
  if (westernName) {
    out.push({ source: { kind: 'music', id }, template: 'music:西名', meta: westernName,
      front: `${name} 的西方/拉丁名是什么？`,
      back: `${name} = ${westernName}。` })
  }
  // key facts
  facts.slice(0, 3).forEach((f: any, idx: number) => {
    if (f.label && f.value) {
      out.push({ source: { kind: 'music', id }, template: `music:事实${idx}`, meta: f.label,
        front: `${name} · ${f.label} 是什么？`,
        back: `${f.label}: ${trimText(f.value, 80)}` })
    }
  })
  // 代表作/标签
  if (tags.length > 0) {
    out.push({ source: { kind: 'music', id }, template: 'music:标签', meta: tags[0],
      front: `${name} 的一个标签/风格特征是什么？`,
      back: `${name} 的标签：${tags.slice(0, 4).join('、')}。` })
  }
  if (summary) {
    out.push({ source: { kind: 'music', id }, template: 'music:简述', meta: '简述',
      front: `${name} 是什么音乐？`,
      back: trimText(summary, 120) })
  }
  return out
}

/** quickEvent — 朝代/文明嵌入的关键大事 */
function genQuickEventCards(item: any): NewCardInput[] {
  const id = item.id
  const out: NewCardInput[] = []
  const title = item.title || ''
  const eraName = item.eraName || ''
  const yearLabel = item.year < 0 ? `公元前 ${-item.year} 年` : `${item.year} 年`
  const imageKeyword = `${title} ${eraName} historical`

  // 1. 时间
  if (item.year !== undefined) {
    out.push({
      source: { kind: 'quickEvent', id },
      template: 'quickEvent:时间',
      meta: '时间',
      front: `${title} 发生在什么时候？`,
      back: yearLabel,
      imageKeyword,
    })
  }

  // 2. 一句话洞见 / 简介
  const insight = item.coreInsight || item.desc
  if (insight) {
    out.push({
      source: { kind: 'quickEvent', id },
      template: 'quickEvent:洞见',
      meta: '简介',
      front: `${title} 是什么？`,
      back: trimText(insight, 120),
      imageKeyword,
    })
  }

  // 3. 历史意义
  if (item.significance) {
    out.push({
      source: { kind: 'quickEvent', id },
      template: 'quickEvent:意义',
      meta: '历史意义',
      front: `${title} 的历史意义是？`,
      back: trimText(item.significance, 140),
      imageKeyword,
    })
  }

  // 4. 关键人物（仅当有 figures 数据）
  if (item.figures && item.figures.length > 0) {
    const figureNames = item.figures.map((f: any) => `${f.name}（${f.role}）`).join('、')
    out.push({
      source: { kind: 'quickEvent', id },
      template: 'quickEvent:人物',
      meta: '关键人物',
      front: `${title} 涉及的关键人物是谁？`,
      back: figureNames,
      imageKeyword,
    })
  }

  // 5. 思考问题（如有数据，转换成 Q→A 形式）
  if (item.questions && item.questions.length > 0) {
    item.questions.slice(0, 2).forEach((q: string, i: number) => {
      out.push({
        source: { kind: 'quickEvent', id },
        template: `quickEvent:思考${i + 1}`,
        meta: '思考',
        front: q,
        back: trimText(item.significance || item.desc || '见核心简介', 100),
        imageKeyword,
      })
    })
  }

  return out
}

/** ========== 主调度 ========== */
const GENERATORS: Record<CardKind, (item: any) => NewCardInput[]> = {
  era: genEraCards,
  event: genEventCards,
  figure: genFigureCards,
  poem: genPoemCards,
  myth: genMythCards,
  thought: genThoughtCards,
  religion: genReligionCards,
  technology: genTechCards,
  war: genWarCards,
  culture: genCultureCards,
  art: genArtCards,
  worldHistory: genWorldHistoryCards,
  place: genPlaceCards,
  civilization: genCivilizationCards,
  tradition: genTraditionCards,
  music: genMusicCards,
  quickEvent: genQuickEventCards,
}

/** 数据池：按 kind 给出原始数据数组（用于"批量补齐"） */
export const KIND_DATA: Record<CardKind, { items: any[] }> = {
  era: { items: eras },
  event: { items: events },
  figure: { items: people },
  poem: { items: poems },
  myth: { items: mythologies },
  thought: { items: THINKERS as any },
  religion: { items: RELIGIONS as any },
  technology: { items: TECHNOLOGIES as any },
  war: { items: MAJOR_WARS as any },
  culture: { items: cultureEvents },
  art: { items: westernArt },
  worldHistory: { items: worldHistory },
  place: { items: ALL_GEO_FEATURES as any },
  civilization: { items: civilizations },
  tradition: { items: traditionsData },
  music: { items: musicItems },
  quickEvent: { items: quickEventsAll },
}

/** 单个 source → 多张卡片 */
export function generateCards(source: { kind: CardKind; id: string }): NewCardInput[] {
  const pool = KIND_DATA[source.kind].items
  const item = pool.find((x: any) => x.id === source.id)
  if (!item) return []
  return GENERATORS[source.kind](item)
}

/** 单个 kind 全部 source → 全部卡片（用于"批量生成全图"） */
export function generateAllForKind(kind: CardKind): NewCardInput[] {
  const out: NewCardInput[] = []
  for (const item of KIND_DATA[kind].items) {
    out.push(...GENERATORS[kind](item))
  }
  return out
}

/** 取某个 kind 所有 source 的 ID（用于显示"X 个待生成"） */
export function getAllIdsForKind(kind: CardKind): string[] {
  return KIND_DATA[kind].items.map((x: any) => x.id)
}

/** 取某个 source 的中文名（用于 UI 显示） */
export function getSourceName(source: { kind: CardKind; id: string }): string {
  const item = KIND_DATA[source.kind].items.find((x: any) => x.id === source.id)
  if (!item) return source.id
  return item.name || item.title || source.id
}

/** 取某个 source 的 emoji */
export function getSourceEmoji(source: { kind: CardKind; id: string }): string {
  const item = KIND_DATA[source.kind].items.find((x: any) => x.id === source.id)
  return item?.emoji || '' // 没有就用空字符串，UI 兜底用 kind emoji
}