import { SearchX } from 'lucide-react'

export default function EmptyState({ title = 'No results found', detail = 'Try clearing the search or choosing a different filter.' }) {
  return (
    <div className="card p-8 flex flex-col items-center justify-center text-center min-h-44">
      <div className="w-10 h-10 rounded-lg bg-[var(--color-raised)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-faint)] mb-3">
        <SearchX size={18} />
      </div>
      <p className="font-display font-semibold text-white">{title}</p>
      <p className="text-sm text-[var(--color-text-faint)] mt-1 max-w-sm">{detail}</p>
    </div>
  )
}
