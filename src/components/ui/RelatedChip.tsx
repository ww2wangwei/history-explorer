/**
 * 相关条目 chip（可点击）
 *
 * 接收 id + title + reason。优先按 id 查找 sector 并跳转；
 * 找不到时回退为静态 chip（保持兼容）。
 */
import { memo } from 'react'

interface Props {
  id: string
  title: string
  reason?: string
  /** 显式指定 sector 跳转：'allThoughts' | 'allReligion' | 'allTechnology' | 'allMusic' | 其它 */
  sector?: string
  /** 同板块内跳转回调（优先用） */
  onSelect?: (id: string) => void
  /** 跨板块跳转回调（兜底） */
  onJumpToSector?: (sector: string, id: string) => void
  /** 颜色变体 */
  accent?: string
}

/**
 * 板块 id → 显示名（用于悬浮 tooltip）
 */
function sectorLabel(sector: string): string {
  const m: Record<string, string> = {
    allThoughts: '全思想', allReligion: '全宗教', allTechnology: '全科技',
    allMusic: '全音乐', allFigures: '全人物', allPoems: '全诗词',
    allMythologies: '全神话', allTraditions: '全传统', allWars: '全战争',
    allGeography: '全地理', allCultures: '全文化', allArts: '全艺术',
    timeline: '朝代时间线', civilizations: '中西方文明',
  }
  return m[sector] ?? sector
}

function RelatedChipImpl({ id, title, reason, sector, onSelect, onJumpToSector, accent = '#9b7eb6' }: Props) {
  const handleClick = () => {
    if (onSelect) {
      onSelect(id)
    } else if (onJumpToSector && sector) {
      onJumpToSector(sector, id)
    } else {
      // 无 onSelect / onJumpToSector：静默（兼容只读场景）
    }
  }

  const interactive = !!onSelect || !!(onJumpToSector && sector)
  const cls = interactive
    ? 'cursor-pointer hover:scale-[1.03] active:scale-95'
    : 'cursor-default opacity-80'

  return (
    <button
      onClick={handleClick}
      disabled={!interactive}
      className={`group inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs transition-all ${cls}`}
      style={{
        background: accent + '15',
        borderColor: accent + '50',
        color: 'var(--parchment-50, #f5e9d3)',
      }}
      title={reason ? `${reason}${sector ? ` · 跳转到${sectorLabel(sector)}` : ''}` : title}
    >
      <span style={{ color: accent }}>🔗</span>
      <span className="font-medium">{title}</span>
      {sector && interactive && (
        <span className="text-[10px] opacity-60 ml-1">→ {sectorLabel(sector)}</span>
      )}
    </button>
  )
}

export default memo(RelatedChipImpl)
