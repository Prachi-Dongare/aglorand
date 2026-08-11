import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";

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
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ],

    allowMethods: [
      "GET",
      "POST",
      "OPTIONS",
    ],

    allowHeaders: [
      "Content-Type",
    ],
  }),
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

      confidence: 0,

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
     */

    const servicePrice =
      getServicePrice(
        serviceId,
      );

    /*
     * -------------------------------------------------
     * AI DECISION ENGINE
     * -------------------------------------------------
     */

    const aiResult =
      await evaluatePayment({
        requestId,

        amount:
          Number.parseFloat(
            servicePrice.replace(
              "$",
              "",
            ),
          ),

        wallet:
          "pending",

        receiver:
          "TrustLedger AI API",

        api:
          "TrustLedger AI API",

        transactionHistory: [],

        walletAge: 0,
      });

    /*
     * -------------------------------------------------
     * AI RESULT
     * -------------------------------------------------
     */

    const decision =
      aiResult.decision;

    const reason =
      aiResult.reason;

    const riskScore =
      aiResult.riskScore;

    const confidence =
      aiResult.confidence;

    /*
     * -------------------------------------------------
     * RESPONSE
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
     * HASH RESPONSE
     * -------------------------------------------------
     */

    const responseHash =
      hashResponse(response);

    /*
     * -------------------------------------------------
     * REQUEST CONTEXT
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
     * POPULATE AUDIT CONTEXT
     * -------------------------------------------------
     */

    auditContext.requestId =
      requestId;

    auditContext.wallet =
      "pending";

    auditContext.service =
      "TrustLedger AI API";

    auditContext.amount =
      servicePrice;

    auditContext.decision =
      decision;

    auditContext.reason =
      reason;

    auditContext.riskScore =
      riskScore;

    auditContext.confidence =
      confidence;

    auditContext.responseHash =
      responseHash;

    auditContext.timestamp =
      timestamp;

    /*
     * -------------------------------------------------
     * INITIAL AUDIT RECORD
     * -------------------------------------------------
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

      decision,

      reason,

      riskScore,

      confidence,

      responseHash,

      timestamp,

      status:
        "HASH_CREATED",
    });

    /*
     * -------------------------------------------------
     * FINAL API RESPONSE
     * -------------------------------------------------
     */

    return c.json({
      ...response,

      responseHash,

      auditStatus:
        "HASH_CREATED",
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