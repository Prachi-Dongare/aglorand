import type { AuditRecord } from "../models/audit.js";

const auditRecords: AuditRecord[] = [];

export function createAuditRecord(
  record: AuditRecord,
): AuditRecord {
  auditRecords.push(record);

  return record;
}

export function getAuditRecords(): AuditRecord[] {
  return [...auditRecords];
}

export function getAuditRecord(
  requestId: string,
): AuditRecord | undefined {
  return auditRecords.find(
    (record) =>
      record.requestId === requestId,
  );
}

export function updateAuditRecord(
  requestId: string,
  updates: Partial<AuditRecord>,
): AuditRecord | undefined {
  const record = auditRecords.find(
    (item) =>
      item.requestId === requestId,
  );

  if (!record) {
    return undefined;
  }

  Object.assign(record, updates);

  return record;
}