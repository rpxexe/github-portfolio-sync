import { describe, expect, test } from "bun:test";
import {
  API_KEY_PREFIX,
  extractApiKeyFromHeaders,
  generateApiKey,
  hashApiKey,
  isOriginAllowed,
} from "../src/lib/api-keys";
import {
  hasDuplicateActiveKeyName,
  normalizeApiKeyName,
} from "../src/lib/api-key-validation";
import {
  computeHmacSha256,
  verifyGitHubSignature,
} from "../src/lib/github/signature";

describe("api keys & webhook signatures", () => {
  test("generateApiKey produces pk_live_ token and deterministic SHA-256 hash", () => {
    const key = generateApiKey();
    expect(key.plaintext.startsWith(API_KEY_PREFIX)).toBe(true);
    expect(key.prefix).toBe(key.plaintext.slice(0, 15));
    expect(hashApiKey(key.plaintext)).toBe(key.keyHash);
  });

  test("extractApiKeyFromHeaders supports Bearer and x-api-key", () => {
    const h1 = new Headers({ Authorization: "Bearer pk_live_abc123" });
    expect(extractApiKeyFromHeaders(h1)).toBe("pk_live_abc123");

    const h2 = new Headers({ "x-api-key": "pk_live_xyz789" });
    expect(extractApiKeyFromHeaders(h2)).toBe("pk_live_xyz789");

    expect(extractApiKeyFromHeaders(new Headers())).toBeNull();
  });

  test("isOriginAllowed enforces allowlist or wildcard", () => {
    expect(isOriginAllowed("https://myportfolio.dev", ["*"])).toBe(true);
    expect(
      isOriginAllowed("https://myportfolio.dev", ["https://myportfolio.dev"])
    ).toBe(true);
    expect(
      isOriginAllowed("https://evil.com", ["https://myportfolio.dev"])
    ).toBe(false);
  });

  test("verifyGitHubSignature accepts valid HMAC-SHA256 and rejects tampered payloads", () => {
    const secret = "top-secret-webhook-key";
    const payload = JSON.stringify({ action: "publicized", repository: { id: 1 } });
    const sig = computeHmacSha256(payload, secret);

    expect(verifyGitHubSignature(payload, sig, secret)).toBe(true);
    expect(verifyGitHubSignature(payload + " ", sig, secret)).toBe(false);
    expect(verifyGitHubSignature(payload, "sha256=deadbeef", secret)).toBe(false);
    expect(verifyGitHubSignature(payload, null, secret)).toBe(false);
  });

  test("hasDuplicateActiveKeyName blocks case-insensitive active duplicates but allows revoked names", () => {
    expect(normalizeApiKeyName("  My   Portfolio   Site  ")).toBe(
      "My Portfolio Site"
    );

    const existing = [
      { name: "My Portfolio Site", revokedAt: null },
      { name: "Old Key", revokedAt: "2026-11-01T00:00:00.000Z" },
    ];

    expect(hasDuplicateActiveKeyName(existing, "my portfolio site")).toBe(true);
    expect(hasDuplicateActiveKeyName(existing, "  MY   Portfolio Site ")).toBe(
      true
    );
    expect(hasDuplicateActiveKeyName(existing, "Old Key")).toBe(false);
    expect(hasDuplicateActiveKeyName(existing, "Astro Blog")).toBe(false);
  });
});
