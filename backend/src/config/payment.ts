import {
  USDC_TESTNET_ASA_ID,
} from "@x402/avm";

import type {
  HTTPRequestContext,
} from "@x402/core/server";

import { env } from "./env.js";


/*
 * =========================================================
 * ALGOrand TESTNET
 * =========================================================
 *
 * This MUST be the complete CAIP-2 identifier.
 *
 * Do NOT shorten it.
 *
 * =========================================================
 */

export const ALGORAND_TESTNET_CAIP2 =
  "algorand:SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=";


/*
 * =========================================================
 * USDC
 * =========================================================
 */

export const USDC_ASSET_ID =
  Number(USDC_TESTNET_ASA_ID);


/*
 * =========================================================
 * SERVICE PRICES
 * =========================================================
 *
 * The frontend only sends serviceId.
 *
 * The backend controls the actual price.
 *
 * =========================================================
 */

const SERVICE_PRICES:
  Record<string, string> = {

  "svc-market": "$0.05",
  "svc-weather": "$0.02",
  "svc-llm": "$0.18",
  "svc-gpu": "$0.74",
  "svc-dataset": "$0.11",
  "svc-image": "$0.09",

  "svc-enterprise-gpu": "$75.00",
  "svc-premium-dataset": "$60.00",
};


/*
 * =========================================================
 * PRICE LOOKUP
 * =========================================================
 */

export function getServicePrice(
  serviceId: string,
): string {

  return (
    SERVICE_PRICES[serviceId] ??
    "$0.01"
  );
}


/*
 * =========================================================
 * x402 PAYMENT CONFIGURATION
 * =========================================================
 */

export const paymentConfig = {

  "POST /api/data": {

    accepts: [

      {

        scheme:
          "exact" as const,

        price:
          (
            context:
              HTTPRequestContext,
          ) => {

            const url =
              new URL(
                context.adapter.getUrl(),
              );

            const serviceId =
              url.searchParams.get(
                "serviceId",
              ) ?? "";

            return getServicePrice(
              serviceId,
            );
          },

        network:
          ALGORAND_TESTNET_CAIP2 as
            `${string}:${string}`,

        payTo:
          env.avmAddress,

        extra: {
          asset:
            USDC_ASSET_ID,
        },
      },
    ],

    description:
      "TrustLedger AI protected API",

    mimeType:
      "application/json",
  },
};