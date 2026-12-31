import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { apiKeyOk, bearer } from "@/lib/guard";
import { mediaLimit, baseMime } from "@/lib/media";
import { requireDashboard } from "@/lib/viewer";

const STATUSES = new Set(["new", "in_progress", "drafted"]);
const FROM = new Set(["Dr. Gina", "Raquel"]);

function pipelineAuthorized(request: Request) {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  return apiKeyOk(provided, process.env.REVIEW_API_KEY);
}

export async function GET(request: Request) {
  if (!pipelineAuthorized(request)) {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;
  }
  const ideas = await prisma.postIdea.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, body: true, fromName: true, status: true, mediaMime: true, createdAt: true },
  });
  return NextResponse.json({
    ideas: ideas.map((idea) => ({
      ...idea,
      createdAt: idea.createdAt.toISOString(),
      mediaUrl: idea.mediaMime ? `/api/studio/post-ideas/${idea.id}` : null,
    })),
  });
}

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const form = await request.formData().catch(() => null);
  const body = clip(form?.get("body"), 4000);
  const fromName = clip(form?.get("fromName"), 40);
  if (!body) return NextResponse.json({ error: "Write the idea." }, { status: 400 });
  if (!fromName || !FROM.has(fromName)) return NextResponse.json({ error: "Choose Dr. Gina or Raquel." }, { status: 400 });

  let mediaMime: string | null = null;
  let mediaBytes: Uint8Array<ArrayBuffer> | null = null;
  const file = form?.get("file");
  if (file instanceof File && file.size > 0) {
    const mime = baseMime(file.type || "");
    const kind = mime.startsWith("video/") ? "video" : "photo";
    const limit = mediaLimit(kind, mime);
    if (!limit) return NextResponse.json({ error: "Use a photo, or an mp4, webm, or mov video." }, { status: 400 });
    if (file.size > limit) return NextResponse.json({ error: "That file is too large." }, { status: 413 });
    mediaMime = mime;
    mediaBytes = new Uint8Array(await file.arrayBuffer());
  }

  const idea = await prisma.postIdea.create({
    data: { body, fromName, status: "new", mediaMime, mediaBytes },
    select: { id: true, body: true, fromName: true, status: true, mediaMime: true, createdAt: true },
  });
  return NextResponse.json({ idea: { ...idea, createdAt: idea.createdAt.toISOString() } });
}

async function PATCHHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const payload = (await request.json().catch(() => null)) as { id?: string; status?: string } | null;
  const id = clip(payload?.id, 80);
  const status = clip(payload?.status, 40);
  if (!id || !status || !STATUSES.has(status)) return NextResponse.json({ error: "Choose an idea and a status." }, { status: 400 });
  const idea = await prisma.postIdea.update({
    where: { id },
    data: { status },
    select: { id: true, status: true },
  });
  return NextResponse.json({ idea });
}

export const POST = withWriteErrors("/api/studio/post-ideas", "POST", POSTHandler);
export const PATCH = withWriteErrors("/api/studio/post-ideas", "PATCH", PATCHHandler);
