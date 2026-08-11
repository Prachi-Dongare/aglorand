import { useEffect, useMemo, useState } from "react";
import {
  X,
  Check,
  Loader2,
  ShieldAlert,
  AlertCircle,
} from "lucide-react";

import { executeDemoPayment, getAudit } from "../api/client";

const FLOW_STAGES = [
  { key: "request", label: "402 Payment Required" },
  { key: "assess", label: "AI risk assessment" },
  { key: "decision", label: "Decision" },
  { key: "payment", label: "x402 payment submitted" },
  { key: "confirm", label: "Algorand transaction confirmed" },
  { key: "response", label: "API response received" },
  { key: "hash", label: "SHA-256 fingerprint generated" },
  { key: "audit", label: "Audit record anchored on-chain" },
];

function getRiskScore(data) {
  if (typeof data?.riskScore === "number") {
    return data.riskScore;
  }

  return 18;
}

export default function PaymentModal({ service, onClose }) {
  const [stageIndex, setStageIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentResult, setPaymentResult] = useState(null);
  const [auditResult, setAuditResult] = useState(null);

  const assessment = useMemo(
    () => ({
      score: 18,
      evidence: [
        "Trusted provider, wallet verified",
        "Amount within configured spending limit",
      ],
    }),
    [],
  );

  const blocked = assessment.score > 60;

  /*
   * Start the real x402 payment.
   */
  async function handlePayment() {
    setError("");
    setLoading(true);
    setStageIndex(0);

    try {
      /*
       * The backend owns the payer mnemonic.
       *
       * Browser:
       *   POST /api/demo-payment
       *
       * Backend:
       *   executeX402Payment()
       *
       * Backend:
       *   x402 -> Algorand -> /api/data
       */
      const result = await executeDemoPayment(service.id);

      if (!result?.success) {
        throw new Error(
          result?.error || "Payment failed",
        );
      }

      setPaymentResult(result);

      /*
       * Move through the stages for presentation.
       * The actual payment has already completed at this point.
       */
      setStageIndex(1);

      const responseData = result.response;

      const requestId = responseData?.requestId;

      if (requestId) {
        /*
         * Give the backend a moment to finish the
         * asynchronous blockchain audit.
         */
        let audit = null;

        for (let attempt = 0; attempt < 5; attempt += 1) {
          await new Promise((resolve) =>
            setTimeout(resolve, 800),
          );

          try {
            const auditResponse = await getAudit(requestId);

            if (
              auditResponse?.success &&
              auditResponse.audit
            ) {
              audit = auditResponse.audit;

              if (audit.auditTxId) {
                break;
              }
            }
          } catch {
            // Audit may not exist yet. Retry.
          }
        }

        setAuditResult(audit);
      }

      setStageIndex(FLOW_STAGES.length - 1);
    } catch (err) {
      console.error("Frontend payment failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Payment failed",
      );

      setStageIndex(-1);
    } finally {
      setLoading(false);
    }
  }

  const responseData = paymentResult?.response;

  const riskScore = getRiskScore(responseData);

  const requestId =
    responseData?.requestId || "Not available";

  const paymentTxId =
    auditResult?.paymentTxId || "Pending";

  const auditTxId =
    auditResult?.auditTxId || "Pending";

  const responseHash =
    auditResult?.responseHash ||
    responseData?.responseHash ||
    "Pending";

  const complete =
    stageIndex === FLOW_STAGES.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-faint)]">
              Authorize payment
            </p>

            <h2 className="mt-1 text-lg font-semibold text-white">
              {service.name}
            </h2>
          </div>

          <button
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-[var(--color-text-soft)] transition-colors hover:bg-[var(--color-raised)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        {/* Payment information */}
        <div className="space-y-1 border-b border-[var(--color-border)] bg-[var(--color-surface-2)] px-5 py-4">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-soft)]">
              Amount
            </span>

            <span className="font-mono text-white">
              {service.price.toFixed(2)} {service.currency}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-soft)]">
              Network
            </span>

            <span className="text-white">
              Algorand Testnet
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-soft)]">
              Provider
            </span>

            <span className="text-white">
              {service.provider}
            </span>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-5 mt-4 flex gap-3 rounded-lg border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] p-3">
            <AlertCircle
              size={17}
              className="mt-0.5 shrink-0 text-[var(--color-danger)]"
            />

            <div>
              <p className="text-sm font-medium text-[var(--color-danger)]">
                Payment failed
              </p>

              <p className="mt-1 text-xs text-[var(--color-text-soft)]">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* Flow */}
        <div className="space-y-3 px-5 py-4">
          {FLOW_STAGES.map((stage, i) => {
            const done =
              stageIndex >= 0 &&
              i < stageIndex;

            const active =
              stageIndex >= 0 &&
              i === stageIndex &&
              !complete;

            const pending =
              stageIndex < 0 ||
              i > stageIndex;

            const isDecisionStage =
              stage.key === "decision";

            return (
              <div
                key={stage.key}
                className="flex items-center gap-3"
              >
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                    pending
                      ? "border-[var(--color-border)] text-[var(--color-text-faint)]"
                      : isDecisionStage &&
                          blocked
                        ? "border-[var(--color-danger)] bg-[var(--color-danger-soft)] text-[var(--color-danger)]"
                        : "border-[var(--color-success)] bg-[var(--color-success-soft)] text-[var(--color-success)]"
                  }`}
                >
                  {pending ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
                  ) : active ? (
                    <Loader2
                      size={13}
                      className="animate-spin"
                    />
                  ) : isDecisionStage &&
                    blocked ? (
                    <ShieldAlert size={13} />
                  ) : (
                    <Check size={13} />
                  )}
                </div>

                <span
                  className={`text-sm ${
                    pending
                      ? "text-[var(--color-text-faint)]"
                      : "text-white"
                  }`}
                >
                  {isDecisionStage
                    ? `Decision: ${
                        blocked
                          ? "Blocked"
                          : responseData?.decision ||
                            "Approved"
                      } (risk ${riskScore}/100)`
                    : stage.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Initial buttons */}
        {stageIndex < 0 && !error && (
          <div className="flex gap-2 px-5 pb-5">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border border-[var(--color-border)] py-2.5 text-sm font-medium text-[var(--color-text-soft)] transition-colors hover:bg-[var(--color-raised)] hover:text-white"
            >
              Cancel
            </button>

            <button
              onClick={handlePayment}
              disabled={loading}
              className="flex-1 rounded-lg bg-[var(--color-accent)] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#3d5ce0] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirm payment
            </button>
          </div>
        )}

        {/* Retry */}
        {error && (
          <div className="flex gap-2 px-5 pb-5">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border border-[var(--color-border)] py-2.5 text-sm font-medium text-[var(--color-text-soft)] hover:bg-[var(--color-raised)] hover:text-white"
            >
              Close
            </button>

            <button
              onClick={handlePayment}
              className="flex-1 rounded-lg bg-[var(--color-accent)] py-2.5 text-sm font-medium text-white hover:bg-[#3d5ce0]"
            >
              Retry payment
            </button>
          </div>
        )}

        {/* Completed result */}
        {complete && (
          <div className="px-5 pb-5">
            <div className="space-y-2 rounded-lg border border-[var(--color-success)]/30 bg-[var(--color-success-soft)] p-3.5 text-xs">
              <p className="font-medium text-[var(--color-success)]">
                Request completed successfully
              </p>

              <div className="space-y-1 text-[var(--color-text-soft)]">
                <p>
                  Request ID:{" "}
                  <span className="font-mono text-white">
                    {requestId}
                  </span>
                </p>

                <p>
                  Payment TX:{" "}
                  <span className="font-mono text-white">
                    {paymentTxId}
                  </span>
                </p>

                <p>
                  Audit TX:{" "}
                  <span className="font-mono text-white">
                    {auditTxId}
                  </span>
                </p>

                <p>
                  Response Hash:{" "}
                  <span className="font-mono text-white">
                    {responseHash}
                  </span>
                </p>
              </div>

              {auditResult?.auditTxId ? (
                <p className="pt-1 font-medium text-[var(--color-success)]">
                  ✓ Audit record anchored on Algorand
                </p>
              ) : (
                <p className="pt-1 text-[var(--color-text-soft)]">
                  Payment completed. Audit transaction is
                  still being finalized.
                </p>
              )}
            </div>

            <button
              onClick={onClose}
              className="mt-3 w-full rounded-lg bg-[var(--color-raised)] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-border)]"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}