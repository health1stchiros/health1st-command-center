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
    console.error("middleware failed", { path: request.nextUrl.pathname, method: request.method, error: message });
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: message.slice(0, 240) }, { status: 500 });
    }
    return NextResponse.next();
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|brand/|sw.js|manifest.webmanifest|owner.webmanifest|robots.txt).*)"],
};
