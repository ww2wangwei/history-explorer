/**
 * useJumpToItem —— 跨板块跳转 hook
 *
 * 给定 itemId，自动查找它所属的板块（通过 lookupSectorByItemId），
 * 然后通过 'openSectorDetail' CustomEvent 让 Dashboard 打开对应 modal
 * 并由对应 Overview 选中该 item。
 *
 * 用法：
 *   const jumpToItem = useJumpToItem()
 *   <RelatedChip id={r.id} title={r.title} reason={r.reason}
 *     onJumpToSector={jumpToItem} />
 *
 * 若 itemId 不在任何已知板块（null），则 fallback 为 noop（控制台 warn）。
 *
 * 可选参数 fromLearningCenter：告诉 Dashboard 当前跳转是从学习中心发起的，
 * Dashboard 收到后会先关闭学习中心再打开目标 modal，避免"关闭子 modal 又回到学习中心"。
 */
import { useCallback } from 'react'
import { audioEngine } from '@/utils/audioEngine'
import { lookupSectorByItemId } from '@/utils/lookupSectorByItemId'

export function useJumpToItem(opts?: { fromLearningCenter?: boolean }): (sector: string, itemId: string) => void {
  const fromLearningCenter = opts?.fromLearningCenter ?? false
  return useCallback((sector: string, itemId: string) => {
    // 显式传了 sector：优先用（避免 lookup miss）
    let targetSector = sector
    if (!targetSector || targetSector === '') {
      const found = lookupSectorByItemId(itemId)
      if (!found) {
        // eslint-disable-next-line no-console
        console.warn('[useJumpToItem] unknown itemId, no sector resolved:', itemId)
        return
      }
      targetSector = found
    }
    audioEngine.playSelect()
    window.dispatchEvent(new CustomEvent('openSectorDetail', {
      detail: { sector: targetSector, itemId, fromLearningCenter },
    }))
  }, [fromLearningCenter])
}