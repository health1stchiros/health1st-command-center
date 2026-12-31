import { createHmac, timingSafeEqual } from "crypto";
import type { ReviewItem } from "@prisma/client";
import { prisma } from "./prisma";
import { toCard, type ReviewCard } from "./review";

export type DecisionName = "approve" | "deny" | "edit" | "choose" | "todo_done" | "todo_help";

export async function applyDecision(input: {
  postKey: string;
  decision: DecisionName;
  editNote?: string | null;
  chosenOption?: string | null;
  actorName: string;
}): Promise<{ message: string; item: ReviewCard } | { error: string; status: number }> {
  await ensureDecisionReady();
  const item = await prisma.reviewItem.findUnique({ where: { postKey: input.postKey } });
  if (!item) return { error: "Item not found", status: 404 };
  if (input.decision === "approve" && (item.badges ?? "").includes("On hold: release needed")) {
    return { error: "This post is on hold until a release is on file.", status: 400 };
  }
  if (item.incomplete && (input.decision === "approve" || input.decision === "deny")) {
    return { error: "This item is still missing something, so it is not ready for a decision.", status: 400 };
  }
  if (item.needsFilming && input.decision === "approve") {
    return { error: "This draft still needs filming. It is in Recording Studio, not ready to post.", status: 400 };
  }
  if (item.itemType === "todo" && (input.decision === "approve" || input.decision === "deny")) {
    return { error: "To-dos are marked done or flagged for help. They are not publish approvals.", status: 400 };
  }
  if (input.decision === "edit" && !input.editNote?.trim()) {
    return { error: "Write what should change.", status: 400 };
  }
  if (input.decision === "choose") {
    const options = safeOptions(item.optionsJson);
    if (!input.chosenOption || !options.includes(input.chosenOption)) {
      return { error: "Pick one of the answers.", status: 400 };
    }
  }

  const data = nextState(item, input);
  const { updated, decision } = await prisma.$transaction(async (tx) => {
    const updated = await tx.reviewItem.update({ where: { postKey: item.postKey }, data });
    const decision = await tx.decision.create({
      data: {
        postKey: item.postKey,
        title: item.title,
        decision: input.decision,
        editNote: input.editNote?.trim() || null,
        destination: item.destination,
        chosenOption: input.chosenOption || null,
        ownerAgent: item.ownerAgent,
        itemType: item.itemType,
        itemVersion: item.version,
        actorName: input.actorName,
      },
    });
    return { updated, decision };
  });
  void pushDecision({
    id: decision.id,
    post_key: item.postKey,
    title: item.title,
    decision: pushName(input.decision),
    edit_note: input.editNote?.trim() || null,
    destination: item.destination,
    chosen_option: input.chosenOption || null,
    owner_agent: item.ownerAgent,
    item_type: item.itemType,
    item_version: item.version,
    decided_at_iso: decision.decidedAt.toISOString(),
  });
  if (input.decision === "approve" && (updated.itemType === "post" || updated.itemType === "reel")) {
    try {
      const { scheduleApprovedPost } = await import("./schedule-post");
      const scheduled = await scheduleApprovedPost(updated.postKey);
      if ("error" in scheduled) return { message: messageFor(updated, input), item: toCard(updated) };
      return scheduled;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Scheduling failed";
      const kept = await prisma.reviewItem.update({
        where: { postKey: updated.postKey },
        data: { currentStatus: "approved", scheduleError: message.slice(0, 280) },
      });
      return { message: `Approved, but scheduling failed. ${message}`.slice(0, 320), item: toCard(kept) };
    }
  }
  return { message: messageFor(updated, input), item: toCard(updated) };
}

function nextState(item: ReviewItem, input: { decision: DecisionName; editNote?: string | null; chosenOption?: string | null }) {
  if (input.decision === "approve") {
    return {
      currentStatus: "approved",
      progress: "approved",
      progressNote: null,
      approvedAt: new Date(),
      teamUpdated: false,
    };
  }
  if (input.decision === "deny") return { currentStatus: "denied", editNote: input.editNote?.trim() || null };
  if (input.decision === "edit") {
    return {
      currentStatus: "needs_edits",
      editNote: input.editNote?.trim() || "",
      progress: "approved",
      progressNote: "Edits requested",
      approvedAt: item.approvedAt ?? new Date(),
    };
  }
  if (input.decision === "choose") return { chosenOption: input.chosenOption || "" };
  if (input.decision === "todo_done") {
    return { currentStatus: "posted", progress: "done", progressNote: "Steps marked done by the team" };
  }
  const help = input.editNote?.trim() || "Help requested";
  return {
    notes: [item.notes, `Help needed: ${help}`].filter(Boolean).join("\n"),
    editNote: help,
  };
}

function messageFor(item: ReviewItem, input: { decision: DecisionName; chosenOption?: string | null }) {
  if (input.decision === "approve") {
    if (item.itemType === "guide" || item.itemType === "landing_page" || item.itemType === "email") {
      return `Approved to go live. Sent to ${item.ownerAgent || "the owner"} to publish.`;
    }
    return "Approved.";
  }
  if (input.decision === "deny") return "Denied. It won't be posted.";
  if (input.decision === "edit") return "Edit note saved. The team will update it and send it back here.";
  if (input.decision === "choose") return `You picked '${input.chosenOption}'.`;
  if (input.decision === "todo_done") return `Marked done. ${item.ownerAgent || "The coordinator"} will be told.`;
  return "Help note saved. The coordinator will see it.";
}

function pushName(decision: DecisionName): string {
  if (decision === "approve") return "approve";
  if (decision === "deny") return "deny";
  if (decision === "edit") return "edit";
  if (decision === "choose") return "choose";
  return decision;
}

async function pushDecision(body: Record<string, unknown>) {
  const url = process.env.DECISION_PUSH_URL?.trim();
  const secret = process.env.DECISION_PUSH_SECRET?.trim();
  if (!url || !secret) return;
  const raw = JSON.stringify(body);
  const send = async () => {
    const t = Math.floor(Date.now() / 1000);
    const v1 = createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-hh-signature": `t=${t},v1=${v1}`,
      },
      body: raw,
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`push ${response.status}`);
  };
  try {
    await send();
  } catch (error) {
    try {
      await send();
    } catch (retryError) {
      const message = retryError instanceof Error ? retryError.message : "push failed";
      await prisma.decision
        .update({ where: { id: String(body.id) }, data: { pushError: message.slice(0, 300) } })
        .catch(() => undefined);
    }
  }
}

async function ensureDecisionReady() {
  await prisma.$executeRawUnsafe(`
    create table if not exists "Decision" (
      "id" text not null,
      "postKey" text not null,
      "title" text,
      "decision" text not null,
      "editNote" text,
      "destination" text,
      "chosenOption" text,
      "ownerAgent" text,
      "itemType" text,
      "itemVersion" integer,
      "actorName" text,
      "decidedAt" timestamp(3) not null default current_timestamp,
      "processedResult" text,
      "pushError" text,
      constraint "Decision_pkey" primary key ("id")
    )
  `);
  await prisma.$executeRawUnsafe(`alter table "Decision" add column if not exists "actorName" text`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "scheduledPlatforms" text`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "ghlPostIds" text`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "scheduleError" text`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "scheduleReason" text`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "purpose" text`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "authorityAngle" text`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "offer" text`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "needsFilming" boolean not null default false`);
  await prisma.$executeRawUnsafe(`alter table "ReviewItem" add column if not exists "filmingBrief" text`);
}

function safeOptions(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((item) => String(item)) : [];
  } catch {
    return [];
  }
}

export function verifyPushSignature(header: string, raw: string, secret: string): boolean {
  const match = header.match(/t=(\d+),v1=([a-f0-9]+)/i);
  if (!match || !secret) return false;
  const stamp = Number(match[1]);
  if (!Number.isFinite(stamp) || Math.abs(Date.now() / 1000 - stamp) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${stamp}.${raw}`).digest("hex");
  const left = Buffer.from(expected);
  const right = Buffer.from(match[2].toLowerCase());
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
