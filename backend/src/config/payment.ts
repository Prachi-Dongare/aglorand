import {
  ALGORAND_TESTNET_CAIP2,
  USDC_TESTNET_ASA_ID,
} from "@x402/avm";

import { env } from "./env.js";

export const paymentConfig = {
  "POST /api/data": {
    accepts: [
      {
        scheme: "exact" as const,
        price: "$0.01",
        network: ALGORAND_TESTNET_CAIP2 as `${string}:${string}`,
        payTo: env.avmAddress,
        extra: {
          asset: Number(USDC_TESTNET_ASA_ID),
        },
      },
    ],
    description: "TrustLedger protected API resource",
  },
};