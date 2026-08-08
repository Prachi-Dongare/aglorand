import {
  HTTPFacilitatorClient,
  x402ResourceServer,
} from "@x402/core/server";

import { ExactAvmScheme } from "@x402/avm/exact/server";
import { ALGORAND_TESTNET_CAIP2 } from "@x402/avm";

import { env } from "../config/env.js";

import {
  recordBlockchainAudit,
} from "../services/blockchainAudit.js";

import {
  updateAuditRecord,
} from "../services/audit.js";

import {
  getRequestAuditData,
} from "../services/requestContext.js";

const facilitatorClient =
  new HTTPFacilitatorClient({
    url: env.facilitatorUrl,
  });

export const x402Server =
  new x402ResourceServer(
    facilitatorClient,
  )
    .register(
      ALGORAND_TESTNET_CAIP2,
      new ExactAvmScheme(),
    )
    .onAfterSettle(async (context) => {

      /*
       * ---------------------------------------------------
       * CHECK SETTLEMENT
       * ---------------------------------------------------
       */

      if (!context.result.success) {
        console.error(
          "x402 settlement failed:",
          context.result.errorReason,
          context.result.errorMessage,
        );

        return;
      }

      /*
       * ---------------------------------------------------
       * GET PAYMENT INFORMATION
       * ---------------------------------------------------
       */

      const paymentTxId =
        context.result.transaction;

      const payer =
        context.result.payer ?? "unknown";

      console.log(
        `x402 payment settled: ${paymentTxId}`,
      );

      console.log(
        `x402 payer: ${payer}`,
      );

      /*
       * ---------------------------------------------------
       * GET REQUEST CONTEXT
       * ---------------------------------------------------
       */

      const audit =
        getRequestAuditData();

      if (!audit) {
        console.error(
          "No request audit context found after settlement",
        );

        return;
      }

      /*
       * ---------------------------------------------------
       * UPDATE PAYMENT INFORMATION
       * ---------------------------------------------------
       *
       * We now know:
       *
       * paymentTxId = actual x402 transaction
       * payer       = actual client wallet
       */

      updateAuditRecord(
        audit.requestId,
        {
          wallet: payer,
          paymentTxId,
          status: "PAYMENT_COMPLETED",
        },
      );

      /*
       * ---------------------------------------------------
       * CREATE BLOCKCHAIN AUDIT
       * ---------------------------------------------------
       */

      const auditTxId =
        await recordBlockchainAudit(
          paymentTxId,
        );

      if (!auditTxId) {
        console.error(
          "Blockchain audit transaction was not created",
        );

        return;
      }

      /*
       * ---------------------------------------------------
       * FINAL AUDIT RECORD
       * ---------------------------------------------------
       */

      updateAuditRecord(
        audit.requestId,
        {
          wallet: payer,
          paymentTxId,
          auditTxId,
          status: "AUDIT_COMPLETE",
        },
      );

      /*
       * ---------------------------------------------------
       * LOG FINAL RESULT
       * ---------------------------------------------------
       */

      console.log(
        `TrustLedger audit transaction: ${auditTxId}`,
      );
    });