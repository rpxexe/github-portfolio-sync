import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { signOAuthState } from "@/lib/auth-crypto";
import { randomBytes } from "node:crypto";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(request.url).origin;

  if (!user) {
    return NextResponse.redirect(`${appUrl}/api/auth/github`);
  }

  const appSlug = process.env.GITHUB_APP_SLUG?.trim();
  if (!appSlug) {
    return NextResponse.json(
      { error: "GITHUB_APP_SLUG is not configured." },
      { status: 500 }
    );
  }

  const state = await signOAuthState({
    nonce: randomBytes(12).toString("hex"),
    redirectTo: user.id,
  });

  return NextResponse.redirect(
    `https://github.com/apps/${encodeURIComponent(appSlug)}/installations/new?state=${encodeURIComponent(state)}`
  );
}
