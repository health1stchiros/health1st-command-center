import { NextResponse } from "next/server";
import { clearSessionCookieHeader, destroySession } from "@/lib/auth";

export async function POST(request: Request) {
  await destroySession();
  const response = NextResponse.redirect(new URL("/sign-in", request.url), 303);
  response.headers.append("Set-Cookie", clearSessionCookieHeader());
  return response;
}
