import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireIdentity } from "./cursor/identity";

export async function middleware(request: NextRequest) {
  try {
    if (request.nextUrl.pathname.startsWith("/media/") && !request.nextUrl.pathname.startsWith("/media-signed/")) {
      try {
        const identity = await requireIdentity(request);
        if (identity instanceof Response) return identity;
      } catch (error) {
        const message = error instanceof Error ? error.message : "identity check failed";
        console.error("media identity failed", message);
        return NextResponse.json({ error: "unauthorized", message }, { status: 401 });
      }
    }
    return NextResponse.next();
  } catch (error) {
    const message = error instanceof Error ? error.message : "middleware failed";
    console.error("middleware failed", { path: request.nextUrl.pathname, method: request.method, error: message });
    return NextResponse.json(
      {
        error: message.slice(0, 500),
        message: message.slice(0, 500),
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
