import { NextResponse } from "next/server";
import { clearSessionCookieHeader, destroySession, requestIsSecure } from "@/lib/auth";

export async function POST(request: Request) {
  await destroySession();
  const response = NextResponse.redirect(new URL("/sign-in", request.url), 303);
  response.headers.set("Set-Cookie", clearSessionCookieHeader(requestIsSecure(request)));
  return response;
}
