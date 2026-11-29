import "server-only";
import { SignJWT, jwtVerify } from "jose";

const FALLBACK_DEV_SECRET = "dev-only-insecure-secret-change-in-production-32ch";

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim() || FALLBACK_DEV_SECRET;
  return new TextEncoder().encode(secret);
}

export interface SessionTokenPayload {
  sid: string;
  uid: string;
}

export async function signSessionToken(
  payload: SessionTokenPayload,
  expiresIn = "14d"
): Promise<string> {
  return new SignJWT({ sid: payload.sid, uid: payload.uid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    if (typeof payload.sid === "string" && typeof payload.uid === "string") {
      return { sid: payload.sid, uid: payload.uid };
    }
    return null;
  } catch {
    return null;
  }
}

export async function signOAuthState(payload: {
  nonce: string;
  redirectTo?: string;
}): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getSecretKey());
}

export async function verifyOAuthState(
  token: string
): Promise<{ nonce: string; redirectTo?: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    if (typeof payload.nonce === "string") {
      return {
        nonce: payload.nonce,
        redirectTo:
          typeof payload.redirectTo === "string" ? payload.redirectTo : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}
