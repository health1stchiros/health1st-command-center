import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { mediaLimit } from "@/lib/media";
import { requireDashboard } from "@/lib/viewer";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photo or video." }, { status: 400 });
  const kind = form?.get("kind") === "video" ? "video" : "photo";
  const limit = mediaLimit(kind, file.type || "");
  if (!limit) return NextResponse.json({ error: "Use a photo, or an mp4 or webm video." }, { status: 400 });
  if (file.size > limit) return NextResponse.json({ error: "That file is too large for the library." }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength > limit) return NextResponse.json({ error: "That file is too large for the library." }, { status: 413 });
  const title = clip(form?.get("title"), 160) || file.name.slice(0, 160) || (kind === "video" ? "Video" : "Photo");
  const tag = clip(form?.get("tag"), 160);
  const asset = await prisma.studioAsset.create({
    data: { kind, title, tag, mime: file.type.split(";")[0].toLowerCase(), bytes: Buffer.from(bytes) },
    select: { id: true, kind: true, title: true, tag: true, mime: true, createdAt: true },
  });
  return NextResponse.json({ asset });
}

export const POST = withWriteErrors("/api/studio/assets", "POST", POSTHandler);
