import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react'

function validate(values) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Name is required.'
  if (!values.email.trim()) errors.email = 'Email is required.'
  else if (!/^\S+@\S+\.\S+$/.test(values.email)) errors.email = 'Enter a valid email address.'
  if (!values.wallet.trim()) errors.wallet = 'Wallet address is required.'
  else if (values.wallet.trim().length < 12) errors.wallet = 'Enter a longer Algorand wallet address.'
  if (!values.password) errors.password = 'Password is required.'
  else if (values.password.length < 6) errors.password = 'Use at least 6 characters.'
  return errors
}

export default function Signup() {
  const navigate = useNavigate()
  const [values, setValues] = useState({
    name: 'Enterprise Auditor',
    email: 'judge@trustledger.ai',
    wallet: 'ALGO7F3K9X2M4P8Q1R6T5V0W9Y2Z4B7C1D3E92A',
    password: 'demo123',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function submit(event) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setLoading(true)
    setTimeout(() => {
      localStorage.setItem('trustledger-session', 'active')
      localStorage.setItem('trustledger-user', JSON.stringify({ name: values.name, email: values.email, wallet: values.wallet }))
      navigate('/dashboard', { replace: true })
    }, 950)
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-5 bg-[var(--color-bg)]">
      <form onSubmit={submit} className="card w-full max-w-lg p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--color-accent-soft)] flex items-center justify-center text-[var(--color-accent-2)] shrink-0">
            <ShieldCheck size={18} />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-[var(--color-text-faint)]">TrustLedger AI</p>
            <h1 className="font-display text-2xl font-semibold text-white mt-1">Create demo account</h1>
            <p className="text-sm text-[var(--color-text-soft)] mt-2">Client-side signup creates a local mock session for the dashboard demo.</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block sm:col-span-2">
            <span className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Name</span>
            <input value={values.name} onChange={(e) => update('name', e.target.value)} className="mt-2 w-full rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--color-accent)]" />
            {errors.name && <span className="text-xs text-[var(--color-danger)] mt-1 block">{errors.name}</span>}
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Email</span>
            <input value={values.email} onChange={(e) => update('email', e.target.value)} className="mt-2 w-full rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--color-accent)]" autoComplete="email" />
            {errors.email && <span className="text-xs text-[var(--color-danger)] mt-1 block">{errors.email}</span>}
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Connected wallet</span>
            <input value={values.wallet} onChange={(e) => update('wallet', e.target.value)} className="mt-2 w-full rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] px-3 py-2.5 text-sm text-white font-mono outline-none focus:border-[var(--color-accent)]" />
            {errors.wallet && <span className="text-xs text-[var(--color-danger)] mt-1 block">{errors.wallet}</span>}
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Password</span>
            <input value={values.password} onChange={(e) => update('password', e.target.value)} className="mt-2 w-full rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--color-accent)]" type="password" autoComplete="new-password" />
            {errors.password && <span className="text-xs text-[var(--color-danger)] mt-1 block">{errors.password}</span>}
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-accent)] hover:bg-[#3d5ce0] disabled:opacity-70 disabled:cursor-wait text-white text-sm font-medium py-2.5 transition-colors"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
          {loading ? 'Creating account...' : 'Create account'}
        </button>
        <p className="text-sm text-[var(--color-text-soft)] text-center">
          Already have an account? <Link to="/login" className="text-[var(--color-accent-2)] hover:underline">Sign in</Link>
        </p>
      </form>
    </main>
  )
}
