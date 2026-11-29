import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { dispatchOutgoingWebhooks } from "@/lib/outgoing-webhook";

const patchProjectSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(1000).nullable().optional(),
  aiSummary: z.string().max(1500).nullable().optional(),
  homepageUrl: z.string().max(500).nullable().optional(),
  coverImageUrl: z.string().max(500).nullable().optional(),
  topics: z.array(z.string().min(1).max(50)).max(20).optional(),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  displayOrder: z.number().int().min(0).max(10000).optional(),
  lockedFields: z.array(z.string()).optional(),
});

const LOCKABLE_FIELDS = [
  "name",
  "description",
  "aiSummary",
  "homepageUrl",
  "coverImageUrl",
  "topics",
] as const;

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/projects/[id]">
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await db.project.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  let body: z.infer<typeof patchProjectSchema>;
  try {
    body = patchProjectSchema.parse(await request.json());
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid update payload", details: err },
      { status: 400 }
    );
  }

  if (body.isPublished === true && existing.isPrivate) {
    return NextResponse.json(
      {
        error:
          "Cannot publish a private GitHub repository. Make the repository public on GitHub first.",
      },
      { status: 400 }
    );
  }

  const nextLocks = new Set(body.lockedFields ?? existing.lockedFields);
  for (const field of LOCKABLE_FIELDS) {
    if (body[field] !== undefined && body.lockedFields === undefined) {
      nextLocks.add(field);
    }
  }

  const wasPublished = existing.isPublished && !existing.isPrivate;

  const updated = await db.project.update({
    where: { id: existing.id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.aiSummary !== undefined ? { aiSummary: body.aiSummary } : {}),
      ...(body.homepageUrl !== undefined ? { homepageUrl: body.homepageUrl } : {}),
      ...(body.coverImageUrl !== undefined
        ? { coverImageUrl: body.coverImageUrl }
        : {}),
      ...(body.topics !== undefined ? { topics: body.topics } : {}),
      ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
      ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
      ...(body.displayOrder !== undefined
        ? { displayOrder: body.displayOrder }
        : {}),
      lockedFields: Array.from(nextLocks),
    },
  });

  const nowPublished = updated.isPublished && !updated.isPrivate;
  if (wasPublished !== nowPublished || nowPublished) {
    const event = !wasPublished && nowPublished
      ? "project.published"
      : wasPublished && !nowPublished
        ? "project.unpublished"
        : "project.updated";

    await dispatchOutgoingWebhooks(user.id, event, {
      id: updated.id,
      slug: updated.slug,
      name: updated.name,
      fullName: updated.fullName,
      description: updated.description,
      aiSummary: updated.aiSummary,
      homepageUrl: updated.homepageUrl,
      repoUrl: updated.repoUrl,
      coverImageUrl: updated.coverImageUrl,
      primaryLanguage: updated.primaryLanguage,
      topics: updated.topics,
      detectedStack: updated.detectedStack,
      stars: updated.stars,
      forks: updated.forks,
      isPublished: updated.isPublished,
      isFeatured: updated.isFeatured,
    });
  }

  return NextResponse.json({
    project: {
      ...updated,
      githubRepoId: updated.githubRepoId.toString(),
    },
  });
}
