import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Wallet, ShieldCheck, ShieldOff, TrendingUp } from 'lucide-react'
import Topbar from '../components/Topbar'
import StatCard from '../components/StatCard'
import TransactionTable from '../components/TransactionTable'
import { getTransactions } from '../api/client'
import { AreaChart, Area, XAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { formatCurrency } from '../utils/format'

export default function Dashboard() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadTransactions() {
      try {
        setLoading(true)
        setError('')

        const data = await getTransactions()

        if (!data?.success || !Array.isArray(data.transactions)) {
          throw new Error('Invalid transaction response from backend')
        }

        setTransactions(data.transactions)
      } catch (err) {
        console.error('Failed to load dashboard transactions:', err)
        setError(
          err?.response?.data?.error ||
          err?.message ||
          'Failed to load transactions'
        )
      } finally {
        setLoading(false)
      }
    }

    loadTransactions()
  }, [])

  const dashboardStats = useMemo(() => {
    const totalPayments = transactions.length

    const paymentVolume = transactions.reduce((total, tx) => {
      const amount = Number.parseFloat(
        String(tx.amount ?? '').replace('$', '')
      )

      return total + (Number.isFinite(amount) ? amount : 0)
    }, 0)

    const verifiedCount = transactions.filter(
      (tx) => tx.status === 'AUDIT_COMPLETE'
    ).length

    const blockedCount = transactions.filter(
      (tx) => tx.decision === 'BLOCKED'
    ).length

    const verifiedRate =
      totalPayments > 0
        ? Number(((verifiedCount / totalPayments) * 100).toFixed(1))
        : 0

    return {
      totalPayments,
      paymentVolume,
      verifiedRate,
      blockedCount,
    }
  }, [transactions])

  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() -
          new Date(a.timestamp).getTime()
      )
      .slice(0, 5)
      .map((tx) => ({
        id: tx.requestId,
        wallet: tx.wallet
          ? `${tx.wallet.slice(0, 5)}...${tx.wallet.slice(-4)}`
          : '—',
        api: tx.service || 'TrustLedger AI API',
        amount: Number.parseFloat(
          String(tx.amount ?? '').replace('$', '')
        ) || 0,
        currency: 'USDC',
        risk: tx.riskScore ?? 0,
        decision: tx.decision,
        status:
          tx.status === 'AUDIT_COMPLETE'
            ? 'VERIFIED'
            : tx.status,
        timestamp: tx.timestamp,
        txId: tx.paymentTxId,
        auditTxId: tx.auditTxId,
        responseHash: tx.responseHash,
        reason: tx.reason,
        confidence: tx.confidence,
      }))
  }, [transactions])

  const volumeSeries = useMemo(() => {
    const dailyVolume = new Map()

    transactions.forEach((tx) => {
      const date = new Date(tx.timestamp)

      if (Number.isNaN(date.getTime())) {
        return
      }

      const key = date.toISOString().slice(0, 10)

      const amount = Number.parseFloat(
        String(tx.amount ?? '').replace('$', '')
      )

      if (!Number.isFinite(amount)) {
        return
      }

      dailyVolume.set(
        key,
        (dailyVolume.get(key) || 0) + amount
      )
    })

    return [...dailyVolume.entries()]
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, volume]) => ({
        day: new Date(`${date}T00:00:00`).toLocaleDateString(
          'en-US',
          { weekday: 'short' }
        ),
        volume: Number(volume.toFixed(2)),
      }))
  }, [transactions])

  const riskDistribution = useMemo(() => {
    let low = 0
    let medium = 0
    let high = 0

    transactions.forEach((tx) => {
      const score = Number(tx.riskScore ?? 0)

      if (score <= 29) {
        low++
      } else if (score <= 70) {
        medium++
      } else {
        high++
      }
    })

    return [
      { name: 'Low', value: low, color: '#22c55e' },
      { name: 'Medium', value: medium, color: '#f5a524' },
      { name: 'High', value: high, color: '#f0465b' },
    ]
  }, [transactions])

  return (
    <div>
      <Topbar
        title="Overview"
        subtitle="Autonomous payment activity across all connected agents"
      />

      <div className="p-5 lg:p-8 space-y-6">

        {error && (
          <div className="card p-4 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

          <StatCard
            label="Total payments"
            value={
              loading
                ? '—'
                : dashboardStats.totalPayments.toLocaleString()
            }
            delta="Live backend data"
            deltaTone="success"
            icon={Wallet}
            accent="accent"
          />

          <StatCard
            label="Payment volume"
            value={
              loading
                ? '—'
                : formatCurrency(dashboardStats.paymentVolume)
            }
            delta="Live backend data"
            deltaTone="success"
            icon={TrendingUp}
            accent="accent"
          />

          <StatCard
            label="Verified responses"
            value={
              loading
                ? '—'
                : `${dashboardStats.verifiedRate}%`
            }
            delta="Audit-complete"
            deltaTone="success"
            icon={ShieldCheck}
            accent="success"
          />

          <StatCard
            label="Blocked payments"
            value={
              loading
                ? '—'
                : dashboardStats.blockedCount
            }
            delta="Risk-flagged"
            deltaTone="danger"
            icon={ShieldOff}
            accent="danger"
          />

        </div>

        <div className="grid lg:grid-cols-3 gap-4">

          <div className="lg:col-span-2 card p-5">

            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-semibold text-white">
                  Payment volume
                </h3>

                <p className="text-xs text-[var(--color-text-faint)]">
                  Based on recorded transactions, in USDC
                </p>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={volumeSeries}>

                <defs>
                  <linearGradient
                    id="vol"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#4c6ef5"
                      stopOpacity={0.35}
                    />

                    <stop
                      offset="100%"
                      stopColor="#4c6ef5"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <XAxis
                  dataKey="day"
                  stroke="#5d6679"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip
                  contentStyle={{
                    background: '#161b26',
                    border: '1px solid #232a38',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                  labelStyle={{
                    color: '#eaedf3',
                  }}
                  formatter={(value) => [
                    `${value} USDC`,
                    'Volume',
                  ]}
                />

                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#4c6ef5"
                  strokeWidth={2}
                  fill="url(#vol)"
                />

              </AreaChart>
            </ResponsiveContainer>

          </div>

          <div className="card p-5">

            <h3 className="font-display font-semibold text-white mb-1">
              Risk distribution
            </h3>

            <p className="text-xs text-[var(--color-text-faint)] mb-2">
              Based on recorded risk scores
            </p>

            <ResponsiveContainer width="100%" height={180}>
              <PieChart>

                <Pie
                  data={riskDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={3}
                >
                  {riskDistribution.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      stroke="none"
                    />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    background: '#161b26',
                    border: '1px solid #232a38',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />

              </PieChart>
            </ResponsiveContainer>

            <div className="flex justify-center gap-4 mt-1">
              {riskDistribution.map((r) => (
                <div
                  key={r.name}
                  className="flex items-center gap-1.5 text-xs text-[var(--color-text-soft)]"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: r.color }}
                  />

                  {r.name}
                </div>
              ))}
            </div>

          </div>
        </div>

        <div>

          <div className="flex items-center justify-between mb-3">

            <h3 className="font-display font-semibold text-white">
              Recent activity
            </h3>

            <Link
              to="/transactions"
              className="text-xs text-[var(--color-accent-2)] hover:underline"
            >
              View all transactions
            </Link>

          </div>

          {loading ? (
            <div className="card p-6 text-sm text-[var(--color-text-faint)]">
              Loading live transactions...
            </div>
          ) : (
            <TransactionTable rows={recentTransactions} />
          )}

        </div>

      </div>
    </div>
  )
}