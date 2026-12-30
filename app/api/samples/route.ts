import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";

export async function DELETE(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  await prisma.reviewItem.deleteMany({ where: { isSample: true } });
  await prisma.weekStat.deleteMany({ where: { isSample: true } });
  await prisma.idea.deleteMany({ where: { isSample: true } });
  await prisma.goal.deleteMany({ where: { isSample: true } });
  await prisma.milestone.deleteMany({ where: { isSample: true } });
  return NextResponse.json({ ok: true });
}
