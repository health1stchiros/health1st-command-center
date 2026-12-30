import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireIdentity } from "./cursor/identity";

export async function middleware(request: NextRequest) {
  try {
    if (request.nextUrl.pathname.startsWith("/media/")) {
      const identity = await requireIdentity(request);
      if (identity instanceof Response) return identity;
    }
    return NextResponse.next();
  } catch (error) {
    const message = error instanceof Error ? error.message : "middleware failed";
    const stack = (error instanceof Error ? error.stack ?? "" : "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 5);
    console.error("middleware failed", { path: request.nextUrl.pathname, method: request.method, error: message });
    return NextResponse.json(
      {
        error: message.slice(0, 500),
        message: message.slice(0, 500),
        stack,
        route: request.nextUrl.pathname,
        method: request.method,
      },
      { status: 500 },
    );
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|brand/|sw.js|manifest.webmanifest|owner.webmanifest|robots.txt).*)"],
};
