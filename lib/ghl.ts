import { GHL_LOCATION_ID } from "./clinic";
import {
  DR_GINA_TAG,
  FRONT_DESK_TAG,
  IG_FIRST_TAG,
  IG_FIRST_TAG_ID,
  assembleFollowUps,
  type FollowUp,
  type FollowUpPerson,
  type FollowUpTask,
} from "./follow-ups";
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

export type GhlFollowUps = {
  configured: boolean;
  frontDesk: FollowUp[];
  drGina: FollowUp[];
  note: string | null;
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

const EMPTY_FOLLOW_UPS: GhlFollowUps = {
  configured: false,
  frontDesk: [],
  drGina: [],
  note: "These lists stay empty until the GoHighLevel key is added.",
};

let cache: { at: number; value: GhlSnapshot } | null = null;
let followCache: { at: number; value: GhlFollowUps } | null = null;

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

/** Open tasks and action-tag contacts. Nothing from this call is written to the database. */
export async function readFollowUps(): Promise<GhlFollowUps> {
  const key = process.env.GHL_API_KEY?.trim() ?? "";
  if (!key) return { ...EMPTY_FOLLOW_UPS };
  if (followCache && Date.now() - followCache.at < 2 * 60 * 1000) return followCache.value;

  const [igFirst, igFirstId, frontTag, ginaTag, tasks] = await Promise.all([
    searchTagged(key, IG_FIRST_TAG),
    searchTagged(key, IG_FIRST_TAG_ID),
    searchTagged(key, FRONT_DESK_TAG),
    searchTagged(key, DR_GINA_TAG),
    searchOpenTasks(key),
  ]);

  const people = [...igFirst.people, ...igFirstId.people, ...frontTag.people, ...ginaTag.people];
  const known = new Set(people.map((person) => person.id));
  const missing: string[] = [];
  for (const task of tasks.tasks) {
    if (!task.contactId || task.contact || known.has(task.contactId) || missing.includes(task.contactId)) continue;
    missing.push(task.contactId);
    if (missing.length >= 25) break;
  }
  people.push(...(await lookupNames(key, missing)));

  const assembled = assembleFollowUps(people, tasks.tasks);
  const tagError = [igFirst, igFirstId, frontTag, ginaTag].find((item) => item.error)?.error ?? null;
  const note =
    tasks.error && tagError
      ? "Open tasks and action tags could not be read."
      : (tasks.error ?? tagError);
  const value: GhlFollowUps = {
    configured: true,
    frontDesk: assembled.frontDesk,
    drGina: assembled.drGina,
    note,
  };
  followCache = { at: Date.now(), value };
  return value;
}

async function ghl(key: string, path: string, init?: RequestInit): Promise<{ status: number; json: unknown } | { error: string; status?: number }> {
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
    if (!response.ok) return { error: `GoHighLevel returned ${response.status} for ${path.split("?")[0]}.`, status: response.status };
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

function slimPerson(value: unknown): FollowUpPerson | null {
  const row = asRecord(value);
  if (!row) return null;
  const id = typeof row.id === "string" ? row.id : "";
  if (!id) return null;
  const tags = Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === "string") : [];
  const date = typeof row.dateUpdated === "string" ? row.dateUpdated : typeof row.dateAdded === "string" ? row.dateAdded : null;
  return {
    id,
    first: typeof row.firstName === "string" ? row.firstName : null,
    last: typeof row.lastName === "string" ? row.lastName : null,
    tags,
    date,
  };
}

async function searchTagged(key: string, tag: string): Promise<{ people: FollowUpPerson[]; error: string | null }> {
  const result = await ghl(key, "/contacts/search", {
    method: "POST",
    body: JSON.stringify({
      locationId: GHL_LOCATION_ID,
      pageLimit: 25,
      filters: [{ field: "tags", operator: "eq", value: tag }],
    }),
  });
  // A missing tag, or a filter this location does not accept, is an empty list.
  if ("error" in result) {
    if (result.status === 400 || result.status === 404 || result.status === 422) return { people: [], error: null };
    return { people: [], error: "Action tags could not be read." };
  }
  const record = asRecord(result.json);
  const rows = Array.isArray(record?.contacts) ? record.contacts : [];
  return { people: rows.map(slimPerson).filter((person): person is FollowUpPerson => Boolean(person)), error: null };
}

async function searchOpenTasks(key: string): Promise<{ tasks: FollowUpTask[]; error: string | null }> {
  const result = await ghl(key, `/locations/${encodeURIComponent(GHL_LOCATION_ID)}/tasks/search`, {
    method: "POST",
    body: JSON.stringify({ completed: false, limit: 40, skip: 0 }),
  });
  if ("error" in result) {
    if (result.status === 400 || result.status === 404 || result.status === 422) return { tasks: [], error: null };
    return { tasks: [], error: "Open tasks could not be read. Tagged contacts are still listed." };
  }
  const record = asRecord(result.json);
  const rows = Array.isArray(record?.tasks) ? record.tasks : [];
  const tasks: FollowUpTask[] = [];
  for (const value of rows) {
    const row = asRecord(value);
    if (!row || row.completed === true) continue;
    const contactRow = asRecord(row.contact);
    const contact = contactRow ? slimPerson(contactRow) : null;
    tasks.push({
      title: typeof row.title === "string" ? row.title : null,
      dueDate: typeof row.dueDate === "string" ? row.dueDate : null,
      contactId: typeof row.contactId === "string" ? row.contactId : contact?.id ?? null,
      contact: contact ? { first: contact.first, last: contact.last, tags: contact.tags, date: contact.date } : null,
    });
  }
  return { tasks, error: null };
}

async function lookupNames(key: string, ids: string[]): Promise<FollowUpPerson[]> {
  const people: FollowUpPerson[] = [];
  for (let i = 0; i < ids.length; i += 5) {
    const batch = ids.slice(i, i + 5);
    const found = await Promise.all(
      batch.map(async (id) => {
        const result = await ghl(key, `/contacts/${encodeURIComponent(id)}`);
        if ("error" in result) return null;
        const record = asRecord(result.json);
        return slimPerson(record?.contact ?? record);
      }),
    );
    for (const person of found) {
      if (person) people.push(person);
    }
  }
  return people;
}
