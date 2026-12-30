import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  try {
    return NextResponse.next();
  } catch (error) {
    const message = error instanceof Error ? error.message : "middleware failed";
    console.error("middleware failed", { path: request.nextUrl.pathname, method: request.method, error: message });
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: message.slice(0, 240) }, { status: 500 });
    }
    return NextResponse.next();
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|brand/|media/|sw.js|manifest.webmanifest|owner.webmanifest|robots.txt).*)"],
};
