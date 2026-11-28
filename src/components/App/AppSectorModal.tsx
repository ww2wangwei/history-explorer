/**
 * AppSectorModal — App 版弹窗类板块的统一容器
 *
 * 「全思想 / 全宗教 / 全科技 / 全音乐」这 4 个板块在 Web 版是挂在
 * Dashboard 内部的 Modal（通过 state 控制）。App 版改用底部 Tab 导航，
 * Dashboard 不再常驻，因此需要独立容器来挂载它们。
 *
 * 统一用全屏覆盖层呈现，符合手机操作习惯（点击 × 或 ESC 返回）。
 */
import { useEffect } from 'react'
import ThoughtsOverview from '@/components/Thoughts/ThoughtsOverview'
import ReligionOverview from '@/components/Religion/ReligionOverview'
import TechnologyOverview from '@/components/Technology/TechnologyOverview'
import MusicOverview from '@/components/Music/MusicOverview'

interface Props {
  /** 要打开的板块 id，null 表示不打开 */
  sectorId: string | null
  onClose: () => void
}

export default function AppSectorModal({ sectorId, onClose }: Props) {
  // ESC 关闭
  useEffect(() => {
    if (!sectorId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sectorId, onClose])

  if (!sectorId) return null

  const common = { isActive: true, onClose }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink-900">
      {sectorId === 'allThoughts' && <ThoughtsOverview {...common} />}
      {sectorId === 'allReligion' && <ReligionOverview {...common} />}
      {sectorId === 'allTechnology' && <TechnologyOverview {...common} />}
      {sectorId === 'allMusic' && <MusicOverview {...common} />}
    </div>
  )
}
