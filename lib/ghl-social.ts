import { readFile } from "node:fs/promises";
import path from "node:path";
import { BLOCKED_LOCATION_ID, SOCIAL_LOCATION_ID, type SocialAccount } from "./schedule-plan";

const BASE = "https://services.leadconnectorhq.com";
const VERSION = "2021-07-28";

export type GhlMedia = { url: string; type: string };

function privateKey(): string {
  return process.env.GHL_PRIVATE_KEY?.trim() ?? "";
}

export function socialConfigured(): boolean {
  return Boolean(privateKey());
}

function locationPath(suffix: string): string {
  const locationId: string = SOCIAL_LOCATION_ID;
  if (locationId === BLOCKED_LOCATION_ID || locationId !== "fTFGd5okuF0iXd8mkQje") {
    throw new Error("Refusing to call a GoHighLevel location other than the clinic location.");
  }
  return `/social-media-posting/${locationId}${suffix}`;
}

export async function listSocialAccounts(): Promise<{ ok: true; accounts: SocialAccount[] } | { ok: false; error: string }> {
  const result = await ghlJson(locationPath("/accounts"));
  if (!result.ok) return result;
  const record = asRecord(result.json);
  const results = asRecord(record?.results);
  const rows = Array.isArray(results?.accounts) ? results.accounts : Array.isArray(record?.accounts) ? record.accounts : [];
  const accounts = rows
    .map((row) => {
      const item = asRecord(row);
      if (!item || typeof item.id !== "string") return null;
      if (item.isExpired === true || item.active === false) return null;
      const locationId = typeof item.locationId === "string" ? item.locationId : SOCIAL_LOCATION_ID;
      if (locationId !== SOCIAL_LOCATION_ID) return null;
      return {
        id: item.id,
        platform: typeof item.platform === "string" ? item.platform : "",
        name: typeof item.name === "string" ? item.name : "",
      };
    })
    .filter((row): row is SocialAccount => Boolean(row?.platform));
  return { ok: true, accounts };
}

export async function listScheduledDays(): Promise<string[]> {
  const result = await ghlJson(locationPath("/posts/list"), {
    method: "POST",
    body: JSON.stringify({ type: "scheduled", skip: "0", limit: "50" }),
  });
  if (!result.ok) return [];
  const record = asRecord(result.json);
  const results = asRecord(record?.results);
  const rows = Array.isArray(results?.posts) ? results.posts : [];
  const seen = new Set<string>();
  const days: string[] = [];
  for (const row of rows) {
    const item = asRecord(row);
    const when = item && (typeof item.scheduleDate === "string" ? item.scheduleDate : typeof item.displayDate === "string" ? item.displayDate : "");
    if (!when) continue;
    const minute = when.slice(0, 16);
    if (seen.has(minute)) continue;
    seen.add(minute);
    days.push(when);
  }
  return days;
}

export async function uploadSocialMedia(source: { url: string; type: string }): Promise<{ ok: true; media: GhlMedia } | { ok: false; error: string }> {
  const mime = mimeFor(source.url, source.type);
  if (source.url.startsWith("https://") && !source.url.includes("/media/")) {
    const hosted = await uploadHosted(source.url, mime);
    if (hosted.ok) return hosted;
    return { ok: true, media: { url: source.url, type: mime } };
  }
  const local = localMediaPath(source.url);
  if (!local) return { ok: false, error: "That media file is not a public link and is not stored with the app." };
  let bytes: Buffer;
  try {
    bytes = await readFile(local);
  } catch {
    return { ok: false, error: "The media file could not be read for upload." };
  }
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(bytes)], { type: mime }), path.basename(local));
  form.set("name", path.basename(local));
  return uploadForm(form, mime);
}

export async function createScheduledPost(input: {
  account: SocialAccount;
  summary: string;
  media: GhlMedia[];
  scheduleDate: string;
  video: boolean;
  title: string;
  gbp?: { actionType: "book" | "call"; url?: string };
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const platform = input.account.platform.toLowerCase();
  const body: Record<string, unknown> = {
    accountIds: [input.account.id],
    summary: input.summary,
    media: input.media,
    status: "scheduled",
    scheduleDate: input.scheduleDate,
    type: input.video ? "reel" : "post",
  };
  if (platform.includes("instagram")) body.instagramPostDetails = { type: input.video ? "reel" : "post" };
  if (platform.includes("facebook")) body.facebookPostDetails = { type: input.video ? "reel" : "post" };
  if (platform.includes("youtube")) {
    body.youtubePostDetails = {
      title: input.title.slice(0, 100),
      type: "short",
      privacyLevel: "public",
    };
  }
  if (input.gbp) {
    body.gmbPostDetails = {
      gmbEventType: "STANDARD",
      actionType: input.gbp.actionType,
      ...(input.gbp.url ? { url: input.gbp.url } : {}),
    };
  }
  const userId = await locationUserId();
  if (userId) body.userId = userId;

  let result = await ghlJson(locationPath("/posts"), { method: "POST", body: JSON.stringify(body) });
  if (!result.ok && /userId/i.test(result.error) && !userId) {
    return result;
  }
  if (!result.ok) return result;
  const id = postId(result.json);
  if (!id) return { ok: false, error: "GoHighLevel accepted the post but did not return a post id." };
  return { ok: true, id };
}

export async function deleteSocialPost(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const result = await ghlJson(locationPath(`/posts/${encodeURIComponent(id)}`), { method: "DELETE" });
  if (!result.ok) return result;
  return { ok: true };
}

async function locationUserId(): Promise<string | null> {
  const result = await ghlJson(`/users/?locationId=${encodeURIComponent(SOCIAL_LOCATION_ID)}`);
  if (!result.ok) return null;
  const record = asRecord(result.json);
  const rows = Array.isArray(record?.users) ? record.users : [];
  for (const row of rows) {
    const item = asRecord(row);
    if (item && typeof item.id === "string") return item.id;
  }
  return null;
}

async function uploadHosted(fileUrl: string, mime: string): Promise<{ ok: true; media: GhlMedia } | { ok: false; error: string }> {
  const form = new FormData();
  form.set("hosted", "true");
  form.set("fileUrl", fileUrl);
  form.set("name", fileUrl.split("/").pop() || "media");
  return uploadForm(form, mime);
}

async function uploadForm(form: FormData, mime: string): Promise<{ ok: true; media: GhlMedia } | { ok: false; error: string }> {
  const key = privateKey();
  if (!key) return { ok: false, error: "The GoHighLevel private key is not added yet." };
  try {
    const response = await fetch(`${BASE}/medias/upload-file`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, Version: VERSION, Accept: "application/json" },
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(60000),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) return { ok: false, error: ghlError(response.status, json, "media upload") };
    const record = asRecord(json);
    const url = typeof record?.url === "string" ? record.url : "";
    if (!url) return { ok: false, error: "GoHighLevel uploaded the file but did not return a media URL." };
    return { ok: true, media: { url, type: mime } };
  } catch {
    return { ok: false, error: "Could not upload media to GoHighLevel." };
  }
}

async function ghlJson(
  pathName: string,
  init?: RequestInit,
): Promise<{ ok: true; json: unknown } | { ok: false; error: string }> {
  const key = privateKey();
  if (!key) return { ok: false, error: "The GoHighLevel private key is not added yet. Approving saved the post, but it was not scheduled." };
  if (pathName.includes(BLOCKED_LOCATION_ID)) return { ok: false, error: "Refusing to call the blocked GoHighLevel location." };
  try {
    const response = await fetch(`${BASE}${pathName}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${key}`,
        Version: VERSION,
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) return { ok: false, error: ghlError(response.status, json, pathName) };
    return { ok: true, json };
  } catch {
    return { ok: false, error: "Could not reach GoHighLevel." };
  }
}

function ghlError(status: number, json: unknown, where: string): string {
  const record = asRecord(json);
  const message =
    (typeof record?.message === "string" && record.message) ||
    (typeof record?.error === "string" && record.error) ||
    (typeof record?.msg === "string" && record.msg) ||
    "";
  const detail = message ? `: ${message}` : "";
  return `GoHighLevel returned ${status} for ${where}${detail}`.slice(0, 280);
}

function postId(json: unknown): string {
  const record = asRecord(json);
  const results = asRecord(record?.results);
  const post = asRecord(results?.post) ?? asRecord(record?.post) ?? results ?? record;
  if (!post) return "";
  if (typeof post._id === "string") return post._id;
  if (typeof post.id === "string") return post.id;
  if (typeof post.postId === "string") return post.postId;
  return "";
}

function localMediaPath(url: string): string | null {
  const clean = url.split("?")[0] ?? "";
  if (!clean.startsWith("/media/") || clean.includes("..")) return null;
  return path.join(process.cwd(), "public", clean);
}

function mimeFor(url: string, type: string): string {
  if (type.includes("/")) return type;
  const lower = url.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (type === "video") return "video/mp4";
  return "image/jpeg";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}
