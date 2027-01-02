import { NextResponse } from "next/server";
import { moveBackToInbox } from "@/lib/unapprove";
import { requireDashboard } from "@/lib/viewer";
import { serverErrorResponse, withWriteErrors } from "@/lib/server-error";

async function POSTHandler(request: Request, context: { params: Promise<{ postKey: string }> }) {
  try {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;
    const params = await context.params;
    let key = params.postKey || "";
    try {
      key = decodeURIComponent(key);
    } catch {
      return NextResponse.json({ error: "That post id could not be read." }, { status: 400 });
    }
    const result = await moveBackToInbox(key, viewer.name);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    return serverErrorResponse(error, "/api/review/items/[postKey]/unapprove", "POST");
  }
}

export const POST = withWriteErrors("/api/review/items/[postKey]/unapprove", "POST", POSTHandler);
