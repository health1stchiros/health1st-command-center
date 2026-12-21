import { NextResponse } from "next/server";
import { checkPassword, createSession, passwordConfigured, requestIsSecure, sessionCookieHeader } from "@/lib/auth";

export async function POST(request: Request) {
  if (!passwordConfigured()) {
    return NextResponse.json({ error: "The staff password is not set yet. The dashboard stays closed." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { password?: string; name?: string } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (!checkPassword(password)) {
    return NextResponse.json({ error: "That password did not match." }, { status: 401 });
  }
  const session = await createSession(typeof body?.name === "string" ? body.name : "");
  const response = NextResponse.json({ ok: true, name: session.name });
  response.headers.set("Set-Cookie", sessionCookieHeader(session.token, session.expires, requestIsSecure(request)));
  return response;
}
