import { describe, expect, test } from "bun:test";
import { enrichProjectWithAI } from "../src/lib/github/ai-enricher";

describe("ai-enricher fallback", () => {
  test("produces deterministic summary and tags when AI is disabled", async () => {
    const result = await enrichProjectWithAI(
      {
        name: "portfolio-sync",
        description: "Sync public GitHub repos to a personal portfolio",
        readmeExcerpt: "Built with webhooks and a JSON API.",
        topics: ["github-app", "portfolio"],
        languages: ["TypeScript"],
        detectedStack: ["Next.js", "Prisma", "Neon"],
      },
      false
    );

    expect(result.usedAi).toBe(false);
    expect(result.aiSummary).toContain(
      "Sync public GitHub repos to a personal portfolio."
    );
    expect(result.suggestedTags).toContain("Next.js");
    expect(result.suggestedTags).toContain("github-app");
  });
});
