import "server-only";
import { db } from "@/lib/db";
import { computeHmacSha256 } from "@/lib/github/signature";

export type PortfolioWebhookEvent =
  | "project.published"
  | "project.updated"
  | "project.unpublished";

export interface OutgoingProjectPayload {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  description: string | null;
  aiSummary: string | null;
  homepageUrl: string | null;
  repoUrl: string;
  coverImageUrl: string | null;
  primaryLanguage: string | null;
  topics: string[];
  detectedStack: string[];
  stars: number;
  forks: number;
  isPublished: boolean;
  isFeatured: boolean;
}

export async function dispatchOutgoingWebhooks(
  userId: string,
  event: PortfolioWebhookEvent,
  project: OutgoingProjectPayload
): Promise<void> {
  const hooks = await db.outgoingWebhook.findMany({
    where: {
      userId,
      isActive: true,
      events: { has: event },
    },
  });

  if (hooks.length === 0) return;

  const body = JSON.stringify({
    event,
    timestamp: new Date().toISOString(),
    project,
  });

  await Promise.allSettled(
    hooks.map(async (hook) => {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "User-Agent": "PortfolioSync-Webhook/1.0",
        "X-PortfolioSync-Event": event,
      };

      if (hook.secret) {
        headers["X-PortfolioSync-Signature"] = computeHmacSha256(
          body,
          hook.secret
        );
      }

      try {
        const res = await fetch(hook.url, {
          method: "POST",
          headers,
          body,
          signal: AbortSignal.timeout(8000),
        });

        await db.outgoingWebhook.update({
          where: { id: hook.id },
          data: {
            lastTriggeredAt: new Date(),
            lastStatus: res.status,
            lastError: res.ok ? null : `HTTP ${res.status} ${res.statusText}`,
          },
        });
      } catch (err) {
        await db.outgoingWebhook.update({
          where: { id: hook.id },
          data: {
            lastTriggeredAt: new Date(),
            lastStatus: null,
            lastError: err instanceof Error ? err.message : "Delivery failed",
          },
        });
      }
    })
  );
}
