import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { signSessionToken, verifySessionToken } from "@/lib/auth-crypto";

export const SESSION_COOKIE_NAME = "ps_session";
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export interface AuthUser {
  id: string;
  githubId: number;
  githubUsername: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  autoPublishPublicRepos: boolean;
  aiEnrichmentEnabled: boolean;
}

export async function createUserSession(
  userId: string,
  secureCookie = process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false
): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const session = await db.session.create({
    data: { userId, expiresAt },
  });

  const jwt = await signSessionToken({ sid: session.id, uid: userId });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    secure: secureCookie,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearUserSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const parsed = await verifySessionToken(rawToken);
    if (parsed) {
      await db.session.deleteMany({ where: { id: parsed.sid } }).catch(() => {});
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const parsed = await verifySessionToken(rawToken);
  if (!parsed) return null;

  try {
    const session = await db.session.findUnique({
      where: { id: parsed.sid },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      return null;
    }

    const u = session.user;
    return {
      id: u.id,
      githubId: u.githubId,
      githubUsername: u.githubUsername,
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl,
      autoPublishPublicRepos: u.autoPublishPublicRepos,
      aiEnrichmentEnabled: u.aiEnrichmentEnabled,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }
  return user;
}
