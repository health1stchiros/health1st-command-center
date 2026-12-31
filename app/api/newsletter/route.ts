import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toNewsletter } from "@/lib/newsletter";
import { requireDashboard } from "@/lib/viewer";

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const rows = await prisma.newsletter.findMany({ orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ newsletters: rows.map(toNewsletter) });
}
