import { prisma } from "./prisma";
import { toCard, type ReviewCard } from "./review";
import { createScheduledPost, listScheduledDays, listSocialAccounts, socialConfigured, uploadSocialMedia } from "./ghl-social";
import {
  chicagoWallTime,
  feedCaption,
  gbpAction,
  gbpCaption,
  isVideoPost,
  nextOpenSlot,
  pickAccounts,
  platformLabel,
  shouldPostGbp,
} from "./schedule-plan";
import { formatWhen } from "./time";
import { fillBooking } from "./booking";
import { mediaBase64Payload } from "./media-payload";
import { signedMediaUrls } from "./media-sign";
import { notifyRoutinePayload } from "./webhook";

const SOCIAL_TYPES = new Set(["post", "reel"]);

export async function scheduleApprovedPost(
  postKey: string,
  when?: { day: string; time: string } | null,
): Promise<{ message: string; item: ReviewCard } | { error: string; status: number }> {
  const item = await prisma.reviewItem.findUnique({ where: { postKey } });
  if (!item) return { error: "Item not found", status: 404 };
  if (!SOCIAL_TYPES.has(item.itemType)) return { error: "Only posts are scheduled in Social Planner.", status: 400 };
  if (item.currentStatus !== "approved" && item.currentStatus !== "scheduled") {
    return { error: "Approve the post before it can be scheduled.", status: 400 };
  }
  if (item.currentStatus === "scheduled" && item.ghlPostIds) {
    return { error: "This post is already scheduled.", status: 400 };
  }
  const occupied = await occupiedSlots(postKey);
  const slot = when
    ? manualSlot(when)
    : nextOpenSlot(
        new Date(),
        occupied.map((row) => ({ iso: row.iso, purpose: row.purpose })),
        item.purpose,
      );
  if ("error" in slot) return slot;
  const reason = slot.reason;

  const media = parseMedia(item.mediaJson);
  const video = isVideoPost(item.format, media);

  if (!socialConfigured()) {
    const includeGbp = shouldPostGbp(occupied, slot.day);
    const platforms = queuedPlatforms(item.platforms, video, includeGbp);
    const caption = feedCaption(fillBooking(item.caption), item.hashtags) || item.title;
    const gbp = gbpCaption(fillBooking(item.googleCopy) || caption);
    const updated = await prisma.reviewItem.update({
      where: { postKey },
      data: {
        currentStatus: "approved",
        scheduledFor: slot.at.toISOString(),
        scheduledPlatforms: JSON.stringify(platforms),
        suggestedSchedule: `${slot.day} ${slot.time} CT`,
        scheduleReason: reason,
        scheduleError: null,
        progress: "queued",
        progressNote: "Approved – queued for scheduling",
      },
    });
    await notifyRoutinePayload({
      event: "post_approved",
      post_id: updated.id,
      post_key: updated.postKey,
      scheduled_at: slot.at.toISOString(),
      platforms,
      caption,
      gbp_caption: gbp,
      media_urls: await signedMediaUrls(media.map((file) => file.url)),
      media_base64: await mediaBase64Payload(media),
      cta: fillBooking(updated.cta),
    });
    return {
      message: `Approved – queued for scheduling · ${formatWhen(slot.at)}.`,
      item: toCard(updated),
    };
  }

  const accountsResult = await listSocialAccounts();
  if (!accountsResult.ok) return fail(postKey, accountsResult.error);
  const includeGbp = shouldPostGbp(occupied, slot.day);
  const accounts = pickAccounts(accountsResult.accounts, { video, includeGbp });
  if (accounts.length === 0) {
    return fail(postKey, "No connected social accounts were returned for this location. Connect Instagram in GoHighLevel, then schedule again.");
  }

  const uploaded = [];
  for (const file of media) {
    const result = await uploadSocialMedia(file);
    if (!result.ok) return fail(postKey, result.error);
    uploaded.push(result.media);
  }
  if (uploaded.length === 0 && accounts.some((account) => /instagram|youtube/i.test(account.platform))) {
    return fail(postKey, "This post has no media, and Instagram needs a photo or video.");
  }

  const caption = feedCaption(fillBooking(item.caption), item.hashtags);
  const created: { id: string; platform: string }[] = [];
  const errors: string[] = [];
  for (const account of accounts) {
    const google = /google|gmb/i.test(account.platform) && !/youtube/i.test(account.platform);
    const summary = google ? gbpCaption(fillBooking(item.googleCopy) || caption || item.title) : caption || item.title;
    const result = await createScheduledPost({
      account,
      summary,
      media: uploaded,
      scheduleDate: slot.at.toISOString(),
      video,
      title: item.title,
      gbp: google ? gbpAction(item.cta, summary) : undefined,
    });
    if (!result.ok) errors.push(`${platformLabel(account.platform)}: ${result.error}`);
    else created.push({ id: result.id, platform: platformLabel(account.platform) });
  }

  if (created.length === 0) return fail(postKey, errors.join(" ") || "GoHighLevel did not schedule the post.");

  const platforms = created.map((row) => row.platform);
  const updated = await prisma.reviewItem.update({
    where: { postKey },
    data: {
      currentStatus: "scheduled",
      progress: "scheduled",
      scheduledFor: slot.at.toISOString(),
      scheduledPlatforms: JSON.stringify(platforms),
      ghlPostIds: JSON.stringify(created.map((row) => row.id)),
      suggestedSchedule: `${slot.day} ${slot.time} CT`,
      scheduleReason: reason,
      scheduleError: errors.length ? errors.join(" ") : null,
      progressNote: errors.length ? errors.join(" ") : null,
    },
  });
  const whenLabel = formatWhen(slot.at);
  const message = errors.length
    ? `Scheduled for ${whenLabel} on ${platforms.join(", ")}. ${errors.join(" ")}`
    : `Scheduled for ${whenLabel} on ${platforms.join(", ")}.`;
  return { message, item: toCard(updated) };
}

async function fail(postKey: string, error: string): Promise<{ message: string; item: ReviewCard }> {
  const updated = await prisma.reviewItem.update({
    where: { postKey },
    data: { currentStatus: "approved", scheduleError: error.slice(0, 280), progressNote: error.slice(0, 280) },
  });
  return { message: `Approved, but GoHighLevel did not schedule it. ${error}`.slice(0, 320), item: toCard(updated) };
}

async function occupiedSlots(postKey: string): Promise<{ iso: string; platforms: string[]; purpose: string | null }[]> {
  const rows = await prisma.reviewItem.findMany({
    where: {
      scheduledFor: { not: null },
      postKey: { not: postKey },
      OR: [{ currentStatus: "scheduled" }, { currentStatus: "approved", progress: "queued" }],
    },
    select: { scheduledFor: true, scheduledPlatforms: true, purpose: true },
  });
  const local = rows
    .filter((row) => row.scheduledFor)
    .map((row) => ({ iso: row.scheduledFor as string, platforms: parseList(row.scheduledPlatforms), purpose: row.purpose }));
  const seen = new Set(local.map((row) => row.iso.slice(0, 16)));
  const remote = (await listScheduledDays())
    .filter((iso) => !seen.has(iso.slice(0, 16)))
    .map((iso) => ({ iso, platforms: [] as string[], purpose: null }));
  return [...local, ...remote];
}

function manualSlot(when: { day: string; time: string }): { at: Date; day: string; time: string; reason: string } | { error: string; status: number } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(when.day) || !/^\d{2}:\d{2}$/.test(when.time)) {
    return { error: "Pick a date and a time.", status: 400 };
  }
  const at = chicagoWallTime(when.day, when.time);
  if (at.getTime() < Date.now() + 60 * 1000) return { error: "Pick a time at least a minute from now.", status: 400 };
  return { at, day: when.day, time: when.time, reason: `Manual time ${when.day} at ${when.time} CT.` };
}

function parseMedia(value: string): { url: string; type: string }[] {
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const url = typeof item.url === "string" ? item.url : "";
        const type = typeof item.type === "string" ? item.type : "image";
        if (!url) return null;
        return { url, type };
      })
      .filter((item): item is { url: string; type: string } => Boolean(item));
  } catch {
    return [];
  }
}

function queuedPlatforms(platformsJson: string, video: boolean, includeGbp: boolean): string[] {
  const listed = parseList(platformsJson).map((platform) => platformLabel(platform));
  const platforms = listed.length ? [...new Set(listed)] : ["Instagram", "Facebook"];
  if (video && !platforms.includes("YouTube")) platforms.push("YouTube");
  if (includeGbp && !platforms.includes("Google Business")) platforms.push("Google Business");
  if (!includeGbp) return platforms.filter((platform) => platform !== "Google Business");
  return platforms;
}

function parseList(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((item) => String(item)) : [];
  } catch {
    return [];
  }
}
