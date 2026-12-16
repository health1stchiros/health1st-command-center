import { NextResponse } from "next/server";
import { checkPassword, createSession, passwordConfigured, sessionCookieHeader } from "@/lib/auth";

const attempts = new Map<string, { count: number; reset: number }>();

export async function POST(request: Request) {
  if (!passwordConfigured()) {
    return NextResponse.json({ error: "Staff access is not turned on yet." }, { status: 503 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const current = attempts.get(ip);
  if (current && current.reset > now && current.count >= 8) {
    return NextResponse.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { password?: string; name?: string } | null;
  const password = body?.password ?? "";
  if (!checkPassword(password)) {
    const next = !current || current.reset <= now ? { count: 1, reset: now + 10 * 60 * 1000 } : { count: current.count + 1, reset: current.reset };
    attempts.set(ip, next);
    return NextResponse.json({ error: "That password doesn't match." }, { status: 401 });
  }
  attempts.delete(ip);
  const session = await createSession(body?.name || "Clinic team");
  const response = NextResponse.json({ ok: true, name: session.name });
  response.headers.append("Set-Cookie", sessionCookieHeader(session.token, session.expires));
  return response;
}
