import "dotenv/config";

import { mnemonicToSecretKey } from "algosdk";
import { x402Client } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { toClientAvmSigner } from "@x402/avm";
import { ExactAvmScheme } from "@x402/avm/exact/client";

const PAYER_MNEMONIC = process.env.PAYER_MNEMONIC;

if (!PAYER_MNEMONIC) {
  throw new Error("PAYER_MNEMONIC is not configured");
}

const payerAddress = process.env.PAYER_ADDRESS;

if (!payerAddress) {
  throw new Error("PAYER_ADDRESS is not configured");
}

// Convert the 25-word Algorand mnemonic into the 64-byte secret key.
const secretKey = mnemonicToSecretKey(PAYER_MNEMONIC);

// Convert Uint8Array to Base64 for x402.
const privateKeyBase64 = Buffer.from(secretKey.sk).toString("base64");

// Create the x402 Algorand signer.
const signer = toClientAvmSigner(privateKeyBase64);

// Create x402 client and register Algorand networks.
const client = new x402Client().register(
  "algorand:*",
  new ExactAvmScheme(signer),
);

// Wrap fetch so it automatically:
// 1. calls the API
// 2. receives 402
// 3. creates the payment
// 4. signs it
// 5. retries the request
const fetchWithPayment = wrapFetchWithPayment(fetch, client);

async function main() {
  const url = "http://127.0.0.1:4021/api/data";

  console.log("========================================");
  console.log("TrustLedger x402 Client Demo");
  console.log("========================================");
  console.log("Payer:", payerAddress);
  console.log("Endpoint:", url);
  console.log("Payment: $0.01 USDC");
  console.log("Network: Algorand Testnet");
  console.log("----------------------------------------");

  const response = await fetchWithPayment(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });

  console.log("HTTP Status:", response.status);

  const text = await response.text();

  console.log("Response:");
  console.log(text);

  if (!response.ok) {
    throw new Error(`Request failed with HTTP ${response.status}`);
  }

  console.log("----------------------------------------");
  console.log("x402 payment completed successfully.");
}

main().catch((error) => {
  console.error("x402 demo failed:");
  console.error(error);
  process.exit(1);
});