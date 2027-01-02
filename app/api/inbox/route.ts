import { NextResponse } from "next/server";
import { applyDecision, type DecisionName } from "@/lib/decisions";
import { listCards, upsertReviewItem } from "@/lib/review";
import { requireDashboard } from "@/lib/viewer";
import { serverErrorResponse, withWriteErrors } from "@/lib/server-error";

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const status = new URL(request.url).searchParams.get("status");
  const items = await listCards();
  const filtered = status ? items.filter((item) => item.currentStatus === status) : items.filter((item) => !item.isSample);
  return NextResponse.json({ items: filtered });
}

async function POSTHandler(request: Request) {
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    return saveDecision(request);
  }
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON required" }, { status: 400 });
  const result = await upsertReviewItem(body);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ item: result.item }, { status: result.status });
}

async function PATCHHandler(request: Request) {
  return saveDecision(request);
}

async function saveDecision(request: Request) {
  try {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;
    const body = await readInboxBody(request);
    if (!body) return NextResponse.json({ error: "The save request could not be read." }, { status: 400 });
    if (!body.postKey || !body.decision) return NextResponse.json({ error: "postKey and decision are required" }, { status: 400 });
    const result = await applyDecision({
      postKey: body.postKey,
      decision: body.decision,
      editNote: body.editNote,
      actorName: viewer.name,
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    return serverErrorResponse(error, "/api/inbox", request.method);
  }
}

async function readInboxBody(request: Request): Promise<{ postKey?: string; decision?: DecisionName; editNote?: string } | null> {
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    if (!form) return null;
    return {
      postKey: String(form.get("postKey") || ""),
      decision: String(form.get("decision") || "") as DecisionName,
      editNote: String(form.get("editNote") || ""),
    };
  }
  const raw = await request.text();
  try {
    return raw ? (JSON.parse(raw) as { postKey?: string; decision?: DecisionName; editNote?: string }) : null;
  } catch {
    return null;
  }
}

export const POST = withWriteErrors("/api/inbox", "POST", POSTHandler);
export const PATCH = withWriteErrors("/api/inbox", "PATCH", PATCHHandler);
