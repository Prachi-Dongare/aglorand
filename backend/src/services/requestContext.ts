import { AsyncLocalStorage } from "node:async_hooks";

import type {
  AuditDecision,
  ConfidenceLevel,
} from "../models/audit.js";


export interface RequestAuditData {
  requestId: string;

  wallet: string;

  service: string;

  amount: string;

  decision: AuditDecision;

  reason: string;

  riskScore: number;

  confidence: ConfidenceLevel;

  responseHash: string;

  timestamp: string;
}


const storage =
  new AsyncLocalStorage<RequestAuditData>();


export function runWithRequestContext<T>(
  data: RequestAuditData,
  callback: () => T,
): T {
  return storage.run(
    data,
    callback,
  );
}


export function getRequestAuditData():
  | RequestAuditData
  | undefined {
  return storage.getStore();
}