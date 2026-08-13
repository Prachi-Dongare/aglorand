import type { AuditRecord } from "../models/audit.js";

const BLOCKCHAIN_API_URL =
  process.env.BLOCKCHAIN_API_URL ??
  "http://127.0.0.1:8000";

interface BlockchainAuditResponse {
  success: boolean;
  audit_txid?: string;
  confirmed_round?: number;
  error?: string;
}

export async function recordBlockchainAudit(
  audit: AuditRecord,
  paymentTxId: string,
): Promise<string | null> {
  const body = {
    request_id: audit.requestId,
    response_hash: audit.responseHash,
    payment_txid: paymentTxId,
    decision: audit.decision,
    risk_score: Math.round(audit.riskScore),
    reason: audit.reason,
  };

  console.log(
    "Sending blockchain audit:",
    JSON.stringify(body),
  );

  try {
    const response = await fetch(
      `${BLOCKCHAIN_API_URL}/audit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );

    const responseText =
      await response.text();

    if (!response.ok) {
      console.error(
        `Blockchain audit failed: ${response.status} ${responseText}`,
      );

      return null;
    }

    let result: BlockchainAuditResponse;

    try {
      result =
        JSON.parse(
          responseText,
        ) as BlockchainAuditResponse;
    } catch {
      console.error(
        "Blockchain audit returned invalid JSON:",
        responseText,
      );

      return null;
    }

    if (
      !result.success ||
      !result.audit_txid
    ) {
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