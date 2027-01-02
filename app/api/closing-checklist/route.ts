import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { isClosingItem } from "@/lib/closing";
import { todayChicago } from "@/lib/time";
import { requireDashboard } from "@/lib/viewer";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as { itemKey?: string; done?: boolean } | null;
  const itemKey = clip(body?.itemKey, 40);
  if (!itemKey || !isClosingItem(itemKey) || typeof body?.done !== "boolean") {
    return NextResponse.json({ error: "Choose a checklist item and whether it is done." }, { status: 400 });
  }
  const day = todayChicago();
  const actorName = viewer.name || "Clinic team";
  const row = await prisma.closingCheck.upsert({
    where: { day_itemKey: { day, itemKey } },
    create: { day, itemKey, done: body.done, actorName, tickedAt: new Date() },
    update: { done: body.done, actorName, tickedAt: new Date() },
  });
  return NextResponse.json({
    check: { itemKey: row.itemKey, done: row.done, actorName: row.actorName, tickedAt: row.tickedAt.toISOString() },
  });
}

export const POST = withWriteErrors("/api/closing-checklist", "POST", POSTHandler);
