import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  authenticatePublicApiRequest,
  buildCorsHeaders,
} from "@/lib/public-api-auth";

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(request.headers.get("origin"), ["*"]),
  });
}

export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/v1/projects/[slug]">
) {
  const auth = await authenticatePublicApiRequest(request);
  if (!auth.ok) return auth.response;

  const { userId, corsHeaders } = auth.ctx;
  const { slug } = await context.params;

  const project = await db.project.findFirst({
    where: {
      userId,
      slug,
      isPrivate: false,
      isPublished: true,
    },
    select: {
      id: true,
      slug: true,
      name: true,
      fullName: true,
      description: true,
      aiSummary: true,
      readmeExcerpt: true,
      readmeRaw: true,
      homepageUrl: true,
      repoUrl: true,
      coverImageUrl: true,
      primaryLanguage: true,
      languages: true,
      topics: true,
      detectedStack: true,
      stars: true,
      forks: true,
      defaultBranch: true,
      licenseName: true,
      isFeatured: true,
      displayOrder: true,
      repoCreatedAt: true,
      repoPushedAt: true,
      lastSyncedAt: true,
    },
  });

  if (!project) {
    return NextResponse.json(
      { error: "Project not found" },
      { status: 404, headers: corsHeaders }
    );
  }

  return NextResponse.json(
    { project },
    {
      headers: {
        ...corsHeaders,
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
      },
    }
  );
}
