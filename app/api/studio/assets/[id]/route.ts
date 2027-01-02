import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fileName } from "@/lib/media";
import { requireDashboard } from "@/lib/viewer";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const asset = await prisma.studioAsset.findUnique({ where: { id } });
  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(Buffer.from(asset.bytes), {
    headers: {
      "content-type": asset.mime,
      "cache-control": "private, no-store",
      "content-disposition": `${download ? "attachment" : "inline"}; filename="${fileName(asset.title, asset.mime)}"`,
    },
  });
}

async function DELETEHandler(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  await prisma.studioAsset.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}

export const DELETE = withWriteErrors("/api/studio/assets/[id]", "DELETE", DELETEHandler);
