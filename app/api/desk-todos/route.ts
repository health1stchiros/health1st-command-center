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
    return NextResponse.json({ error: "Choose a to-do and whether it is done." }, { status: 400 });
  }
  const existing = await prisma.deskTodo.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "To-do not found" }, { status: 404 });
  const todo = await prisma.deskTodo.update({ where: { id }, data: { done: body.done } });
  return NextResponse.json({ todo: { id: todo.id, done: todo.done } });
}

export const POST = withWriteErrors("/api/desk-todos", "POST", POSTHandler);
