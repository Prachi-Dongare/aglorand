import { getRequestAuditData } from "./requestContext.js";

const BLOCKCHAIN_API_URL =
  process.env.BLOCKCHAIN_API_URL ?? "http://127.0.0.1:8000";

interface BlockchainAuditResponse {
  success: boolean;
  audit_txid?: string;
  confirmed_round?: number;
  error?: string;
}

export async function recordBlockchainAudit(
  paymentTxId: string,
): Promise<string | null> {
  const audit = getRequestAuditData();

  if (!audit) {
    console.error("No request audit context found");
    return null;
  }

  const body = {
    request_id: audit.requestId,
    response_hash: audit.responseHash,
    payment_txid: paymentTxId,
    decision: audit.decision,
    risk_score: audit.riskScore,
    reason: audit.reason,
  };

  try {
    const response = 
    await fetch(
      `${BLOCKCHAIN_API_URL}/audit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();

      console.error(
        `Blockchain audit failed: ${response.status} ${errorText}`,
      );

      return null;
    }

    const result =
      (await response.json()) as BlockchainAuditResponse;

    if (!result.success || !result.audit_txid) {
      console.error(
        "Blockchain audit did not return an audit transaction:",
        result.error ?? "Unknown error",
      );

      return null;
    }

    console.log(
      `Blockchain audit stored: ${result.audit_txid}`,
    );

    return result.audit_txid;
  } catch (error) {
    console.error(
      "Failed to call blockchain audit service:",
      error,
    );

    return null;
  }
}