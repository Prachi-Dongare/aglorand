import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { paymentMiddleware } from "@x402/hono";

import { env } from "./config/env.js";
import { paymentConfig } from "./config/payment.js";
import { x402Server } from "./integrations/x402.js";
import { hashResponse } from "./services/hashing.js";
import { createAuditRecord } from "./services/audit.js";

const app = new Hono();

app.get("/health", (c) => {
  return c.json({
    status: "ok",
    service: "TrustLedger AI",
    timestamp: new Date().toISOString(),
  });
});

app.use(
  paymentMiddleware(
    paymentConfig,
    x402Server,
  ),
);

app.post("/api/data", (c) => {
  const requestId = crypto.randomUUID();
  const timestamp = new Date().toISOString();

  /*
   * Temporary TrustLedger decision.
   *
   * The real AI Decision Engine will replace this
   * in the next phase.
   */
  const decision = "APPROVED" as const;
  const reason = "Normal Behaviour";
  const riskScore = 18;
  const confidence = 95;

  const response = {
    message: "TrustLedger protected API response",
    requestId,
    decision,
    reason,
    riskScore,
    confidence,
    timestamp,
  };

  const responseHash = hashResponse(response);

  createAuditRecord({
    requestId,
    transactionId: null,

    wallet: "pending",
    service: "TrustLedger AI API",
    amount: "$0.01",

    decision,
    reason,
    riskScore,
    confidence,

    responseHash,

    timestamp,
    status: "AUDIT_COMPLETE",
  });

  return c.json({
    ...response,
    responseHash,
    auditStatus: "AUDIT_COMPLETE",
  });
});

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