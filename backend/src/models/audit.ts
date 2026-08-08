export type AuditDecision =
  | "APPROVED"
  | "BLOCKED";

export type AuditStatus =
  | "PENDING"
  | "PAYMENT_COMPLETED"
  | "AI_DECISION_COMPLETE"
  | "HASH_CREATED"
  | "AUDIT_COMPLETE";

export interface AuditRecord {
  requestId: string;

  paymentTxId: string | null;

  auditTxId: string | null;

  wallet: string;

  service: string;

  amount: string;

  decision: AuditDecision;

  reason: string;

  riskScore: number;

  confidence: number;

  responseHash: string | null;

  timestamp: string;

  status: AuditStatus;
}