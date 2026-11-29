import { NextResponse } from "next/server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { verifyOAuthState } from "@/lib/auth-crypto";
import { getGitHubApp } from "@/lib/github/app";
import { backfillInstallationRepos } from "@/lib/github/sync";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || url.origin;
  const installationIdRaw = url.searchParams.get("installation_id");
  const stateParam = url.searchParams.get("state");

  if (!installationIdRaw) {
    return NextResponse.redirect(`${appUrl}/dashboard?error=missing_installation`);
  }

  const installationId = Number(installationIdRaw);
  if (!Number.isInteger(installationId) || installationId <= 0) {
    return NextResponse.redirect(`${appUrl}/dashboard?error=invalid_installation`);
  }

  let userId: string | null = null;
  const currentUser = await getCurrentUser();
  if (currentUser) {
    userId = currentUser.id;
  } else if (stateParam) {
    const parsed = await verifyOAuthState(stateParam);
    if (parsed?.redirectTo) {
      userId = parsed.redirectTo;
    }
  }

  if (!userId) {
    return NextResponse.redirect(`${appUrl}/api/auth/github`);
  }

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
        userId,
        accountLogin: account?.login ?? "unknown",
        accountType: account?.type ?? "User",
        suspendedAt: installation.suspended_at
          ? new Date(installation.suspended_at)
          : null,
      },
      create: {
        installationId,
        userId,
        accountLogin: account?.login ?? "unknown",
        accountType: account?.type ?? "User",
        suspendedAt: installation.suspended_at
          ? new Date(installation.suspended_at)
          : null,
      },
    });

    after(async () => {
      await backfillInstallationRepos({
        userId: userId!,
        installationId,
      }).catch((err) => {
        console.error("Backfill sync failed:", err);
      });
    });

    return NextResponse.redirect(`${appUrl}/dashboard?installed=1`);
  } catch (err) {
    console.error("GitHub App installation verification failed:", err);
    return NextResponse.redirect(
      `${appUrl}/dashboard?error=installation_verification_failed`
    );
  }
}
