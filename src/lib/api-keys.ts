import { createHash, randomBytes } from "node:crypto";

export const API_KEY_PREFIX = "pk_live_";

export interface GeneratedApiKey {
  plaintext: string;
  prefix: string;
  keyHash: string;
}

export function generateApiKey(): GeneratedApiKey {
  const token = randomBytes(24).toString("hex");
  const plaintext = `${API_KEY_PREFIX}${token}`;
  const prefix = plaintext.slice(0, 15);
  const keyHash = hashApiKey(plaintext);
  return { plaintext, prefix, keyHash };
}

export function hashApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey.trim()).digest("hex");
}

export function extractApiKeyFromHeaders(headers: Headers): string | null {
  const auth = headers.get("authorization");
  if (auth) {
    const match = auth.match(/^Bearer\s+(.+)$/i);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  const direct = headers.get("x-api-key");
  return direct ? direct.trim() : null;
}

export function isOriginAllowed(
  origin: string | null,
  allowedOrigins: string[]
): boolean {
  if (!origin) return true;
  if (allowedOrigins.length === 0 || allowedOrigins.includes("*")) {
    return true;
  }
  return allowedOrigins.some(
    (allowed) => allowed.toLowerCase() === origin.toLowerCase()
  );
}
