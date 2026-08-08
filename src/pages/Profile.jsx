import { Link, useNavigate } from 'react-router-dom'
import { LogOut, ShieldCheck, WalletCards } from 'lucide-react'
import Topbar from '../components/Topbar'
import { DecisionBadge, StatusBadge } from '../components/Badges'
import { transactions } from '../data/mockData'
import { formatCurrency, formatDateTime, formatShortHash } from '../utils/format'

const DEFAULT_USER = {
  name: 'Enterprise Auditor',
  email: 'judge@trustledger.ai',
  wallet: 'ALGO7F3K9X2M4P8Q1R6T5V0W9Y2Z4B7C1D3E92A',
}

function getUser() {
  try {
    return { ...DEFAULT_USER, ...JSON.parse(localStorage.getItem('trustledger-user') || '{}') }
  } catch {
    return DEFAULT_USER
  }
}

export default function Profile() {
  const navigate = useNavigate()
  const user = getUser()
  const recent = transactions.slice(0, 4)

  function signOut() {
    localStorage.removeItem('trustledger-session')
    navigate('/login', { replace: true })
  }

  return (
    <div>
      <Topbar title="Profile" subtitle="Account, wallet, and recent audit activity" />
      <div className="p-5 lg:p-8 space-y-5">
        <div className="grid lg:grid-cols-[1fr_360px] gap-5">
          <section className="card p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[var(--color-accent)] to-[var(--color-accent-2)] flex items-center justify-center text-base font-semibold text-white font-display">
                  {user.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">{user.name}</h2>
                  <p className="text-sm text-[var(--color-text-soft)]">{user.email}</p>
                </div>
              </div>
              <button
                onClick={signOut}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text-soft)] hover:text-white hover:bg-[var(--color-raised)] text-sm font-medium transition-colors"
              >
                <LogOut size={15} />
                Sign out
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 mt-6">
              <div className="rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] p-4">
                <p className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Role</p>
                <p className="text-sm text-white mt-1">Audit Operator</p>
              </div>
              <div className="rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] p-4">
                <p className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Workspace</p>
                <p className="text-sm text-white mt-1">Hackathon Demo</p>
              </div>
              <div className="rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] p-4">
                <p className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Network</p>
                <p className="text-sm text-white mt-1">Algorand Testnet</p>
              </div>
            </div>
          </section>

          <aside className="card p-5">
            <div className="flex items-center gap-2 text-[var(--color-accent-2)] mb-3">
              <WalletCards size={17} />
              <h3 className="font-display font-semibold text-white">Connected wallet</h3>
            </div>
            <p className="font-mono text-sm text-white break-all">{user.wallet}</p>
            <div className="mt-4 pt-4 border-t border-[var(--color-border)] flex items-center gap-2 text-sm text-[var(--color-success)]">
              <ShieldCheck size={16} />
              Wallet verified for autonomous payments
            </div>
          </aside>
        </div>

        <section className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-white">Recent activity</h3>
              <p className="text-xs text-[var(--color-text-faint)]">Open any request to inspect its full audit trail.</p>
            </div>
            <Link to="/transactions" className="text-xs text-[var(--color-accent-2)] hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {recent.map((tx) => (
              <Link key={tx.id} to={`/transactions/${tx.id}`} className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 py-3 hover:bg-[var(--color-raised)] -mx-3 px-3 rounded-lg transition-colors">
                <div>
                  <p className="font-mono text-sm text-[var(--color-accent-2)]">{tx.id}</p>
                  <p className="text-sm text-white mt-0.5">{tx.api}</p>
                  <p className="text-xs text-[var(--color-text-faint)] font-mono">{formatShortHash(tx.walletFull, 8)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-white">{formatCurrency(tx.amount, tx.currency)}</span>
                  <DecisionBadge decision={tx.decision} />
                  <StatusBadge status={tx.status} />
                  <span className="text-xs text-[var(--color-text-faint)] font-mono">{formatDateTime(tx.timestamp)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
