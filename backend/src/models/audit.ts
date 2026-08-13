export type AuditDecision =
  | "APPROVED"
  | "REVIEW"
  | "BLOCKED";


export type ConfidenceLevel =
  | "HIGH"
  | "MEDIUM"
  | "LOW";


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

  confidence: ConfidenceLevel;

  responseHash: string | null;

  timestamp: string;

  status: AuditStatus;
}