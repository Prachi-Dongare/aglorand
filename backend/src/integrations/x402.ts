import {
  HTTPFacilitatorClient,
  x402ResourceServer,
} from "@x402/core/server";

import {
  ExactAvmScheme,
} from "@x402/avm/exact/server";

import {
  recordBlockchainAudit,
} from "../services/blockchainAudit.js";

import {
  getAuditRecord,
  updateAuditRecord,
} from "../services/audit.js";

import { env } from "../config/env.js";

/*
 * ---------------------------------------------------
 * ALGORAND TESTNET
 * ---------------------------------------------------
 *
 * This MUST exactly match the network supported
 * by the GoPlausible facilitator.
 * ---------------------------------------------------
 */

const ALGORAND_TESTNET_NETWORK =
  "algorand:SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=";

/*
 * ---------------------------------------------------
 * FACILITATOR CLIENT
 * ---------------------------------------------------
 */

const facilitatorClient =
  new HTTPFacilitatorClient({
    url: env.facilitatorUrl,
  });

/*
 * ---------------------------------------------------
 * X402 RESOURCE SERVER
 * ---------------------------------------------------
 */

export const x402Server =
  new x402ResourceServer(
    facilitatorClient,
  )

    /*
     * -------------------------------------------------
     * REGISTER ALGORAND TESTNET
     * -------------------------------------------------
     */

    .register(
      ALGORAND_TESTNET_NETWORK,
      new ExactAvmScheme(),
    )

    /*
     * -------------------------------------------------
     * AFTER SETTLEMENT
     * -------------------------------------------------
     */

    .onAfterSettle(
      async (context) => {
        /*
         * -----------------------------------------------
         * 1. CHECK SETTLEMENT
         * -----------------------------------------------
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
         * -----------------------------------------------
         * 2. PAYMENT TRANSACTION
         * -----------------------------------------------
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
         * -----------------------------------------------
         * 3. PAYER
         * -----------------------------------------------
         */

        const payer =
          context.result.payer;

        if (!payer) {
          console.error(
            "Settlement succeeded but payer address is missing",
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
         * -----------------------------------------------
         * 4. RESOURCE URL
         * -----------------------------------------------
         */

        const resource =
          context.paymentPayload.resource;

        if (!resource?.url) {
          console.error(
            "x402 payment payload does not contain a resource URL",
          );

          return;
        }

        const resourceUrl =
          resource.url;

        console.log(
          "x402 resource URL:",
          resourceUrl,
        );

        /*
         * -----------------------------------------------
         * 5. EXTRACT REQUEST ID
         * -----------------------------------------------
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
            "Failed to parse x402 resource URL:",
            error,
          );

          return;
        }

        if (!requestId) {
          console.error(
            "No requestId found in resource URL:",
            resourceUrl,
          );

          return;
        }

        console.log(
          "x402 request ID:",
          requestId,
        );

        /*
         * -----------------------------------------------
         * 6. FIND AUDIT RECORD
         * -----------------------------------------------
         */

        const audit =
          getAuditRecord(requestId);

        if (!audit) {
          console.error(
            `Audit record not found for request ${requestId}`,
          );

          return;
        }

        console.log(
          `Audit record found: ${requestId}`,
        );

        /*
         * -----------------------------------------------
         * 7. PAYMENT COMPLETED
         * -----------------------------------------------
         */

        updateAuditRecord(
          requestId,
          {
            wallet: payer,

            paymentTxId:
              paymentTxId,

            status:
              "PAYMENT_COMPLETED",
          },
        );

        console.log(
          `Payment information updated: ${requestId}`,
        );

        /*
         * -----------------------------------------------
         * 8. BLOCKCHAIN AUDIT
         * -----------------------------------------------
         */

        console.log(
          "Creating blockchain audit...",
        );

        const auditTxId =
          await recordBlockchainAudit(
            audit,
            paymentTxId,
          );

        /*
         * -----------------------------------------------
         * 9. CHECK BLOCKCHAIN RESULT
         * -----------------------------------------------
         *
         * Your function returns:
         *
         * string | null
         *
         * Therefore check for null explicitly.
         * -----------------------------------------------
         */

        if (auditTxId === null) {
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
         * -----------------------------------------------
         * 10. FINAL AUDIT RECORD
         * -----------------------------------------------
         */

        updateAuditRecord(
          requestId,
          {
            wallet: payer,

            paymentTxId:
              paymentTxId,

            auditTxId:
              auditTxId,

            status:
              "AUDIT_COMPLETE",
          },
        );

        /*
         * -----------------------------------------------
         * 11. FINAL LOG
         * -----------------------------------------------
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