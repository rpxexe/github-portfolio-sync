import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [projects, installations, outgoingWebhooks] = await Promise.all([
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

  const serializedProjects = projects.map((p) => ({
    ...p,
    githubRepoId: p.githubRepoId.toString(),
  }));

  return NextResponse.json({
    user,
    projects: serializedProjects,
    installations,
    deliveries,
    outgoingWebhooks,
  });
}
