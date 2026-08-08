import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { paymentMiddleware } from "@x402/hono";

import { env } from "./config/env.js";
import { paymentConfig } from "./config/payment.js";
import { x402Server } from "./integrations/x402.js";

import { hashResponse } from "./services/hashing.js";

import {
  createAuditRecord,
  getAuditRecord,
} from "./services/audit.js";

import {
  getRequestAuditData,
  runWithRequestContext,
} from "./services/requestContext.js";

const app = new Hono();

/*
 * ---------------------------------------------------------
 * HEALTH CHECK
 * ---------------------------------------------------------
 */

app.get("/health", (c) => {
  return c.json({
    status: "ok",
    service: "TrustLedger AI",
    timestamp: new Date().toISOString(),
  });
});

/*
 * ---------------------------------------------------------
 * AUDIT LOOKUP
 * ---------------------------------------------------------
 *
 * Used after an x402 payment has settled.
 *
 * The POST /api/data response is created before settlement
 * finishes, so the final paymentTxId and auditTxId are
 * retrieved through this endpoint.
 */

app.get("/api/audit/:requestId", (c) => {
  const requestId = c.req.param("requestId");

  const auditRecord = getAuditRecord(requestId);

  if (!auditRecord) {
    return c.json(
      {
        success: false,
        error: "Audit record not found",
        requestId,
      },
      404,
    );
  }

  return c.json({
    success: true,
    audit: auditRecord,
  });
});

/*
 * ---------------------------------------------------------
 * REQUEST AUDIT CONTEXT
 * ---------------------------------------------------------
 *
 * Create the request-specific context BEFORE x402
 * middleware runs.
 *
 * IMPORTANT:
 * paymentTxId and auditTxId are NOT stored here.
 *
 * They are only known after x402 settlement and therefore
 * belong to the AuditRecord.
 */

app.use("*", async (c, next) => {
  const auditContext = {
    requestId: "",
    wallet: "pending",
    service: "TrustLedger AI API",
    amount: "$0.01",
    decision: "APPROVED" as const,
    reason: "",
    riskScore: 0,
    confidence: 0,
    responseHash: "",
    timestamp: "",
  };

  return runWithRequestContext(
    auditContext,
    () => next(),
  );
});

/*
 * ---------------------------------------------------------
 * x402 PAYMENT PROTECTION
 * ---------------------------------------------------------
 */

app.use(
  paymentMiddleware(
    paymentConfig,
    x402Server,
  ),
);

/*
 * ---------------------------------------------------------
 * PROTECTED API
 * ---------------------------------------------------------
 */

app.post("/api/data", (c) => {
  const requestId = crypto.randomUUID();
  const timestamp = new Date().toISOString();

  /*
   * -------------------------------------------------------
   * TEMPORARY AI DECISION
   * -------------------------------------------------------
   *
   * This will later be replaced by the real TrustLedger
   * AI Decision Engine.
   */

  const decision = "APPROVED" as const;

  const reason = "Normal Behaviour";

  const riskScore = 18;

  const confidence = 95;

  /*
   * -------------------------------------------------------
   * API RESPONSE
   * -------------------------------------------------------
   */

  const response = {
    message: "TrustLedger protected API response",
    requestId,
    decision,
    reason,
    riskScore,
    confidence,
    timestamp,
  };

  /*
   * -------------------------------------------------------
   * RESPONSE HASH
   * -------------------------------------------------------
   */

  const responseHash = hashResponse(response);

  /*
   * -------------------------------------------------------
   * REQUEST CONTEXT
   * -------------------------------------------------------
   */

  const auditContext = getRequestAuditData();

  if (!auditContext) {
    throw new Error(
      "Request audit context is unavailable",
    );
  }

  /*
   * Populate request context.
   *
   * DO NOT add paymentTxId or auditTxId here.
   */

  auditContext.requestId = requestId;

  auditContext.wallet = "pending";

  auditContext.service = "TrustLedger AI API";

  auditContext.amount = "$0.01";

  auditContext.decision = decision;

  auditContext.reason = reason;

  auditContext.riskScore = riskScore;

  auditContext.confidence = confidence;

  auditContext.responseHash = responseHash;

  auditContext.timestamp = timestamp;

  /*
   * -------------------------------------------------------
   * CREATE INITIAL AUDIT RECORD
   * -------------------------------------------------------
   *
   * At this point payment has not necessarily finished
   * settling yet.
   *
   * Therefore:
   *
   * paymentTxId = null
   * auditTxId   = null
   */

  createAuditRecord({
    requestId,

    paymentTxId: null,

    auditTxId: null,

    wallet: "pending",

    service: "TrustLedger AI API",

    amount: "$0.01",

    decision,

    reason,

    riskScore,

    confidence,

    responseHash,

    timestamp,

    status: "HASH_CREATED",
  });

  /*
   * -------------------------------------------------------
   * RESPONSE
   * -------------------------------------------------------
   */

  return c.json({
    ...response,

    responseHash,

    auditStatus: "HASH_CREATED",
  });
});

/*
 * ---------------------------------------------------------
 * START SERVER
 * ---------------------------------------------------------
 */

serve(
  {
    fetch: app.fetch,
    port: env.port,
  },
  () => {
    console.log(
      `TrustLedger AI backend running on port ${env.port}`,
    );
  },
);