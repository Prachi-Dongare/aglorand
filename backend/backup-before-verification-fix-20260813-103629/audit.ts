import type { AuditRecord } from "../models/audit.js";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(
  process.cwd(),
  "data",
);

const DATA_FILE = path.join(
  DATA_DIR,
  "auditRecords.json",
);

function ensureStorage(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {
      recursive: true,
    });
  }

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(
      DATA_FILE,
      "[]",
      "utf-8",
    );
  }
}

function loadAuditRecords(): AuditRecord[] {
  try {
    ensureStorage();

    const content =
      fs.readFileSync(
        DATA_FILE,
        "utf-8",
      );

    if (!content.trim()) {
      return [];
    }

    const records =
      JSON.parse(content) as AuditRecord[];

    return Array.isArray(records)
      ? records
      : [];
  } catch (error) {
    console.error(
      "Failed to load audit records:",
      error,
    );

    return [];
  }
}

function saveAuditRecords(
  records: AuditRecord[],
): void {
  try {
    ensureStorage();

    fs.writeFileSync(
      DATA_FILE,
      JSON.stringify(
        records,
        null,
        2,
      ),
      "utf-8",
    );
  } catch (error) {
    console.error(
      "Failed to save audit records:",
      error,
    );

    throw error;
  }
}

const auditRecords: AuditRecord[] =
  loadAuditRecords();

export function createAuditRecord(
  record: AuditRecord,
): AuditRecord {
  auditRecords.push(record);

  saveAuditRecords(
    auditRecords,
  );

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
  const record =
    auditRecords.find(
      (item) =>
        item.requestId === requestId,
    );

  if (!record) {
    return undefined;
  }

  Object.assign(
    record,
    updates,
  );

  saveAuditRecords(
    auditRecords,
  );

  return record;
}