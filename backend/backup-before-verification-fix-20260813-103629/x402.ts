import {
  HTTPFacilitatorClient,
  x402ResourceServer,
} from "@x402/core/server";

import type {
  SettleContext,
} from "@x402/core/server";

import {
  ExactAvmScheme,
} from "@x402/avm/exact/server";

import {
  decodeTransaction,
  getSenderFromTransaction,
  isExactAvmPayload,
} from "@x402/avm";

import {
  recordBlockchainAudit,
} from "../services/blockchainAudit.js";

import {
  getAuditRecord,
  getAuditRecords,
  updateAuditRecord,
} from "../services/audit.js";

import {
  evaluatePayment,
} from "../services/decisionEngine.js";

import {
  env,
} from "../config/env.js";

import type {
  AuditDecision,
  AuditRecord,
} from "../models/audit.js";

/*
 * ============================================================
 * ALGORAND TESTNET
 * ============================================================
 */

const ALGORAND_TESTNET_NETWORK =
  "algorand:SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=";

/*
 * ============================================================
 * FACILITATOR
 * ============================================================
 */

const facilitatorClient =
  new HTTPFacilitatorClient({
    url: env.facilitatorUrl,
  });

/*
 * ============================================================
 * X402 RESOURCE SERVER
 * ============================================================
 *
 * Register algorand:* so the Exact AVM implementation can
 * handle the Algorand Testnet CAIP-2 network.
 *
 * ============================================================
 */

export const x402Server =
  new x402ResourceServer(
    facilitatorClient,
  ).register(
    "algorand:*",
    new ExactAvmScheme(),
  );

console.log(
  "x402 Algorand Exact scheme registered",
);

/*
 * ============================================================
 * CONSTANTS
 * ============================================================
 */

const USDC_DECIMALS = 6;

const DEFAULT_SERVICE =
  "TrustLedger AI API";

/*
 * ============================================================
 * CONFIDENCE NORMALIZATION
 * ============================================================
 */

function normalizeConfidence(
  confidence: unknown,
): "LOW" | "MEDIUM" | "HIGH" {
  if (
    typeof confidence === "string"
  ) {
    const value =
      confidence
        .trim()
        .toUpperCase();

    if (value === "HIGH") {
      return "HIGH";
    }

    if (value === "MEDIUM") {
      return "MEDIUM";
    }

    return "LOW";
  }

  return "LOW";
}

/*
 * ============================================================
 * DECISION NORMALIZATION
 * ============================================================
 */

function normalizeDecision(
  decision: unknown,
): AuditDecision {
  if (
    typeof decision === "string" &&
    decision
      .trim()
      .toUpperCase() === "BLOCKED"
  ) {
    return "BLOCKED";
  }

  return "APPROVED";
}

/*
 * ============================================================
 * RESOURCE URL
 * ============================================================
 */

function getResourceUrl(
  context: SettleContext,
): string | null {
  const resource =
    context.paymentPayload.resource;

  if (!resource) {
    return null;
  }

  if (
    typeof resource.url !== "string" ||
    resource.url.trim() === ""
  ) {
    return null;
  }

  return resource.url;
}

/*
 * ============================================================
 * REQUEST ID
 * ============================================================
 */

function getRequestId(
  context: SettleContext,
): string | null {
  const resourceUrl =
    getResourceUrl(context);

  if (!resourceUrl) {
    return null;
  }

  try {
    const url =
      new URL(resourceUrl);

    return (
      url.searchParams.get(
        "requestId",
      )
    );
  } catch (error) {
    console.error(
      "Failed to parse resource URL:",
      error,
    );

    return null;
  }
}

/*
 * ============================================================
 * SERVICE ID
 * ============================================================
 */

function getServiceId(
  context: SettleContext,
): string {
  const resourceUrl =
    getResourceUrl(context);

  if (!resourceUrl) {
    return "";
  }

  try {
    const url =
      new URL(resourceUrl);

    return (
      url.searchParams.get(
        "serviceId",
      ) ?? ""
    );
  } catch {
    return "";
  }
}

/*
 * ============================================================
 * RISK TEST
 * ============================================================
 *
 * TEMPORARY TEST MODE:
 *
 * Normal request:
 *
 *   /api/data?serviceId=svc-weather&requestId=...
 *
 * Block test:
 *
 *   /api/data?serviceId=svc-weather&requestId=...&riskTest=block
 *
 * The actual x402 payment amount remains unchanged.
 *
 * We only provide suspicious data to the Decision Engine.
 *
 * ============================================================
 */

function getRiskTest(
  context: SettleContext,
): boolean {
  const resourceUrl =
    getResourceUrl(context);

  if (!resourceUrl) {
    return false;
  }

  try {
    const url =
      new URL(resourceUrl);

    return (
      url.searchParams.get(
        "riskTest",
      ) === "block"
    );
  } catch {
    return false;
  }
}

/*
 * ============================================================
 * PAYMENT AMOUNT
 * ============================================================
 *
 * x402 gives payment amount in atomic units.
 *
 * USDC = 6 decimals.
 *
 * Example:
 *
 * 20000 atomic units = 0.02 USDC
 *
 * ============================================================
 */

function getPaymentAmount(
  context: SettleContext,
): number {
  const rawAmount =
    context.requirements.amount;

  if (
    typeof rawAmount === "number"
  ) {
    return (
      rawAmount /
      10 ** USDC_DECIMALS
    );
  }

  if (
    typeof rawAmount === "string"
  ) {
    const parsed =
      Number(rawAmount);

    if (
      Number.isFinite(parsed)
    ) {
      return (
        parsed /
        10 ** USDC_DECIMALS
      );
    }
  }

  return 0;
}

/*
 * ============================================================
 * REAL PAYER WALLET
 * ============================================================
 *
 * Extract payer from signed x402 AVM payment.
 *
 * ============================================================
 */

function getPayerWallet(
  context: SettleContext,
): string | null {
  const payload =
    context.paymentPayload.payload;

  if (
    !isExactAvmPayload(payload)
  ) {
    console.error(
      "Invalid Exact AVM payment payload",
    );

    return null;
  }

  const paymentGroup =
    payload.paymentGroup;

  const paymentIndex =
    payload.paymentIndex;

  if (
    !Array.isArray(paymentGroup) ||
    paymentGroup.length === 0
  ) {
    console.error(
      "Payment group is empty",
    );

    return null;
  }

  if (
    paymentIndex < 0 ||
    paymentIndex >=
      paymentGroup.length
  ) {
    console.error(
      "Invalid payment index:",
      paymentIndex,
    );

    return null;
  }

  const encodedTransaction =
    paymentGroup[
      paymentIndex
    ];

  if (
    typeof encodedTransaction !==
    "string"
  ) {
    console.error(
      "Invalid payment transaction",
    );

    return null;
  }

  try {
    const transactionBytes =
      decodeTransaction(
        encodedTransaction,
      );

    const payer =
      getSenderFromTransaction(
        transactionBytes,
        true,
      );

    return payer;
  } catch (error) {
    console.error(
      "Could not extract payer wallet:",
      error,
    );

    return null;
  }
}

/*
 * ============================================================
 * TRANSACTION HISTORY
 * ============================================================
 */

function getTransactionHistory(
  wallet: string,
): Array<
  Record<string, unknown>
> {
  return getAuditRecords()
    .filter(
      (
        record,
      ) =>
        record.wallet === wallet &&
        record.paymentTxId !== null,
    )
    .map(
      (
        record,
      ) => ({
        amount:
          Number.parseFloat(
            record.amount.replace(
              "$",
              "",
            ),
          ),

        timestamp:
          record.timestamp,
      }),
    );
}

/*
 * ============================================================
 * WALLET AGE
 * ============================================================
 */

function getObservedWalletAge(
  wallet: string,
): number {
  const records =
    getAuditRecords()
      .filter(
        (
          record,
        ) =>
          record.wallet === wallet &&
          record.paymentTxId !== null,
      )
      .sort(
        (
          a,
          b,
        ) =>
          new Date(
            a.timestamp,
          ).getTime() -
          new Date(
            b.timestamp,
          ).getTime(),
      );

  if (
    records.length === 0
  ) {
    return 0;
  }

  const firstRecord =
    records[0];

  if (!firstRecord) {
    return 0;
  }

  const firstTimestamp =
    new Date(
      firstRecord.timestamp,
    ).getTime();

  if (
    !Number.isFinite(
      firstTimestamp,
    )
  ) {
    return 0;
  }

  return (
    Math.max(
      0,
      Date.now() -
        firstTimestamp,
    ) /
    (
      1000 *
      60 *
      60 *
      24
    )
  );
}

/*
 * ============================================================
 * BEFORE SETTLE
 * ============================================================
 *
 * Decision Engine runs BEFORE facilitator settlement.
 *
 * APPROVED:
 *   Continue to settlement.
 *
 * BLOCKED:
 *   Abort settlement.
 *
 * ============================================================
 */

x402Server.onBeforeSettle(
  async (
    context,
  ) => {
    console.log(
      "========== BEFORE SETTLE ==========",
    );

    /*
     * --------------------------------------------------------
     * REQUEST ID
     * --------------------------------------------------------
     */

    const requestId =
      getRequestId(context);

    if (!requestId) {
      return {
        abort: true,
        reason:
          "MISSING_REQUEST_ID",
        message:
          "TrustLedger could not identify the request.",
      };
    }

    /*
     * --------------------------------------------------------
     * REAL PAYER
     * --------------------------------------------------------
     */

    const payer =
      getPayerWallet(context);

    if (!payer) {
      return {
        abort: true,
        reason:
          "PAYER_IDENTIFICATION_FAILED",
        message:
          "TrustLedger could not identify the payer wallet.",
      };
    }

    console.log(
      "Real payer:",
      payer,
    );

    /*
     * --------------------------------------------------------
     * SERVICE
     * --------------------------------------------------------
     */

    const serviceId =
      getServiceId(context);

    console.log(
      "Service ID:",
      serviceId,
    );

    /*
     * --------------------------------------------------------
     * PAYMENT AMOUNT
     * --------------------------------------------------------
     */

    const actualPaymentAmount =
      getPaymentAmount(context);

    console.log(
      "Payment amount:",
      actualPaymentAmount,
    );

    /*
     * --------------------------------------------------------
     * RISK TEST MODE
     * --------------------------------------------------------
     */

    const blockTest =
      getRiskTest(context);

    if (blockTest) {
      console.warn(
        "========== RISK TEST MODE: BLOCK ==========",
      );
    }

    /*
     * --------------------------------------------------------
     * TRANSACTION HISTORY
     * --------------------------------------------------------
     */

    const normalTransactionHistory =
      getTransactionHistory(
        payer,
      );

    /*
     * --------------------------------------------------------
     * WALLET AGE
     * --------------------------------------------------------
     */

    const normalWalletAge =
      getObservedWalletAge(
        payer,
      );

    /*
     * --------------------------------------------------------
     * DECISION ENGINE INPUT
     * --------------------------------------------------------
     *
     * NORMAL:
     *
     *   Real payer
     *   Real amount
     *   Real receiver
     *   Real history
     *   Real wallet age
     *
     * BLOCK TEST:
     *
     *   Real payer
     *   Suspicious amount
     *   Blacklisted receiver
     *   Suspicious history
     *   New wallet
     *
     * The actual x402 payment remains only the real
     * requested service amount.
     *
     * --------------------------------------------------------
     */

    const decisionAmount =
      blockTest
        ? 250
        : actualPaymentAmount;

    const decisionWallet =
      payer;

    const decisionReceiver =
      blockTest
        ? "BLACKLISTED_WALLET_1"
        : env.avmAddress;

    const decisionTransactionHistory =
      blockTest
        ? [
            {
              amount: 40,
              timestamp:
                "2026-08-12T17:40:00+00:00",
            },
            {
              amount: 45,
              timestamp:
                "2026-08-12T17:42:00+00:00",
            },
            {
              amount: 35,
              timestamp:
                "2026-08-12T17:44:00+00:00",
            },
            {
              amount: 50,
              timestamp:
                "2026-08-12T17:46:00+00:00",
            },
          ]
        : normalTransactionHistory;

    const decisionWalletAge =
      blockTest
        ? 0
        : normalWalletAge;

    console.log(
      "Decision Engine input:",
      JSON.stringify({
        requestId,
        amount:
          decisionAmount,
        wallet:
          decisionWallet,
        receiver:
          decisionReceiver,
        api:
          DEFAULT_SERVICE,
        transactionHistory:
          decisionTransactionHistory,
        walletAge:
          decisionWalletAge,
      }),
    );

    /*
     * --------------------------------------------------------
     * DECISION ENGINE
     * --------------------------------------------------------
     */

    let aiResult;

    try {
      aiResult =
        await evaluatePayment({
          requestId,

          amount:
            decisionAmount,

          wallet:
            decisionWallet,

          receiver:
            decisionReceiver,

          api:
            DEFAULT_SERVICE,

          transactionHistory:
            decisionTransactionHistory,

          walletAge:
            decisionWalletAge,
        });
    } catch (error) {
      console.error(
        "Decision Engine failed:",
        error,
      );

      return {
        abort: true,
        reason:
          "DECISION_ENGINE_FAILED",
        message:
          "TrustLedger AI evaluation failed. Payment was not settled.",
      };
    }

    /*
     * --------------------------------------------------------
     * NORMALIZE RESULT
     * --------------------------------------------------------
     */

    const decision =
      normalizeDecision(
        aiResult.decision,
      );

    const confidence =
      normalizeConfidence(
        aiResult.confidence,
      );

    const riskScore =
      Number(
        aiResult.riskScore ?? 0,
      );

    const reason =
      aiResult.reason ||
      "No suspicious behaviour detected";

    /*
     * --------------------------------------------------------
     * LOG RESULT
     * --------------------------------------------------------
     */

    console.log(
      "Decision Engine decision:",
      decision,
    );

    console.log(
      "Decision Engine risk score:",
      riskScore,
    );

    console.log(
      "Decision Engine confidence:",
      confidence,
    );

    console.log(
      "Decision Engine reasons:",
      aiResult.reasons,
    );

    /*
     * --------------------------------------------------------
     * UPDATE AUDIT RECORD
     * --------------------------------------------------------
     */

    const audit =
      getAuditRecord(
        requestId,
      );

    if (audit) {
      updateAuditRecord(
        requestId,
        {
          wallet:
            payer,

          decision,

          reason,

          riskScore,

          confidence,
        },
      );
    }

    /*
     * --------------------------------------------------------
     * BLOCKED
     * --------------------------------------------------------
     *
     * THIS IS THE CRITICAL PART.
     *
     * Returning abort:true prevents x402 settlement.
     *
     * Therefore:
     *
     * NO payment transaction
     * NO facilitator settlement
     * NO blockchain audit
     *
     * --------------------------------------------------------
     */

    if (
      decision === "BLOCKED"
    ) {
      console.warn(
        "========== PAYMENT BLOCKED ==========",
      );

      console.warn(
        "Wallet:",
        payer,
      );

      console.warn(
        "Risk:",
        riskScore,
      );

      console.warn(
        "Confidence:",
        confidence,
      );

      console.warn(
        "Reason:",
        reason,
      );

      return {
        abort: true,

        reason:
          "AI_RISK_BLOCKED",

        message:
          `Payment blocked by TrustLedger AI. Risk score: ${riskScore}. ${reason}`,
      };
    }

    /*
     * --------------------------------------------------------
     * APPROVED
     * --------------------------------------------------------
     *
     * Return normally.
     *
     * x402 continues to facilitator settlement.
     *
     * --------------------------------------------------------
     */

    console.log(
      "========== PAYMENT APPROVED ==========",
    );

    return;
  },
);

/*
 * ============================================================
 * AFTER SETTLE
 * ============================================================
 *
 * Runs only after x402 settlement processing.
 *
 * ============================================================
 */

x402Server.onAfterSettle(
  async (
    context,
  ) => {
    /*
     * --------------------------------------------------------
     * CHECK RESULT
     * --------------------------------------------------------
     */

    if (
      !context.result.success
    ) {
      console.error(
        "x402 settlement failed:",
        context.result.errorReason,
        context.result.errorMessage,
      );

      return;
    }

    /*
     * --------------------------------------------------------
     * PAYMENT TX
     * --------------------------------------------------------
     */

    const paymentTxId =
      context.result.transaction;

    if (!paymentTxId) {
      console.error(
        "Settlement succeeded but transaction ID is missing",
      );

      return;
    }

    /*
     * --------------------------------------------------------
     * PAYER
     * --------------------------------------------------------
     */

    const payer =
      context.result.payer;

    if (!payer) {
      console.error(
        "Settlement succeeded but payer is missing",
      );

      return;
    }

    console.log(
      "x402 payment settled:",
      paymentTxId,
    );

    console.log(
      "x402 payer:",
      payer,
    );

    /*
     * --------------------------------------------------------
     * RESOURCE URL
     * --------------------------------------------------------
     */

    const resourceUrl =
      getResourceUrl(context);

    if (!resourceUrl) {
      console.error(
        "Resource URL missing",
      );

      return;
    }

    /*
     * --------------------------------------------------------
     * REQUEST ID
     * --------------------------------------------------------
     */

    let requestId:
      string | null = null;

    try {
      const url =
        new URL(resourceUrl);

      requestId =
        url.searchParams.get(
          "requestId",
        );
    } catch (error) {
      console.error(
        "Could not parse resource URL:",
        error,
      );

      return;
    }

    if (!requestId) {
      console.error(
        "requestId missing from resource URL",
      );

      return;
    }

    /*
     * --------------------------------------------------------
     * AUDIT
     * --------------------------------------------------------
     */

    const audit =
      getAuditRecord(
        requestId,
      );

    if (!audit) {
      console.error(
        `Audit record not found: ${requestId}`,
      );

      return;
    }

    /*
     * --------------------------------------------------------
     * PAYMENT COMPLETED
     * --------------------------------------------------------
     */

    updateAuditRecord(
      requestId,
      {
        wallet:
          payer,

        paymentTxId:
          paymentTxId,

        status:
          "PAYMENT_COMPLETED",
      },
    );

    /*
     * --------------------------------------------------------
     * GET UPDATED RECORD
     * --------------------------------------------------------
     */

    const updatedAudit =
      getAuditRecord(
        requestId,
      );

    if (!updatedAudit) {
      console.error(
        "Updated audit record not found",
      );

      return;
    }

    /*
     * --------------------------------------------------------
     * BLOCKCHAIN AUDIT
     * --------------------------------------------------------
     */

    console.log(
      "Creating blockchain audit...",
    );

    let auditTxId:
      string | null = null;

    try {
      auditTxId =
        await recordBlockchainAudit(
          updatedAudit,
          paymentTxId,
        );
    } catch (error) {
      console.error(
        "Blockchain audit failed:",
        error,
      );

      return;
    }

    /*
     * --------------------------------------------------------
     * CHECK AUDIT TX
     * --------------------------------------------------------
     */

    if (
      auditTxId === null
    ) {
      console.error(
        "Blockchain audit transaction was not created",
      );

      return;
    }

    console.log(
      "Blockchain audit stored:",
      auditTxId,
    );

    /*
     * --------------------------------------------------------
     * FINAL AUDIT
     * --------------------------------------------------------
     */

    updateAuditRecord(
      requestId,
      {
        wallet:
          payer,

        paymentTxId:
          paymentTxId,

        auditTxId:
          auditTxId,

        status:
          "AUDIT_COMPLETE",
      },
    );

    /*
     * --------------------------------------------------------
     * FINAL LOG
     * --------------------------------------------------------
     */

    console.log(
      "TrustLedger audit transaction:",
      auditTxId,
    );

    console.log(
      `Audit completed successfully: ${requestId}`,
    );
  },
);

/*
 * ============================================================
 * EXPORT
 * ============================================================
 */

export default x402Server;