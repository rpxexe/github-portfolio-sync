import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const createHookSchema = z.object({
  name: z.string().min(1).max(80).default("Portfolio Rebuild Hook"),
  url: z.string().url(),
  secret: z.string().max(120).optional(),
  events: z
    .array(
      z.enum(["project.published", "project.updated", "project.unpublished"])
    )
    .min(1)
    .optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const hooks = await db.outgoingWebhook.findMany({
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
  });

  return NextResponse.json({ hooks });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: z.infer<typeof createHookSchema>;
  try {
    body = createHookSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid webhook URL or payload" }, { status: 400 });
  }

  const created = await db.outgoingWebhook.create({
    data: {
      userId: user.id,
      name: body.name.trim(),
      url: body.url.trim(),
      secret: body.secret?.trim() || null,
      events: body.events ?? [
        "project.published",
        "project.updated",
        "project.unpublished",
      ],
    },
    select: {
      id: true,
      name: true,
      url: true,
      events: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ hook: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing hook id" }, { status: 400 });
  }

  await db.outgoingWebhook.deleteMany({
    where: { id, userId: user.id },
  });

  return NextResponse.json({ ok: true });
}
