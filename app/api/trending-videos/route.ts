import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { clip } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const videos = await prisma.trendingVideo.findMany({ orderBy: { id: "asc" } });
  return NextResponse.json({ videos });
}

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = clip(body?.id, 80);
  const title = clip(body?.title, 200);
  if (!id || !title) return NextResponse.json({ error: "id and title are required" }, { status: 400 });
  const video = await prisma.trendingVideo.upsert({
    where: { id },
    create: {
      id,
      title,
      weekLabel: clip(body?.weekLabel, 80) || "",
      reachBadge: clip(body?.reachBadge, 200) || "",
      viralExample: clip(body?.viralExample, 2000) || "",
      hook: clip(body?.hook, 1000) || "",
      readyVersion: clip(body?.readyVersion, 8000) || "",
      keyword: clip(body?.keyword, 40) || "",
      filmed: Boolean(body?.filmed),
    },
    update: {
      title,
      weekLabel: clip(body?.weekLabel, 80) || undefined,
      hook: clip(body?.hook, 1000) || undefined,
      readyVersion: clip(body?.readyVersion, 8000) || undefined,
      keyword: clip(body?.keyword, 40) || undefined,
      filmed: typeof body?.filmed === "boolean" ? body.filmed : undefined,
    },
  });
  return NextResponse.json({ video });
}

export const POST = withWriteErrors("/api/trending-videos", "POST", POSTHandler);
