import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Marketplace from './pages/Marketplace'
import Transactions from './pages/Transactions'
import TransactionDetail from './pages/TransactionDetail'
import AuditTimeline from './pages/AuditTimeline'
import Verification from './pages/Verification'
import RiskMonitor from './pages/RiskMonitor'
import Settings from './pages/Settings'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Profile from './pages/Profile'

function hasSession() {
  return localStorage.getItem('trustledger-session') === 'active'
}

function ProtectedLayout() {
  const location = useLocation()

  if (!hasSession()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 pb-20 lg:pb-0">
        <Outlet />
      </main>
    </div>
  )
}

function AuthRoute({ children }) {
  if (hasSession()) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
        <Route path="/signup" element={<AuthRoute><Signup /></AuthRoute>} />
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/transactions/:id" element={<TransactionDetail />} />
          <Route path="/audit" element={<AuditTimeline />} />
          <Route path="/verification" element={<Verification />} />
          <Route path="/risk-monitor" element={<RiskMonitor />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
