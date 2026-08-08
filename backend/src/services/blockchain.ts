const BLOCKCHAIN_API_URL =
  process.env.BLOCKCHAIN_API_URL ?? "http://127.0.0.1:8000";

export interface BlockchainAuditRequest {
  request_id: string;
  response_hash: string;
  payment_txid: string;
  decision: "APPROVED" | "REJECTED";
  risk_score: number;
  reason: string;
}

export interface BlockchainAuditResponse {
  success: boolean;
  audit_txid: string;
  confirmed_round: number;
}

export async function storeAuditOnBlockchain(
  audit: BlockchainAuditRequest,
): Promise<BlockchainAuditResponse> {
  const response = await fetch(`${BLOCKCHAIN_API_URL}/audit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(audit),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Blockchain audit failed (${response.status}): ${errorText}`,
    );
  }

  return (await response.json()) as BlockchainAuditResponse;
}