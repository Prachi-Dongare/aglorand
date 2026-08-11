import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Topbar from '../components/Topbar'
import LedgerChain from '../components/LedgerChain'
import { DecisionBadge } from '../components/Badges'
import { formatDateTime, formatShortHash } from '../utils/format'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:4021'

function buildAuditSteps(tx) {
  return [
    {
      key: 'payment',
      label: 'Payment transaction completed',
      time: tx.timestamp,
      detail: tx.paymentTxId
        ? `Payment transaction ${formatShortHash(tx.paymentTxId, 10)}`
        : 'Payment transaction pending',
      tone: tx.paymentTxId ? 'success' : 'pending',
    },

    {
      key: 'decision',
      label: 'AI decision engine evaluated',
      time: tx.timestamp,
      detail: `${tx.decision} — ${tx.reason}`,
      tone:
        tx.decision === 'APPROVED'
          ? 'success'
          : 'danger',
    },

    {
      key: 'hash',
      label: 'Response fingerprint created',
      time: tx.timestamp,
      detail: tx.responseHash
        ? `SHA-256 ${formatShortHash(tx.responseHash, 12)}`
        : 'Response hash pending',
      tone: tx.responseHash ? 'success' : 'pending',
    },

    {
      key: 'audit',
      label: 'Algorand audit transaction confirmed',
      time: tx.timestamp,
      detail: tx.auditTxId
        ? `Audit transaction ${formatShortHash(tx.auditTxId, 10)}`
        : 'Blockchain audit pending',
      tone: tx.auditTxId ? 'success' : 'pending',
    },
  ]
}

export default function AuditTimeline() {
  const [transactions, setTransactions] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadTransactions() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          `${API_BASE_URL}/api/transactions`
        )

        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(
            data.error ||
            'Failed to load audit transactions'
          )
        }

        if (!cancelled) {
          const rows = Array.isArray(data.transactions)
            ? data.transactions
            : []

          setTransactions(rows)

          if (rows.length > 0) {
            setActiveId(rows[0].requestId)
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load audit transactions'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadTransactions()

    return () => {
      cancelled = true
    }
  }, [])

  const active = transactions.find(
    (tx) => tx.requestId === activeId
  )

  if (loading) {
    return (
      <div>
        <Topbar
          title="Audit Timeline"
          subtitle="Loading the chronological chain of events"
        />

        <div className="p-6">
          <div className="card p-6 text-sm text-[var(--color-text-soft)]">
            Loading audit records...
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <Topbar
          title="Audit Timeline"
          subtitle="The full chronological chain of events for any payment"
        />

        <div className="p-6">
          <div className="card p-6">
            <p className="text-[var(--color-danger)] text-sm">
              {error}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div>
        <Topbar
          title="Audit Timeline"
          subtitle="The full chronological chain of events for any payment"
        />

        <div className="p-6">
          <div className="card p-6 text-sm text-[var(--color-text-soft)]">
            No audit transactions found.
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Topbar
        title="Audit Timeline"
        subtitle="The full chronological chain of events for any payment"
      />

      <div className="p-5 md:p-6">
        <div className="grid lg:grid-cols-[260px_1fr] gap-5">

          {/* TRANSACTION LIST */}
          <div className="card p-2 h-fit">
            {transactions.map((tx) => (
              <button
                key={tx.requestId}
                onClick={() =>
                  setActiveId(tx.requestId)
                }
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 ${
                  activeId === tx.requestId
                    ? 'bg-[var(--color-accent-soft)] text-white'
                    : 'text-[var(--color-text-soft)] hover:bg-[var(--color-raised)]'
                }`}
              >
                <span
                  className="font-mono truncate"
                  title={tx.requestId}
                >
                  {formatShortHash(tx.requestId, 12)}
                </span>

                <DecisionBadge
                  decision={tx.decision}
                />
              </button>
            ))}
          </div>

          {/* ACTIVE TRANSACTION */}
          {active && (
            <div className="card p-6">

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-1">
                <h3 className="font-display font-semibold text-lg text-white">
                  Request {formatShortHash(active.requestId, 16)}
                </h3>

                <span className="text-xs text-[var(--color-text-faint)] font-mono">
                  {formatDateTime(active.timestamp)}
                </span>
              </div>

              <p className="text-sm text-[var(--color-text-soft)] mb-6 font-mono">
                {active.service} —{' '}
                {active.wallet
                  ? formatShortHash(active.wallet, 12)
                  : 'Wallet unavailable'}
              </p>

              <LedgerChain
                steps={buildAuditSteps(active)}
              />

              <div
                className={`mt-4 rounded-lg p-3.5 text-sm border ${
                  active.decision === 'BLOCKED'
                    ? 'border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]'
                    : 'border-[var(--color-success)]/30 bg-[var(--color-success-soft)] text-[var(--color-success)]'
                }`}
              >
                {active.decision === 'BLOCKED'
                  ? 'Audit closed — payment blocked before settlement'
                  : 'Audit complete — proof anchored on Algorand'}
              </div>

              <Link
                to={`/transactions/${active.requestId}`}
                state={{
                  from: '/audit',
                  label: 'audit timeline',
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--color-raised)] hover:bg-[var(--color-border)] text-white text-sm font-medium transition-colors"
              >
                Open transaction detail
                <ArrowUpRight size={14} />
              </Link>

            </div>
          )}

        </div>
      </div>
    </div>
  )
}