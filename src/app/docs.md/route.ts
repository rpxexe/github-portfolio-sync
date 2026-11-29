import { buildDocsMarkdown } from "@/lib/docs-markdown";
import { getRequestOrigin } from "@/lib/request-origin";

export async function GET(request: Request) {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || getRequestOrigin(request);
  const markdown = buildDocsMarkdown(appUrl);

  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
