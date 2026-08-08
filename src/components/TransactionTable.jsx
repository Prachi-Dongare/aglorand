import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { DecisionBadge, StatusBadge, RiskPill } from './Badges'
import { formatCurrency, formatTime } from '../utils/format'

export default function TransactionTable({ rows }) {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-text-faint)] text-xs uppercase tracking-wide">
              <th className="px-5 py-3 font-medium">Request ID</th>
              <th className="px-5 py-3 font-medium">Wallet</th>
              <th className="px-5 py-3 font-medium">API</th>
              <th className="px-5 py-3 font-medium">Amount</th>
              <th className="px-5 py-3 font-medium">Risk</th>
              <th className="px-5 py-3 font-medium">Decision</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Time</th>
              <th className="px-5 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((tx) => (
              <tr
                key={tx.id}
                onClick={() => navigate(`/transactions/${tx.id}`, { state: { from: location.pathname, label: location.pathname === '/dashboard' ? 'dashboard' : 'transactions' } })}
                className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-raised)] transition-colors cursor-pointer group"
              >
                <td className="px-5 py-3.5 font-mono text-[var(--color-accent-2)]">{tx.id}</td>
                <td className="px-5 py-3.5 font-mono text-[var(--color-text-soft)]">{tx.wallet}</td>
                <td className="px-5 py-3.5 text-white">{tx.api}</td>
                <td className="px-5 py-3.5 font-mono">{formatCurrency(tx.amount, tx.currency)}</td>
                <td className="px-5 py-3.5"><RiskPill score={tx.risk} /></td>
                <td className="px-5 py-3.5"><DecisionBadge decision={tx.decision} /></td>
                <td className="px-5 py-3.5"><StatusBadge status={tx.status} /></td>
                <td className="px-5 py-3.5 text-[var(--color-text-faint)] font-mono text-xs">
                  {formatTime(tx.timestamp)}
                </td>
                <td className="px-5 py-3.5">
                  <ArrowUpRight size={15} className="text-[var(--color-text-faint)] group-hover:text-white transition-colors" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
