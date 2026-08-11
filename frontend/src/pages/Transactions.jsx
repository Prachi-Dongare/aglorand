import { useEffect, useMemo, useState } from "react";
import Topbar from "../components/Topbar";
import TransactionTable from "../components/TransactionTable";
import EmptyState from "../components/EmptyState";
import api from "../api/client";
import { Search } from "lucide-react";

const FILTERS = [
  "All",
  "Approved",
  "Blocked",
  "Verified",
  "Unverified",
];
function normalizeTransaction(tx) {
  // Backend amount is currently like "$0.02".
  // The existing frontend formatCurrency() expects a number.
  const numericAmount = Number(
    String(tx.amount ?? "")
      .replace("$", "")
      .trim()
  );

  return {
    ...tx,

    // Backend -> frontend ID
    id: tx.requestId,

    // Backend -> frontend API name
    api: tx.service || "TrustLedger AI API",

    // Backend payment transaction
    txId: tx.paymentTxId,

    // Blockchain audit transaction
    auditTxId: tx.auditTxId,

    // IMPORTANT:
    // TransactionTable expects amount to be a NUMBER.
    amount: Number.isFinite(numericAmount)
      ? numericAmount
      : 0,

    // Existing UI expects currency separately.
    currency: "USDC",

    // IMPORTANT:
    // TransactionTable expects tx.risk.
    risk: Number(tx.riskScore ?? 0),

    // Decision from backend
    decision: tx.decision || "UNKNOWN",

    // Existing StatusBadge expects VERIFIED,
    // while backend uses AUDIT_COMPLETE.
    status:
      tx.status === "AUDIT_COMPLETE"
        ? "VERIFIED"
        : tx.status || "UNKNOWN",

    timestamp: tx.timestamp || null,

    wallet: tx.wallet || "Unknown",

    reason: tx.reason || "",

    confidence: Number(tx.confidence ?? 0),

    responseHash: tx.responseHash || "",
  };
}

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTransactions() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/api/transactions");

        if (!response.data?.success) {
          throw new Error(
            response.data?.error ||
              "Failed to load transactions"
          );
        }

        const backendTransactions =
          Array.isArray(response.data.transactions)
            ? response.data.transactions
            : [];

        const normalized =
          backendTransactions.map(normalizeTransaction);

        if (!cancelled) {
          setTransactions(normalized);
        }
      } catch (err) {
        console.error(
          "Failed to load transactions:",
          err
        );

        if (!cancelled) {
          setError(
            err?.response?.data?.error ||
              err?.message ||
              "Unable to load transactions."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTransactions();

    return () => {
      cancelled = true;
    };
  }, []);

  const rows = useMemo(() => {
    const search =
      query.trim().toLowerCase();

    return transactions.filter((tx) => {
      const matchesQuery =
        !search ||
        tx.id?.toLowerCase().includes(search) ||
        tx.wallet?.toLowerCase().includes(search) ||
        tx.api?.toLowerCase().includes(search) ||
        tx.txId?.toLowerCase().includes(search) ||
        tx.auditTxId?.toLowerCase().includes(search);

      const matchesFilter =
        filter === "All" ||
        (filter === "Approved" &&
          tx.decision === "APPROVED") ||
        (filter === "Blocked" &&
          tx.decision === "BLOCKED") ||
        (filter === "Verified" &&
          tx.status === "AUDIT_COMPLETE") ||
        (filter === "Unverified" &&
          tx.status !== "AUDIT_COMPLETE");

      return matchesQuery && matchesFilter;
    });
  }, [transactions, query, filter]);

  return (
    <div>
      <Topbar
        title="Transactions"
        subtitle={`${transactions.length} payments logged`}
      />

      <div className="p-5 space-y-5">
        {/* Search + filters */}
        <div className="card p-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-faint)]"
              />

              <input
                value={query}
                onChange={(e) =>
                  setQuery(e.target.value)
                }
                placeholder="Search request ID, wallet, transaction..."
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-[var(--color-text-faint)] focus:border-[var(--color-accent)]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-lg border px-3 py-2 text-xs transition-colors ${
                    filter === f
                      ? "bg-[var(--color-accent-soft)] text-white border-[var(--color-accent)]/40"
                      : "border-[var(--color-border)] text-[var(--color-text-soft)] hover:text-white"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="card p-10 text-center">
            <p className="text-sm text-[var(--color-text-soft)]">
              Loading transactions...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="card p-10 text-center">
            <p className="text-sm text-[var(--color-danger)]">
              {error}
            </p>
          </div>
        )}

        {/* Transactions */}
        {!loading &&
          !error &&
          rows.length > 0 && (
            <TransactionTable rows={rows} />
          )}

        {/* Empty */}
        {!loading &&
          !error &&
          rows.length === 0 && (
            <EmptyState
              title={
                transactions.length === 0
                  ? "No transactions yet"
                  : "No transactions match"
              }
              detail={
                transactions.length === 0
                  ? "The backend has not returned any transactions."
                  : "Clear the search or choose a different status filter."
              }
            />
          )}
      </div>
    </div>
  );
}