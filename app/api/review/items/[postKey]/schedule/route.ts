import { NextResponse } from "next/server";
import { scheduleApprovedPost } from "@/lib/schedule-post";
import { requireDashboard } from "@/lib/viewer";
import { serverErrorResponse, withWriteErrors } from "@/lib/server-error";

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

async function readScheduleBody(request: Request): Promise<{ day?: string; time?: string; auto?: boolean } | null> {
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    if (!form) return null;
    return {
      auto: String(form.get("auto") || "") === "1",
      day: String(form.get("day") || ""),
      time: String(form.get("time") || ""),
    };
  }
  const raw = await request.text();
  try {
    return raw ? (JSON.parse(raw) as { day?: string; time?: string; auto?: boolean }) : {};
  } catch {
    return null;
  }
}

async function POSTHandler(request: Request, context: { params: Promise<{ postKey: string }> }) {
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
    const body = await readScheduleBody(request);
    if (!body) return jsonError("The schedule request could not be read.", 400);
    const when = body.auto || !body.day || !body.time ? null : { day: body.day, time: body.time };
    const result = await scheduleApprovedPost(key, when);
    if ("error" in result) return jsonError(result.error, result.status);
    return NextResponse.json(result);
  } catch (error) {
    return serverErrorResponse(error, "/api/review/items/[postKey]/schedule", "POST");
  }
}

export const POST = withWriteErrors("/api/review/items/[postKey]/schedule", "POST", POSTHandler);
