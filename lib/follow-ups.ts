import { formatShort } from "./time";

/** Instagram comment tag. Someone wrote FIRST/VISIT on the pinned post. */
export const IG_FIRST_TAG = "ig-first";
export const IG_FIRST_TAG_ID = "XfGF2FkeHVOc2rNzbSiv";
export const FRONT_DESK_TAG = "needs-front-desk";
export const DR_GINA_TAG = "needs-dr-gina";

const IG_FIRST_REASON = "Commented FIRST/VISIT on the pinned Instagram post";
const FRONT_DESK_REASON = "Tagged needs-front-desk";
const DR_GINA_REASON = "Tagged needs-dr-gina";

export type FollowUpPerson = {
  id: string;
  first: string | null;
  last: string | null;
  tags: string[];
  date: string | null;
};

export type FollowUpTask = {
  title: string | null;
  dueDate: string | null;
  contactId: string | null;
  contact: Omit<FollowUpPerson, "id"> | null;
};

/** What the dashboard is allowed to show. No contact id, no full last name. */
export type FollowUp = {
  who: string;
  reason: string;
  date: string | null;
};

export function displayName(first: string | null | undefined, last: string | null | undefined): string {
  const firstToken = (first ?? "").trim().split(/\s+/)[0] ?? "";
  const lastToken = (last ?? "").trim();
  const initial = lastToken ? `${lastToken[0]!.toUpperCase()}.` : "";
  if (firstToken && initial) return `${firstToken} ${initial}`;
  if (firstToken) return firstToken;
  if (initial) return initial;
  return "Unknown";
}

export function dateOnly(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return formatShort(trimmed);
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return null;
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dt);
  return formatShort(iso);
}

function cleanReason(title: string | null | undefined): string {
  return (title ?? "").replace(/\s+/g, " ").trim().slice(0, 140);
}

function tagSet(tags: string[]): Set<string> {
  return new Set(tags.map((tag) => tag.trim().toLowerCase()));
}

function taggedFront(tags: Set<string>): boolean {
  return tags.has(IG_FIRST_TAG) || tags.has(IG_FIRST_TAG_ID.toLowerCase()) || tags.has(FRONT_DESK_TAG);
}

function taggedGina(tags: Set<string>): boolean {
  return tags.has(DR_GINA_TAG);
}

function frontReason(tags: Set<string>): string {
  if (tags.has(IG_FIRST_TAG) || tags.has(IG_FIRST_TAG_ID.toLowerCase())) return IG_FIRST_REASON;
  return FRONT_DESK_REASON;
}

type Row = FollowUp & { sort: string };

function pushUnique(rows: Row[], row: Row) {
  const key = `${row.who}|${row.reason}|${row.date ?? ""}`;
  if (rows.some((item) => `${item.who}|${item.reason}|${item.date ?? ""}` === key)) return;
  rows.push(row);
}

function finish(rows: Row[]): FollowUp[] {
  return [...rows]
    .sort((a, b) => (b.sort || "").localeCompare(a.sort || ""))
    .slice(0, 40)
    .map(({ who, reason, date }) => ({ who, reason, date }));
}

/**
 * Tagged contacts always get a row. Open tasks go to Dr. Gina when that contact
 * carries needs-dr-gina, and to the front desk otherwise. Missing tags simply
 * produce no rows.
 */
export function assembleFollowUps(
  people: FollowUpPerson[],
  tasks: FollowUpTask[],
): { frontDesk: FollowUp[]; drGina: FollowUp[] } {
  const byId = new Map<string, FollowUpPerson>();

  function merge(person: FollowUpPerson) {
    const prev = byId.get(person.id);
    if (!prev) {
      byId.set(person.id, { ...person, tags: [...person.tags] });
      return;
    }
    prev.tags = [...new Set([...prev.tags, ...person.tags])];
    if (!prev.first && person.first) prev.first = person.first;
    if (!prev.last && person.last) prev.last = person.last;
    if (!prev.date && person.date) prev.date = person.date;
  }

  for (const person of people) merge(person);
  for (const task of tasks) {
    if (!task.contactId || !task.contact) continue;
    merge({ id: task.contactId, ...task.contact });
  }

  const front: Row[] = [];
  const gina: Row[] = [];

  for (const person of byId.values()) {
    const tags = tagSet(person.tags);
    const who = displayName(person.first, person.last);
    const date = dateOnly(person.date);
    const sort = person.date ?? "";
    if (taggedFront(tags)) pushUnique(front, { who, reason: frontReason(tags), date, sort });
    if (taggedGina(tags)) pushUnique(gina, { who, reason: DR_GINA_REASON, date, sort });
  }

  for (const task of tasks) {
    const person = task.contactId ? byId.get(task.contactId) : undefined;
    const tags = tagSet([...(person?.tags ?? []), ...(task.contact?.tags ?? [])]);
    const who = displayName(person?.first ?? task.contact?.first, person?.last ?? task.contact?.last);
    const reason = cleanReason(task.title) || "Open task";
    const date = dateOnly(task.dueDate) ?? dateOnly(person?.date ?? task.contact?.date ?? null);
    const sort = task.dueDate ?? person?.date ?? "";
    const row = { who, reason, date, sort };
    if (taggedGina(tags)) pushUnique(gina, row);
    else pushUnique(front, row);
  }

  return { frontDesk: finish(front), drGina: finish(gina) };
}
