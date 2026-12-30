import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { clip } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON required" }, { status: 400 });

  if (body.action === "idea") {
    const text = clip(body.text, 300);
    if (!text) return NextResponse.json({ error: "Write the idea." }, { status: 400 });
    const idea = await prisma.idea.create({ data: { text, isSample: false } });
    return NextResponse.json({ ok: true, id: idea.id });
  }
  if (body.action === "idea-used") {
    const id = clip(body.id, 40);
    if (!id) return NextResponse.json({ error: "Missing idea" }, { status: 400 });
    await prisma.idea.update({ where: { id }, data: { used: true } });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "assign" || body.action === "ready") {
    const postKey = clip(body.postKey, 120);
    if (!postKey) return NextResponse.json({ error: "Missing item" }, { status: 400 });
    const existing = await prisma.reviewItem.findUnique({ where: { postKey } });
    if (!existing) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    if (body.action === "assign") {
      await prisma.reviewItem.update({
        where: { postKey },
        data: {
          assignee: clip(body.assignee, 120),
          plannedDate: clip(body.plannedDate, 20) ?? existing.plannedDate,
          plannedTimeCt: clip(body.plannedTimeCt, 8) ?? existing.plannedTimeCt,
        },
      });
      return NextResponse.json({ ok: true });
    }
    const ready = Boolean(existing.caption || existing.hook || existing.itemType !== "post");
    await prisma.reviewItem.update({
      where: { postKey },
      data: ready
        ? { currentStatus: "needs_review", incomplete: false, missingReason: null }
        : { currentStatus: "needs_review", incomplete: true, missingReason: "caption not written yet" },
    });
    return NextResponse.json({ ok: true, ready });
  }

  const title = clip(body.title, 300);
  if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });
  const platforms = Array.isArray(body.platforms) ? body.platforms.map((item) => String(item)).slice(0, 6) : ["instagram", "facebook"];
  const postKey = `plan-${Date.now().toString(36)}`;
  await prisma.reviewItem.create({
    data: {
      postKey,
      title,
      itemType: "post",
      format: clip(body.format, 40) || "reel",
      platforms: JSON.stringify(platforms),
      plannedDate: clip(body.plannedDate, 20),
      plannedTimeCt: clip(body.plannedTimeCt, 8) || "07:30",
      assignee: clip(body.assignee, 120) || "Unassigned",
      ownerAgent: "Social coordinator",
      notes: clip(body.notes, 2000),
      destination: "post",
      currentStatus: "planned",
      isSample: false,
    },
  });
  return NextResponse.json({ ok: true, post_key: postKey });
}

export const POST = withWriteErrors("/api/plan", "POST", POSTHandler);
