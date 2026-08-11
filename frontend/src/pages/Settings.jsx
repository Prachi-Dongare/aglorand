import { useState } from 'react'
import Topbar from '../components/Topbar'

const defaults = {
  dailyLimit: 100,
  threshold: 61,
  network: 'Algorand Testnet',
  anchorEverySettled: true,
}

export default function Settings() {
  const [settings, setSettings] = useState(defaults)
  const [saved, setSaved] = useState(false)

  function update(field, value) {
    setSettings((current) => ({ ...current, [field]: value }))
    setSaved(false)
  }

  function save(event) {
    event.preventDefault()
    localStorage.setItem('trustledger-settings', JSON.stringify(settings))
    setSaved(true)
  }

  function reset() {
    setSettings(defaults)
    setSaved(false)
  }

  return (
    <div>
      <Topbar title="Settings" subtitle="Spending limits and audit configuration" />
      <div className="p-5 lg:p-8 max-w-2xl">
        <form onSubmit={save} className="card p-5 space-y-5">
          <h3 className="font-display font-semibold text-white">Agent spending policy</h3>

          <label className="block">
            <span className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Daily spending limit</span>
            <div className="mt-2 flex items-center gap-3">
              <input
                type="number"
                min="1"
                value={settings.dailyLimit}
                onChange={(event) => update('dailyLimit', Number(event.target.value))}
                className="w-36 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] px-3 py-2.5 text-sm text-white font-mono outline-none focus:border-[var(--color-accent)]"
              />
              <span className="text-sm text-[var(--color-text-soft)]">USDC per agent per day</span>
            </div>
          </label>

          <label className="block">
            <span className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Auto-block threshold</span>
            <div className="mt-2 flex items-center gap-3">
              <input
                type="range"
                min="1"
                max="100"
                value={settings.threshold}
                onChange={(event) => update('threshold', Number(event.target.value))}
                className="flex-1 accent-[var(--color-accent)]"
              />
              <span className="w-16 text-right text-sm text-white font-mono">{settings.threshold}/100</span>
            </div>
          </label>

          <label className="block">
            <span className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide">Default network</span>
            <select
              value={settings.network}
              onChange={(event) => update('network', event.target.value)}
              className="mt-2 w-full rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--color-accent)]"
            >
              <option>Algorand Testnet</option>
              <option>Algorand LocalNet</option>
            </select>
          </label>

          <label className="flex items-center justify-between gap-3 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] px-4 py-3">
            <span>
              <span className="block text-sm text-white">Anchor every settled transaction</span>
              <span className="block text-xs text-[var(--color-text-faint)] mt-0.5">Applies proof logging to each approved payment.</span>
            </span>
            <input
              type="checkbox"
              checked={settings.anchorEverySettled}
              onChange={(event) => update('anchorEverySettled', event.target.checked)}
              className="h-5 w-5 accent-[var(--color-accent)]"
            />
          </label>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button type="submit" className="flex-1 py-2.5 rounded-lg bg-[var(--color-accent)] hover:bg-[#3d5ce0] text-white text-sm font-medium transition-colors">
              Save policy
            </button>
            <button type="button" onClick={reset} className="px-4 py-2.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text-soft)] hover:text-white hover:bg-[var(--color-raised)] text-sm font-medium transition-colors">
              Reset
            </button>
          </div>
          {saved && <p className="text-xs text-[var(--color-success)] bg-[var(--color-success-soft)] border border-[var(--color-success)]/30 rounded-lg p-3">Policy saved locally for this demo session.</p>}
        </form>
        <p className="text-xs text-[var(--color-text-faint)] mt-4">
          These policies feed directly into the AI decision engine's risk scoring on every request.
        </p>
      </div>
    </div>
  )
}
