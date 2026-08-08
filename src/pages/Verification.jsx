import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { CheckCircle2, XCircle, ShieldCheck } from 'lucide-react'
import { transactions } from '../data/mockData'
import { formatDateTime, formatShortHash } from '../utils/format'

const ORIGINAL_RESPONSE = JSON.stringify(
  { symbol: 'ALGO/USD', price: 0.2138, volume_24h: 48213092, timestamp: '2026-08-08T10:42:04Z' },
  null,
  2
)

async function sha256(text) {
  const enc = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-256', enc)
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export default function Verification() {
  const location = useLocation()
  const sampleTx = useMemo(() => {
    return transactions.find((tx) => tx.id === location.state?.transactionId) || transactions[0]
  }, [location.state?.transactionId])
  const [storedHash, setStoredHash] = useState('')
  const [input, setInput] = useState(ORIGINAL_RESPONSE)
  const [currentHash, setCurrentHash] = useState('')
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    sha256(ORIGINAL_RESPONSE).then(setStoredHash)
  }, [])

  useEffect(() => {
    sha256(input).then(setCurrentHash)
    setChecked(false)
  }, [input])

  const match = currentHash && storedHash && currentHash === storedHash

  function resetPayload() {
    setInput(ORIGINAL_RESPONSE)
    setChecked(false)
  }

  return (
    <div>
      <Topbar title="Verification" subtitle="Re-hash a stored API response and compare it against the anchored proof" />
      <div className="p-5 lg:p-8 grid lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3 mb-1">
            <h3 className="font-display font-semibold text-white">Anchored request</h3>
            <Link
              to={`/transactions/${sampleTx.id}`}
              state={{ from: '/verification', label: 'verification' }}
              className="font-mono text-xs text-[var(--color-accent-2)] hover:underline"
            >
              {sampleTx.id}
            </Link>
          </div>
          <p className="text-xs text-[var(--color-text-faint)] mb-4">
            {sampleTx.api} - settled {formatDateTime(sampleTx.timestamp)}
          </p>

          <label className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">API response payload</label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            spellCheck={false}
            className="mt-2 w-full font-mono text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-lg p-3 text-white outline-none focus:border-[var(--color-accent)] resize-none"
          />
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => setChecked(true)}
              className="flex-1 py-2.5 rounded-lg bg-[var(--color-accent)] hover:bg-[#3d5ce0] text-white text-sm font-medium transition-colors"
            >
              Verify response
            </button>
            <button
              onClick={resetPayload}
              className="px-4 py-2.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text-soft)] hover:text-white hover:bg-[var(--color-raised)] text-sm font-medium transition-colors"
            >
              Reset
            </button>
          </div>
          <p className="text-[11px] text-[var(--color-text-faint)] mt-2">
            Try editing a value above, such as the price, to see verification catch a tampered payload.
          </p>
        </div>

        <div className="card p-5">
          <h3 className="font-display font-semibold text-white mb-4">Result</h3>

          {!checked ? (
            <div className="flex flex-col items-center justify-center text-center py-14 text-[var(--color-text-faint)]">
              <ShieldCheck size={28} className="mb-3 opacity-50" />
              <p className="text-sm">Submit the payload to compare its fingerprint against the on-chain proof.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className={`rounded-lg p-4 flex items-center gap-3 border ${
                  match
                    ? 'border-[var(--color-success)]/30 bg-[var(--color-success-soft)]'
                    : 'border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)]'
                }`}
              >
                {match ? (
                  <CheckCircle2 size={20} className="text-[var(--color-success)] shrink-0" />
                ) : (
                  <XCircle size={20} className="text-[var(--color-danger)] shrink-0" />
                )}
                <div>
                  <p className={`text-sm font-semibold ${match ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}`}>
                    {match ? 'Response authentic' : 'Response tampered'}
                  </p>
                  <p className="text-xs text-[var(--color-text-soft)]">
                    {match ? 'Hash match - transaction verified - timestamp verified' : 'Hash mismatch detected against anchored proof'}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs font-mono">
                <div className="p-3 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)]">
                  <p className="text-[var(--color-text-faint)] mb-1 font-sans">Current hash</p>
                  <p className="break-all text-white">{currentHash}</p>
                </div>
                <div className="p-3 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)]">
                  <p className="text-[var(--color-text-faint)] mb-1 font-sans">Stored on-chain hash</p>
                  <p className="break-all text-white">{storedHash}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--color-border)] space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--color-text-faint)]">Algorand transaction</span>
                  <span className="font-mono text-[var(--color-accent-2)]">{formatShortHash(sampleTx.txId, 8)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--color-text-faint)]">Request ID</span>
                  <span className="font-mono">{sampleTx.id}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
