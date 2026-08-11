import { NavLink } from 'react-router-dom'
import { LayoutGrid, Store, ArrowLeftRight, GitCommitVertical, ShieldCheck, Gauge, Settings, Diamond } from 'lucide-react'

const nav = [
  { to: '/dashboard', label: 'Overview', icon: LayoutGrid },
  { to: '/marketplace', label: 'AI Marketplace', icon: Store },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/audit', label: 'Audit Timeline', icon: GitCommitVertical },
  { to: '/verification', label: 'Verification', icon: ShieldCheck },
  { to: '/risk-monitor', label: 'Risk Monitor', icon: Gauge },
]

const utilityNav = [{ to: '/settings', label: 'Settings', icon: Settings }]

function NavItems({ compact = false }) {
  return [...nav, ...(compact ? utilityNav : [])].map(({ to, label, icon: Icon }) => (
    <NavLink
      key={to}
      to={to}
      className={({ isActive }) =>
        compact
          ? `w-20 h-14 rounded-lg flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              isActive ? 'bg-[var(--color-accent-soft)] text-white' : 'text-[var(--color-text-soft)]'
            }`
          : `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[var(--color-accent-soft)] text-white'
                : 'text-[var(--color-text-soft)] hover:text-white hover:bg-[var(--color-raised)]'
            }`
      }
    >
      <Icon size={compact ? 16 : 17} strokeWidth={2} />
      <span className={compact ? 'truncate max-w-16' : ''}>{compact ? label.replace('AI ', '').replace(' Timeline', '') : label}</span>
    </NavLink>
  ))
}

export default function Sidebar() {
  return (
    <>
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)]/60 backdrop-blur h-screen sticky top-0">
        <div className="flex items-center gap-2.5 px-6 h-16 border-b border-[var(--color-border)]">
          <div className="w-8 h-8 rounded-lg bg-[var(--color-accent-soft)] flex items-center justify-center text-[var(--color-accent-2)]">
            <Diamond size={16} strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <p className="font-display font-semibold text-[15px] tracking-tight">TrustLedger</p>
            <p className="text-[10px] uppercase tracking-widest text-[var(--color-text-faint)]">AI Audit Infra</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          <NavItems />
        </nav>

        <div className="px-3 pb-3">
          {utilityNav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'bg-[var(--color-accent-soft)] text-white' : 'text-[var(--color-text-soft)] hover:text-white hover:bg-[var(--color-raised)]'
                }`
              }
            >
              <Icon size={17} strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </div>

        <div className="m-3 mt-0 p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-raised)]">
          <div className="flex items-center gap-2 text-xs text-[var(--color-text-soft)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-success)] opacity-60"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-success)]"></span>
            </span>
            Algorand Testnet
          </div>
          <p className="text-[11px] text-[var(--color-text-faint)] mt-1">Network healthy - block finality ~3.4s</p>
        </div>
      </aside>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur overflow-x-auto">
        <div className="flex min-w-max px-2 py-2 gap-1">
          <NavItems compact />
        </div>
      </nav>
    </>
  )
}
