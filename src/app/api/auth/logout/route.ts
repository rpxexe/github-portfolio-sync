import { NextResponse } from "next/server";
import { clearUserSession } from "@/lib/auth";

export async function POST() {
  await clearUserSession();
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  await clearUserSession();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(request.url).origin;
  return NextResponse.redirect(`${appUrl}/`);
}
