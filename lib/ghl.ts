import { GHL_LOCATION_ID } from "./clinic";
import { addIsoDays, mondayOnOrBefore, todayChicago } from "./time";

const BASE = "https://services.leadconnectorhq.com";
const VERSION = "2021-07-28";

export type GhlPost = {
  id: string;
  status: string;
  when: string | null;
  platform: string | null;
  kind: string | null;
  summary: string | null;
};

export type GhlSnapshot = {
  configured: boolean;
  locationId: string;
  contactsTotal: number | null;
  newContactsThisWeek: number | null;
  openOpportunities: number | null;
  posts: GhlPost[];
  errors: string[];
};

const EMPTY: GhlSnapshot = {
  configured: false,
  locationId: GHL_LOCATION_ID,
  contactsTotal: null,
  newContactsThisWeek: null,
  openOpportunities: null,
  posts: [],
  errors: [],
};

let cache: { at: number; value: GhlSnapshot } | null = null;

export async function readGhl(): Promise<GhlSnapshot> {
  const key = process.env.GHL_API_KEY?.trim() ?? "";
  if (!key) return { ...EMPTY, locationId: GHL_LOCATION_ID };
  if (cache && Date.now() - cache.at < 5 * 60 * 1000) return cache.value;

  const snapshot: GhlSnapshot = {
    configured: true,
    locationId: GHL_LOCATION_ID,
    contactsTotal: null,
    newContactsThisWeek: null,
    openOpportunities: null,
    posts: [],
    errors: [],
  };

  const today = todayChicago();
  const weekStart = mondayOnOrBefore(today);
  const weekEnd = addIsoDays(weekStart, 6);

  const [contacts, fresh, opportunities, posts] = await Promise.all([
    contactCount(key, null),
    contactCount(key, { gte: `${weekStart}T00:00:00.000Z`, lte: `${weekEnd}T23:59:59.999Z` }),
    opportunityCount(key),
    listPosts(key),
  ]);

  if (contacts.ok) snapshot.contactsTotal = contacts.total;
  else snapshot.errors.push(contacts.error);
  if (fresh.ok) snapshot.newContactsThisWeek = fresh.total;
  else snapshot.errors.push(fresh.error);
  if (opportunities.ok) snapshot.openOpportunities = opportunities.total;
  else snapshot.errors.push(opportunities.error);
  if (posts.ok) snapshot.posts = posts.posts;
  else snapshot.errors.push(posts.error);

  cache = { at: Date.now(), value: snapshot };
  return snapshot;
}

async function ghl(key: string, path: string, init?: RequestInit): Promise<{ status: number; json: unknown } | { error: string }> {
  try {
    const response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${key}`,
        Version: VERSION,
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) return { error: `GoHighLevel returned ${response.status} for ${path.split("?")[0]}.` };
    return { status: response.status, json };
  } catch {
    return { error: "Could not reach GoHighLevel." };
  }
}

async function contactCount(
  key: string,
  range: { gte: string; lte: string } | null,
): Promise<{ ok: true; total: number } | { ok: false; error: string }> {
  const body: Record<string, unknown> = {
    locationId: GHL_LOCATION_ID,
    pageLimit: 1,
  };
  if (range) {
    body.filters = [{ field: "dateAdded", operator: "range", value: range }];
  }
  const result = await ghl(key, "/contacts/search", { method: "POST", body: JSON.stringify(body) });
  if ("error" in result) return { ok: false, error: result.error };
  const total = readTotal(result.json);
  if (total == null) return { ok: false, error: "Contact search did not include a count." };
  return { ok: true, total };
}

async function opportunityCount(key: string): Promise<{ ok: true; total: number } | { ok: false; error: string }> {
  const params = new URLSearchParams({
    location_id: GHL_LOCATION_ID,
    status: "open",
    limit: "1",
  });
  const result = await ghl(key, `/opportunities/search?${params.toString()}`);
  if ("error" in result) return { ok: false, error: result.error };
  const record = asRecord(result.json);
  const meta = asRecord(record?.meta);
  const total = typeof meta?.total === "number" ? meta.total : null;
  if (total == null) return { ok: false, error: "Opportunity search did not include a count." };
  return { ok: true, total };
}

async function listPosts(key: string): Promise<{ ok: true; posts: GhlPost[] } | { ok: false; error: string }> {
  const result = await ghl(key, `/social-media-posting/${encodeURIComponent(GHL_LOCATION_ID)}/posts/list`, {
    method: "POST",
    body: JSON.stringify({ type: "all", skip: "0", limit: "15" }),
  });
  if ("error" in result) return { ok: false, error: result.error };
  const record = asRecord(result.json);
  const results = asRecord(record?.results);
  const rows = Array.isArray(results?.posts) ? results.posts : [];
  const posts = rows.slice(0, 15).map(toPost).filter((post): post is GhlPost => Boolean(post));
  return { ok: true, posts };
}

function toPost(value: unknown): GhlPost | null {
  const row = asRecord(value);
  if (!row) return null;
  const id = typeof row._id === "string" ? row._id : typeof row.id === "string" ? row.id : "";
  if (!id) return null;
  const summary = typeof row.summary === "string" ? row.summary.replace(/\s+/g, " ").trim().slice(0, 180) : null;
  const when =
    typeof row.displayDate === "string"
      ? row.displayDate
      : typeof row.publishedAt === "string"
        ? row.publishedAt
        : null;
  return {
    id,
    status: typeof row.status === "string" ? row.status : "unknown",
    when,
    platform: typeof row.platform === "string" ? row.platform : null,
    kind: typeof row.type === "string" ? row.type : null,
    summary: summary || null,
  };
}

function readTotal(value: unknown): number | null {
  const record = asRecord(value);
  if (!record) return null;
  if (typeof record.total === "number") return record.total;
  const meta = asRecord(record.meta);
  if (typeof meta?.total === "number") return meta.total;
  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}
