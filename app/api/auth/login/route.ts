import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { checkPassword, createSession, passwordConfigured, requestIsSecure, sessionCookieHeader } from "@/lib/auth";

const attempts = new Map<string, { count: number; resetAt: number }>();

async function POSTHandler(request: Request) {
  if (!passwordConfigured()) {
    return NextResponse.json({ error: "The staff password is not set yet. The dashboard stays closed." }, { status: 503 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const current = attempts.get(ip);
  if (current && current.resetAt >= now && current.count >= 8) {
    return NextResponse.json({ error: "Too many sign-in tries. Wait a few minutes and try again." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { password?: string; name?: string } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (!checkPassword(password)) {
    if (!current || current.resetAt < now) attempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    else current.count += 1;
    return NextResponse.json({ error: "That password did not match." }, { status: 401 });
  }
  attempts.delete(ip);
  const session = await createSession(typeof body?.name === "string" ? body.name : "");
  const response = NextResponse.json({ ok: true, name: session.name });
  response.headers.set("Set-Cookie", sessionCookieHeader(session.token, session.expires, requestIsSecure(request)));
  return response;
}

export const POST = withWriteErrors("/api/auth/login", "POST", POSTHandler);
