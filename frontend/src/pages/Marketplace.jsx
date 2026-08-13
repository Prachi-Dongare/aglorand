import { useMemo, useState } from 'react'
import Topbar from '../components/Topbar'
import ServiceCard from '../components/ServiceCard'
import PaymentModal from '../components/PaymentModal'
import { services } from '../data/mockData'
import EmptyState from '../components/EmptyState'
import { Search } from 'lucide-react'

const categories = ['All', ...new Set(services.map((service) => service.category))]

export default function Marketplace() {
  const [selected, setSelected] = useState(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')

  const visibleServices = useMemo(() => {
    const term = query.trim().toLowerCase()
    return services.filter((service) => {
      const matchesCategory = category === 'All' || service.category === category
      const matchesQuery =
        !term ||
        [service.name, service.provider, service.description, service.category]
          .some((value) => value.toLowerCase().includes(term))
      return matchesCategory && matchesQuery
    })
  }, [category, query])

  return (
    <div>
      <Topbar title="AI Marketplace" subtitle="Services your agents can discover and pay for autonomously" />
      <div className="p-5 lg:p-8 space-y-4">
        <div className="flex flex-col xl:flex-row gap-3 xl:items-center xl:justify-between">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] w-full xl:w-96">
            <Search size={15} className="text-[var(--color-text-faint)]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search API, provider, risk..."
              className="bg-transparent text-sm outline-none w-full placeholder:text-[var(--color-text-faint)]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  category === item
                    ? 'bg-[var(--color-accent-soft)] text-white border-[var(--color-accent)]/40'
                    : 'border-[var(--color-border)] text-[var(--color-text-soft)] hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {visibleServices.length > 0 ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleServices.map((s) => (
            <ServiceCard key={s.id} service={s} onRequest={setSelected} />
            ))}
          </div>
        ) : (
          <EmptyState title="No services found" detail="Clear the marketplace search or switch categories to see available AI services." />
        )}
      </div>
      {selected && <PaymentModal service={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
