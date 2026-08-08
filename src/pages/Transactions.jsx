import { useMemo, useState } from 'react'
import Topbar from '../components/Topbar'
import TransactionTable from '../components/TransactionTable'
import EmptyState from '../components/EmptyState'
import { transactions } from '../data/mockData'
import { Search } from 'lucide-react'

const FILTERS = ['All', 'Approved', 'Blocked', 'Verified', 'Unverified']

export default function Transactions() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')

  const rows = useMemo(() => {
    return transactions.filter((t) => {
      const matchesQuery =
        !query ||
        t.id.toLowerCase().includes(query.toLowerCase()) ||
        t.wallet.toLowerCase().includes(query.toLowerCase()) ||
        t.api.toLowerCase().includes(query.toLowerCase())
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Approved' && t.decision === 'APPROVED') ||
        (filter === 'Blocked' && t.decision === 'BLOCKED') ||
        (filter === 'Verified' && t.status === 'VERIFIED') ||
        (filter === 'Unverified' && t.status === 'UNVERIFIED')
      return matchesQuery && matchesFilter
    })
  }, [query, filter])

  return (
    <div>
      <Topbar title="Transactions" subtitle={`${transactions.length} payments logged across all agents`} />
      <div className="p-5 lg:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] w-full sm:w-80">
            <Search size={15} className="text-[var(--color-text-faint)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search request, wallet, API..."
              className="bg-transparent text-sm outline-none w-full placeholder:text-[var(--color-text-faint)]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  filter === f
                    ? 'bg-[var(--color-accent-soft)] text-white border-[var(--color-accent)]/40'
                    : 'border-[var(--color-border)] text-[var(--color-text-soft)] hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {rows.length > 0 ? (
          <TransactionTable rows={rows} />
        ) : (
          <EmptyState title="No transactions match" detail="Clear the search or choose a different status filter to return to the payment log." />
        )}
      </div>
    </div>
  )
}
