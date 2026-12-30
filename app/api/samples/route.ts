import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";

async function DELETEHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  await prisma.reviewItem.deleteMany({ where: { isSample: true } });
  await prisma.weekStat.deleteMany({ where: { isSample: true } });
  await prisma.idea.deleteMany({ where: { isSample: true } });
  await prisma.goal.deleteMany({ where: { isSample: true } });
  await prisma.milestone.deleteMany({ where: { isSample: true } });
  return NextResponse.json({ ok: true });
}

export const DELETE = withWriteErrors("/api/samples", "DELETE", DELETEHandler);
