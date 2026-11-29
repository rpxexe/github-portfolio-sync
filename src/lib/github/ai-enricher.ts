import { z } from "zod";

const aiResponseSchema = z.object({
  summary: z.string().min(10).max(500),
  tags: z.array(z.string().min(1).max(32)).max(10),
});

export interface EnrichmentInput {
  name: string;
  description: string | null;
  readmeExcerpt: string;
  topics: string[];
  languages: string[];
  detectedStack: string[];
}

export interface EnrichmentResult {
  aiSummary: string;
  suggestedTags: string[];
  usedAi: boolean;
}

function buildDeterministicSummary(input: EnrichmentInput): EnrichmentResult {
  const parts: string[] = [];
  if (input.description?.trim()) {
    parts.push(input.description.trim().replace(/\.$/, "") + ".");
  }
  if (input.readmeExcerpt?.trim()) {
    const excerpt = input.readmeExcerpt.trim();
    if (
      !input.description ||
      !excerpt
        .toLowerCase()
        .startsWith(input.description.trim().toLowerCase().slice(0, 24))
    ) {
      parts.push(excerpt.slice(0, 260));
    }
  }
  if (parts.length === 0) {
    const stackText =
      input.detectedStack.length > 0
        ? input.detectedStack.slice(0, 4).join(", ")
        : input.languages.slice(0, 3).join(", ");
    parts.push(
      stackText
        ? `${input.name} is an open-source project built with ${stackText}.`
        : `${input.name} is an open-source GitHub repository.`
    );
  }

  const tagSet = new Set<string>([
    ...input.detectedStack,
    ...input.topics.slice(0, 6),
    ...input.languages.slice(0, 3),
  ]);

  return {
    aiSummary: parts.join(" ").slice(0, 480),
    suggestedTags: Array.from(tagSet).slice(0, 10),
    usedAi: false,
  };
}

function extractJsonObject(text: string): unknown {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON object found in AI response");
    return JSON.parse(match[0]);
  }
}

async function callOpenAICompatible(params: {
  endpoint: string;
  apiKey: string;
  model: string;
  prompt: string;
  useJsonMode: boolean;
  extraHeaders?: Record<string, string>;
}): Promise<string | null> {
  const res = await fetch(params.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
      ...params.extraHeaders,
    },
    body: JSON.stringify({
      model: params.model,
      temperature: 0.3,
      ...(params.useJsonMode ? { response_format: { type: "json_object" } } : {}),
      messages: [{ role: "user", content: params.prompt }],
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content ?? null;
}

export async function enrichProjectWithAI(
  input: EnrichmentInput,
  enableAi = true
): Promise<EnrichmentResult> {
  const provider = (process.env.AI_PROVIDER ?? "gemini").trim().toLowerCase();
  const apiKey = process.env.AI_API_KEY?.trim();

  if (!enableAi || !apiKey || provider === "none") {
    return buildDeterministicSummary(input);
  }

  const prompt = [
    "You are summarizing a software project for a developer portfolio showcase.",
    'Return ONLY valid JSON with shape: {"summary": string, "tags": string[]}.',
    "- summary: 2 concise, compelling sentences (max 320 chars) describing what the project does and its technical value. Do not mention README or GitHub.",
    '- tags: up to 8 clean technology/domain tags (e.g. "Next.js", "PostgreSQL", "TypeScript").',
    `Project Name: ${input.name}`,
    `GitHub Description: ${input.description ?? "None"}`,
    `Languages: ${input.languages.join(", ") || "Unknown"}`,
    `Detected Stack: ${input.detectedStack.join(", ") || "None"}`,
    `Topics: ${input.topics.join(", ") || "None"}`,
    `README Excerpt: ${input.readmeExcerpt || "None"}`,
  ].join("\n");

  try {
    let rawText = "";

    if (provider === "openrouter") {
      const model =
        process.env.AI_MODEL?.trim() || "meta-llama/llama-3.3-70b-instruct:free";
      rawText =
        (await callOpenAICompatible({
          endpoint: "https://openrouter.ai/api/v1/chat/completions",
          apiKey,
          model,
          prompt,
          useJsonMode: false,
          extraHeaders: {
            "HTTP-Referer":
              process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000",
            "X-Title": "PortfolioSync",
          },
        })) ?? "";
    } else if (provider === "openai") {
      const model = process.env.AI_MODEL?.trim() || "gpt-4o-mini";
      rawText =
        (await callOpenAICompatible({
          endpoint: "https://api.openai.com/v1/chat/completions",
          apiKey,
          model,
          prompt,
          useJsonMode: true,
        })) ?? "";
    } else {
      const model = process.env.AI_MODEL?.trim() || "gemini-2.5-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        return buildDeterministicSummary(input);
      }
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    }

    if (!rawText) {
      return buildDeterministicSummary(input);
    }

    const parsed = aiResponseSchema.safeParse(extractJsonObject(rawText));
    if (!parsed.success) {
      return buildDeterministicSummary(input);
    }

    return {
      aiSummary: parsed.data.summary.trim(),
      suggestedTags: parsed.data.tags,
      usedAi: true,
    };
  } catch {
    return buildDeterministicSummary(input);
  }
}
