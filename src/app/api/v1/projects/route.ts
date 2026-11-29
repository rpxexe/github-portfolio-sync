import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  authenticatePublicApiRequest,
  buildCorsHeaders,
} from "@/lib/public-api-auth";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(request.headers.get("origin"), ["*"]),
  });
}

export async function GET(request: Request) {
  const auth = await authenticatePublicApiRequest(request);
  if (!auth.ok) return auth.response;

  const { userId, corsHeaders } = auth.ctx;
  const url = new URL(request.url);

  const featuredParam = url.searchParams.get("featured");
  const tagParam = url.searchParams.get("tag")?.trim().toLowerCase();
  const sortParam = url.searchParams.get("sort") ?? "order";
  const limitRaw = Number(url.searchParams.get("limit") ?? "20");
  const offsetRaw = Number(url.searchParams.get("offset") ?? "0");

  const limit = Number.isFinite(limitRaw)
    ? Math.min(Math.max(Math.trunc(limitRaw), 1), 100)
    : 20;
  const offset = Number.isFinite(offsetRaw)
    ? Math.max(Math.trunc(offsetRaw), 0)
    : 0;

  const orderBy =
    sortParam === "stars"
      ? [{ stars: "desc" as const }, { repoPushedAt: "desc" as const }]
      : sortParam === "updated"
        ? [{ repoPushedAt: "desc" as const }, { createdAt: "desc" as const }]
        : [
            { isFeatured: "desc" as const },
            { displayOrder: "asc" as const },
            { repoPushedAt: "desc" as const },
          ];

  const allMatching = await db.project.findMany({
    where: {
      userId,
      isPrivate: false,
      isPublished: true,
      ...(featuredParam === "true" ? { isFeatured: true } : {}),
    },
    orderBy,
    select: {
      id: true,
      slug: true,
      name: true,
      fullName: true,
      description: true,
      aiSummary: true,
      readmeExcerpt: true,
      homepageUrl: true,
      repoUrl: true,
      coverImageUrl: true,
      primaryLanguage: true,
      languages: true,
      topics: true,
      detectedStack: true,
      stars: true,
      forks: true,
      licenseName: true,
      isFeatured: true,
      displayOrder: true,
      repoCreatedAt: true,
      repoPushedAt: true,
      lastSyncedAt: true,
    },
  });

  const filtered = tagParam
    ? allMatching.filter((p) => {
        const hay = [
          p.primaryLanguage ?? "",
          ...p.topics,
          ...p.detectedStack,
        ].map((v) => v.toLowerCase());
        return hay.some((item) => item === tagParam || item.includes(tagParam));
      })
    : allMatching;

  const paged = filtered.slice(offset, offset + limit);

  return NextResponse.json(
    {
      projects: paged,
      meta: {
        total: filtered.length,
        limit,
        offset,
      },
    },
    {
      headers: {
        ...corsHeaders,
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
      },
    }
  );
}
