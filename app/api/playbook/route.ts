import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clip } from "@/lib/guard";
import { safeLink } from "@/lib/links";
import { queueTalkingReel } from "@/lib/gina-queue";
import { requireDashboard } from "@/lib/viewer";

async function POSTHandler(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON required" }, { status: 400 });

  if (body.type === "trend") {
    const name = clip(body.name, 160);
    const why = clip(body.why, 500);
    const platform = clip(body.platform, 40);
    if (!name || !why || !platform) return NextResponse.json({ error: "Name, platform, and why it fits are required." }, { status: 400 });
    const rawLink = clip(body.link, 500);
    const link = rawLink ? safeLink(rawLink) : null;
    if (rawLink && !link) return NextResponse.json({ error: "Use an http or https link." }, { status: 400 });
    const trend = await prisma.trendSound.create({
      data: { name, why, platform, link, expiresOn: clip(body.expiresOn, 10) },
    });
    return NextResponse.json({ trend });
  }

  if (body.type === "trend-used") {
    const id = clip(body.id, 80);
    if (!id) return NextResponse.json({ error: "Missing trend" }, { status: 400 });
    const trend = await prisma.trendSound.update({ where: { id }, data: { used: Boolean(body.used) } });
    return NextResponse.json({ trend });
  }

  if (body.type === "trend-reel") {
    const id = clip(body.id, 80);
    if (!id) return NextResponse.json({ error: "Missing trend" }, { status: 400 });
    const trend = await prisma.trendSound.findUnique({ where: { id } });
    if (!trend) return NextResponse.json({ error: "Trend not found" }, { status: 404 });
    const script = `${trend.name}. ${trend.why} Keep the trending audio low under the voiceover. TikTok business accounts use only Commercial, Unlimited library sounds.`;
    const reel = await prisma.studioReel.create({
      data: { reelKey: `trend-${trend.id}`, title: trend.name, script, sortOrder: 80 },
    });
    await queueTalkingReel(reel);
    await prisma.studioIdea.create({ data: { bank: "trend", title: trend.name, body: trend.why } });
    return NextResponse.json({ reel });
  }

  if (body.type === "fun") {
    const kind = body.kind === "poll" || body.kind === "trend" ? body.kind : "hook";
    const text = clip(body.text, 300);
    if (!text) return NextResponse.json({ error: "Write the idea." }, { status: 400 });
    const idea = await prisma.funIdea.create({ data: { id: `fun-${Date.now()}`, kind, text } });
    return NextResponse.json({ idea });
  }

  if (body.type === "fun-edit") {
    const id = clip(body.id, 80);
    const text = clip(body.text, 300);
    if (!id || !text) return NextResponse.json({ error: "Write the idea." }, { status: 400 });
    const idea = await prisma.funIdea.update({ where: { id }, data: { text } });
    return NextResponse.json({ idea });
  }

  if (body.type === "gina") {
    const id = clip(body.id, 80);
    if (!id) return NextResponse.json({ error: "Missing item" }, { status: 400 });
    const action = body.action === "approve" ? "approved" : body.action === "edit" ? "edits" : body.action === "filmed" ? "filmed" : "";
    if (!action) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    const editNote = clip(body.editNote, 500);
    if (action === "edits" && !editNote) return NextResponse.json({ error: "Write what should change." }, { status: 400 });
    const task = await prisma.ginaTask.update({
      where: { id },
      data: { status: action, editNote: action === "edits" ? editNote : undefined },
    });
    return NextResponse.json({ task });
  }

  if (body.type === "decision-draft") {
    const id = clip(body.id, 80);
    if (!id) return NextResponse.json({ error: "Missing card." }, { status: 400 });
    const card = await prisma.decisionPrompt.findUnique({ where: { id } });
    if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });
    const notes = typeof body.notes === "string" ? clip(body.notes, 2000) : card.notes;
    const line = typeof body.line === "string" ? clip(body.line, 500) : card.answer;
    const saved = await prisma.decisionPrompt.update({
      where: { id },
      data: {
        notes,
        answer: card.kind === "short" || card.id === "decide-gina-line" ? line : card.answer,
      },
    });
    return NextResponse.json({ card: saved });
  }

  if (body.type === "decision") {
    const id = clip(body.id, 80);
    const notes = clip(body.notes, 2000);
    const line = clip(body.line, 500);
    if (!id) return NextResponse.json({ error: "Choose an answer." }, { status: 400 });
    const card = await prisma.decisionPrompt.findUnique({ where: { id } });
    if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });
    if (card.kind === "short") {
      if (!line) return NextResponse.json({ error: "Write a short answer." }, { status: 400 });
      const saved = await prisma.decisionPrompt.update({
        where: { id },
        data: { answer: line, notes, status: "answered" },
      });
      return NextResponse.json({ card: saved });
    }
    const answer = clip(body.answer, 40);
    if (!answer) return NextResponse.json({ error: "Choose an answer." }, { status: 400 });
    if (id === "decide-gina-line" && answer === "line" && !line) {
      return NextResponse.json({ error: "Write the line, or delete the placeholder." }, { status: 400 });
    }
    if (id === "decide-self-pay" && answer === "yes") {
      const disclaimer = "Self-pay only; not available with insurance, Medicare, auto or work-comp claims.";
      const post = await prisma.reviewItem.findUnique({ where: { postKey: "pin-how-to-work" } });
      if (post && !post.caption?.includes(disclaimer)) {
        await prisma.reviewItem.update({
          where: { postKey: "pin-how-to-work" },
          data: { caption: `${post.caption ?? ""}\n\n${disclaimer}` },
        });
      }
    }
    if (id === "decide-adjustment" && answer === "mention") {
      const sentence = "A same-day first adjustment is billed separately.";
      const post = await prisma.reviewItem.findUnique({ where: { postKey: "pin-how-to-work" } });
      if (post && !post.caption?.includes(sentence)) {
        await prisma.reviewItem.update({
          where: { postKey: "pin-how-to-work" },
          data: { caption: `${post.caption ?? ""}\n\n${sentence}` },
        });
      }
    }
    if (id === "decide-gina-line") {
      const post = await prisma.reviewItem.findUnique({ where: { postKey: "pin-about-us" } });
      const placeholder = "[Dr. Gina: add your own line here]";
      if (post?.caption?.includes(placeholder)) {
        const caption =
          answer === "delete"
            ? post.caption.replace(`\n${placeholder}`, "").replace(placeholder, "").replace(/\n{3,}/g, "\n\n")
            : post.caption.replace(placeholder, line ?? "");
        await prisma.reviewItem.update({ where: { postKey: "pin-about-us" }, data: { caption } });
      }
    }
    const saved = await prisma.decisionPrompt.update({
      where: { id },
      data: { answer, notes, status: "answered" },
    });
    return NextResponse.json({ card: saved });
  }

  return NextResponse.json({ error: "Unknown playbook action" }, { status: 400 });
}

export const POST = withWriteErrors("/api/playbook", "POST", POSTHandler);
