import { after, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyGitHubSignature } from "@/lib/github/signature";
import { processGitHubWebhookEvent } from "@/lib/github/webhook-processor";

export async function POST(request: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET?.trim() ?? "";
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyGitHubSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = request.headers.get("x-github-event") ?? "unknown";
  const deliveryId =
    request.headers.get("x-github-delivery") ?? crypto.randomUUID();

  let payload: {
    action?: string;
    installation?: { id?: number };
    repository?: { full_name?: string };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Deduplicate by GitHub delivery UUID
  const existing = await db.webhookDelivery.findUnique({
    where: { deliveryId },
    select: { id: true },
  });

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
  }

  await db.webhookDelivery.create({
    data: {
      deliveryId,
      installationId: payload.installation?.id ?? null,
      event,
      action: payload.action ?? null,
      repoFullName: payload.repository?.full_name ?? null,
      status: "pending",
    },
  });

  after(async () => {
    try {
      const result = await processGitHubWebhookEvent({
        deliveryId,
        event,
        rawPayload: payload,
      });

      await db.webhookDelivery.update({
        where: { deliveryId },
        data: {
          status: result.status,
          error: result.reason ?? null,
          processedAt: new Date(),
        },
      });
    } catch (err) {
      await db.webhookDelivery.update({
        where: { deliveryId },
        data: {
          status: "failed",
          error: err instanceof Error ? err.message : "Unknown processing error",
          processedAt: new Date(),
        },
      });
    }
  });

  return NextResponse.json({ ok: true, deliveryId }, { status: 202 });
}
