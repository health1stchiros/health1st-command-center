import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { fileName } from "@/lib/media";
import { requireDashboard } from "@/lib/viewer";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const memo = await prisma.studioMemo.findUnique({ where: { id } });
  if (!memo) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(Buffer.from(memo.bytes), {
    headers: {
      "content-type": memo.mime,
      "cache-control": "private, no-store",
      "content-disposition": `${download ? "attachment" : "inline"}; filename="${fileName(memo.title, memo.mime)}"`,
    },
  });
}

async function PATCHHandler(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { title?: string; idea?: string } | null;
  const memo = await prisma.studioMemo.update({
    where: { id },
    data: { title: clip(body?.title, 160) || "Voice memo", idea: clip(body?.idea, 200) },
    select: { id: true, title: true, idea: true, mime: true, createdAt: true },
  });
  return NextResponse.json({ memo });
}

async function DELETEHandler(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  await prisma.studioMemo.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}

export const PATCH = withWriteErrors("/api/studio/memos/[id]", "PATCH", PATCHHandler);
export const DELETE = withWriteErrors("/api/studio/memos/[id]", "DELETE", DELETEHandler);
