import "dotenv/config";

import {
  mnemonicToSecretKey,
} from "algosdk";

import {
  x402Client,
} from "@x402/core/client";

import {
  wrapFetchWithPayment,
} from "@x402/fetch";

import {
  toClientAvmSigner,
} from "@x402/avm";

import {
  ExactAvmScheme,
} from "@x402/avm/exact/client";

/*
 * ---------------------------------------------------
 * ENVIRONMENT VARIABLES
 * ---------------------------------------------------
 */

const PAYER_MNEMONIC =
  process.env.PAYER_MNEMONIC;

if (
  !PAYER_MNEMONIC ||
  PAYER_MNEMONIC.trim() === ""
) {
  throw new Error(
    "PAYER_MNEMONIC is not configured",
  );
}

const payerAddressEnv =
  process.env.PAYER_ADDRESS;

if (
  !payerAddressEnv ||
  payerAddressEnv.trim() === ""
) {
  throw new Error(
    "PAYER_ADDRESS is not configured",
  );
}

const PAYER_ADDRESS: string =
  payerAddressEnv.trim();

/*
 * ---------------------------------------------------
 * ALGORAND TESTNET
 * ---------------------------------------------------
 *
 * This MUST exactly match the network supported
 * by the facilitator and the server.
 * ---------------------------------------------------
 */

const ALGORAND_TESTNET_NETWORK =
  "algorand:SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=";

/*
 * ---------------------------------------------------
 * CREATE ALGOD SECRET KEY
 * ---------------------------------------------------
 */

const secretKey =
  mnemonicToSecretKey(
    PAYER_MNEMONIC.trim(),
  );

/*
 * ---------------------------------------------------
 * CREATE X402 AVM SIGNER
 * ---------------------------------------------------
 */

const privateKeyBase64 =
  Buffer.from(
    secretKey.sk,
  ).toString("base64");

const signer =
  toClientAvmSigner(
    privateKeyBase64,
  );

/*
 * ---------------------------------------------------
 * SAFETY CHECK
 * ---------------------------------------------------
 *
 * The configured payer address and the address
 * derived from the mnemonic should match.
 * ---------------------------------------------------
 */

if (
  signer.address !==
  PAYER_ADDRESS
) {
  throw new Error(
    `PAYER_ADDRESS does not match the address derived from PAYER_MNEMONIC. Configured: ${PAYER_ADDRESS}, Derived: ${signer.address}`,
  );
}

/*
 * ---------------------------------------------------
 * LOGGING
 * ---------------------------------------------------
 */

console.log(
  "x402 payer address:",
  PAYER_ADDRESS,
);

console.log(
  "x402 signer address:",
  signer.address,
);

console.log(
  "x402 network:",
  ALGORAND_TESTNET_NETWORK,
);

/*
 * ---------------------------------------------------
 * X402 CLIENT
 * ---------------------------------------------------
 */

const client =
  new x402Client().register(
    ALGORAND_TESTNET_NETWORK,
    new ExactAvmScheme(
      signer,
    ),
  );

/*
 * ---------------------------------------------------
 * PAYMENT-AWARE FETCH
 * ---------------------------------------------------
 *
 * Automatically:
 *
 * 1. Sends request
 * 2. Receives HTTP 402
 * 3. Reads payment requirements
 * 4. Creates payment
 * 5. Signs payment
 * 6. Sends payment
 * 7. Retries original request
 * ---------------------------------------------------
 */

const fetchWithPayment =
  wrapFetchWithPayment(
    fetch,
    client,
  );

/*
 * ---------------------------------------------------
 * RESULT TYPE
 * ---------------------------------------------------
 */

export interface X402PaymentResult {
  response: unknown;
  status: number;
  payer: string;
  requestId: string;
}

/*
 * ---------------------------------------------------
 * EXECUTE PAYMENT
 * ---------------------------------------------------
 */

export async function executeX402Payment(
  serviceId: string,
  riskTest: "normal" | "block" = "normal",
): Promise<X402PaymentResult> {
  /*
   * -------------------------------------------------
   * REQUEST ID
   * -------------------------------------------------
   */

  const requestId = crypto.randomUUID();

  /*
   * -------------------------------------------------
   * PROTECTED API URL
   * -------------------------------------------------
   *
   * NORMAL:
   *   /api/data?serviceId=svc-weather&requestId=...
   *
   * BLOCK TEST:
   *   /api/data?serviceId=svc-weather&requestId=...&riskTest=block
   *
   * IMPORTANT:
   * riskTest ONLY changes the data sent to the
   * Decision Engine through the backend hook.
   *
   * It does NOT change the real x402 payment amount.
   * -------------------------------------------------
   */

  const url =
    `http://127.0.0.1:4021/api/data` +
    `?serviceId=${encodeURIComponent(serviceId)}` +
    `&requestId=${encodeURIComponent(requestId)}` +
    (riskTest === "block"
      ? `&riskTest=block`
      : "");

  console.log(
    "x402 requesting:",
    url,
  );

  /*
   * -------------------------------------------------
   * SEND PAYMENT-AWARE REQUEST
   * -------------------------------------------------
   */

  let response: Response;

  try {
    response = await fetchWithPayment(
      url,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },
      },
    );
  } catch (error) {
    console.error(
      "x402 request failed:",
      error,
    );

    throw error;
  }

  /*
   * -------------------------------------------------
   * LOG RESPONSE
   * -------------------------------------------------
   */

  console.log(
    "x402 final URL:",
    response.url,
  );

  console.log(
    "x402 final status:",
    response.status,
  );

  /*
   * -------------------------------------------------
   * READ RESPONSE
   * -------------------------------------------------
   */

  const text =
    await response.text();

  let data: unknown;

  try {
    data =
      JSON.parse(text);
  } catch {
    data = text;
  }

  console.log(
    "x402 final response:",
    data,
  );

  /*
   * -------------------------------------------------
   * ERROR
   * -------------------------------------------------
   */

  if (!response.ok) {
    throw new Error(
      `x402 payment request failed with HTTP ${response.status}: ${
        typeof data === "string"
          ? data
          : JSON.stringify(data)
      }`,
    );
  }

  /*
   * -------------------------------------------------
   * SUCCESS
   * -------------------------------------------------
   */

  return {
    response: data,
    status: response.status,
    payer: PAYER_ADDRESS,
    requestId,
  };
}