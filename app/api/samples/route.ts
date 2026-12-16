import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  await prisma.reviewItem.deleteMany({ where: { isSample: true } });
  await prisma.weekStat.deleteMany({ where: { isSample: true } });
  await prisma.idea.deleteMany({ where: { isSample: true } });
  await prisma.goal.deleteMany({ where: { isSample: true } });
  await prisma.milestone.deleteMany({ where: { isSample: true } });
  return NextResponse.json({ ok: true });
}
