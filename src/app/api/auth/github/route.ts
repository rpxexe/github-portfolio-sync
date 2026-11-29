import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { signOAuthState } from "@/lib/auth-crypto";
import { getRequestOrigin, isHttpsRequest } from "@/lib/request-origin";

export async function GET(request: Request) {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const appUrl = getRequestOrigin(request);

  if (!clientId) {
    return NextResponse.json(
      { error: "GITHUB_CLIENT_ID is not configured." },
      { status: 500 }
    );
  }

  const nonce = randomBytes(16).toString("hex");
  const state = await signOAuthState({ nonce, redirectTo: "/dashboard" });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${appUrl}/api/auth/callback/github`,
    scope: "read:user user:email",
    state,
  });

  const response = NextResponse.redirect(
    `https://github.com/login/oauth/authorize?${params.toString()}`
  );

  response.cookies.set("ps_oauth_state", nonce, {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return response;
}
