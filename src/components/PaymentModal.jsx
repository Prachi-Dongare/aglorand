import { useEffect, useMemo, useState } from 'react'
import { X, Check, Loader2, ShieldAlert } from 'lucide-react'

const FLOW_STAGES = [
  { key: 'request', label: '402 Payment Required' },
  { key: 'assess', label: 'AI risk assessment' },
  { key: 'decision', label: 'Decision' },
  { key: 'payment', label: 'x402 payment submitted' },
  { key: 'confirm', label: 'Algorand transaction confirmed' },
  { key: 'response', label: 'API response received' },
  { key: 'hash', label: 'SHA-256 fingerprint generated' },
  { key: 'audit', label: 'Audit record anchored on-chain' },
]

function assessRisk(service) {
  let score = 4
  const evidence = []
  if (service.risk === 'MEDIUM') { score += 22; evidence.push('Provider onboarded recently — moderate trust score') }
  if (service.risk === 'HIGH') { score += 61; evidence.push('Unfamiliar provider — low trust score') }
  if (service.price > 0.5) { score += 15; evidence.push('Amount above typical per-request spend') }
  if (evidence.length === 0) evidence.push('Trusted provider, wallet verified')
  evidence.push('Amount within configured spending limit')
  return { score: Math.min(score, 96), evidence }
}

export default function PaymentModal({ service, onClose }) {
  const [stageIndex, setStageIndex] = useState(-1)
  const [assessment] = useState(() => assessRisk(service))
  const blocked = assessment.score > 60

  const activeStages = blocked ? FLOW_STAGES.slice(0, 3) : FLOW_STAGES

  useEffect(() => {
    if (stageIndex < 0) return
    if (stageIndex >= activeStages.length - 1) return
    const t = setTimeout(() => setStageIndex((i) => i + 1), 750)
    return () => clearTimeout(t)
  }, [stageIndex, activeStages.length])

  const requestId = useMemo(() => `TL-${20482 + Math.floor(service.price * 10)}`, [service.price])
  const txId = useMemo(() => 'A1F3C5E7G9I1K3M5O7Q9S1U3W5Y7'.split('').reverse().join('') + Math.round(Math.random() * 999), [])
  const complete = stageIndex === activeStages.length - 1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-[var(--color-text-faint)]">Authorize payment</p>
            <h3 className="font-display font-semibold text-white">{service.name}</h3>
          </div>
          <button onClick={onClose} className="text-[var(--color-text-faint)] hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-1 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-soft)]">Amount</span>
            <span className="font-mono text-white">{service.price.toFixed(2)} {service.currency}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-soft)]">Network</span>
            <span className="text-white">Algorand Testnet</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-soft)]">Provider</span>
            <span className="text-white">{service.provider}</span>
          </div>
        </div>

        <div className="px-5 py-4 space-y-3">
          {activeStages.map((stage, i) => {
            const done = stageIndex >= 0 && (i < stageIndex || (i === stageIndex && i === activeStages.length - 1))
            const active = stageIndex >= 0 && i === stageIndex && !done
            const pending = stageIndex < 0 || i > stageIndex
            const isDecisionStage = stage.key === 'decision'
            return (
              <div key={stage.key} className="flex items-center gap-3">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                    pending
                      ? 'border-[var(--color-border)] text-[var(--color-text-faint)]'
                      : blocked && isDecisionStage && (done || active)
                      ? 'border-[var(--color-danger)] text-[var(--color-danger)] bg-[var(--color-danger-soft)]'
                      : 'border-[var(--color-success)] text-[var(--color-success)] bg-[var(--color-success-soft)]'
                  }`}
                >
                  {pending ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-current opacity-40" />
                  ) : active ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : blocked && isDecisionStage ? (
                    <ShieldAlert size={13} />
                  ) : (
                    <Check size={13} />
                  )}
                </div>
                <span className={`text-sm ${pending ? 'text-[var(--color-text-faint)]' : 'text-white'}`}>
                  {isDecisionStage
                    ? `Decision: ${blocked ? 'Blocked' : 'Approved'} (risk ${assessment.score}/100)`
                    : stage.label}
                </span>
              </div>
            )
          })}
        </div>

        {stageIndex < 0 && (
          <div className="px-5 pb-5 flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text-soft)] hover:text-white hover:bg-[var(--color-raised)] text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => setStageIndex(0)}
              className="flex-1 py-2.5 rounded-lg bg-[var(--color-accent)] hover:bg-[#3d5ce0] text-white text-sm font-medium transition-colors"
            >
              Confirm payment
            </button>
          </div>
        )}

        {complete && (
          <div className="px-5 pb-5">
            <div
              className={`rounded-lg p-3.5 text-xs space-y-1.5 border ${
                blocked
                  ? 'border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)]'
                  : 'border-[var(--color-success)]/30 bg-[var(--color-success-soft)]'
              }`}
            >
              <p className={`font-medium ${blocked ? 'text-[var(--color-danger)]' : 'text-[var(--color-success)]'}`}>
                {blocked ? 'Payment blocked' : `Request ${requestId} complete`}
              </p>
              <ul className="text-[var(--color-text-soft)] space-y-0.5">
                {assessment.evidence.map((e, i) => (
                  <li key={i}>· {e}</li>
                ))}
              </ul>
              {!blocked && <p className="font-mono text-[var(--color-text-faint)] pt-1">TX {txId.slice(0, 24)}...</p>}
            </div>
            <button
              onClick={onClose}
              className="w-full mt-3 py-2.5 rounded-lg bg-[var(--color-raised)] hover:bg-[var(--color-border)] text-white text-sm font-medium transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
