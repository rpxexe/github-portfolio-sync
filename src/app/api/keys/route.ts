import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { generateApiKey } from "@/lib/api-keys";
import { normalizeApiKeyName } from "@/lib/api-key-validation";

const createKeySchema = z.object({
  name: z.string().min(1).max(80).default("Portfolio API Key"),
  allowedOrigins: z.array(z.string().min(1)).max(20).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const keys = await db.apiKey.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      allowedOrigins: true,
      lastUsedAt: true,
      revokedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ keys });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: z.infer<typeof createKeySchema>;
  try {
    body = createKeySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const keyName = normalizeApiKeyName(body.name);
  if (!keyName) {
    return NextResponse.json(
      { error: "API key name cannot be empty." },
      { status: 400 }
    );
  }

  const existingDuplicate = await db.apiKey.findFirst({
    where: {
      userId: user.id,
      revokedAt: null,
      name: { equals: keyName, mode: "insensitive" },
    },
    select: { id: true },
  });

  if (existingDuplicate) {
    return NextResponse.json(
      {
        error: `An active API key named "${keyName}" already exists. Please choose a unique name.`,
      },
      { status: 409 }
    );
  }

  const generated = generateApiKey();
  const created = await db.apiKey.create({
    data: {
      userId: user.id,
      name: keyName,
      prefix: generated.prefix,
      keyHash: generated.keyHash,
      allowedOrigins:
        body.allowedOrigins && body.allowedOrigins.length > 0
          ? body.allowedOrigins
          : ["*"],
    },
    select: {
      id: true,
      name: true,
      prefix: true,
      allowedOrigins: true,
      createdAt: true,
    },
  });

  return NextResponse.json(
    {
      key: created,
      plaintext: generated.plaintext,
    },
    { status: 201 }
  );
}
