import {
  HTTPFacilitatorClient,
  x402ResourceServer,
} from "@x402/core/server";

import { ExactAvmScheme } from "@x402/avm/exact/server";
import { ALGORAND_TESTNET_CAIP2 } from "@x402/avm";

import { env } from "../config/env.js";

const facilitatorClient = new HTTPFacilitatorClient({
  url: env.facilitatorUrl,
});

export const x402Server = new x402ResourceServer(facilitatorClient).register(
  ALGORAND_TESTNET_CAIP2,
  new ExactAvmScheme(),
);