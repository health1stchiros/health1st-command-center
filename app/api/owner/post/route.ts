import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { apiKeyOk, bearer, clip, rejectsHealthFields } from "@/lib/guard";
import { cleanPriorities } from "@/lib/links";
import { prisma } from "@/lib/prisma";

async function POSTHandler(request: Request) {
  const provided = request.headers.get("x-owner-post-secret") || bearer(request);
  if (!apiKeyOk(provided, process.env.OWNER_POST_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.type !== "string") return NextResponse.json({ error: "type is required" }, { status: 400 });
  if (rejectsHealthFields(body)) {
    return NextResponse.json({ error: "This app does not store patient health information." }, { status: 400 });
  }
  if (["life_goals", "trackers", "learning"].includes(body.type)) {
    return NextResponse.json({ error: "Personal life, finance, and learning tools are not part of the clinic app." }, { status: 400 });
  }
  if (body.type === "metrics") return saveMetrics(body);
  if (body.type === "goals") return saveGoals(body);
  if (body.type === "question") return saveQuestion(body);
  if (body.type === "briefing") return saveBriefing(body);
  if (body.type === "milestones") return saveMilestones(body);
  return NextResponse.json({ error: `Unsupported type ${body.type}` }, { status: 400 });
}

async function saveMetrics(body: Record<string, unknown>) {
  const weekStart = clip(body.week_start, 10);
  if (!weekStart || !/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    return NextResponse.json({ error: "week_start YYYY-MM-DD is required" }, { status: 400 });
  }
  const row = await prisma.weekStat.upsert({
    where: { weekStart },
    create: {
      weekStart,
      visits: intOrNull(body.visits),
      newPatients: intOrNull(body.new_patients),
      reactivations: intOrNull(body.reactivations),
      collectionsCents: dollarsToCents(body.collections),
      collectionsGoalCents: dollarsToCents(body.collections_goal),
      note: clip(body.note, 300),
      isSample: false,
      updatedBy: "API",
    },
    update: {
      visits: intOrNull(body.visits),
      newPatients: intOrNull(body.new_patients),
      reactivations: intOrNull(body.reactivations),
      collectionsCents: dollarsToCents(body.collections),
      collectionsGoalCents: dollarsToCents(body.collections_goal),
      note: clip(body.note, 300),
      isSample: false,
      updatedBy: "API",
    },
  });
  return NextResponse.json({ ok: true, week_start: row.weekStart });
}

async function saveGoals(body: Record<string, unknown>) {
  const goals = Array.isArray(body.goals) ? body.goals : [];
  for (const goal of goals) {
    if (!goal || typeof goal !== "object") continue;
    const row = goal as Record<string, unknown>;
    const key = clip(row.key, 80);
    const title = clip(row.title, 200);
    if (!key || !title || typeof row.target !== "number") continue;
    await prisma.goal.upsert({
      where: { key },
      create: {
        key,
        title,
        unit: clip(row.unit, 20) || "count",
        target: row.target,
        deadline: clip(row.deadline, 10),
        startDate: clip(row.start_date, 10),
        startValue: typeof row.start === "number" ? row.start : 0,
        manualCurrent: typeof row.current === "number" ? row.current : null,
        statSource: clip(row.stat_source, 40),
        window: clip(row.window, 20) || "month",
        status: row.status === "confirmed" ? "confirmed" : "proposed",
        isSample: false,
      },
      update: {
        title,
        unit: clip(row.unit, 20) || "count",
        target: row.target,
        deadline: clip(row.deadline, 10),
        manualCurrent: typeof row.current === "number" ? row.current : null,
        status: row.status === "confirmed" ? "confirmed" : "proposed",
        isSample: false,
      },
    });
  }
  return NextResponse.json({ ok: true });
}

async function saveQuestion(body: Record<string, unknown>) {
  const key = clip(body.key, 80);
  const title = clip(body.title, 300);
  const options = Array.isArray(body.options) ? body.options.map((option) => String(option).trim()).filter(Boolean) : [];
  if (!key || !title || options.length < 2 || options.length > 4) {
    return NextResponse.json({ error: "key, title, and 2 to 4 options are required" }, { status: 400 });
  }
  const postKey = key.startsWith("question-") ? key : `question-${key}`;
  await prisma.reviewItem.upsert({
    where: { postKey },
    create: {
      postKey,
      itemType: "question",
      title,
      caption: clip(body.body, 5000),
      optionsJson: JSON.stringify(options),
      ownerAgent: clip(body.owner_agent, 120) || "Coordinator",
      currentStatus: "needs_review",
      isSample: false,
    },
    update: {
      title,
      caption: clip(body.body, 5000),
      optionsJson: JSON.stringify(options),
      ownerAgent: clip(body.owner_agent, 120) || "Coordinator",
      currentStatus: "needs_review",
      chosenOption: null,
    },
  });
  return NextResponse.json({ ok: true, post_key: postKey });
}

async function saveBriefing(body: Record<string, unknown>) {
  const date = clip(body.date, 10);
  if (!date) return NextResponse.json({ error: "date is required" }, { status: 400 });
  const sections = Array.isArray(body.sections) ? body.sections.slice(0, 12) : [];
  const cleaned = cleanPriorities(body.priorities);
  if ("error" in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 });
  const priorities = cleaned.priorities;
  await prisma.briefing.upsert({
    where: { id: "latest" },
    create: {
      id: "latest",
      date,
      sections: JSON.stringify(sections),
      priorities: JSON.stringify(priorities),
      isSample: false,
    },
    update: {
      date,
      sections: JSON.stringify(sections),
      priorities: JSON.stringify(priorities),
      isSample: false,
    },
  });
  return NextResponse.json({ ok: true });
}

async function saveMilestones(body: Record<string, unknown>) {
  const rows = Array.isArray(body.milestones) ? body.milestones : [];
  for (const entry of rows) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const key = clip(row.key, 80);
    const title = clip(row.title, 200);
    if (!key || !title || typeof row.target !== "number") continue;
    await prisma.milestone.upsert({
      where: { key },
      create: {
        key,
        title,
        targetCount: Math.round(row.target),
        statSource: clip(row.stat_source, 40),
        year: typeof row.year === "number" ? row.year : new Date().getFullYear(),
        isSample: false,
        note: "Counts only. No names.",
      },
      update: {
        title,
        targetCount: Math.round(row.target),
        isSample: false,
      },
    });
  }
  return NextResponse.json({ ok: true });
}

function intOrNull(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value);
}

function dollarsToCents(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

export const POST = withWriteErrors("/api/owner/post", "POST", POSTHandler);
