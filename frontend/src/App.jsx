import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import Sidebar from "./components/Sidebar";

import Dashboard from "./pages/Dashboard";
import Marketplace from "./pages/Marketplace";
import Transactions from "./pages/Transactions";
import TransactionDetail from "./pages/TransactionDetail";
import AuditTimeline from "./pages/AuditTimeline";
import Verification from "./pages/Verification";
import RiskMonitor from "./pages/RiskMonitor";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/Profile";


// --------------------------------------------------
// SESSION CHECK
// --------------------------------------------------

function hasSession() {
  return localStorage.getItem("trustledger-session") === "active";
}


// --------------------------------------------------
// PROTECTED LAYOUT
// --------------------------------------------------

function ProtectedLayout() {
  const location = useLocation();

  if (!hasSession()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <main className="flex-1 min-w-0 pb-20 lg:pb-0">
        <Outlet />
      </main>
    </div>
  );
}


// --------------------------------------------------
// AUTH ROUTE
// --------------------------------------------------

function AuthRoute({ children }) {
  if (hasSession()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}


// --------------------------------------------------
// APP
// --------------------------------------------------

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ------------------------------------------ */}
        {/* AUTH */}
        {/* ------------------------------------------ */}

        <Route
          path="/login"
          element={
            <AuthRoute>
              <Login />
            </AuthRoute>
          }
        />

        <Route
          path="/signup"
          element={
            <AuthRoute>
              <Signup />
            </AuthRoute>
          }
        />


        {/* ------------------------------------------ */}
        {/* PROTECTED APPLICATION */}
        {/* ------------------------------------------ */}

        <Route element={<ProtectedLayout />}>

          {/* Default */}
          <Route
            path="/"
            element={<Navigate to="/dashboard" replace />}
          />

          {/* Dashboard */}
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {/* Marketplace */}
          <Route
            path="/marketplace"
            element={<Marketplace />}
          />

          {/* Transactions */}
          <Route
            path="/transactions"
            element={<Transactions />}
          />

          {/* Transaction Detail */}
          <Route
            path="/transactions/:id"
            element={<TransactionDetail />}
          />

          {/* Audit */}
          <Route
            path="/audit"
            element={<AuditTimeline />}
          />

          {/* ---------------------------------------- */}
          {/* VERIFICATION */}
          {/* ---------------------------------------- */}

          <Route
  path="/verification"
  element={<Verification />}
/>

<Route
  path="/verification/:requestId"
  element={<Verification />}
/>

          {/* Risk Monitor */}
          <Route
            path="/risk-monitor"
            element={<RiskMonitor />}
          />

          {/* Settings */}
          <Route
            path="/settings"
            element={<Settings />}
          />

          {/* Profile */}
          <Route
            path="/profile"
            element={<Profile />}
          />

        </Route>


        {/* ------------------------------------------ */}
        {/* UNKNOWN ROUTES */}
        {/* ------------------------------------------ */}

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}