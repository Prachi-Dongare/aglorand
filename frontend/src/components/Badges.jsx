import { CheckCircle2, XCircle, ShieldAlert, ShieldQuestion } from 'lucide-react'

export function DecisionBadge({ decision }) {
  const isApproved = decision === 'APPROVED'
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
        isApproved
          ? 'text-[var(--color-success)] border-[var(--color-success)]/30 bg-[var(--color-success-soft)]'
          : 'text-[var(--color-danger)] border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)]'
      }`}
    >
      {isApproved ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
      {isApproved ? 'Approved' : 'Blocked'}
    </span>
  )
}

export function StatusBadge({ status }) {
  const map = {
    VERIFIED: { color: 'text-[var(--color-accent-2)] border-[var(--color-accent-2)]/30 bg-[var(--color-accent-soft)]', icon: CheckCircle2, text: 'Verified' },
    UNVERIFIED: { color: 'text-[var(--color-warning)] border-[var(--color-warning)]/30 bg-[var(--color-warning-soft)]', icon: ShieldQuestion, text: 'Unverified' },
    BLOCKED: { color: 'text-[var(--color-danger)] border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)]', icon: ShieldAlert, text: 'Blocked' },
  }
  const s = map[status] || map.UNVERIFIED
  const Icon = s.icon
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${s.color}`}>
      <Icon size={12} />
      {s.text}
    </span>
  )
}

export function RiskPill({ score }) {
  const tone = score <= 30 ? 'success' : score <= 60 ? 'warning' : 'danger'
  const colors = {
    success: 'text-[var(--color-success)] bg-[var(--color-success-soft)]',
    warning: 'text-[var(--color-warning)] bg-[var(--color-warning-soft)]',
    danger: 'text-[var(--color-danger)] bg-[var(--color-danger-soft)]',
  }
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono font-medium ${colors[tone]}`}>
      {score}
    </span>
  )
}

export function RiskLevelTag({ level }) {
  const map = {
    LOW: 'text-[var(--color-success)] bg-[var(--color-success-soft)]',
    MEDIUM: 'text-[var(--color-warning)] bg-[var(--color-warning-soft)]',
    HIGH: 'text-[var(--color-danger)] bg-[var(--color-danger-soft)]',
  }
  return <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${map[level]}`}>{level} RISK</span>
}
