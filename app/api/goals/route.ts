import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { clip } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const goals = await prisma.goal.findMany({ orderBy: { title: "asc" } });
  return NextResponse.json({
    goals: goals.map((goal) => ({
      key: goal.key,
      title: goal.title,
      unit: goal.unit,
      target: goal.target,
      current: goal.manualCurrent ?? 0,
      window: goal.window,
    })),
  });
}

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const key = clip(body?.key, 80);
  const title = clip(body?.title, 200);
  const target = Number(body?.target);
  if (!key || !title || !Number.isFinite(target) || target < 0) {
    return NextResponse.json({ error: "Title and target are required." }, { status: 400 });
  }
  const current = Number(body?.manualCurrent);
  const existing = await prisma.goal.findUnique({ where: { key } });
  const data = {
    title,
    target,
    unit: clip(body?.unit, 20) || existing?.unit || "count",
    manualCurrent: Number.isFinite(current) ? current : existing?.manualCurrent ?? 0,
    statSource: null,
    window: clip(body?.window, 20) || existing?.window || "month",
    status: "confirmed",
    isSample: false,
  };
  const goal = existing
    ? await prisma.goal.update({ where: { key }, data })
    : await prisma.goal.create({ data: { key, startValue: 0, ...data } });
  return NextResponse.json({ goal: { key: goal.key, title: goal.title, current: goal.manualCurrent, target: goal.target } });
}

export const POST = withWriteErrors("/api/goals", "POST", POSTHandler);
