import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { slugifyRepoName } from "@/lib/github/extractor";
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
  const { slug: rawParam } = await context.params;
  const decoded = decodeURIComponent(rawParam).trim();
  const normalizedSlug = slugifyRepoName(decoded);

  const project = await db.project.findFirst({
    where: {
      userId,
      isPrivate: false,
      isPublished: true,
      OR: [
        { slug: decoded },
        { slug: normalizedSlug },
        { name: { equals: decoded, mode: "insensitive" } },
      ],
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
      {
        error:
          "Project not found, or it is currently private or hidden in your dashboard.",
      },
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
