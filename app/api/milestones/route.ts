import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { clip } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const key = clip(body?.key, 80);
  if (!key) return NextResponse.json({ error: "Missing milestone" }, { status: 400 });
  const existing = await prisma.milestone.findUnique({ where: { key } });
  if (!existing) return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
  if (body?.action === "celebrate") {
    await prisma.milestone.update({
      where: { key },
      data: { celebrated: true, celebratedAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  }
  const title = clip(body?.title, 200) || existing.title;
  const target = Number(body?.targetCount);
  await prisma.milestone.update({
    where: { key },
    data: {
      title,
      targetCount: Number.isFinite(target) && target >= 0 ? Math.round(target) : existing.targetCount,
      isSample: false,
    },
  });
  return NextResponse.json({ ok: true });
}

export const POST = withWriteErrors("/api/milestones", "POST", POSTHandler);
