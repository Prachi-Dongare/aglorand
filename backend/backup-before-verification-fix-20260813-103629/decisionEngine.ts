import type {
  AuditDecision,
  ConfidenceLevel,
} from "../models/audit.js";


const DECISION_ENGINE_URL =
  process.env.DECISION_ENGINE_URL ??
  "http://127.0.0.1:8001";


interface DecisionEngineResponse {
  request_id: string;

  decision: string;

  risk_score: number;

  risk_level?: string;

  confidence?: string;

  rule_risk_score?: number;

  anomaly_score?: number;

  reasons: string[];

  summary?: string;

  recommended_action?: string;

  decision_evidence?: Record<string, unknown>;

  features?: Record<string, unknown>;

  payment_details?: {
    amount: number;
    wallet: string;
    receiver: string;
    api: string;
  };

  algorand_payload?: Record<string, unknown>;
}


interface EvaluatePaymentInput {
  requestId: string;

  amount: number;

  wallet: string;

  receiver: string;

  api: string;

  transactionHistory:
    Array<Record<string, unknown>>;

  walletAge: number;
}


export interface DecisionResult {
  decision: AuditDecision;

  riskScore: number;

  reason: string;

  confidence: ConfidenceLevel;

  reasons: string[];

  riskFactors: Record<string, unknown>;

  features: Record<string, unknown>;

  ruleRiskScore: number;

  anomalyScore: number;

  riskLevel: string;

  recommendedAction: string;

  decisionEvidence: Record<string, unknown>;
}


export async function evaluatePayment(
  input: EvaluatePaymentInput,
): Promise<DecisionResult> {

  const body = {
    request_id:
      input.requestId,

    amount:
      input.amount,

    wallet:
      input.wallet,

    receiver:
      input.receiver,

    api:
      input.api,

    transaction_history:
      input.transactionHistory,

    wallet_age:
      input.walletAge,
  };


  console.log(
    "Calling Decision Engine:",
    JSON.stringify(body),
  );


  try {

    const response = await fetch(
      `${DECISION_ENGINE_URL}/evaluate-payment`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body:
          JSON.stringify(body),
      },
    );


    const responseText =
      await response.text();


    if (!response.ok) {

      throw new Error(
        `Decision Engine returned HTTP ${response.status}: ${responseText}`,
      );

    }


    let result: DecisionEngineResponse;


    try {

      result =
        JSON.parse(
          responseText,
        ) as DecisionEngineResponse;

    } catch {

      throw new Error(
        `Decision Engine returned invalid JSON: ${responseText}`,
      );

    }


    // ------------------------------------------------
    // DECISION
    // ------------------------------------------------

    const normalizedDecision =
      String(
        result.decision ?? "",
      ).trim().toUpperCase();


    let decision: AuditDecision;


    if (
      normalizedDecision ===
        "BLOCKED" ||
      normalizedDecision ===
        "BLOCK"
    ) {

      decision =
        "BLOCKED";

    } else if (
      normalizedDecision ===
        "REVIEW"
    ) {

      decision =
        "REVIEW";

    } else if (
      normalizedDecision ===
        "APPROVED" ||
      normalizedDecision ===
        "APPROVE"
    ) {

      decision =
        "APPROVED";

    } else {

      throw new Error(
        `Decision Engine returned unknown decision: ${result.decision}`,
      );

    }


    // ------------------------------------------------
    // REASONS
    // ------------------------------------------------

    const reasons =
      Array.isArray(
        result.reasons,
      )
        ? result.reasons
        : [];


    const reason =
      reasons.length > 0
        ? reasons.join("; ")
        : "No suspicious behaviour detected";


    // ------------------------------------------------
    // CONFIDENCE
    // ------------------------------------------------
    //
    // IMPORTANT:
    //
    // We preserve the Decision Engine's
    // own confidence value.
    //
    // Python:
    // High / Medium / Low
    //
    // Node:
    // HIGH / MEDIUM / LOW
    //
    // We DO NOT calculate confidence
    // from risk_score.
    // ------------------------------------------------

    const normalizedConfidence =
      String(
        result.confidence ?? "",
      ).trim().toUpperCase();


    let confidence: ConfidenceLevel;


    if (
      normalizedConfidence ===
        "HIGH"
    ) {

      confidence =
        "HIGH";

    } else if (
      normalizedConfidence ===
        "MEDIUM"
    ) {

      confidence =
        "MEDIUM";

    } else if (
      normalizedConfidence ===
        "LOW"
    ) {

      confidence =
        "LOW";

    } else {

      throw new Error(
        `Decision Engine returned invalid confidence: ${result.confidence}`,
      );

    }


    // ------------------------------------------------
    // RISK VALUES
    // ------------------------------------------------

    const riskScore =
      Number(
        result.risk_score ?? 0,
      );


    const ruleRiskScore =
      Number(
        result.rule_risk_score ?? 0,
      );


    const anomalyScore =
      Number(
        result.anomaly_score ?? 0,
      );


    const riskLevel =
      String(
        result.risk_level ?? "",
      ).trim().toUpperCase();


    // ------------------------------------------------
    // EVIDENCE
    // ------------------------------------------------

    const decisionEvidence =
      result.decision_evidence ??
      {};


    const features =
      result.features ??
      {};


    // ------------------------------------------------
    // LOGGING
    // ------------------------------------------------

    console.log(
      "Decision Engine decision:",
      decision,
    );


    console.log(
      "Decision Engine risk score:",
      riskScore,
    );


    console.log(
      "Decision Engine rule risk:",
      ruleRiskScore,
    );


    console.log(
      "Decision Engine anomaly score:",
      anomalyScore,
    );


    console.log(
      "Decision Engine risk level:",
      riskLevel,
    );


    console.log(
      "Decision Engine confidence:",
      confidence,
    );


    console.log(
      "Decision Engine reasons:",
      reasons,
    );


    // ------------------------------------------------
    // RETURN
    // ------------------------------------------------

    return {

      decision,

      riskScore,

      reason,

      confidence,

      reasons,

      riskFactors:
        decisionEvidence,

      features,

      ruleRiskScore,

      anomalyScore,

      riskLevel,

      recommendedAction:
        result.recommended_action ??
        "",

      decisionEvidence,

    };

  } catch (error) {

    console.error(
      "Decision Engine request failed:",
      error,
    );

    throw error;

  }
}