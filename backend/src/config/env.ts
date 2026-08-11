import "dotenv/config";

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value || value.trim() === "") {
    throw new Error(
      `Missing required environment variable: ${name}`,
    );
  }

  return value.trim();
}

const portValue = Number(
  process.env.PORT ?? "4021",
);

if (!Number.isInteger(portValue) || portValue <= 0) {
  throw new Error(
    `Invalid PORT value: ${process.env.PORT}`,
  );
}

export const env = {
  avmAddress: requireEnv("AVM_ADDRESS"),
  facilitatorUrl: requireEnv("FACILITATOR_URL"),
  payerMnemonic: requireEnv("PAYER_MNEMONIC"),
  payerAddress: requireEnv("PAYER_ADDRESS"),
  port: portValue,
} as const;