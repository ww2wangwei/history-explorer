/**
 * MasteryRing —— 掌握度环形图
 *
 * SVG 圆环 + strokeDasharray 显示百分比。
 *
 * 用法：
 *   <MasteryRing percent={42} label="思想" color="#9b7eb6" emoji="💡" size={88} />
 */
interface Props {
  /** 0-100 */
  percent: number
  /** 板块名（中心显示） */
  label: string
  /** 板块色 */
  color: string
  /** emoji 装饰（中心显示在 label 上方） */
  emoji?: string
  /** 外径 px，默认 88 */
  size?: number
  /** 描边宽度，默认 6 */
  stroke?: number
}

export default function MasteryRing({
  percent,
  label,
  color,
  emoji,
  size = 88,
  stroke = 6,
}: Props) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const dash = (Math.max(0, Math.min(100, percent)) / 100) * c

  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {/* 底圈 */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgb(var(--ink-700, 64 64 64) / 0.5)"
          strokeWidth={stroke}
        />
        {/* 进度圈 */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          style={{ transition: 'stroke-dasharray 0.6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center rotate-0">
        {emoji && <span className="text-base leading-none mb-0.5">{emoji}</span>}
        <span className="text-sm font-medium tabular-nums text-bone">{Math.round(percent)}%</span>
        <span className="text-[10px] text-ink-300 mt-0.5">{label}</span>
      </div>
    </div>
  )
}