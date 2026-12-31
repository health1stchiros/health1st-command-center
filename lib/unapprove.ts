import { prisma } from "./prisma";
import { toCard, type ReviewCard } from "./review";
import { deleteSocialPost, socialConfigured } from "./ghl-social";
import { notifyRoutinePayload } from "./webhook";

export async function moveBackToInbox(
  postKey: string,
  actorName: string,
): Promise<{ message: string; item: ReviewCard } | { error: string; status: number }> {
  const item = await prisma.reviewItem.findUnique({ where: { postKey } });
  if (!item) return { error: "Item not found", status: 404 };
  if (item.currentStatus !== "approved" && item.currentStatus !== "scheduled") {
    return { error: "Only an approved or scheduled post can move back to the Inbox.", status: 400 };
  }

  const ids = parseIds(item.ghlPostIds);
  if (ids.length > 0 && socialConfigured()) {
    for (const id of ids) {
      const deleted = await deleteSocialPost(id);
      if (!deleted.ok) return { error: deleted.error, status: 502 };
    }
  }

  const updated = await prisma.reviewItem.update({
    where: { postKey },
    data: {
      currentStatus: "needs_review",
      approvedAt: null,
      scheduleError: null,
      scheduledFor: null,
      scheduledPlatforms: null,
      ghlPostIds: null,
      scheduleReason: null,
      progress: null,
      progressNote: null,
    },
  });
  await prisma.decision.create({
    data: {
      postKey,
      title: item.title,
      decision: "unapprove",
      editNote: ids.length ? `Removed ${ids.length} GoHighLevel post${ids.length === 1 ? "" : "s"} and moved back to the Inbox.` : "Moved back to the Inbox.",
      itemType: item.itemType,
      itemVersion: item.version,
      actorName,
    },
  });
  await notifyRoutinePayload({
    event: "post_moved_back",
    post_key: postKey,
    ghl_post_id: ids[0] ?? null,
    ghl_post_ids: ids,
  });
  return { message: "Moved back to the Inbox.", item: toCard(updated) };
}

function parseIds(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((id) => String(id)).filter(Boolean) : [];
  } catch {
    return [];
  }
}
