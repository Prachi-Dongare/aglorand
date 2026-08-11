import { Check, X } from 'lucide-react'

// The signature visual for TrustLedger: every audit trail renders as a literal
// chain of linked ledger blocks, each hexagonal node anchored to the next by a
// glowing rail — the audit trail rendered as the thing it actually is: a chain.
export default function LedgerChain({ steps }) {
  const toneColor = {
    success: 'var(--color-success)',
    danger: 'var(--color-danger)',
    neutral: 'var(--color-accent-2)',
  }

  return (
    <div className="relative pl-2">
      {steps.map((step, i) => {
        const color = toneColor[step.tone] || toneColor.neutral
        const isLast = i === steps.length - 1
        return (
          <div key={i} className="relative flex gap-4 pb-8 last:pb-0">
            {!isLast && (
              <div
                className="absolute left-[19px] top-10 bottom-0 w-px"
                style={{ background: `linear-gradient(180deg, ${color}55, var(--color-border))` }}
              />
            )}
            <div
              className="relative shrink-0 w-10 h-10 flex items-center justify-center"
              style={{
                clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
                background: 'var(--color-raised)',
                boxShadow: `0 0 0 1px ${color}66, 0 0 16px ${color}33`,
              }}
            >
              {step.tone === 'danger' ? (
                <X size={15} color={color} strokeWidth={2.5} />
              ) : (
                <Check size={15} color={color} strokeWidth={2.5} />
              )}
            </div>
            <div className="flex-1 min-w-0 pt-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium text-white">{step.title}</p>
                <span className="text-[11px] font-mono text-[var(--color-text-faint)] shrink-0">{step.time}</span>
              </div>
              <p className="text-xs text-[var(--color-text-soft)] mt-1 font-mono break-all">{step.detail}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
