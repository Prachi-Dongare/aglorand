import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestAuditData {
  requestId: string;
  wallet: string;
  service: string;
  amount: string;
  decision: "APPROVED" | "BLOCKED";
  reason: string;
  riskScore: number;
  confidence: number;
  responseHash: string;
  timestamp: string;
}

const storage = new AsyncLocalStorage<RequestAuditData>();

export function runWithRequestContext<T>(
  data: RequestAuditData,
  callback: () => T,
): T {
  return storage.run(data, callback);
}

export function getRequestAuditData():
  | RequestAuditData
  | undefined {
  return storage.getStore();
}