import { FOUNDATIONS_URL } from "./clinic";
import { addIsoDays, mondayOnOrBefore, todayChicago } from "./time";

export const SOCIAL_LOCATION_ID = "fTFGd5okuF0iXd8mkQje";
export const BLOCKED_LOCATION_ID = "OHwPcAFrB4DGxNyQAIkg";
export const GBP_FOOTER =
  "Health 1st Chiropractic & Wellness Center · 2922 Upper 55th St. E, Inver Grove Heights, MN 55076";

const WEEKDAY_TIMES = ["11:30", "12:00", "12:30", "18:00", "18:30", "19:00", "19:30"] as const;
const SATURDAY_TIMES = ["09:00", "10:00", "11:00", "11:30"] as const;
const SUNDAY_TIMES = ["11:30", "18:30"] as const;
const WEEK_CAP = 5;
const GBP_WEEK_CAP = 3;

export type OccupiedPost = { iso: string; purpose?: string | null };

export type SocialAccount = {
  id: string;
  platform: string;
  name: string;
};

export type PlannedMedia = { url: string; type: string };

export function chicagoWallTime(day: string, hhmm: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  const [hour, minute] = hhmm.split(":").map(Number);
  let utc = Date.UTC(year, month - 1, date, hour + 6, minute);
  for (let i = 0; i < 4; i += 1) {
    const parts = chicagoParts(new Date(utc));
    const wanted = Date.UTC(year, month - 1, date, hour, minute);
    const got = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    utc += wanted - got;
  }
  return new Date(utc);
}

export function chicagoDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return todayChicago(date);
}

export function rotationBucket(purpose: string | null | undefined): string {
  const value = (purpose ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (value === "authority" || value === "education") return "authority";
  if (value === "mirror" || value === "personal" || value === "offer" || value === "social_proof") return value;
  return "";
}

export function nextOpenSlot(
  now: Date,
  occupied: Array<string | OccupiedPost>,
  purpose?: string | null,
): { at: Date; day: string; time: string; reason: string } {
  const rows = occupied
    .map((item) => (typeof item === "string" ? { iso: item, purpose: null } : item))
    .filter((item) => item.iso)
    .sort((a, b) => a.iso.localeCompare(b.iso));
  const occupiedDays = new Set(rows.map((item) => chicagoDay(item.iso)));
  const weekCounts = new Map<string, number>();
  for (const day of occupiedDays) {
    const week = mondayOnOrBefore(day);
    weekCounts.set(week, (weekCounts.get(week) ?? 0) + 1);
  }
  const bucket = rotationBucket(purpose);
  const start = todayChicago(now);

  const picked = findSlot(now, start, occupiedDays, weekCounts, rows, bucket, false) ?? findSlot(now, start, occupiedDays, weekCounts, rows, bucket, true);
  if (picked) return picked;

  const fallbackDay = addIsoDays(start, 1);
  return {
    at: chicagoWallTime(fallbackDay, "11:30"),
    day: fallbackDay,
    time: "11:30",
    reason: "No open preferred window was left, so the next morning slot was used.",
  };
}

function findSlot(
  now: Date,
  start: string,
  occupiedDays: Set<string>,
  weekCounts: Map<string, number>,
  rows: OccupiedPost[],
  bucket: string,
  relaxRotation: boolean,
): { at: Date; day: string; time: string; reason: string } | null {
  for (const allowSunday of [false, true]) {
    for (let offset = 0; offset < 35; offset += 1) {
      const day = addIsoDays(start, offset);
      const weekday = weekdayIndex(day);
      if (!allowSunday && weekday === 0) continue;
      const week = mondayOnOrBefore(day);
      if ((weekCounts.get(week) ?? 0) >= WEEK_CAP) continue;
      if (occupiedDays.has(day)) continue;
      if (!relaxRotation && bucket && rotationClash(day, rows, bucket)) continue;
      for (const time of timesFor(weekday)) {
        const at = chicagoWallTime(day, time);
        if (at.getTime() <= now.getTime() + 2 * 60 * 1000) continue;
        return { at, day, time, reason: slotReason(day, time, weekday, bucket, relaxRotation, allowSunday) };
      }
    }
  }
  return null;
}

function rotationClash(day: string, rows: OccupiedPost[], bucket: string): boolean {
  const before = [...rows].reverse().find((row) => chicagoDay(row.iso) < day);
  const after = rows.find((row) => chicagoDay(row.iso) > day);
  return rotationBucket(before?.purpose) === bucket || rotationBucket(after?.purpose) === bucket;
}

function timesFor(weekday: number): readonly string[] {
  if (weekday === 6) return SATURDAY_TIMES;
  if (weekday === 0) return SUNDAY_TIMES;
  return WEEKDAY_TIMES;
}

function slotReason(day: string, time: string, weekday: number, bucket: string, relaxed: boolean, sunday: boolean): string {
  const window =
    weekday === 6
      ? "Saturday morning"
      : time < "15:00"
        ? "the weekday late-morning window"
        : "the weekday evening window";
  const parts = [`${day} at ${time} CT, in ${window}.`, "No other feed post is on that day, and the week is under 5 feed posts."];
  if (bucket && !relaxed) parts.push(`The neighboring posts are not also ${labelBucket(bucket)}.`);
  if (bucket && relaxed) parts.push(`No open day kept ${labelBucket(bucket)} from running back to back, so the next open window was used.`);
  if (sunday) parts.push("Weekday and Saturday windows were full, so Sunday was used.");
  return parts.join(" ");
}

function labelBucket(bucket: string): string {
  if (bucket === "authority") return "authority or education";
  if (bucket === "social_proof") return "social proof";
  return bucket;
}

function weekdayIndex(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date)).getUTCDay();
}

export function gbpCountThisWeek(occupied: { iso: string; platforms: string[] }[], day: string): number {
  const week = mondayOnOrBefore(day);
  return occupied.filter((row) => mondayOnOrBefore(chicagoDay(row.iso)) === week && row.platforms.some(isGoogle)).length;
}

export function shouldPostGbp(occupied: { iso: string; platforms: string[] }[], day: string): boolean {
  return gbpCountThisWeek(occupied, day) < GBP_WEEK_CAP;
}

export function isVideoPost(format: string | null, media: PlannedMedia[]): boolean {
  const text = (format ?? "").toLowerCase();
  if (text.includes("reel") || text.includes("video") || text.includes("short")) return true;
  return media.some((item) => item.type === "video" || /\.(mp4|mov|m4v)$/i.test(item.url));
}

export function platformLabel(platform: string): string {
  const value = platform.toLowerCase();
  if (value.includes("instagram")) return "Instagram";
  if (value.includes("youtube")) return "YouTube";
  if (value.includes("facebook")) return "Facebook";
  if (value.includes("google") || value.includes("gmb")) return "Google Business";
  return platform;
}

export function pickAccounts(
  accounts: SocialAccount[],
  input: { video: boolean; includeGbp: boolean },
): SocialAccount[] {
  const picked: SocialAccount[] = [];
  for (const account of accounts) {
    const platform = account.platform.toLowerCase();
    if (platform.includes("instagram")) picked.push(account);
    else if (platform.includes("facebook")) picked.push(account);
    else if (input.video && platform.includes("youtube")) picked.push(account);
    else if (input.includeGbp && (platform.includes("google") || platform.includes("gmb")) && !platform.includes("youtube")) {
      picked.push(account);
    }
  }
  return picked;
}

export function gbpCaption(source: string): string {
  let text = source.replace(/\s+/g, " ").trim();
  text = text.replace(/(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/g, "Tap Call now");
  text = text.replace(/\bcall\s+(?:us\s+)?(?:at\s+)?Tap Call now/gi, "Tap Call now");
  if (!text.includes("Tap Call now") && /\bcall\b/i.test(source)) text = `${text} Tap Call now.`;
  if (!text.endsWith(GBP_FOOTER)) text = `${text}\n\n${GBP_FOOTER}`;
  return text.slice(0, 1500);
}

export function gbpAction(cta: string | null, caption: string): { actionType: "book" | "call"; url?: string } {
  const text = `${cta ?? ""} ${caption}`.toLowerCase();
  if (text.includes("book") || text.includes("foundation") || text.includes("schedule")) {
    return { actionType: "book", url: FOUNDATIONS_URL };
  }
  return { actionType: "call" };
}

export function feedCaption(caption: string | null, hashtags: string | null): string {
  return [caption?.trim(), hashtags?.trim()].filter(Boolean).join("\n\n").slice(0, 2200);
}

function isGoogle(platform: string): boolean {
  const value = platform.toLowerCase();
  return value.includes("google") || value.includes("gmb");
}

function chicagoParts(date: Date): { year: number; month: number; day: number; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  return { year: read("year"), month: read("month"), day: read("day"), hour: read("hour"), minute: read("minute") };
}
