import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react'

const DEMO_EMAIL = 'judge@trustledger.ai'

function validate(values, isCreating) {
  const errors = {}

  if (!values.email.trim()) {
    errors.email = 'Email is required.'
  } else if (!/^\S+@\S+\.\S+$/.test(values.email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  } else if (values.password.length < 6) {
    errors.password = 'Use at least 6 characters.'
  }

  if (isCreating) {
    if (!values.name.trim()) errors.name = 'Full name is required.'
    if (!values.confirmPassword) errors.confirmPassword = 'Confirm your password.'
    else if (values.password !== values.confirmPassword) errors.confirmPassword = 'Passwords must match.'
  }

  return errors
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({
    name: 'Enterprise Auditor',
    email: DEMO_EMAIL,
    password: 'demo123',
    confirmPassword: 'demo123',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [notice, setNotice] = useState('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setMounted(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    setNotice('')
  }

  function submit(event) {
    event.preventDefault()
    const nextErrors = validate(values, isCreating)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setLoading(true)
    setTimeout(() => {
      localStorage.setItem('trustledger-session', 'active')
      localStorage.setItem(
        'trustledger-user',
        JSON.stringify({ name: values.name || 'Enterprise Auditor', email: values.email })
      )
      navigate(location.state?.from || '/dashboard', { replace: true })
    }, 850)
  }

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[var(--color-bg)]">
      <div className="background-grid" aria-hidden="true" />
      <div className="hero-radial" aria-hidden="true" />
      <div className="mx-auto flex min-h-screen w-full max-w-[1480px] flex-col px-6 py-10 lg:px-8">
        <div className="grid min-h-screen gap-10 lg:grid-cols-[1.14fr_0.86fr] lg:items-center">
          <section className="relative flex min-h-[620px] flex-1 flex-col justify-center overflow-hidden rounded-[36px] border border-white/10 bg-white/5 p-7 shadow-[0_50px_120px_-80px_rgba(20,67,132,0.45)] lg:p-10">
            <div className="absolute -right-24 top-16 h-64 w-64 rounded-full bg-[#4f6bff]/10 blur-3xl" />
            <div className="absolute left-4 top-24 h-36 w-36 rounded-full bg-cyan-400/8 blur-3xl" />
            <div className="absolute inset-y-0 right-0 hidden w-1/3 rounded-l-[80px] bg-[radial-gradient(circle_at_left,rgba(79,107,255,0.18),transparent_55%)] lg:block" />

            <div className="relative z-10 space-y-10">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-[rgba(79,107,255,0.16)] text-[#8fb8ff] shadow-[0_16px_60px_-44px_rgba(79,107,255,0.45)]">
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.32em] text-[#97a8ff]">
                    TrustLedger AI
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.42em] text-[var(--color-text-faint)]">
                    PAYMENT LOGGING & AUDIT INFRA
                  </p>
                </div>
              </div>

                <div className="max-w-2xl space-y-10">
                <h1 className="font-display text-[min(5.2rem,clamp(3rem,6vw,5.6rem))] leading-[0.95] tracking-[-0.04em] text-white">
                  Auditable autonomous payments,<br />ready for judges to click through.
                </h1>
                <p className="max-w-xl text-base leading-7 text-[var(--color-text-soft)] sm:text-lg">
                  Mock auth opens the dashboard shell with Algorand testnet proofs, risk decisions, and verification workflows wired end to end.
                </p>
              </div>

              <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[rgba(255,255,255,0.04)] p-6 shadow-[0_20px_60px_-40px_rgba(25,70,143,0.45)]">
                <div className="flow-panel">
                  <div className="flow-step">
                    <div className="flow-pin" />
                    <div>
                      <p className="text-sm font-semibold text-white">Payment</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.28em] text-[var(--color-text-faint)]">Source event</p>
                    </div>
                  </div>
                  <div className="flow-step">
                    <div className="flow-pin" />
                    <div>
                      <p className="text-sm font-semibold text-white">AI risk engine</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.28em] text-[var(--color-text-faint)]">Autonomous evaluation</p>
                    </div>
                  </div>
                  <div className="flow-step">
                    <div className="flow-pin" />
                    <div>
                      <p className="text-sm font-semibold text-white">Verified</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.28em] text-[var(--color-text-faint)]">Policy & audit check</p>
                    </div>
                  </div>
                  <div className="flow-step">
                    <div className="flow-pin" />
                    <div>
                      <p className="text-sm font-semibold text-white">Algorand ledger</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.28em] text-[var(--color-text-faint)]">Testnet proof store</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="status-chip">Payment Verified ✓</div>
                <div className="status-chip">Risk Score 12 / 100</div>
                <div className="status-chip">Algorand Testnet</div>
                <div className="status-chip">Audit Trail Secured</div>
              </div>
            </div>
          </section>

          <section className="flex items-center justify-center px-4 lg:px-0">
            <div className={`relative w-full max-w-[480px] rounded-[28px] border border-white/10 bg-[rgba(18,23,34,0.86)] p-7 shadow-[0_34px_120px_-62px_rgba(46,96,242,0.4)] transition-all duration-700 ease-out ${
                mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              <div className="absolute inset-x-6 top-0 h-1 rounded-full bg-gradient-to-r from-[#4f6bff]/80 via-[#00c8ff]/50 to-[#4f6bff]/80 opacity-60" />
              <div className="auth-card-scene">
                <div className={`auth-flip-card ${isCreating ? 'is-flipped' : ''}`}>
                  <div className={`auth-card-face auth-card-front ${isCreating ? 'absolute inset-0' : 'relative'}`}>
                    <form onSubmit={submit} className="space-y-6">
                      <div className="space-y-2">
                        <p className="text-[11px] uppercase tracking-[0.34em] text-[#97a8ff]">Welcome back</p>
                        <h2 className="font-display text-3xl font-semibold text-white">Sign in</h2>
                        <p className="max-w-xl text-sm leading-6 text-[var(--color-text-soft)]">
                          Use the demo credentials or any valid email and 6+ character password.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <label className="block">
                          <span className="text-xs uppercase tracking-[0.3em] text-[var(--color-text-faint)]">Email</span>
                          <input
                            value={values.email}
                            onChange={(e) => update('email', e.target.value)}
                            autoComplete="email"
                            className="mt-2 w-full rounded-3xl border border-white/10 bg-[rgba(255,255,255,0.04)] px-4 py-3 text-sm text-white outline-none transition focus:border-[#4f6bff] focus:ring-2 focus:ring-[#4f6bff]/20"
                            placeholder="judge@trustledger.ai"
                          />
                          {errors.email && <span className="text-xs text-[var(--color-danger)] mt-2 block">{errors.email}</span>}
                        </label>
                        <label className="block">
                          <span className="text-xs uppercase tracking-[0.3em] text-[var(--color-text-faint)]">Password</span>
                          <input
                            value={values.password}
                            onChange={(e) => update('password', e.target.value)}
                            type="password"
                            autoComplete="current-password"
                            className="mt-2 w-full rounded-3xl border border-white/10 bg-[rgba(255,255,255,0.04)] px-4 py-3 text-sm text-white outline-none transition focus:border-[#4f6bff] focus:ring-2 focus:ring-[#4f6bff]/20"
                            placeholder="••••••••"
                          />
                          {errors.password && <span className="text-xs text-[var(--color-danger)] mt-2 block">{errors.password}</span>}
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="group inline-flex w-full items-center justify-center gap-3 rounded-3xl bg-gradient-to-r from-[#4f6bff] to-[#00c8ff] px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_50px_-30px_rgba(79,107,255,0.9)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
                      >
                        {loading ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />}
                        {loading ? 'Opening dashboard...' : 'Sign in'}
                      </button>

                      <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                        <button
                          type="button"
                          onClick={() => setNotice('Password recovery is out of scope for the hackathon demo. Use demo123 to continue.')}
                          className="text-[var(--color-text-faint)] transition hover:text-white"
                        >
                          Forgot password?
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreating(true)
                            setErrors({})
                            setNotice('')
                          }}
                          className="text-sm font-semibold text-[#00c8ff] transition hover:text-[#d1f7ff]"
                        >
                          Create account →
                        </button>
                      </div>
                      {notice && <p className="rounded-3xl border border-[#4f6bff]/15 bg-[#1d2b49] px-4 py-3 text-sm text-[#b3d7ff]">{notice}</p>}
                    </form>
                  </div>

                  <div className={`auth-card-face auth-card-back ${!isCreating ? 'absolute inset-0' : 'relative'}`}>
                    <form onSubmit={submit} className="space-y-9">
                      <div className="space-y-1">
                        <p className="text-[11px] uppercase tracking-[0.34em] text-[#97a8ff]">Get started</p>
                        <h2 className="font-display text-3xl font-semibold text-white break-words">Create your TrustLedger account</h2>
                        <p className="max-w-xl text-sm leading-6 text-[var(--color-text-soft)]">
                          Create a local demo account to access the dashboard and testnet audit experience.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <label className="block">
                          <span className="text-xs uppercase tracking-[0.3em] text-[var(--color-text-faint)]">Full name</span>
                          <input
                            value={values.name}
                            onChange={(e) => update('name', e.target.value)}
                            className="mt-2 w-full rounded-3xl border border-white/10 bg-[rgba(255,255,255,0.04)] px-4 py-3 text-sm text-white outline-none transition focus:border-[#4f6bff] focus:ring-2 focus:ring-[#4f6bff]/20"
                          />
                          {errors.name && <span className="text-xs text-[var(--color-danger)] mt-2 block">{errors.name}</span>}
                        </label>
                        <label className="block">
                          <span className="text-xs uppercase tracking-[0.3em] text-[var(--color-text-faint)]">Email</span>
                          <input
                            value={values.email}
                            onChange={(e) => update('email', e.target.value)}
                            autoComplete="email"
                            className="mt-2 w-full rounded-3xl border border-white/10 bg-[rgba(255,255,255,0.04)] px-4 py-3 text-sm text-white outline-none transition focus:border-[#4f6bff] focus:ring-2 focus:ring-[#4f6bff]/20"
                          />
                          {errors.email && <span className="text-xs text-[var(--color-danger)] mt-2 block">{errors.email}</span>}
                        </label>
                        <label className="block">
                          <span className="text-xs uppercase tracking-[0.3em] text-[var(--color-text-faint)]">Password</span>
                          <input
                            value={values.password}
                            onChange={(e) => update('password', e.target.value)}
                            type="password"
                            autoComplete="new-password"
                            className="mt-2 w-full rounded-3xl border border-white/10 bg-[rgba(255,255,255,0.04)] px-4 py-3 text-sm text-white outline-none transition focus:border-[#4f6bff] focus:ring-2 focus:ring-[#4f6bff]/20"
                          />
                          {errors.password && <span className="text-xs text-[var(--color-danger)] mt-2 block">{errors.password}</span>}
                        </label>
                        <label className="block">
                          <span className="text-xs uppercase tracking-[0.3em] text-[var(--color-text-faint)]">Confirm password</span>
                          <input
                            value={values.confirmPassword}
                            onChange={(e) => update('confirmPassword', e.target.value)}
                            type="password"
                            autoComplete="new-password"
                            className="mt-2 w-full rounded-3xl border border-white/10 bg-[rgba(255,255,255,0.04)] px-4 py-3 text-sm text-white outline-none transition focus:border-[#4f6bff] focus:ring-2 focus:ring-[#4f6bff]/20"
                          />
                          {errors.confirmPassword && <span className="text-xs text-[var(--color-danger)] mt-2 block">{errors.confirmPassword}</span>}
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="group inline-flex w-full items-center justify-center gap-3 rounded-3xl bg-gradient-to-r from-[#4f6bff] to-[#00c8ff] px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_50px_-30px_rgba(79,107,255,0.9)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
                      >
                        {loading ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />}
                        {loading ? 'Creating account...' : 'Create account'}
                      </button>

                      <div className="text-center text-sm text-[var(--color-text-faint)]">
                        Already have an account?{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreating(false)
                            setErrors({})
                          }}
                          className="font-semibold text-[#00c8ff] transition hover:text-[#d1f7ff]"
                        >
                          Sign in
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
