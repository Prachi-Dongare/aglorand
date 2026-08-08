import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, CheckCircle2, Search, ShieldAlert, X } from 'lucide-react'
import { services, transactions } from '../data/mockData'
import { formatCurrency, formatShortHash, formatTime } from '../utils/format'

const pages = [
  { label: 'Overview', detail: 'Dashboard metrics', to: '/dashboard' },
  { label: 'AI Marketplace', detail: 'Request paid services', to: '/marketplace' },
  { label: 'Transactions', detail: 'Payment log', to: '/transactions' },
  { label: 'Audit Timeline', detail: 'Ledger-chain view', to: '/audit' },
  { label: 'Verification', detail: 'Hash proof checker', to: '/verification' },
  { label: 'Risk Monitor', detail: 'Decision engine policy', to: '/risk-monitor' },
  { label: 'Settings', detail: 'Spending limits', to: '/settings' },
  { label: 'Profile', detail: 'Account and wallet', to: '/profile' },
]

function getInitials() {
  try {
    const user = JSON.parse(localStorage.getItem('trustledger-user') || '{}')
    return (user.name || 'Enterprise Auditor').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  } catch {
    return 'EA'
  }
}

export default function Topbar({ title, subtitle }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [reviewed, setReviewed] = useState(false)

  const results = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []

    const txResults = transactions
      .filter((tx) => [tx.id, tx.wallet, tx.walletFull, tx.api, tx.txId].filter(Boolean).some((value) => value.toLowerCase().includes(term)))
      .map((tx) => ({
        key: tx.id,
        label: tx.id,
        detail: `${tx.api} - ${formatCurrency(tx.amount, tx.currency)} - ${formatShortHash(tx.walletFull, 6)}`,
        to: `/transactions/${tx.id}`,
      }))

    const serviceResults = services
      .filter((service) => [service.name, service.provider, service.category, service.risk].some((value) => value.toLowerCase().includes(term)))
      .map((service) => ({
        key: service.id,
        label: service.name,
        detail: `${service.provider} - ${service.risk} risk - ${formatCurrency(service.price, service.currency)}`,
        to: '/marketplace',
      }))

    const pageResults = pages
      .filter((page) => [page.label, page.detail].some((value) => value.toLowerCase().includes(term)))
      .map((page) => ({ key: page.to, ...page }))

    return [...txResults, ...serviceResults, ...pageResults].slice(0, 7)
  }, [query])

  const notifications = [
    {
      id: 'risk',
      icon: ShieldAlert,
      title: 'High-risk payment blocked',
      detail: `${transactions[3].id} exceeded spending policy`,
      to: `/transactions/${transactions[3].id}`,
      tone: 'text-[var(--color-danger)]',
    },
    {
      id: 'verify',
      icon: CheckCircle2,
      title: 'Verification review ready',
      detail: `${transactions[5].id} has an unverified response hash`,
      to: `/transactions/${transactions[5].id}`,
      tone: 'text-[var(--color-warning)]',
    },
  ]

  function openResult(to) {
    setSearchOpen(false)
    setQuery('')
    navigate(to)
  }

  function submitSearch(event) {
    event.preventDefault()
    if (results[0]) openResult(results[0].to)
  }

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 h-16 px-5 lg:px-8 border-b border-[var(--color-border)] bg-[var(--color-bg)]/80 backdrop-blur">
      <div className="min-w-0">
        <h1 className="font-display font-semibold text-lg tracking-tight text-white truncate">{title}</h1>
        {subtitle && <p className="text-xs text-[var(--color-text-faint)] truncate">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        <form onSubmit={submitSearch} className="relative hidden md:block">
          <div className="flex items-center gap-2 w-72 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-sm focus-within:border-[var(--color-accent)]">
            <Search size={15} className="text-[var(--color-text-faint)]" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setSearchOpen(true)
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search request ID, wallet, tx..."
              className="w-full bg-transparent outline-none text-white placeholder:text-[var(--color-text-faint)]"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="text-[var(--color-text-faint)] hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>

          {searchOpen && query && (
            <div className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] card p-2 shadow-2xl">
              {results.length > 0 ? (
                results.map((result) => (
                  <button
                    key={result.key}
                    type="button"
                    onClick={() => openResult(result.to)}
                    className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-[var(--color-raised)] transition-colors"
                  >
                    <span className="block text-sm text-white">{result.label}</span>
                    <span className="block text-xs text-[var(--color-text-faint)] font-mono mt-0.5">{result.detail}</span>
                  </button>
                ))
              ) : (
                <div className="px-3 py-6 text-center">
                  <p className="text-sm text-white">No results found</p>
                  <p className="text-xs text-[var(--color-text-faint)] mt-1">Try a request ID, wallet, API, or page name.</p>
                </div>
              )}
            </div>
          )}
        </form>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((open) => !open)
              setSearchOpen(false)
            }}
            className="relative p-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-soft)] hover:text-white transition-colors"
            aria-label="Open notifications"
          >
            <Bell size={16} />
            {!reviewed && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--color-danger)]" />}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] card p-2 shadow-2xl">
              <div className="flex items-center justify-between px-3 py-2">
                <p className="font-display font-semibold text-sm text-white">Notifications</p>
                <button type="button" onClick={() => setReviewed(true)} className="text-xs text-[var(--color-accent-2)] hover:underline">
                  Mark reviewed
                </button>
              </div>
              {notifications.map(({ id, icon: Icon, title: itemTitle, detail, to, tone }) => (
                <Link
                  key={id}
                  to={to}
                  onClick={() => {
                    setNotificationsOpen(false)
                    setReviewed(true)
                  }}
                  className="flex gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--color-raised)] transition-colors"
                >
                  <Icon size={16} className={`${tone} shrink-0 mt-0.5`} />
                  <span>
                    <span className="block text-sm text-white">{itemTitle}</span>
                    <span className="block text-xs text-[var(--color-text-faint)] mt-0.5">{detail} - {formatTime(transactions[0].timestamp)}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <Link
          to="/profile"
          className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--color-accent)] to-[var(--color-accent-2)] flex items-center justify-center text-xs font-semibold text-white font-display"
          aria-label="Open profile"
        >
          {getInitials()}
        </Link>
      </div>
    </header>
  )
}
