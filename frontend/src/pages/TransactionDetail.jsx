import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, ExternalLink } from 'lucide-react'
import Topbar from '../components/Topbar'
import RiskGauge from '../components/RiskGauge'
import LedgerChain from '../components/LedgerChain'
import { DecisionBadge, StatusBadge } from '../components/Badges'
import { formatShortHash } from '../utils/format'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:4021'

function Row({ label, value, mono = false }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2.5 border-b border-[var(--color-border)] last:border-0">
      <span className="text-xs text-[var(--color-text-faint)]">
        {label}
      </span>

      <span
        className={`text-sm text-white break-all text-left sm:text-right ${
          mono ? 'font-mono' : ''
        }`}
      >
        {value ?? '—'}
      </span>
    </div>
  )
}

function buildAuditSteps(tx) {
  const steps = [
    {
      key: 'payment',
      label: 'Payment completed',
      time: tx.timestamp,
      detail: tx.paymentTxId
        ? `Payment transaction ${formatShortHash(tx.paymentTxId, 10)}`
        : 'Payment transaction pending',
      tone: tx.paymentTxId ? 'success' : 'pending',
    },
    {
      key: 'decision',
      label: 'AI decision completed',
      time: tx.timestamp,
      detail: `${tx.decision} — ${tx.reason}`,
      tone: tx.decision === 'APPROVED' ? 'success' : 'danger',
    },
    {
      key: 'hash',
      label: 'Response hash created',
      time: tx.timestamp,
      detail: tx.responseHash
        ? `SHA-256 ${formatShortHash(tx.responseHash, 12)}`
        : 'Response hash pending',
      tone: tx.responseHash ? 'success' : 'pending',
    },
    {
      key: 'audit',
      label: 'Blockchain audit',
      time: tx.timestamp,
      detail: tx.auditTxId
        ? `Audit transaction ${formatShortHash(tx.auditTxId, 10)}`
        : 'Blockchain audit pending',
      tone: tx.auditTxId ? 'success' : 'pending',
    },
  ]

  return steps
}

export default function TransactionDetail() {
  const { id } = useParams()
  const location = useLocation()

  const [tx, setTx] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const backTo = location.state?.from || '/transactions'
  const backLabel = location.state?.label || 'transactions'

  useEffect(() => {
    let cancelled = false

    async function loadTransaction() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          `${API_BASE_URL}/api/audit/${encodeURIComponent(id)}`
        )

        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(
            data.error || 'Transaction could not be loaded'
          )
        }

        if (!cancelled) {
          setTx(data.audit)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load transaction'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadTransaction()

    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <div>
        <Topbar
          title="Transaction"
          subtitle="Loading transaction details..."
        />

        <div className="p-6">
          <div className="card p-6 text-sm text-[var(--color-text-soft)]">
            Loading transaction details...
          </div>
        </div>
      </div>
    )
  }

  if (error || !tx) {
    return (
      <div>
        <Topbar
          title="Transaction"
          subtitle="Transaction details"
        />

        <div className="p-6">
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 text-sm text-[var(--color-text-soft)] hover:text-white mb-5"
          >
            <ArrowLeft size={15} />
            Back to {backLabel}
          </Link>

          <div className="card p-6">
            <h3 className="font-display font-semibold text-white mb-2">
              Transaction not found
            </h3>

            <p className="text-sm text-[var(--color-text-soft)]">
              {error || 'No audit record exists for this request ID.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const auditSteps = buildAuditSteps(tx)

  return (
    <div>
      <Topbar
        title="Transaction"
        subtitle={`${tx.service} • ${tx.amount}`}
      />

      <div className="p-6">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 text-sm text-[var(--color-text-soft)] hover:text-white mb-5"
        >
          <ArrowLeft size={15} />
          Back to {backLabel}
        </Link>

        <div className="grid lg:grid-cols-3 gap-5">
          {/* LEFT */}
          <div className="lg:col-span-2 space-y-5">

            {/* PAYMENT DETAILS */}
            <div className="card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h3 className="font-display font-semibold text-white">
                  Payment details
                </h3>

                <div className="flex gap-2">
                  <DecisionBadge decision={tx.decision} />

                  <StatusBadge
                    status={
                      tx.status === 'AUDIT_COMPLETE'
                        ? 'VERIFIED'
                        : 'UNVERIFIED'
                    }
                  />
                </div>
              </div>

              <Row
                label="Request ID"
                value={tx.requestId}
                mono
              />

              <Row
                label="Wallet"
                value={tx.wallet}
                mono
              />

              <Row
                label="API provider"
                value={tx.service}
              />

              <Row
                label="Amount"
                value={tx.amount}
                mono
              />

              <Row
                label="Network"
                value="Algorand Testnet"
              />

              <Row
                label="Status"
                value={tx.status}
              />

              <Row
                label="Timestamp"
                value={new Date(tx.timestamp).toLocaleString()}
              />

              {/* PAYMENT TX */}
              {tx.paymentTxId && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2.5">
                  <span className="text-xs text-[var(--color-text-faint)]">
                    Payment transaction
                  </span>

                  <a
                    href={`https://lora.algokit.io/testnet/transaction/${tx.paymentTxId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-[var(--color-accent-2)] font-mono flex items-center gap-1 hover:underline"
                  >
                    {formatShortHash(tx.paymentTxId, 10)}
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}

              {/* AUDIT TX */}
              {tx.auditTxId && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2.5">
                  <span className="text-xs text-[var(--color-text-faint)]">
                    Blockchain audit transaction
                  </span>

                  <a
                    href={`https://lora.algokit.io/testnet/transaction/${tx.auditTxId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-[var(--color-accent-2)] font-mono flex items-center gap-1 hover:underline"
                  >
                    {formatShortHash(tx.auditTxId, 10)}
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}

              {/* RESPONSE HASH */}
              {tx.responseHash && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2.5">
                  <span className="text-xs text-[var(--color-text-faint)]">
                    Response fingerprint
                  </span>

                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(
                        tx.responseHash
                      )
                      setCopied(true)

                      setTimeout(
                        () => setCopied(false),
                        1500
                      )
                    }}
                    className="text-sm text-white font-mono flex items-center gap-1.5 hover:text-[var(--color-accent-2)] transition-colors"
                  >
                    {formatShortHash(tx.responseHash, 12)}

                    <Copy
                      size={12}
                      className="text-[var(--color-text-faint)]"
                    />

                    {copied && (
                      <span className="font-sans text-xs text-[var(--color-success)]">
                        Copied
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* AUDIT TRAIL */}
            <div className="card p-5">
              <h3 className="font-display font-semibold text-white mb-4">
                Audit trail
              </h3>

              <LedgerChain steps={auditSteps} />
            </div>
          </div>

          {/* RIGHT */}
          <div className="space-y-5">

            {/* AI DECISION */}
            <div className="card p-5">
              <h3 className="font-display font-semibold text-white mb-4">
                AI decision
              </h3>

              <RiskGauge score={tx.riskScore} />

              <p className="text-xs text-[var(--color-text-faint)] mt-4 mb-2 uppercase tracking-wide">
                Decision
              </p>

              <p className="text-sm text-white mb-4">
                {tx.decision}
              </p>

              <p className="text-xs text-[var(--color-text-faint)] mb-2 uppercase tracking-wide">
                Confidence
              </p>

              <p className="text-sm text-white mb-4">
                {tx.confidence}%
              </p>

              <p className="text-xs text-[var(--color-text-faint)] mb-2 uppercase tracking-wide">
                Evidence
              </p>

              <ul className="space-y-2">
                <li className="text-sm text-[var(--color-text-soft)] flex gap-2">
                  <span className="text-[var(--color-accent-2)] mt-1">
                    •
                  </span>

                  Risk score: {tx.riskScore}
                </li>

                <li className="text-sm text-[var(--color-text-soft)] flex gap-2">
                  <span className="text-[var(--color-accent-2)] mt-1">
                    •
                  </span>

                  Confidence: {tx.confidence}%
                </li>

                <li className="text-sm text-[var(--color-text-soft)] flex gap-2">
                  <span className="text-[var(--color-accent-2)] mt-1">
                    •
                  </span>

                  Decision: {tx.decision}
                </li>
              </ul>

              <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
                <p className="text-xs text-[var(--color-text-faint)] mb-1 uppercase tracking-wide">
                  Reason
                </p>

                <p className="text-sm text-white">
                  {tx.reason || 'No reason provided'}
                </p>
              </div>
            </div>

            {/* VERIFICATION */}
            <Link
  to={`/verification/${tx.requestId || tx.id}`}
  className="card p-5 block hover:border-[var(--color-border-strong)] transition-colors"
>
  <h3 className="font-display font-semibold text-white mb-1">
    Verify this response
  </h3>

  <p className="text-xs text-[var(--color-text-soft)]">
    Verify the API response against the SHA-256 fingerprint and
    Algorand blockchain audit proof.
  </p>
</Link>
          </div>
        </div>
      </div>
    </div>
  )
}