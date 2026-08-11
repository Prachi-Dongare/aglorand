import Topbar from '../components/Topbar'
import { decisionRules, stats } from '../data/mockData'
import { AlertTriangle } from 'lucide-react'

const bands = [
  { range: '0 – 30', label: 'Low risk', outcome: 'Approved automatically', tone: 'success' },
  { range: '31 – 60', label: 'Medium risk', outcome: 'Approved with conditional review', tone: 'warning' },
  { range: '61 – 100', label: 'High risk', outcome: 'Blocked before settlement', tone: 'danger' },
]

export default function RiskMonitor() {
  return (
    <div>
      <Topbar title="Risk Monitor" subtitle="How the AI decision engine scores and explains every payment" />
      <div className="p-5 lg:p-8 space-y-6">
        <div className="card p-5">
          <h3 className="font-display font-semibold text-white mb-1">Scoring factors</h3>
          <p className="text-xs text-[var(--color-text-faint)] mb-4">Applied to every request before settlement. Base score starts at 0.</p>
          <div className="space-y-2">
            {decisionRules.map((r) => (
              <div key={r.label} className="flex items-center justify-between px-4 py-3 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)]">
                <span className="text-sm text-white">{r.label}</span>
                <span className="font-mono text-sm text-[var(--color-warning)]">+{r.points}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {bands.map((b) => (
            <div key={b.range} className="card p-5">
              <p className={`text-xs font-medium uppercase tracking-wide ${
                b.tone === 'success' ? 'text-[var(--color-success)]' : b.tone === 'warning' ? 'text-[var(--color-warning)]' : 'text-[var(--color-danger)]'
              }`}>{b.label}</p>
              <p className="font-display font-semibold text-2xl text-white mt-1">{b.range}</p>
              <p className="text-sm text-[var(--color-text-soft)] mt-2">{b.outcome}</p>
            </div>
          ))}
        </div>

        <div className="card p-5 flex items-start gap-3">
          <AlertTriangle size={18} className="text-[var(--color-warning)] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-white font-medium">Explainability is required, not optional</p>
            <p className="text-sm text-[var(--color-text-soft)] mt-1">
              Every approve or block decision is stored with its evidence — the specific factors and point contributions that produced the score — so an auditor can reconstruct the reasoning months later, not just the outcome.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4">
            <p className="text-xs text-[var(--color-text-faint)] uppercase">Approval rate</p>
            <p className="font-display text-xl font-semibold text-white mt-1">{stats.approvalRate}%</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[var(--color-text-faint)] uppercase">Verification rate</p>
            <p className="font-display text-xl font-semibold text-white mt-1">{stats.verificationRate}%</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[var(--color-text-faint)] uppercase">Blocked (30d)</p>
            <p className="font-display text-xl font-semibold text-white mt-1">{stats.blocked}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[var(--color-text-faint)] uppercase">Avg. decision time</p>
            <p className="font-display text-xl font-semibold text-white mt-1">180ms</p>
          </div>
        </div>
      </div>
    </div>
  )
}
