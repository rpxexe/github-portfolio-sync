import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  backfillInstallationRepos,
  syncRepositoryToPortfolio,
} from "@/lib/github/sync";
import { getInstallationClient } from "@/lib/github/app";

const syncBodySchema = z
  .object({
    projectId: z.string().optional(),
    forceAi: z.boolean().optional(),
  })
  .optional();

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: z.infer<typeof syncBodySchema>;
    try {
      const raw = await request.text();
      body = raw ? syncBodySchema.parse(JSON.parse(raw)) : undefined;
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    if (body?.projectId) {
      const project = await db.project.findFirst({
        where: { id: body.projectId, userId: user.id },
      });
      if (!project) {
        return NextResponse.json({ error: "Project not found" }, { status: 404 });
      }
      if (!project.installationId) {
        return NextResponse.json(
          { error: "Project has no linked GitHub App installation." },
          { status: 400 }
        );
      }

      const [owner, repoName] = project.fullName.split("/");
      const octokit = await getInstallationClient(project.installationId);
      const { data: repo } = await octokit.rest.repos.get({
        owner,
        repo: repoName,
      });

      const updated = await syncRepositoryToPortfolio({
        userId: user.id,
        installationId: project.installationId,
        repo,
        octokit,
        forceAi: Boolean(body.forceAi),
      });

      return NextResponse.json({ ok: true, projectId: updated?.id ?? null });
    }

    const installations = await db.gitHubInstallation.findMany({
      where: { userId: user.id, suspendedAt: null },
    });

    if (installations.length === 0) {
      return NextResponse.json(
        { error: "No active GitHub App installation connected." },
        { status: 400 }
      );
    }

    let totalSynced = 0;
    let totalSkippedPrivate = 0;

    for (const inst of installations) {
      const result = await backfillInstallationRepos({
        userId: user.id,
        installationId: inst.installationId,
      });
      totalSynced += result.synced;
      totalSkippedPrivate += result.skippedPrivate;
    }

    return NextResponse.json({
      ok: true,
      synced: totalSynced,
      skippedPrivate: totalSkippedPrivate,
    });
  } catch (err) {
    console.error("[api/github/sync] Failed:", err);
    const message =
      err instanceof Error ? err.message : "Unexpected error while syncing GitHub repos.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
