import { NextResponse } from "next/server";
import { scheduleApprovedPost } from "@/lib/schedule-post";
import { requireDashboard } from "@/lib/viewer";

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: Request, context: { params: Promise<{ postKey: string }> }) {
  try {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;
    const params = await context.params;
    let key = params.postKey || "";
    try {
      key = decodeURIComponent(key);
    } catch {
      return jsonError("That post id could not be read.", 400);
    }
    const raw = await request.text();
    let body: { day?: string; time?: string; auto?: boolean } | null = null;
    try {
      body = raw ? (JSON.parse(raw) as { day?: string; time?: string; auto?: boolean }) : {};
    } catch {
      return jsonError("The schedule request was not valid JSON.", 400);
    }
    const when = body?.auto || !body?.day || !body?.time ? null : { day: body.day, time: body.time };
    const result = await scheduleApprovedPost(key, when);
    if ("error" in result) return jsonError(result.error, result.status);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "schedule failed";
    console.error("schedule failed", message);
    return jsonError(message.slice(0, 240), 500);
  }
}
