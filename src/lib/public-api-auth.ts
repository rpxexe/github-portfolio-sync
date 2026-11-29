import "server-only";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  extractApiKeyFromHeaders,
  hashApiKey,
  isOriginAllowed,
} from "@/lib/api-keys";

export function buildCorsHeaders(origin: string | null, allowedOrigins: string[]) {
  const allowOrigin =
    allowedOrigins.includes("*") || allowedOrigins.length === 0
      ? "*"
      : origin && isOriginAllowed(origin, allowedOrigins)
        ? origin
        : "null";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, X-API-Key",
    Vary: "Origin",
  };
}

export interface AuthenticatedApiContext {
  userId: string;
  apiKeyId: string;
  corsHeaders: Record<string, string>;
}

export async function authenticatePublicApiRequest(
  request: Request
): Promise<
  | { ok: true; ctx: AuthenticatedApiContext }
  | { ok: false; response: NextResponse }
> {
  const rawKey = extractApiKeyFromHeaders(request.headers);
  const origin = request.headers.get("origin");

  if (!rawKey) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Missing API key. Pass Authorization: Bearer pk_live_... or x-api-key header.",
        },
        { status: 401, headers: buildCorsHeaders(origin, ["*"]) }
      ),
    };
  }

  const keyHash = hashApiKey(rawKey);
  const apiKey = await db.apiKey.findUnique({
    where: { keyHash },
    select: {
      id: true,
      userId: true,
      allowedOrigins: true,
      revokedAt: true,
    },
  });

  if (!apiKey || apiKey.revokedAt) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or revoked API key." },
        { status: 401, headers: buildCorsHeaders(origin, ["*"]) }
      ),
    };
  }

  const corsHeaders = buildCorsHeaders(origin, apiKey.allowedOrigins);
  if (!isOriginAllowed(origin, apiKey.allowedOrigins)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Origin not allowed for this API key." },
        { status: 403, headers: corsHeaders }
      ),
    };
  }

  // Update lastUsedAt non-blockingly
  db.apiKey
    .update({
      where: { id: apiKey.id },
      data: { lastUsedAt: new Date() },
    })
    .catch(() => {});

  return {
    ok: true,
    ctx: {
      userId: apiKey.userId,
      apiKeyId: apiKey.id,
      corsHeaders,
    },
  };
}
