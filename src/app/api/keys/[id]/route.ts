import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(
  _request: NextRequest,
  context: RouteContext<"/api/keys/[id]">
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const key = await db.apiKey.findFirst({
    where: { id, userId: user.id },
  });

  if (!key) {
    return NextResponse.json({ error: "API key not found" }, { status: 404 });
  }

  await db.apiKey.update({
    where: { id: key.id },
    data: { revokedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
