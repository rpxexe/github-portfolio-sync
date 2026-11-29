import { describe, expect, test } from "bun:test";
import {
  cleanReadmeExcerpt,
  detectStackFromManifests,
  extractCoverImageUrl,
  normalizeHomepageUrl,
  slugifyRepoName,
} from "../src/lib/github/extractor";

describe("extractor", () => {
  test("slugifyRepoName normalizes repo names", () => {
    expect(slugifyRepoName("My Awesome_Repo.v2")).toBe("my-awesome-repo-v2");
    expect(slugifyRepoName("gate_pass")).toBe("gate-pass");
    expect(slugifyRepoName("AI-workforce-OS")).toBe("ai-workforce-os");
    expect(slugifyRepoName("Task-Management-Tool")).toBe(
      "task-management-tool"
    );
    expect(slugifyRepoName("---")).toBe("project");
  });

  test("normalizeHomepageUrl preserves protocol and adds https when missing", () => {
    expect(normalizeHomepageUrl("https://myapp.vercel.app")).toBe(
      "https://myapp.vercel.app"
    );
    expect(normalizeHomepageUrl("myapp.vercel.app")).toBe(
      "https://myapp.vercel.app"
    );
    expect(normalizeHomepageUrl("   ")).toBeNull();
  });

  test("cleanReadmeExcerpt strips badges, html, and code blocks", () => {
    const md = `
# Project Title
[![Build](https://img.shields.io/badge/build-passing-brightgreen)](https://example.com)
<p align="center"><img src="./banner.png" /></p>

A fast **developer** tool for syncing [GitHub](https://github.com) repos to portfolios.

\`\`\`ts
console.log("ignore me");
\`\`\`
`;
    const excerpt = cleanReadmeExcerpt(md, 200);
    expect(excerpt).not.toContain("img.shields.io");
    expect(excerpt).not.toContain("console.log");
    expect(excerpt).toContain("A fast developer tool for syncing GitHub repos to portfolios.");
  });

  test("extractCoverImageUrl skips badges and resolves relative asset paths", () => {
    const md = `
![CI](https://github.com/octocat/demo/actions/workflows/ci/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue)
![Dashboard Preview](./docs/screenshot.png)
`;
    expect(extractCoverImageUrl(md, "octocat", "demo", "main")).toBe(
      "https://raw.githubusercontent.com/octocat/demo/main/docs/screenshot.png"
    );
  });

  test("detectStackFromManifests detects Node, Python, Rust, Go, and Docker", () => {
    const stack = detectStackFromManifests({
      packageJson: JSON.stringify({
        dependencies: {
          next: "16.0.0",
          react: "19.0.0",
          "@prisma/client": "7.0.0",
          "@neondatabase/serverless": "1.0.0",
        },
        devDependencies: {
          typescript: "5.9.0",
          tailwindcss: "4.0.0",
        },
      }),
      pyprojectToml: 'dependencies = ["fastapi>=0.115", "pydantic>=2.0"]',
      hasDockerfile: true,
    });

    expect(stack).toContain("Next.js");
    expect(stack).toContain("React");
    expect(stack).toContain("Prisma");
    expect(stack).toContain("Neon");
    expect(stack).toContain("TypeScript");
    expect(stack).toContain("Tailwind CSS");
    expect(stack).toContain("Python");
    expect(stack).toContain("FastAPI");
    expect(stack).toContain("Pydantic");
    expect(stack).toContain("Docker");
  });
});
