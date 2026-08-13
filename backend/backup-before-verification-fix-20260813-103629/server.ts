import { serve } from "@hono/node-server";
import { Hono } from "hono";


import {
  paymentMiddleware,
} from "@x402/hono";

import { env } from "./config/env.js";

import {
  paymentConfig,
  getServicePrice,
} from "./config/payment.js";

import {
  x402Server,
} from "./integrations/x402.js";

import {
  evaluatePayment,
} from "./services/decisionEngine.js";

import {
  hashResponse,
} from "./services/hashing.js";

import {
  createAuditRecord,
  getAuditRecord,
  getAuditRecords,
  updateAuditRecord,
} from "./services/audit.js";

import {
  getRequestAuditData,
  runWithRequestContext,
} from "./services/requestContext.js";

import {
  executeX402Payment,
} from "./services/x402Payment.js";

/*
 * ---------------------------------------------------
 * APP
 * ---------------------------------------------------
 */

const app = new Hono();

/*
 * ---------------------------------------------------
 * CORS
 * ---------------------------------------------------
 */

app.use(
  "*",
  async (c, next) => {
    const origin = c.req.header("Origin");

    const allowedOrigins = [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ];

    if (
      origin &&
      allowedOrigins.includes(origin)
    ) {
      c.header(
        "Access-Control-Allow-Origin",
        origin,
      );

      c.header(
        "Vary",
        "Origin",
      );
    }

    c.header(
      "Access-Control-Allow-Methods",
      "GET, POST, OPTIONS",
    );

    c.header(
      "Access-Control-Allow-Headers",
      "Content-Type",
    );

    /*
     * Handle browser preflight requests
     * before x402 middleware.
     */
    if (c.req.method === "OPTIONS") {
      return c.body(null, 204);
    }

    /*
     * IMPORTANT:
     * Do not modify the Response after next().
     *
     * x402 may consume/process the response body
     * during settlement. Adding CORS headers after
     * next() can cause:
     *
     * "Response body object should not be disturbed or locked"
     */
    return next();
  },
);

/*
 * ---------------------------------------------------
 * HEALTH
 * ---------------------------------------------------
 */

app.get(
  "/health",
  (c) => {
    return c.json({
      status: "ok",
      service: "TrustLedger AI",
      timestamp:
        new Date().toISOString(),
    });
  },
);

/*
 * ---------------------------------------------------
 * AUDIT LOOKUP
 * ---------------------------------------------------
 */

app.get(
  "/api/audit/:requestId",
  (c) => {
    const requestId =
      c.req.param("requestId");

    const auditRecord =
      getAuditRecord(requestId);

    if (!auditRecord) {
      return c.json(
        {
          success: false,
          error:
            "Audit record not found",
          requestId,
        },
        404,
      );
    }

    return c.json({
      success: true,
      audit: auditRecord,
    });
  },
);

/*
 * ---------------------------------------------------
 * TRANSACTIONS LIST
 * ---------------------------------------------------
 */

app.get(
  "/api/transactions",
  (c) => {
    const records =
      getAuditRecords();

    return c.json({
      success: true,
      transactions: records,
      count: records.length,
    });
  },
);

/*
 * ---------------------------------------------------
 * TRANSACTION DETAIL
 * ---------------------------------------------------
 */

app.get(
  "/api/transactions/:requestId",
  (c) => {
    const requestId =
      c.req.param("requestId");

    const record =
      getAuditRecord(requestId);

    if (!record) {
      return c.json(
        {
          success: false,
          error:
            "Transaction not found",
          requestId,
        },
        404,
      );
    }

    return c.json({
      success: true,
      transaction: record,
    });
  },
);

/*
 * ---------------------------------------------------
 * DEMO PAYMENT BRIDGE
 * ---------------------------------------------------
 *
 * The frontend calls this endpoint.
 *
 * The mnemonic NEVER goes to the frontend.
 * ---------------------------------------------------
 */

app.post(
  "/api/demo-payment",
  async (c) => {
    try {
      const serviceId =
        c.req.query("serviceId");

      if (!serviceId) {
        return c.json(
          {
            success: false,
            error:
              "serviceId is required",
          },
          400,
        );
      }

      const result =
        await executeX402Payment(
          serviceId,
        );

      return c.json({
        success: true,
        status: result.status,
        payer: result.payer,
        serviceId,
        response:
          result.response,
      });
    } catch (error) {
      console.error(
        "Demo payment failed:",
        error,
      );

      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unknown payment error",
        },
        500,
      );
    }
  },
);

/*
 * ---------------------------------------------------
 * AI TEST ENDPOINT
 * ---------------------------------------------------
 */

app.post(
  "/api/test-ai",
  async (c) => {
    try {
      const result =
        await evaluatePayment({
          requestId:
            crypto.randomUUID(),

          amount: 0.02,

          wallet:
            "test-wallet",

          receiver:
            "TrustLedger AI API",

          api:
            "TrustLedger AI API",

          transactionHistory: [],

          walletAge: 365,
        });

      return c.json({
        success: true,
        ai: result,
      });
    } catch (error) {
      console.error(
        "AI test failed:",
        error,
      );

      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Decision Engine request failed",
        },
        500,
      );
    }
  },
);

/*
 * ---------------------------------------------------
 * REQUEST AUDIT CONTEXT
 * ---------------------------------------------------
 *
 * This executes before the x402 middleware.
 * ---------------------------------------------------
 */

app.use(
  "*",
  async (c, next) => {
    const serviceId =
      c.req.query("serviceId");

    const auditContext = {
      requestId: "",

      wallet:
        "pending",

      service:
        "TrustLedger AI API",

      amount:
        serviceId
          ? getServicePrice(
              serviceId,
            )
          : "$0.01",

      decision:
        "APPROVED" as const,

      reason: "",

      riskScore: 0,

      confidence: "LOW" as const,

      responseHash: "",

      timestamp: "",
    };

    return runWithRequestContext(
      auditContext,
      () => next(),
    );
  },
);

/*
 * ---------------------------------------------------
 * X402 PAYMENT PROTECTION
 * ---------------------------------------------------
 *
 * THIS MUST NOT BE COMMENTED OUT.
 *
 * This middleware is what turns:
 *
 * POST /api/data
 *
 * into a paid x402 resource.
 * ---------------------------------------------------
 */

app.use(
  "*",
  paymentMiddleware(
    paymentConfig,
    x402Server,
  ),
);

/*
 * ---------------------------------------------------
 * PROTECTED PAID API
 * ---------------------------------------------------
 */

app.post(
  "/api/data",
  async (c) => {
    /*
     * -------------------------------------------------
     * REQUEST ID
     * -------------------------------------------------
     */

    const requestId =
      c.req.query("requestId") ??
      crypto.randomUUID();

    /*
     * -------------------------------------------------
     * TIMESTAMP
     * -------------------------------------------------
     */

    const timestamp =
      new Date().toISOString();

    /*
     * -------------------------------------------------
     * SERVICE ID
     * -------------------------------------------------
     */

    const serviceId =
      c.req.query("serviceId") ??
      "";

    /*
     * -------------------------------------------------
     * SERVICE PRICE
     * -------------------------------------------------
     *
     * Backend remains the source of truth.
     */

    const servicePrice =
      getServicePrice(serviceId);

    /*
     * -------------------------------------------------
     * GET AUTHORITATIVE AUDIT CONTEXT
     * -------------------------------------------------
     *
     * The Decision Engine is NOT called here.
     *
     * x402 onBeforeSettle is responsible for:
     *
     * - real payer
     * - wallet age
     * - transaction history
     * - risk score
     * - decision
     * - reason
     * - confidence
     *
     * -------------------------------------------------
     */

    const auditContext =
      getRequestAuditData();

    if (!auditContext) {
      throw new Error(
        "Request audit context is unavailable",
      );
    }

    /*
     * -------------------------------------------------
     * GET CURRENT AUDIT
     * -------------------------------------------------
     */

    const audit =
      getAuditRecord(requestId);

    /*
     * -------------------------------------------------
     * IMPORTANT
     * -------------------------------------------------
     *
     * If x402 has already performed the AI evaluation,
     * use those values.
     *
     * Otherwise keep the response pending.
     *
     * -------------------------------------------------
     */

    const decision =
      audit?.decision &&
      audit.decision !== "PENDING" &&
      audit.decision !== "REVIEW"
        ? audit.decision
        : "PENDING";

    const reason =
      audit?.reason ??
      "Risk evaluation pending before x402 settlement";

    const riskScore =
      audit?.riskScore ?? 0;

    const confidence =
      audit?.confidence ?? "LOW";

    /*
     * -------------------------------------------------
     * API RESPONSE
     * -------------------------------------------------
     */

    const response = {
      message:
        "TrustLedger protected API response",

      requestId,

      decision,

      reason,

      riskScore,

      confidence,

      timestamp,
    };

    /*
     * -------------------------------------------------
     * HASH EXACT RESPONSE
     * -------------------------------------------------
     *
     * This is the payload that verification must
     * reproduce exactly.
     *
     * -------------------------------------------------
     */

    const responseHash =
      hashResponse(response);

    /*
     * -------------------------------------------------
     * UPDATE REQUEST CONTEXT
     * -------------------------------------------------
     */

    auditContext.requestId =
      requestId;

    auditContext.amount =
      servicePrice;

    auditContext.decision =
      decision as any;

    auditContext.reason =
      reason;

    auditContext.riskScore =
      riskScore;

    auditContext.confidence =
      confidence as any;

    auditContext.responseHash =
      responseHash;

    auditContext.timestamp =
      timestamp;

    /*
     * -------------------------------------------------
     * UPDATE AUDIT
     * -------------------------------------------------
     */

    if (audit) {
      // Only update the response hash here.
      //
      // DO NOT overwrite the real AI decision
      // with PENDING/REVIEW.

      updateAuditRecord(
        requestId,
        {
          responseHash,
          timestamp,
        },
      );
    } else {
      /*
       * This is mainly a safety fallback.
       */

      createAuditRecord({
        requestId,

        paymentTxId:
          null,

        auditTxId:
          null,

        wallet:
          "pending",

        service:
          "TrustLedger AI API",

        amount:
          servicePrice,

        decision:
          decision as any,

        reason,

        riskScore,

        confidence:
          confidence as any,

        responseHash,

        timestamp,

        status:
          decision === "PENDING"
            ? "PENDING"
            : "HASH_CREATED",
      });
    }

    /*
     * -------------------------------------------------
     * FINAL RESPONSE
     * -------------------------------------------------
     */

    return c.json({
      ...response,

      responseHash,

      auditStatus:
        decision === "PENDING"
          ? "PENDING"
          : "HASH_CREATED",
    });
  },
);

/*
 * ---------------------------------------------------
 * START SERVER
 * ---------------------------------------------------
 */

serve(
  {
    fetch:
      app.fetch,

    port:
      env.port,
  },

  () => {
    console.log(
      `TrustLedger AI backend running on port ${env.port}`,
    );
  },
);