/**
 * 卡片正面：只显示 target 名称 + "显示答案" 按钮
 * 支持三种 target：朝代 / 事件 / 人物
 */
import { audioEngine } from '@/utils/audioEngine'
import type { CardKind } from '@/types/flashcards'
import { CARD_KIND_LABELS } from '@/types/flashcards'

interface Props {
  targetName: string
  targetKind: CardKind
  /** target 已从 JSON 删除时提示 */
  missing?: boolean
  /** 人物 emoji（figure 模式用） */
  emoji?: string
  onShowAnswer: () => void
}

const KIND_LABEL = CARD_KIND_LABELS

export default function FlashcardFront({ targetName, targetKind, missing, emoji, onShowAnswer }: Props) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8 py-12">
      <div className="text-xs text-ink-300 mb-4 uppercase tracking-wider">
        {KIND_LABEL[targetKind]} · 正面
      </div>

      {missing && (
        <div className="mb-4 px-3 py-1 text-xs rounded-lg bg-amber-900/40 text-amber-300 border border-amber-700/50">
          ⚠ 原{KIND_LABEL[targetKind]}已删除，仍可复习
        </div>
      )}

      {/* 人物模式：显示大 emoji */}
      {targetKind === 'figure' && emoji && (
        <div className="text-7xl mb-4">{emoji}</div>
      )}

      <div className="text-3xl md:text-4xl font-serif text-parchment-50 text-center mb-12 leading-relaxed">
        {targetName}
      </div>

      {targetKind === 'figure' && (
        <div className="text-xs text-ink-300 mb-6 text-center max-w-md">
          回忆：这个人是谁？做过什么？所属朝代？
        </div>
      )}

      <button
        onClick={() => { audioEngine.playReveal(); onShowAnswer() }}
        className="px-10 py-4 text-base font-semibold rounded-xl bg-vermilion-500/40 hover:bg-vermilion-500/60 border-2 border-vermilion-500/80 text-vermilion-200 transition-all shadow-lg hover:shadow-vermilion-500/30"
      >
        💡 显示答案（翻面后可 4 档评级）
      </button>

      <div className="mt-6 text-xs text-ink-400">心里先回忆 → 再翻面对照 → 选 4 档评级之一</div>
      <div className="mt-2 text-[10px] text-ink-500">↑ 这是主动回忆训练的关键</div>
    </div>
  )
}
