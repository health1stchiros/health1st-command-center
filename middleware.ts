import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PREFIXES = ["/sign-in", "/api/auth/login", "/api/auth/logout", "/api/hooks/", "/api/review/", "/api/owner/"];

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (PUBLIC_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix))) {
    return NextResponse.next();
  }
  if (path.startsWith("/api/") && !request.cookies.get("h1_session")?.value) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|brand/|sw.js|manifest.webmanifest|owner.webmanifest|robots.txt).*)"],
};
