import { Link } from 'react-router-dom'
import { Wallet, ShieldCheck, ShieldOff, TrendingUp } from 'lucide-react'
import Topbar from '../components/Topbar'
import StatCard from '../components/StatCard'
import TransactionTable from '../components/TransactionTable'
import { stats, transactions, volumeSeries, riskDistribution } from '../data/mockData'
import { AreaChart, Area, XAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { formatCurrency } from '../utils/format'

export default function Dashboard() {
  return (
    <div>
      <Topbar title="Overview" subtitle="Autonomous payment activity across all connected agents" />
      <div className="p-5 lg:p-8 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total payments" value={stats.totalPayments.toLocaleString()} delta="+8.2% vs last week" deltaTone="success" icon={Wallet} accent="accent" />
          <StatCard label="Payment volume" value={formatCurrency(stats.paymentVolume)} delta="+4.1% vs last week" deltaTone="success" icon={TrendingUp} accent="accent" />
          <StatCard label="Verified responses" value={`${stats.verifiedRate}%`} delta="Hash-matched" deltaTone="success" icon={ShieldCheck} accent="success" />
          <StatCard label="Blocked payments" value={stats.blocked} delta="Risk-flagged" deltaTone="danger" icon={ShieldOff} accent="danger" />
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-semibold text-white">Payment volume</h3>
                <p className="text-xs text-[var(--color-text-faint)]">Last 7 days, in USDC</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={volumeSeries}>
                <defs>
                  <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4c6ef5" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#4c6ef5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#5d6679" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: '#161b26', border: '1px solid #232a38', borderRadius: 10, fontSize: 12 }}
                  labelStyle={{ color: '#eaedf3' }}
                />
                <Area type="monotone" dataKey="volume" stroke="#4c6ef5" strokeWidth={2} fill="url(#vol)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5">
            <h3 className="font-display font-semibold text-white mb-1">Risk distribution</h3>
            <p className="text-xs text-[var(--color-text-faint)] mb-2">By decision engine, this month</p>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={riskDistribution} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={3}>
                  {riskDistribution.map((entry, i) => (
                    <Cell key={i} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#161b26', border: '1px solid #232a38', borderRadius: 10, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-1">
              {riskDistribution.map((r) => (
                <div key={r.name} className="flex items-center gap-1.5 text-xs text-[var(--color-text-soft)]">
                  <span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                  {r.name}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-white">Recent activity</h3>
            <Link to="/transactions" className="text-xs text-[var(--color-accent-2)] hover:underline">View all transactions</Link>
          </div>
          <TransactionTable rows={transactions.slice(0, 5)} />
        </div>
      </div>
    </div>
  )
}
