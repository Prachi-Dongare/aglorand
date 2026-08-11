import type { AuditDecision } from "../models/audit.js";

const DECISION_ENGINE_URL =
  process.env.DECISION_ENGINE_URL ??
  "http://127.0.0.1:8001";

interface DecisionEngineResponse {
  request_id: string;
  decision: string;
  risk_score: number;
  reasons: string[];
  risk_factors: Record<string, unknown>;
  features: Record<string, unknown>;
  payment_details: {
    amount: number;
    wallet: string;
    receiver: string;
    api: string;
  };
}

interface EvaluatePaymentInput {
  requestId: string;
  amount: number;
  wallet: string;
  receiver: string;
  api: string;
  transactionHistory: Array<Record<string, unknown>>;
  walletAge: number;
}

export interface DecisionResult {
  decision: AuditDecision;
  riskScore: number;
  reason: string;
  confidence: number;
  reasons: string[];
  riskFactors: Record<string, unknown>;
  features: Record<string, unknown>;
}

export async function evaluatePayment(
  input: EvaluatePaymentInput,
): Promise<DecisionResult> {
  const body = {
    request_id: input.requestId,
    amount: input.amount,
    wallet: input.wallet,
    receiver: input.receiver,
    api: input.api,
    transaction_history: input.transactionHistory,
    wallet_age: input.walletAge,
  };

  console.log(
    "Calling Member 4 Decision Engine:",
    JSON.stringify(body),
  );

  try {
    const response = await fetch(
      `${DECISION_ENGINE_URL}/evaluate-payment`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(
        `Decision Engine returned HTTP ${response.status}: ${responseText}`,
      );
    }

    let result: DecisionEngineResponse;

    try {
      result = JSON.parse(
        responseText,
      ) as DecisionEngineResponse;
    } catch {
      throw new Error(
        `Decision Engine returned invalid JSON: ${responseText}`,
      );
    }

    const normalizedDecision =
      result.decision.toUpperCase();

    const decision: AuditDecision =
      normalizedDecision === "BLOCKED" ||
      normalizedDecision === "BLOCK"
        ? "BLOCKED"
        : "APPROVED";

    const reasons =
      Array.isArray(result.reasons)
        ? result.reasons
        : [];

    const reason =
      reasons.length > 0
        ? reasons.join("; ")
        : "No suspicious behaviour detected";

    /*
     * Member 4 currently returns a risk score,
     * but does not return confidence.
     *
     * We derive a transparent confidence value
     * from the risk score for the existing audit model.
     *
     * Low risk  -> high confidence
     * High risk -> lower confidence
     */
    const confidence =
      Math.max(
        0,
        Math.min(
          100,
          100 - Number(result.risk_score ?? 0),
        ),
      );

    console.log(
      "Member 4 Decision:",
      decision,
    );

    console.log(
      "Member 4 Risk Score:",
      result.risk_score,
    );

    console.log(
      "Member 4 Reasons:",
      reasons,
    );

    return {
      decision,
      riskScore: Number(result.risk_score ?? 0),
      reason,
      confidence,
      reasons,
      riskFactors:
        result.risk_factors ?? {},
      features:
        result.features ?? {},
    };
  } catch (error) {
    console.error(
      "Decision Engine request failed:",
      error,
    );

    throw error;
  }
}