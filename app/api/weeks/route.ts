import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { requireDashboard } from "@/lib/viewer";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const weekStart = clip(body?.weekStart, 10);
  if (!weekStart || !/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    return NextResponse.json({ error: "Pick a week." }, { status: 400 });
  }
  const data = {
    visits: numberOrNull(body?.visits),
    newPatients: numberOrNull(body?.newPatients),
    reactivations: numberOrNull(body?.reactivations),
    collectionsCents: dollars(body?.collections),
    collectionsGoalCents: dollars(body?.collectionsGoal),
    note: clip(body?.note, 300),
    isSample: false,
    updatedBy: viewer.name,
  };
  const totals = [data.visits, data.newPatients, data.reactivations, data.collectionsCents, data.collectionsGoalCents];
  if (totals.every((value) => value == null) && !data.note) {
    return NextResponse.json({ error: "Enter at least one total." }, { status: 400 });
  }
  await prisma.weekStat.upsert({
    where: { weekStart },
    create: { weekStart, ...data },
    update: data,
  });
  return NextResponse.json({ ok: true });
}

function numberOrNull(value: unknown): number | null {
  if (value === "" || value == null) return null;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number) || number < 0) return null;
  return Math.round(number);
}

function dollars(value: unknown): number | null {
  const number = numberOrNull(value);
  return number == null ? null : number * 100;
}

export const POST = withWriteErrors("/api/weeks", "POST", POSTHandler);
