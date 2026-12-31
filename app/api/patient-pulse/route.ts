import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { clip } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";
import { notifyRoutine } from "@/lib/webhook";

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const entries = await prisma.patientPulse.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return NextResponse.json({ entries });
}

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as { kind?: string; body?: string } | null;
  const kind = clip(body?.kind, 40) || "question";
  const text = clip(body?.body, 1000);
  if (!text) return NextResponse.json({ error: "Write what you heard." }, { status: 400 });
  const entry = await prisma.patientPulse.create({ data: { kind, body: text } });
  void notifyRoutine({
    id: entry.id,
    type: "patient_pulse",
    text: entry.body,
    link: null,
    media_urls: [],
    from: viewer.name,
    created_at: entry.createdAt.toISOString(),
  });
  return NextResponse.json({ entry });
}

export const POST = withWriteErrors("/api/patient-pulse", "POST", POSTHandler);
