import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const settingsSchema = z.object({
  autoPublishPublicRepos: z.boolean().optional(),
  aiEnrichmentEnabled: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: z.infer<typeof settingsSchema>;
  try {
    body = settingsSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      ...(body.autoPublishPublicRepos !== undefined
        ? { autoPublishPublicRepos: body.autoPublishPublicRepos }
        : {}),
      ...(body.aiEnrichmentEnabled !== undefined
        ? { aiEnrichmentEnabled: body.aiEnrichmentEnabled }
        : {}),
    },
    select: {
      id: true,
      autoPublishPublicRepos: true,
      aiEnrichmentEnabled: true,
    },
  });

  return NextResponse.json({ settings: updated });
}
