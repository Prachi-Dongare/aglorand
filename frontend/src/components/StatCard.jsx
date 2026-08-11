export default function StatCard({ label, value, delta, deltaTone = 'success', icon: Icon, accent = 'accent' }) {
  const accentColors = {
    accent: 'text-[var(--color-accent-2)] bg-[var(--color-accent-soft)]',
    success: 'text-[var(--color-success)] bg-[var(--color-success-soft)]',
    warning: 'text-[var(--color-warning)] bg-[var(--color-warning-soft)]',
    danger: 'text-[var(--color-danger)] bg-[var(--color-danger-soft)]',
  }
  const deltaColors = {
    success: 'text-[var(--color-success)]',
    danger: 'text-[var(--color-danger)]',
  }

  return (
    <div className="card p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[var(--color-text-soft)] uppercase tracking-wide">{label}</p>
        {Icon && (
          <div className={`w-8 h-8 rounded-md flex items-center justify-center ${accentColors[accent]}`}>
            <Icon size={15} />
          </div>
        )}
      </div>
      <div className="flex items-end justify-between">
        <p className="font-display text-2xl font-semibold text-white tracking-tight">{value}</p>
        {delta && <span className={`text-xs font-medium ${deltaColors[deltaTone]}`}>{delta}</span>}
      </div>
    </div>
  )
}
