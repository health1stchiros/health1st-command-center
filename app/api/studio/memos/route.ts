import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { mediaLimit } from "@/lib/media";
import { requireDashboard } from "@/lib/viewer";
import { absoluteMedia, appOrigin, notifyRoutine } from "@/lib/webhook";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No recording was received." }, { status: 400 });
  const limit = mediaLimit("audio", file.type || "audio/mp4");
  const mime = (file.type || "audio/mp4").split(";")[0].toLowerCase();
  if (!limit && mime !== "audio/mp4") return NextResponse.json({ error: "Use an m4a, mp3, wav, or webm recording." }, { status: 400 });
  const cap = limit ?? 8 * 1024 * 1024;
  if (file.size > cap) return NextResponse.json({ error: "That memo is too long to keep." }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength > cap) return NextResponse.json({ error: "That memo is too long to keep." }, { status: 413 });
  const title = clip(form?.get("title"), 160) || "Voice memo";
  const idea = clip(form?.get("idea"), 200);
  const memo = await prisma.studioMemo.create({
    data: { title, idea, mime: limit ? mime : "audio/mp4", bytes: Buffer.from(bytes) },
    select: { id: true, title: true, idea: true, mime: true, createdAt: true },
  });
  void notifyRoutine({
    id: memo.id,
    type: "upload",
    text: [memo.title, memo.idea].filter(Boolean).join("\n"),
    link: null,
    media_urls: absoluteMedia(appOrigin(request), [`/api/studio/memos/${memo.id}`]),
    from: viewer.name,
    created_at: memo.createdAt.toISOString(),
  });
  return NextResponse.json({ memo });
}

export const POST = withWriteErrors("/api/studio/memos", "POST", POSTHandler);
