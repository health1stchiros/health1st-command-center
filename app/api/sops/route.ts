import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { requireDashboard } from "@/lib/viewer";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as { id?: string; done?: boolean } | null;
  const id = clip(body?.id, 80);
  if (!id || typeof body?.done !== "boolean") {
    return NextResponse.json({ error: "Choose an SOP and whether it is done." }, { status: 400 });
  }
  const existing = await prisma.sopItem.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "SOP not found" }, { status: 404 });
  const item = await prisma.sopItem.update({ where: { id }, data: { done: body.done } });
  return NextResponse.json({ item: { id: item.id, done: item.done } });
}

export const POST = withWriteErrors("/api/sops", "POST", POSTHandler);
