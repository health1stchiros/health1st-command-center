import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mediaLimit, baseMime } from "@/lib/media";
import { requireDashboard } from "@/lib/viewer";
import { withWriteErrors } from "@/lib/server-error";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image." }, { status: 400 });
  const mime = baseMime(file.type || "");
  const limit = mediaLimit("photo", mime);
  if (!limit) return NextResponse.json({ error: "Use a JPG, PNG, or WebP image." }, { status: 400 });
  if (file.size > limit) return NextResponse.json({ error: "That image is too large." }, { status: 413 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const asset = await prisma.studioAsset.create({
    data: { kind: "photo", title: file.name.slice(0, 160) || "Newsletter image", tag: "newsletter", mime, bytes },
    select: { id: true },
  });
  return NextResponse.json({ url: `/api/studio/assets/${asset.id}` });
}

export const POST = withWriteErrors("/api/newsletter/images", "POST", POSTHandler);
