import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE() {
  await prisma.reviewItem.deleteMany({ where: { isSample: true } });
  await prisma.weekStat.deleteMany({ where: { isSample: true } });
  await prisma.idea.deleteMany({ where: { isSample: true } });
  await prisma.goal.deleteMany({ where: { isSample: true } });
  await prisma.milestone.deleteMany({ where: { isSample: true } });
  return NextResponse.json({ ok: true });
}
