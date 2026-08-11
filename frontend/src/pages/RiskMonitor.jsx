import { useEffect, useState } from "react";
import Topbar from "../components/Topbar";
import { getTransactions } from "../api/client";
import { AlertTriangle, RefreshCw } from "lucide-react";         

const bands = [
  {
    range: "0 – 30",
    label: "Low risk",
    outcome: "Approved automatically",
    tone: "success",
  },
  {
    range: "31 – 60",
    label: "Medium risk",
    outcome: "Approved with conditional review",
    tone: "warning",
  },
  {
    range: "61 – 100",
    label: "High risk",
    outcome: "Blocked before settlement",
    tone: "danger",
  },
];

function getRiskTone(score) {
  if (score <= 30) return "success";
  if (score <= 60) return "warning";
  return "danger";
}

function getRiskLabel(score) {
  if (score <= 30) return "Low risk";
  if (score <= 60) return "Medium risk";
  return "High risk";
}

function getToneClass(tone) {
  if (tone === "success") {
    return "text-[var(--color-success)]";
  }

  if (tone === "warning") {
    return "text-[var(--color-warning)]";
  }

  return "text-[var(--color-danger)]";
}

function formatFactorName(name) {
  return name
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function RiskMonitor() {
  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadRiskAnalysis() {
    try {
      setLoading(true);
      setError("");

      const result = await getTransactions();

      if (!result || result.success !== true) {
        throw new Error(
          result?.error || "Unable to load transactions"
        );
      }

      if (
        !Array.isArray(result.transactions) ||
        result.transactions.length === 0
      ) {
        throw new Error("No transactions are available for risk analysis.");
      }

      /*
       * The backend returns the stored audit records.
       *
       * Use the most recent transaction for the Risk Monitor.
       */
      const latestTransaction =
        result.transactions[result.transactions.length - 1];

      setTransaction(latestTransaction);
    } catch (err) {
      console.error("Risk Monitor error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load transaction risk data"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRiskAnalysis();
  }, []);

  const riskScore = Number(transaction?.riskScore ?? 0);
  const riskTone = getRiskTone(riskScore);
  const riskLabel = getRiskLabel(riskScore);

  /*
   * Existing audit records store the final risk score and
   * reason. Older records may not contain riskFactors/features,
   * so the UI safely handles those cases.
   */
  const riskFactors = transaction?.riskFactors ?? {};
  const features = transaction?.features ?? {};

  return (
    <div className="min-h-screen">
      <Topbar />

      <div className="p-5 lg:p-8 space-y-6">

        {/* ------------------------------------------------ */}
        {/* HEADER */}
        {/* ------------------------------------------------ */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
              AI decision engine
            </p>

            <h1 className="font-display text-2xl font-semibold text-white mt-1">
              Risk Monitor
            </h1>

            <p className="text-sm text-[var(--color-text-soft)] mt-1">
              Risk assessment for the latest TrustLedger payment transaction.
            </p>
          </div>

          <button
            onClick={loadRiskAnalysis}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[var(--color-border)] text-sm text-white hover:bg-[var(--color-raised)] transition-colors disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />

            {loading ? "Loading..." : "Refresh analysis"}
          </button>
        </div>

        {/* ------------------------------------------------ */}
        {/* ERROR */}
        {/* ------------------------------------------------ */}

        {error && (
          <div className="card p-5 border border-[var(--color-danger)]">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={18}
                className="text-[var(--color-danger)] shrink-0 mt-0.5"
              />

              <div>
                <p className="text-sm text-white font-medium">
                  Risk data unavailable
                </p>

                <p className="text-sm text-[var(--color-text-soft)] mt-1">
                  {error}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* LATEST REAL TRANSACTION */}
        {/* ------------------------------------------------ */}

        {!error && (
          <div className="card p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">

              <div>
                <p className="text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
                  Latest real transaction
                </p>

                <div className="flex items-center gap-4 mt-3">
                  <p
                    className={`font-display text-5xl font-semibold ${getToneClass(
                      riskTone
                    )}`}
                  >
                    {loading ? "—" : riskScore}
                  </p>

                  <div>
                    <p
                      className={`text-sm font-medium ${getToneClass(
                        riskTone
                      )}`}
                    >
                      {loading ? "Loading..." : riskLabel}
                    </p>

                    <p className="text-sm text-[var(--color-text-soft)] mt-1">
                      Decision:{" "}
                      <span className="text-white font-medium">
                        {loading
                          ? "—"
                          : transaction?.decision || "Unknown"}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 min-w-[240px]">

                <div className="rounded-lg bg-[var(--color-raised)] p-4">
                  <p className="text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
                    Risk score
                  </p>

                  <p className="font-display text-xl font-semibold text-white mt-1">
                    {loading ? "—" : riskScore}

                    <span className="text-sm text-[var(--color-text-faint)]">
                      /100
                    </span>
                  </p>
                </div>

                <div className="rounded-lg bg-[var(--color-raised)] p-4">
                  <p className="text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
                    Amount
                  </p>

                  <p className="font-display text-xl font-semibold text-white mt-1">
                    {loading
                      ? "—"
                      : transaction?.amount || "—"}
                  </p>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* TRANSACTION INFORMATION */}
        {/* ------------------------------------------------ */}

        {!error && transaction && (
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Transaction under analysis
            </h2>

            <div className="grid md:grid-cols-2 gap-4 mt-4">

              <div>
                <p className="text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
                  Request ID
                </p>

                <p className="font-mono text-sm text-[var(--color-accent-2)] mt-1 break-all">
                  {transaction.requestId}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
                  Wallet
                </p>

                <p className="font-mono text-sm text-white mt-1 break-all">
                  {transaction.wallet}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
                  Payment transaction
                </p>

                <p className="font-mono text-sm text-white mt-1 break-all">
                  {transaction.paymentTxId}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
                  Audit transaction
                </p>

                <p className="font-mono text-sm text-white mt-1 break-all">
                  {transaction.auditTxId}
                </p>
              </div>

            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* DECISION EVIDENCE */}
        {/* ------------------------------------------------ */}

        {!error && transaction && (
          <div className="card p-5">

            <h2 className="font-display text-lg font-semibold text-white">
              Decision evidence
            </h2>

            <p className="text-sm text-[var(--color-text-soft)] mt-1">
              Explanation stored with the transaction's risk assessment.
            </p>

            <div className="mt-4">

              <div className="flex items-start gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-warning)] mt-2 shrink-0" />

                <p className="text-sm text-[var(--color-text-soft)]">
                  {transaction.reason ||
                    "No suspicious behaviour detected"}
                </p>
              </div>

            </div>
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* SCORING FACTORS */}
        {/* ------------------------------------------------ */}

        <div>
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Scoring factors
            </h2>

            <p className="text-sm text-[var(--color-text-soft)] mt-1">
              Risk factors associated with the stored transaction decision.
            </p>
          </div>

          <div className="card divide-y divide-[var(--color-border)]">

            {Object.keys(riskFactors).length > 0 ? (
              Object.entries(riskFactors).map(
                ([factor, points]) => (
                  <div
                    key={factor}
                    className="flex items-center justify-between px-5 py-4"
                  >
                    <p className="text-sm text-white">
                      {formatFactorName(factor)}
                    </p>

                    <span className="font-mono text-sm text-[var(--color-warning)]">
                      +{String(points)}
                    </span>
                  </div>
                )
              )
            ) : (
              <div className="px-5 py-5">
                <p className="text-sm text-[var(--color-text-soft)]">
                  {loading
                    ? "Loading risk factors..."
                    : "No additional risk factors were stored for this transaction."}
                </p>
              </div>
            )}

          </div>
        </div>

        {/* ------------------------------------------------ */}
        {/* RISK BANDS */}
        {/* ------------------------------------------------ */}

        <div className="grid md:grid-cols-3 gap-4">
          {bands.map((band) => (
            <div
              key={band.range}
              className="card p-5"
            >
              <p
                className={`text-xs font-medium uppercase tracking-wide ${getToneClass(
                  band.tone
                )}`}
              >
                {band.label}
              </p>

              <p className="font-display font-semibold text-2xl text-white mt-1">
                {band.range}
              </p>

              <p className="text-sm text-[var(--color-text-soft)] mt-2">
                {band.outcome}
              </p>
            </div>
          ))}
        </div>

        {/* ------------------------------------------------ */}
        {/* EXPLAINABILITY */}
        {/* ------------------------------------------------ */}

        <div className="card p-5 flex items-start gap-3">
          <AlertTriangle
            size={18}
            className="text-[var(--color-warning)] shrink-0 mt-0.5"
          />

          <div>
            <p className="text-sm text-white font-medium">
              Explainability is required, not optional
            </p>

            <p className="text-sm text-[var(--color-text-soft)] mt-1">
              TrustLedger stores the transaction's risk score,
              decision, reason, and available risk evidence so that
              an auditor can understand why the payment received
              its decision.
            </p>
          </div>
        </div>

        {/* ------------------------------------------------ */}
        {/* FEATURES */}
        {/* ------------------------------------------------ */}

        {Object.keys(features).length > 0 && (
          <div>

            <div className="mb-4">
              <h2 className="font-display text-lg font-semibold text-white">
                Transaction features
              </h2>

              <p className="text-sm text-[var(--color-text-soft)] mt-1">
                Features stored from the Decision Engine evaluation.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">

              {Object.entries(features).map(
                ([key, value]) => (
                  <div
                    key={key}
                    className="card p-4"
                  >
                    <p className="text-xs text-[var(--color-text-faint)] uppercase">
                      {formatFactorName(key)}
                    </p>

                    <p className="font-display text-xl font-semibold text-white mt-1">
                      {String(value)}
                    </p>
                  </div>
                )
              )}

            </div>
          </div>
        )}

      </div>
    </div>
  );
}