export default function RiskGauge({ score, size = 88 }) {
  const radius = (size - 10) / 2
  const circumference = 2 * Math.PI * radius
  const pct = Math.min(100, Math.max(0, score))
  const offset = circumference - (pct / 100) * circumference

  const tone =
    pct <= 30 ? 'var(--color-success)' : pct <= 60 ? 'var(--color-warning)' : 'var(--color-danger)'
  const label = pct <= 30 ? 'Low risk' : pct <= 60 ? 'Medium risk' : 'High risk'

  return (
    <div className="flex items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} stroke="var(--color-border)" strokeWidth="7" fill="none" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={tone}
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display font-semibold text-lg text-white leading-none">{pct}</span>
          <span className="text-[9px] text-[var(--color-text-faint)] mt-0.5">/ 100</span>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium" style={{ color: tone }}>{label}</p>
        <p className="text-xs text-[var(--color-text-faint)]">Composite risk score</p>
      </div>
    </div>
  )
}
