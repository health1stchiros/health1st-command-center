import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { requireDashboard } from "@/lib/viewer";

async function echo(request: Request) {
  try {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) {
      const text = await viewer.text();
      console.error("echo-auth rejected", { method: request.method, status: viewer.status, body: text.slice(0, 180) });
      return new NextResponse(text, { status: viewer.status, headers: { "content-type": "application/json" } });
    }
    const raw = request.method === "POST" ? await request.text() : "";
    console.log("echo-auth ok", { method: request.method, nameLength: viewer.name.length, bytes: raw.length });
    return NextResponse.json({
      ok: true,
      method: request.method,
      signedIn: true,
      nameLength: viewer.name.length,
      nameHasNonAscii: /[^\u0000-\u007f]/.test(viewer.name),
      bodyBytes: raw.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "echo-auth failed";
    console.error("echo-auth failed", { method: request.method, error: message });
    return NextResponse.json({ ok: false, error: message.slice(0, 240) }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return echo(request);
}

async function POSTHandler(request: Request) {
  return echo(request);
}

export const POST = withWriteErrors("/api/diagnostics/echo-auth", "POST", POSTHandler);
