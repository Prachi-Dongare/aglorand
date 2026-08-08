import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Topbar from '../components/Topbar'
import LedgerChain from '../components/LedgerChain'
import { DecisionBadge } from '../components/Badges'
import { auditSteps, transactions } from '../data/mockData'
import { formatDateTime } from '../utils/format'

export default function AuditTimeline() {
  const [activeId, setActiveId] = useState(transactions[0].id)
  const active = transactions.find((t) => t.id === activeId)

  return (
    <div>
      <Topbar title="Audit Timeline" subtitle="The full chronological chain of events for any payment" />
      <div className="p-5 lg:p-8 grid lg:grid-cols-[280px_1fr] gap-5">
        <div className="card p-2 h-fit lg:sticky lg:top-20">
          {transactions.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 ${
                activeId === t.id ? 'bg-[var(--color-accent-soft)] text-white' : 'text-[var(--color-text-soft)] hover:bg-[var(--color-raised)]'
              }`}
            >
              <span className="font-mono text-xs">{t.id}</span>
              <DecisionBadge decision={t.decision} />
            </button>
          ))}
        </div>

        <div className="card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-1">
            <h3 className="font-display font-semibold text-lg text-white">Request {active.id}</h3>
            <span className="text-xs text-[var(--color-text-faint)] font-mono">
              {formatDateTime(active.timestamp)}
            </span>
          </div>
          <p className="text-sm text-[var(--color-text-soft)] mb-6 font-mono">{active.api} - {active.wallet}</p>
          <LedgerChain steps={auditSteps(active)} />

          <div className={`mt-2 rounded-lg p-3.5 text-sm border ${
            active.decision === 'BLOCKED'
              ? 'border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]'
              : 'border-[var(--color-success)]/30 bg-[var(--color-success-soft)] text-[var(--color-success)]'
          }`}>
            {active.decision === 'BLOCKED' ? 'Audit closed - payment blocked before settlement' : 'Audit complete - proof anchored on Algorand'}
          </div>

          <Link
            to={`/transactions/${active.id}`}
            state={{ from: '/audit', label: 'audit timeline' }}
            className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--color-raised)] hover:bg-[var(--color-border)] text-white text-sm font-medium transition-colors"
          >
            Open transaction detail <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  )
}
