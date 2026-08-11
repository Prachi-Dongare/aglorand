import { useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

import {
  DecisionBadge,
  StatusBadge,
  RiskPill,
} from "./Badges";

import {
  formatCurrency,
  formatTime,
} from "../utils/format";

export default function TransactionTable({ rows = [] }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-text-faint)] text-xs uppercase tracking-wide">
              <th className="px-5 py-3 font-medium">
                Request ID
              </th>

              <th className="px-5 py-3 font-medium">
                Wallet
              </th>

              <th className="px-5 py-3 font-medium">
                API
              </th>

              <th className="px-5 py-3 font-medium">
                Amount
              </th>

              <th className="px-5 py-3 font-medium">
                Risk
              </th>

              <th className="px-5 py-3 font-medium">
                Decision
              </th>

              <th className="px-5 py-3 font-medium">
                Status
              </th>

              <th className="px-5 py-3 font-medium">
                Time
              </th>

              <th className="px-5 py-3 font-medium"></th>
            </tr>
          </thead>

          <tbody>
            {rows.map((tx) => {
              /*
               * IMPORTANT:
               * The backend identifies a transaction using requestId.
               *
               * Example:
               * 6e68fe22-a148-4ed9-9603-db07d2c880c0
               *
               * We therefore MUST navigate using requestId,
               * not the old mock-data "id".
               */
              const requestId = tx.requestId || tx.id;

              return (
                <tr
                  key={requestId}
                  onClick={() =>
                    navigate(
                      `/transactions/${encodeURIComponent(requestId)}`,
                      {
                        state: {
                          from: location.pathname,
                          label:
                            location.pathname === "/dashboard"
                              ? "dashboard"
                              : "transactions",
                        },
                      }
                    )
                  }
                  className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-raised)] transition-colors cursor-pointer group"
                >
                  {/* Request ID */}
                  <td className="px-5 py-3.5 font-mono text-[var(--color-accent-2)]">
                    <span title={requestId}>
                      {requestId.slice(0, 8)}...
                    </span>
                  </td>

                  {/* Wallet */}
                  <td
                    className="px-5 py-3.5 font-mono text-[var(--color-text-soft)] max-w-[180px]"
                    title={tx.wallet}
                  >
                    <span>
                      {tx.wallet
                        ? `${tx.wallet.slice(0, 8)}...${tx.wallet.slice(-6)}`
                        : "—"}
                    </span>
                  </td>

                  {/* API */}
                  <td className="px-5 py-3.5 text-white">
                    {tx.api || tx.service || "TrustLedger AI API"}
                  </td>

                  {/* Amount */}
                  <td className="px-5 py-3.5 font-mono">
                    {formatCurrency(
                      tx.amount,
                      tx.currency
                    )}
                  </td>

                  {/* Risk */}
                  <td className="px-5 py-3.5">
                    <RiskPill
                      score={
                        tx.risk ??
                        tx.riskScore ??
                        0
                      }
                    />
                  </td>

                  {/* Decision */}
                  <td className="px-5 py-3.5">
                    <DecisionBadge
                      decision={tx.decision}
                    />
                  </td>

                  {/* Status */}
                  <td className="px-5 py-3.5">
                    <StatusBadge
                      status={tx.status}
                    />
                  </td>

                  {/* Time */}
                  <td className="px-5 py-3.5 text-[var(--color-text-faint)] font-mono text-xs whitespace-nowrap">
                    {formatTime(tx.timestamp)}
                  </td>

                  {/* Arrow */}
                  <td className="px-5 py-3.5">
                    <ArrowUpRight
                      size={15}
                      className="text-[var(--color-text-faint)] group-hover:text-white transition-colors"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}