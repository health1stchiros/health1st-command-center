import { NextResponse } from "next/server";
import { clip } from "@/lib/guard";
import { requireDashboard } from "@/lib/viewer";
import { notifyRoutinePayload } from "@/lib/webhook";
import { withWriteErrors } from "@/lib/server-error";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as { topic?: string; month?: string; notes?: string } | null;
  const topic = clip(body?.topic, 200);
  const month = clip(body?.month, 40);
  const notes = clip(body?.notes, 2000) || "";
  if (!topic || !month) return NextResponse.json({ error: "Add a topic and a month." }, { status: 400 });
  void notifyRoutinePayload({
    event: "newsletter_requested",
    topic,
    month,
    notes,
    from: viewer.name,
  });
  return NextResponse.json({ ok: true });
}

export const POST = withWriteErrors("/api/newsletter/request", "POST", POSTHandler);
