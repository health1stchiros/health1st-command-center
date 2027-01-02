import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { requireDashboard } from "@/lib/viewer";
import { queueTalkingReel } from "@/lib/gina-queue";
import { notifyRoutine } from "@/lib/webhook";

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const [reels, shots, assets, memos, ideas, postIdeas] = await Promise.all([
    prisma.studioReel.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
    prisma.studioShot.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
    prisma.studioAsset.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, kind: true, title: true, tag: true, mime: true, createdAt: true },
    }),
    prisma.studioMemo.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, idea: true, mime: true, createdAt: true },
    }),
    prisma.studioIdea.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.postIdea.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, body: true, fromName: true, status: true, mediaMime: true, createdAt: true },
    }),
  ]);
  return NextResponse.json({ reels, shots, assets, memos, ideas, postIdeas });
}

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON required" }, { status: 400 });

  if (body.type === "reel") {
    const title = clip(body.title, 160);
    const script = clip(body.script, 8000);
    if (!title || !script) return NextResponse.json({ error: "A title and script are required." }, { status: 400 });
    const reel = await prisma.studioReel.create({
      data: { reelKey: `custom-${Date.now()}`, title, script, sortOrder: 100 },
    });
    await queueTalkingReel(reel);
    return NextResponse.json({ reel });
  }

  if (body.type === "shot") {
    const shotKey = clip(body.shotKey, 80);
    if (!shotKey) return NextResponse.json({ error: "Missing shot" }, { status: 400 });
    const shot = await prisma.studioShot.update({ where: { shotKey }, data: { filmed: Boolean(body.filmed) } });
    return NextResponse.json({ shot });
  }

  if (body.type === "idea") {
    const bank = body.bank === "trend" ? "trend" : body.bank === "talking" ? "talking" : "";
    const title = clip(body.title, 160);
    const text = clip(body.body, 2000);
    if (!bank || !title || !text) return NextResponse.json({ error: "Add a title and the idea." }, { status: 400 });
    const idea = await prisma.studioIdea.create({ data: { bank, title, body: text } });
    void notifyRoutine({
      id: idea.id,
      type: "idea",
      text: `${title}\n${text}`,
      link: null,
      media_urls: [],
      from: viewer.name,
      created_at: idea.createdAt.toISOString(),
    });
    if (bank === "talking" || /talking/i.test(`${title} ${text}`)) {
      const reel = await prisma.studioReel.create({
        data: { reelKey: `talk-${idea.id}`, title, script: text, sortOrder: 100 },
      });
      await queueTalkingReel(reel);
    }
    return NextResponse.json({ idea });
  }

  return NextResponse.json({ error: "Unknown studio action" }, { status: 400 });
}

export const POST = withWriteErrors("/api/studio", "POST", POSTHandler);
