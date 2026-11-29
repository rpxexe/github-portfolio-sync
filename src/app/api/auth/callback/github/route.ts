import { after, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { verifyOAuthState } from "@/lib/auth-crypto";
import { createUserSession } from "@/lib/auth";
import { getRequestOrigin, isHttpsRequest } from "@/lib/request-origin";
import { getGitHubApp, isGitHubAppConfigured } from "@/lib/github/app";
import { backfillInstallationRepos } from "@/lib/github/sync";

interface GitHubUserResponse {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
}

interface GitHubEmailResponse {
  email: string;
  primary: boolean;
  verified: boolean;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const stateParam = url.searchParams.get("state");
  const installationIdParam = url.searchParams.get("installation_id");
  const appUrl = getRequestOrigin(request);

  if (!code) {
    return NextResponse.redirect(`${appUrl}/?error=missing_oauth_code`);
  }

  const cookieStore = await cookies();
  const expectedNonce = cookieStore.get("ps_oauth_state")?.value;

  // Verify CSRF state when coming from /api/auth/github.
  // If GitHub redirected directly from App installation ("Request user authorization during installation"),
  // installation_id is present and state may be omitted or signed by /api/github/install.
  let redirectTo = "/dashboard";
  if (stateParam) {
    const parsedState = await verifyOAuthState(stateParam);
    const matchesCookie = Boolean(
      parsedState && expectedNonce && parsedState.nonce === expectedNonce
    );
    const validInstallFlow = Boolean(parsedState && installationIdParam);

    if (!matchesCookie && !validInstallFlow) {
      console.warn("[auth/callback] OAuth state mismatch", {
        hasParsedState: Boolean(parsedState),
        hasExpectedNonce: Boolean(expectedNonce),
        hasInstallationId: Boolean(installationIdParam),
        origin: appUrl,
      });
      const failRes = NextResponse.redirect(`${appUrl}/?error=invalid_oauth_state`);
      failRes.cookies.delete("ps_oauth_state");
      return failRes;
    }
    if (parsedState?.redirectTo && parsedState.redirectTo.startsWith("/")) {
      redirectTo = parsedState.redirectTo;
    }
  } else if (!installationIdParam) {
    const failRes = NextResponse.redirect(`${appUrl}/?error=invalid_oauth_state`);
    failRes.cookies.delete("ps_oauth_state");
    return failRes;
  }

  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/?error=oauth_not_configured`);
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: `${appUrl}/api/auth/callback/github`,
    }),
  });

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenRes.ok || !tokenData.access_token) {
    return NextResponse.redirect(`${appUrl}/?error=oauth_exchange_failed`);
  }

  const ghHeaders = {
    Authorization: `Bearer ${tokenData.access_token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "PortfolioSync-SaaS",
  };

  const userRes = await fetch("https://api.github.com/user", {
    headers: ghHeaders,
  });
  if (!userRes.ok) {
    return NextResponse.redirect(`${appUrl}/?error=github_user_fetch_failed`);
  }

  const ghUser = (await userRes.json()) as GitHubUserResponse;
  let email = ghUser.email;

  if (!email) {
    const emailRes = await fetch("https://api.github.com/user/emails", {
      headers: ghHeaders,
    });
    if (emailRes.ok) {
      const emails = (await emailRes.json()) as GitHubEmailResponse[];
      const primary = emails.find((e) => e.primary && e.verified) ?? emails[0];
      email = primary?.email ?? null;
    }
  }

  const user = await db.user.upsert({
    where: { githubId: ghUser.id },
    update: {
      githubUsername: ghUser.login,
      name: ghUser.name ?? ghUser.login,
      email,
      avatarUrl: ghUser.avatar_url,
    },
    create: {
      githubId: ghUser.id,
      githubUsername: ghUser.login,
      name: ghUser.name ?? ghUser.login,
      email,
      avatarUrl: ghUser.avatar_url,
    },
  });

  await createUserSession(user.id, isHttpsRequest(request));

  // If GitHub also sent installation_id (OAuth during installation), link it immediately
  if (installationIdParam && isGitHubAppConfigured()) {
    const installationId = Number(installationIdParam);
    if (Number.isInteger(installationId) && installationId > 0) {
      try {
        const app = getGitHubApp();
        const { data: installation } = await app.octokit.rest.apps.getInstallation({
          installation_id: installationId,
        });
        const account = installation.account as
          | { login?: string; type?: string }
          | null
          | undefined;

        await db.gitHubInstallation.upsert({
          where: { installationId },
          update: {
            userId: user.id,
            accountLogin: account?.login ?? ghUser.login,
            accountType: account?.type ?? "User",
            suspendedAt: installation.suspended_at
              ? new Date(installation.suspended_at)
              : null,
          },
          create: {
            installationId,
            userId: user.id,
            accountLogin: account?.login ?? ghUser.login,
            accountType: account?.type ?? "User",
            suspendedAt: installation.suspended_at
              ? new Date(installation.suspended_at)
              : null,
          },
        });

        after(async () => {
          await backfillInstallationRepos({
            userId: user.id,
            installationId,
          }).catch((err) => console.error("Backfill sync failed:", err));
        });
      } catch (err) {
        console.error("Failed linking installation during OAuth callback:", err);
      }
    }
  }

  const successRes = NextResponse.redirect(`${appUrl}${redirectTo}`);
  successRes.cookies.delete("ps_oauth_state");
  return successRes;
}
