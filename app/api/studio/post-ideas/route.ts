import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { apiKeyOk, bearer } from "@/lib/guard";
import { mediaLimit, baseMime } from "@/lib/media";
import { safeLink } from "@/lib/links";
import { requireDashboard } from "@/lib/viewer";
import { absoluteMedia, appOrigin, notifyRoutine } from "@/lib/webhook";

const STATUSES = new Set(["new", "in_progress", "drafted"]);
const FROM = new Set(["Dr. Gina", "Raquel"]);

function pipelineAuthorized(request: Request) {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  return apiKeyOk(provided, process.env.REVIEW_API_KEY);
}

function likedHost(link: string): boolean {
  try {
    const host = new URL(link).hostname.replace(/^www\./, "").toLowerCase();
    return ["instagram.com", "tiktok.com", "facebook.com", "fb.watch", "vm.tiktok.com"].some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  if (!pipelineAuthorized(request)) {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;
  }
  const ideas = await prisma.postIdea.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, kind: true, body: true, link: true, note: true, fromName: true, status: true, mediaMime: true, createdAt: true },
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
  const kind = clip(form?.get("kind"), 20) === "liked" ? "liked" : "idea";
  const note = clip(form?.get("note"), 1000);
  const body = clip(form?.get("body"), 4000) || note || (kind === "liked" ? "Liked post" : null);
  const fromName = clip(form?.get("fromName"), 40);
  const rawLink = clip(form?.get("link"), 500);
  const link = rawLink ? safeLink(rawLink) : null;
  if (!body) return NextResponse.json({ error: "Write the idea." }, { status: 400 });
  if (!fromName || !FROM.has(fromName)) return NextResponse.json({ error: "Choose Dr. Gina or Raquel." }, { status: 400 });
  if (kind === "liked" && !link && !(form?.get("file") instanceof File && (form.get("file") as File).size > 0)) {
    return NextResponse.json({ error: "Paste an Instagram, TikTok, or Facebook link, or add a screenshot or video." }, { status: 400 });
  }
  if (rawLink && (!link || (kind === "liked" && !likedHost(link)))) {
    return NextResponse.json({ error: "Use an Instagram, TikTok, or Facebook link." }, { status: 400 });
  }

  let mediaMime: string | null = null;
  let mediaBytes: Uint8Array<ArrayBuffer> | null = null;
  const file = form?.get("file");
  if (file instanceof File && file.size > 0) {
    const mime = baseMime(file.type || "");
    const fileKind = mime.startsWith("video/") ? "video" : "photo";
    const limit = mediaLimit(fileKind, mime);
    if (!limit) return NextResponse.json({ error: "Use a photo, or an mp4, webm, or mov video." }, { status: 400 });
    if (file.size > limit) return NextResponse.json({ error: "That file is too large." }, { status: 413 });
    mediaMime = mime;
    mediaBytes = new Uint8Array(await file.arrayBuffer());
  }

  const idea = await prisma.postIdea.create({
    data: { kind, body, link, note, fromName, status: "new", mediaMime, mediaBytes },
    select: { id: true, kind: true, body: true, link: true, note: true, fromName: true, status: true, mediaMime: true, createdAt: true },
  });
  const origin = appOrigin(request);
  void notifyRoutine({
    id: idea.id,
    type: kind === "liked" ? "liked_post" : "idea",
    text: [idea.body, idea.note].filter(Boolean).join("\n"),
    link: idea.link,
    media_urls: idea.mediaMime ? absoluteMedia(origin, [`/api/studio/post-ideas/${idea.id}`]) : [],
    from: idea.fromName,
    created_at: idea.createdAt.toISOString(),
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
