import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { clip } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const key = clip(body?.key, 80);
  const title = clip(body?.title, 200);
  const target = Number(body?.target);
  if (!key || !title || !Number.isFinite(target) || target < 0) {
    return NextResponse.json({ error: "Title and target are required." }, { status: 400 });
  }
  const existing = await prisma.goal.findUnique({ where: { key } });
  if (!existing) return NextResponse.json({ error: "Goal not found" }, { status: 404 });
  const statSource = clip(body?.statSource, 40) || null;
  await prisma.goal.update({
    where: { key },
    data: {
      title,
      target,
      unit: clip(body?.unit, 20) || existing.unit,
      deadline: clip(body?.deadline, 10),
      window: clip(body?.window, 20) || existing.window,
      statSource,
      manualCurrent: statSource ? null : Number.isFinite(Number(body?.manualCurrent)) ? Number(body?.manualCurrent) : existing.manualCurrent,
      status: "confirmed",
      isSample: false,
    },
  });
  return NextResponse.json({ ok: true });
}
