import type { ReviewItem } from "@prisma/client";
import { prisma } from "./prisma";
import { clip } from "./guard";
import { safeLink } from "./links";
import { fillBooking } from "./booking";

export type ReviewCard = {
  postKey: string;
  version: number;
  itemType: string;
  title: string;
  plannedDate: string | null;
  plannedTimeCt: string | null;
  series: string | null;
  format: string | null;
  platforms: string[];
  hook: string | null;
  caption: string | null;
  script: string | null;
  notes: string | null;
  options: string[];
  currentStatus: string;
  destination: string | null;
  originalTakeUrl: string | null;
  needsVoiceover: boolean;
  voiceoverNote: string | null;
  voiceoverScript: string | null;
  ownerAgent: string | null;
  assignee: string | null;
  previewUrl: string | null;
  media: { url: string; type: string }[];
  missingReason: string | null;
  incomplete: boolean;
  progress: string | null;
  progressNote: string | null;
  scheduledFor: string | null;
  scheduledPlatforms: string[];
  scheduleError: string | null;
  link: string | null;
  cta: string | null;
  hashtags: string | null;
  audioNote: string | null;
  googleCopy: string | null;
  badges: string[];
  canvaAlt: string | null;
  keyword: string | null;
  readiness: string | null;
  readinessNote: string | null;
  suggestedSchedule: string | null;
  scheduleReason: string | null;
  purpose: string | null;
  authorityAngle: string | null;
  offer: string | null;
  needsFilming: boolean;
  filmingBrief: string | null;
  isSample: boolean;
  complianceHold: boolean;
  teamUpdated: boolean;
  approvedAt: string | null;
  editNote: string | null;
  chosenOption: string | null;
};

export function toCard(item: ReviewItem): ReviewCard {
  return {
    postKey: item.postKey,
    version: item.version,
    itemType: item.itemType,
    title: item.title,
    plannedDate: item.plannedDate,
    plannedTimeCt: item.plannedTimeCt,
    series: item.series,
    format: item.format,
    platforms: parseStringArray(item.platforms),
    hook: item.hook,
    caption: fillBooking(item.caption),
    script: fillBooking(item.script),
    notes: fillBooking(item.notes),
    options: parseStringArray(item.optionsJson),
    currentStatus: item.currentStatus,
    destination: item.destination,
    originalTakeUrl: safeLink(item.originalTakeUrl),
    needsVoiceover: item.needsVoiceover,
    voiceoverNote: item.voiceoverNote,
    voiceoverScript: item.voiceoverScript,
    ownerAgent: item.ownerAgent,
    assignee: item.assignee,
    previewUrl: safeLink(item.previewUrl),
    media: parseMedia(item.mediaJson),
    missingReason: item.missingReason,
    incomplete: item.incomplete,
    progress: item.progress,
    progressNote: item.progressNote,
    scheduledFor: item.scheduledFor,
    scheduledPlatforms: parseStringArray(item.scheduledPlatforms ?? "[]"),
    scheduleError: item.scheduleError,
    link: safeLink(item.link),
    cta: fillBooking(item.cta),
    hashtags: item.hashtags,
    audioNote: item.audioNote,
    googleCopy: fillBooking(item.googleCopy),
    badges: parseStringArray(item.badges ?? "[]"),
    canvaAlt: safeLink(item.canvaAlt),
    keyword: item.keyword,
    readiness: item.readiness,
    readinessNote: item.readinessNote,
    suggestedSchedule: item.suggestedSchedule,
    scheduleReason: item.scheduleReason,
    purpose: item.purpose,
    authorityAngle: item.authorityAngle,
    offer: item.offer,
    needsFilming: item.needsFilming,
    filmingBrief: item.filmingBrief,
    isSample: item.isSample,
    complianceHold: item.complianceHold,
    teamUpdated: item.teamUpdated,
    approvedAt: item.approvedAt?.toISOString() ?? null,
    editNote: item.editNote,
    chosenOption: item.chosenOption,
  };
}

export async function listCards(): Promise<ReviewCard[]> {
  const rows = await prisma.reviewItem.findMany({
    where: { currentStatus: { not: "archived" } },
    orderBy: [{ plannedDate: "asc" }, { plannedTimeCt: "asc" }],
  });
  return rows.map(toCard).sort(compareCards);
}

export async function countNeedsReview(): Promise<number> {
  return prisma.reviewItem.count({
    where: { incomplete: false, isSample: false, needsFilming: false, currentStatus: { in: ["needs_review", "edited"] } },
  });
}

export function compareCards(a: ReviewCard, b: ReviewCard): number {
  const adue = a.badges.some((badge) => badge.startsWith("Due tomorrow")) ? 0 : 1;
  const bdue = b.badges.some((badge) => badge.startsWith("Due tomorrow")) ? 0 : 1;
  if (adue !== bdue) return adue - bdue;
  const ad = a.plannedDate ?? "9999-99-99";
  const bd = b.plannedDate ?? "9999-99-99";
  if (ad !== bd) return ad < bd ? -1 : 1;
  const at = a.plannedTimeCt ?? "99:99";
  const bt = b.plannedTimeCt ?? "99:99";
  if (at !== bt) return at < bt ? -1 : 1;
  return a.title.localeCompare(b.title);
}

type Body = Record<string, unknown>;

export async function upsertReviewItem(body: Body) {
  const postKey = clip(body.post_key, 120);
  if (!postKey) return { error: "post_key is required", status: 400 as const };
  const existing = await prisma.reviewItem.findUnique({ where: { postKey } });
  const originalTake = takeLink(body, "original_take_url", existing?.originalTakeUrl ?? null);
  if ("error" in originalTake) return { error: originalTake.error, status: 400 as const };
  const preview = takeLink(body, "preview_url", existing?.previewUrl ?? null);
  if ("error" in preview) return { error: preview.error, status: 400 as const };
  const link = takeLink(body, "link", existing?.link ?? null);
  if ("error" in link) return { error: link.error, status: 400 as const };
  const mediaResult = mediaFrom(body);
  if (mediaResult && "error" in mediaResult) return { error: mediaResult.error, status: 400 as const };
  const keys = Object.keys(body);
  const progressKeys = new Set(["post_key", "progress", "progress_note", "scheduled_for", "link"]);
  const progressOnly = Boolean(existing && body.progress && keys.every((key) => progressKeys.has(key)));
  if (progressOnly && existing) {
    const progress = clip(body.progress, 40);
    if (!progress || !["approved", "in_progress", "done"].includes(progress)) {
      return { error: "progress must be approved, in_progress, or done", status: 400 as const };
    }
    const item = await prisma.reviewItem.update({
      where: { postKey },
      data: {
        progress,
        progressNote: body.progress_note != null ? clip(body.progress_note, 500) : existing.progressNote,
        scheduledFor: body.scheduled_for != null ? clip(body.scheduled_for, 80) : existing.scheduledFor,
        link: link.value,
      },
    });
    return { item: toCard(item), status: 200 as const };
  }

  const itemType = clip(body.item_type, 40) || existing?.itemType || "post";
  const title = clip(body.title, 300) || clip(body.hook, 300) || existing?.title;
  const owner = clip(body.owner, 120) || clip(body.owner_agent, 120) || existing?.ownerAgent;
  if (!title) return { error: "title is required", status: 400 as const };
  if (itemType !== "post" && !owner) return { error: "owner is required for this item type", status: 400 as const };

  const incomingVersion = body.version != null ? Number(body.version) : null;
  const versionBump = Boolean(existing && incomingVersion != null && incomingVersion > existing.version);
  const platforms = asStringArray(body.platforms) ?? (existing ? parseStringArray(existing.platforms) : []);
  const media = mediaResult ? mediaResult.media : existing ? parseMedia(existing.mediaJson) : [];
  const options = asStringArray(body.options) ?? (existing ? parseStringArray(existing.optionsJson) : []);
  const data = {
    postKey,
    version: incomingVersion && Number.isFinite(incomingVersion) ? incomingVersion : existing?.version ?? 1,
    itemType,
    title,
    plannedDate: pick(body, "planned_date", existing?.plannedDate ?? null, 20),
    plannedTimeCt: pick(body, "planned_time_ct", existing?.plannedTimeCt ?? null, 8),
    series: pick(body, "series", existing?.series ?? null, 120),
    format: pick(body, "format", existing?.format ?? null, 40),
    purpose: pick(body, "purpose", existing?.purpose ?? null, 40),
    authorityAngle: pick(body, "authority_angle", existing?.authorityAngle ?? null, 300),
    offer: pick(body, "offer", existing?.offer ?? null, 300),
    needsFilming: boolPick(body, "needs_filming", existing?.needsFilming ?? false),
    filmingBrief: pick(body, "filming_brief", existing?.filmingBrief ?? null, 4000),
    platforms: JSON.stringify(platforms),
    hook: pick(body, "hook", existing?.hook ?? null, 500),
    caption: pick(body, "caption", existing?.caption ?? null, 20000),
    script: pick(body, "script", existing?.script ?? null, 20000),
    notes: pick(body, "notes", existing?.notes ?? null, 5000),
    optionsJson: JSON.stringify(options.slice(0, 4)),
    currentStatus: versionBump
      ? "needs_review"
      : clip(body.current_status, 40) || existing?.currentStatus || "needs_review",
    destination: pick(body, "destination", existing?.destination ?? null, 80),
    originalTakeUrl: originalTake.value,
    needsVoiceover: boolPick(body, "needs_voiceover", existing?.needsVoiceover ?? false),
    voiceoverNote: pick(body, "voiceover_note", existing?.voiceoverNote ?? null, 500),
    voiceoverScript: pick(body, "voiceover_script", existing?.voiceoverScript ?? null, 20000),
    ownerAgent: owner,
    assignee: pick(body, "assignee", existing?.assignee ?? null, 120),
    previewUrl: preview.value,
    mediaJson: JSON.stringify(media),
    missingReason: pick(body, "missing_reason", existing?.missingReason ?? null, 200),
    incomplete: boolPick(body, "incomplete", existing?.incomplete ?? false),
    progress: versionBump ? null : existing?.progress ?? null,
    progressNote: versionBump ? null : existing?.progressNote ?? null,
    scheduledFor: versionBump ? null : existing?.scheduledFor ?? null,
    link: link.value,
    cta: pick(body, "cta", existing?.cta ?? null, 500),
    keyword: pick(body, "keyword", existing?.keyword ?? null, 80),
    isSample: boolPick(body, "is_sample", existing?.isSample ?? false),
    complianceHold: boolPick(body, "compliance_hold", existing?.complianceHold ?? false),
    teamUpdated: versionBump ? true : existing?.teamUpdated ?? false,
    approvedAt: versionBump ? null : existing?.approvedAt ?? null,
    editNote: existing?.editNote ?? null,
  };

  const item = existing
    ? await prisma.reviewItem.update({ where: { postKey }, data })
    : await prisma.reviewItem.create({ data });
  return { item: toCard(item), status: existing ? (200 as const) : (201 as const) };
}

function pick(body: Body, key: string, fallback: string | null, max: number): string | null {
  if (!(key in body)) return fallback;
  return clip(body[key], max);
}

function boolPick(body: Body, key: string, fallback: boolean): boolean {
  if (!(key in body)) return fallback;
  return Boolean(body[key]);
}

function asStringArray(value: unknown): string[] | null {
  if (value == null) return null;
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 12);
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        return asStringArray(JSON.parse(trimmed));
      } catch {
        return [trimmed];
      }
    }
    return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return null;
}

function takeLink(body: Body, key: string, fallback: string | null): { error: string } | { value: string | null } {
  if (!(key in body)) return { value: safeLink(fallback) };
  if (body[key] == null || (typeof body[key] === "string" && body[key].trim() === "")) return { value: null };
  const value = safeLink(body[key]);
  if (!value) return { error: "Links must be http, https, tel, mailto, or a path that starts with /." };
  return { value };
}

function mediaFrom(body: Body): { error: string } | { media: { url: string; type: string }[] } | null {
  if (!("media_urls" in body) && !("media_files" in body)) return null;
  const urls = asStringArray(body.media_urls) ?? asStringArray(body.media_files) ?? [];
  const types = asStringArray(body.media_types) ?? [];
  const media: { url: string; type: string }[] = [];
  for (const [index, url] of urls.slice(0, 12).entries()) {
    if (!url.trim()) continue;
    const safe = safeLink(url);
    if (!safe) return { error: "Media links must be http, https, tel, mailto, or a path that starts with /." };
    media.push({ url: safe, type: types[index] || "file" });
  }
  return { media };
}

function parseStringArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((item) => String(item)) : [];
  } catch {
    return [];
  }
}

function parseMedia(value: string): { url: string; type: string }[] {
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const row = item as { url?: unknown; type?: unknown };
        const url = safeLink(row.url);
        if (!url) return null;
        return { url, type: typeof row.type === "string" ? row.type : "file" };
      })
      .filter((item): item is { url: string; type: string } => Boolean(item));
  } catch {
    return [];
  }
}
