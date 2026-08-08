import "dotenv/config";

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const env = {
  avmAddress: requireEnv("AVM_ADDRESS"),
  facilitatorUrl: requireEnv("FACILITATOR_URL"),
  port: Number(process.env.PORT ?? 4021),
} as const;