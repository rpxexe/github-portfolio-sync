import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isGitHubAppConfigured } from "@/lib/github/app";
import { DashboardClient } from "@/components/DashboardClient";

async function DashboardLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;

  const [projects, installations, apiKeys, outgoingWebhooks] = await Promise.all([
    db.project.findMany({
      where: { userId: user.id },
      orderBy: [
        { isFeatured: "desc" },
        { displayOrder: "asc" },
        { repoPushedAt: "desc" },
      ],
    }),
    db.gitHubInstallation.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    db.apiKey.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        prefix: true,
        allowedOrigins: true,
        lastUsedAt: true,
        revokedAt: true,
        createdAt: true,
      },
    }),
    db.outgoingWebhook.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        url: true,
        events: true,
        isActive: true,
        lastTriggeredAt: true,
        lastStatus: true,
        lastError: true,
        createdAt: true,
      },
    }),
  ]);

  const installationIds = installations.map((i) => i.installationId);
  const deliveries =
    installationIds.length > 0
      ? await db.webhookDelivery.findMany({
          where: { installationId: { in: installationIds } },
          orderBy: { createdAt: "desc" },
          take: 25,
        })
      : [];

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  return (
    <DashboardClient
      initialUser={user}
      initialProjects={projects.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        fullName: p.fullName,
        description: p.description,
        aiSummary: p.aiSummary,
        readmeExcerpt: p.readmeExcerpt,
        homepageUrl: p.homepageUrl,
        repoUrl: p.repoUrl,
        coverImageUrl: p.coverImageUrl,
        primaryLanguage: p.primaryLanguage,
        topics: p.topics,
        detectedStack: p.detectedStack,
        stars: p.stars,
        forks: p.forks,
        isPrivate: p.isPrivate,
        isPublished: p.isPublished,
        isFeatured: p.isFeatured,
        displayOrder: p.displayOrder,
        lockedFields: p.lockedFields,
        lastSyncedAt: p.lastSyncedAt.toISOString(),
        repoPushedAt: p.repoPushedAt ? p.repoPushedAt.toISOString() : null,
      }))}
      initialInstallations={installations.map((i) => ({
        id: i.id,
        installationId: i.installationId,
        accountLogin: i.accountLogin,
        accountType: i.accountType,
        suspendedAt: i.suspendedAt ? i.suspendedAt.toISOString() : null,
      }))}
      initialApiKeys={apiKeys.map((k) => ({
        id: k.id,
        name: k.name,
        prefix: k.prefix,
        allowedOrigins: k.allowedOrigins,
        lastUsedAt: k.lastUsedAt ? k.lastUsedAt.toISOString() : null,
        revokedAt: k.revokedAt ? k.revokedAt.toISOString() : null,
        createdAt: k.createdAt.toISOString(),
      }))}
      initialDeliveries={deliveries.map((d) => ({
        id: d.id,
        deliveryId: d.deliveryId,
        event: d.event,
        action: d.action,
        repoFullName: d.repoFullName,
        status: d.status,
        error: d.error,
        createdAt: d.createdAt.toISOString(),
      }))}
      initialOutgoingWebhooks={outgoingWebhooks.map((h) => ({
        id: h.id,
        name: h.name,
        url: h.url,
        events: h.events,
        isActive: h.isActive,
        lastTriggeredAt: h.lastTriggeredAt
          ? h.lastTriggeredAt.toISOString()
          : null,
        lastStatus: h.lastStatus,
        lastError: h.lastError,
      }))}
      appUrl={appUrl}
      githubAppConfigured={isGitHubAppConfigured()}
      installedBanner={params.installed === "1"}
      errorBanner={typeof params.error === "string" ? params.error : null}
    />
  );
}

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-sm text-zinc-400">
          Loading your PortfolioSync workspace...
        </div>
      }
    >
      <DashboardLoader searchParams={props.searchParams} />
    </Suspense>
  );
}
