import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, ExternalLink } from 'lucide-react'
import Topbar from '../components/Topbar'
import RiskGauge from '../components/RiskGauge'
import LedgerChain from '../components/LedgerChain'
import { DecisionBadge, StatusBadge } from '../components/Badges'
import { auditSteps, getTransaction } from '../data/mockData'
import { formatCurrency, formatShortHash } from '../utils/format'

function Row({ label, value, mono }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2.5 border-b border-[var(--color-border)] last:border-0">
      <span className="text-xs text-[var(--color-text-faint)]">{label}</span>
      <span className={`text-sm text-white break-all ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

export default function TransactionDetail() {
  const { id } = useParams()
  const location = useLocation()
  const [copied, setCopied] = useState(false)
  const tx = getTransaction(id)
  const backTo = location.state?.from || '/transactions'
  const backLabel = location.state?.label || 'transactions'

  if (!tx) {
    return (
      <div>
        <Topbar title="Transaction not found" />
        <div className="p-8">
          <Link to="/transactions" className="text-[var(--color-accent-2)] text-sm">Back to transactions</Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Topbar title={tx.id} subtitle={tx.api} />
      <div className="p-5 lg:p-8 space-y-5">
        <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-soft)] hover:text-white">
          <ArrowLeft size={15} /> Back to {backLabel}
        </Link>

        <div className="grid lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <div className="card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h3 className="font-display font-semibold text-white">Payment details</h3>
                <div className="flex gap-2">
                  <DecisionBadge decision={tx.decision} />
                  <StatusBadge status={tx.status} />
                </div>
              </div>
              <Row label="Request ID" value={tx.id} mono />
              <Row label="Wallet" value={tx.walletFull} mono />
              <Row label="API provider" value={tx.api} />
              <Row label="Amount" value={formatCurrency(tx.amount, tx.currency)} mono />
              <Row label="Network" value="Algorand Testnet" />
              {tx.txId && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2.5">
                  <span className="text-xs text-[var(--color-text-faint)]">Algorand transaction</span>
                  <a
                    href={`https://testnet.algoexplorer.io/tx/${tx.txId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-[var(--color-accent-2)] font-mono flex items-center gap-1 hover:underline"
                  >
                    {formatShortHash(tx.txId, 9)} <ExternalLink size={12} />
                  </a>
                </div>
              )}
              {tx.responseHash && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2.5">
                  <span className="text-xs text-[var(--color-text-faint)]">Response fingerprint</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(tx.responseHash)
                      setCopied(true)
                    }}
                    className="text-sm text-white font-mono flex items-center gap-1.5 hover:text-[var(--color-accent-2)] transition-colors"
                  >
                    {formatShortHash(tx.responseHash, 10)}
                    <Copy size={12} className="text-[var(--color-text-faint)]" />
                    {copied && <span className="font-sans text-xs text-[var(--color-success)]">Copied</span>}
                  </button>
                </div>
              )}
            </div>

            <div className="card p-5">
              <h3 className="font-display font-semibold text-white mb-4">Audit trail</h3>
              <LedgerChain steps={auditSteps(tx)} />
            </div>
          </div>

          <div className="space-y-5">
            <div className="card p-5">
              <h3 className="font-display font-semibold text-white mb-4">AI decision</h3>
              <RiskGauge score={tx.risk} />
              <p className="text-xs text-[var(--color-text-faint)] mt-4 mb-2 uppercase tracking-wide">Evidence</p>
              <ul className="space-y-2">
                {tx.evidence.map((e) => (
                  <li key={e} className="text-sm text-[var(--color-text-soft)] flex gap-2">
                    <span className="text-[var(--color-accent-2)] mt-1">-</span>
                    {e}
                  </li>
                ))}
              </ul>
              <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
                <p className="text-xs text-[var(--color-text-faint)] mb-1 uppercase tracking-wide">Reason</p>
                <p className="text-sm text-white">{tx.reason}</p>
              </div>
            </div>

            {tx.status !== 'BLOCKED' && (
              <Link
                to="/verification"
                state={{ transactionId: tx.id }}
                className="card p-5 block hover:border-[var(--color-border-strong)] transition-colors"
              >
                <h3 className="font-display font-semibold text-white mb-1">Verify this response</h3>
                <p className="text-xs text-[var(--color-text-soft)]">Re-hash the API payload and compare it against the anchored proof.</p>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
