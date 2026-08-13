import { ArrowRight } from 'lucide-react'
import { formatCurrency } from '../utils/format'

export default function ServiceCard({ service, onRequest }) {
  return (
    <div className="card p-5 flex flex-col gap-4 hover:border-[var(--color-border-strong)] transition-colors">

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wide text-[var(--color-text-faint)]">
            {service.category}
          </p>

          <h3 className="font-display font-semibold text-white mt-0.5">
            {service.name}
          </h3>

          <p className="text-xs text-[var(--color-text-faint)] mt-0.5">
            by {service.provider}
          </p>
        </div>

        {/* Risk is evaluated dynamically by TrustLedger */}
        <span className="shrink-0 px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-[var(--color-accent-soft)] text-[var(--color-accent)] border border-[var(--color-accent)]/20">
          AI EVALUATED
        </span>
      </div>

      {/* Description */}
      <p className="text-sm text-[var(--color-text-soft)] leading-relaxed">
        {service.description}
      </p>

      {/* Price + Request */}
      <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)] gap-3">

        {/* Price */}
        <div>
          <p className="font-mono text-lg font-semibold text-white">
            {formatCurrency(service.price, service.currency)}

            <span className="text-xs text-[var(--color-text-faint)] font-sans font-normal">
              {' '} / request
            </span>
          </p>

          <p className="text-[11px] text-[var(--color-text-faint)]">
            {service.calls} calls this month
          </p>
        </div>

        {/* Request button */}
        <button
          onClick={() => onRequest(service)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-medium hover:bg-[#3d5ce0] transition-colors"
        >
          Request access
          <ArrowRight size={14} />
        </button>

      </div>
    </div>
  )
}