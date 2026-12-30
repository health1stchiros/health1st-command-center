import { NextResponse } from "next/server";
import { applyDecision, type DecisionName } from "@/lib/decisions";
import { listCards, upsertReviewItem } from "@/lib/review";
import { requireDashboard } from "@/lib/viewer";

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const status = new URL(request.url).searchParams.get("status");
  const items = await listCards();
  const filtered = status ? items.filter((item) => item.currentStatus === status) : items.filter((item) => !item.isSample);
  return NextResponse.json({ items: filtered });
}

export async function POST(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON required" }, { status: 400 });
  const result = await upsertReviewItem(body);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ item: result.item }, { status: result.status });
}

export async function PATCH(request: Request) {
  try {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;
    const raw = await request.text();
    let body: { postKey?: string; decision?: DecisionName; editNote?: string } | null = null;
    try {
      body = raw ? (JSON.parse(raw) as { postKey?: string; decision?: DecisionName; editNote?: string }) : null;
    } catch {
      return NextResponse.json({ error: "The save request was not valid JSON." }, { status: 400 });
    }
    if (!body?.postKey || !body.decision) return NextResponse.json({ error: "postKey and decision are required" }, { status: 400 });
    const result = await applyDecision({
      postKey: body.postKey,
      decision: body.decision,
      editNote: body.editNote,
      actorName: viewer.name,
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "decision save failed";
    console.error("inbox patch failed", message);
    return NextResponse.json({ error: message.slice(0, 240) }, { status: 500 });
  }
}
