interface Props {
  value: number
  max?: number
  label?: string
  color?: string
}

export default function ProgressBar({ value, max = 100, label, color = 'bg-ink-900' }: Props) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="w-full">
      {label && <div className="font-sans text-[11px] text-ink-500 mb-1.5">{label}</div>}
      <div className="w-full bg-paper-200 h-[3px]">
        <div
          className={`${color} h-full transition-all duration-200`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
