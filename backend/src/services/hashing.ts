import { createHash } from "node:crypto";

export function hashResponse(response: unknown): string {
  const normalizedResponse = JSON.stringify(response);

  return createHash("sha256")
    .update(normalizedResponse, "utf8")
    .digest("hex");
}