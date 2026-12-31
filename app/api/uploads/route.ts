import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";
import { absoluteMedia, appOrigin, notifyRoutine } from "@/lib/webhook";
import { mediaLimit } from "@/lib/media";

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const uploads = await prisma.studioAsset.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, kind: true, title: true, mime: true, createdAt: true },
  });
  return NextResponse.json({ uploads });
}

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photo or video." }, { status: 400 });
  const kind = file.type.startsWith("video/") ? "video" : "photo";
  const limit = mediaLimit(kind, file.type || "");
  if (!limit) return NextResponse.json({ error: "Use a photo, or an mp4, webm, or mov video." }, { status: 400 });
  if (file.size > limit) return NextResponse.json({ error: "That file is too large." }, { status: 413 });
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.byteLength > limit) return NextResponse.json({ error: "That file is too large." }, { status: 413 });
  const upload = await prisma.studioAsset.create({
    data: { kind, title: file.name.slice(0, 160) || "Upload", mime: file.type || "application/octet-stream", bytes },
  });
  void notifyRoutine({
    id: upload.id,
    type: "upload",
    text: upload.title,
    link: null,
    media_urls: absoluteMedia(appOrigin(request), [`/api/studio/assets/${upload.id}`]),
    from: viewer.name,
    created_at: upload.createdAt.toISOString(),
  });
  return NextResponse.json({ upload: { id: upload.id, kind: upload.kind, title: upload.title } });
}

export const POST = withWriteErrors("/api/uploads", "POST", POSTHandler);
