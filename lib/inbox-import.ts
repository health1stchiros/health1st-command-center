import { prisma } from "./prisma";
import { clip } from "./guard";
import { upsertReviewItem } from "./review";

const PENDING = new Set(["needs_review", "edited"]);

type Body = Record<string, unknown>;

export async function importInboxDrafts(body: Body): Promise<{ items: unknown[]; errors: { id: string; error: string }[] }> {
  const rows = Array.isArray(body.items) ? body.items : [body];
  const items: unknown[] = [];
  const errors: { id: string; error: string }[] = [];
  for (const row of rows.slice(0, 50)) {
    if (!row || typeof row !== "object") {
      errors.push({ id: "", error: "Each draft must be an object." });
      continue;
    }
    const result = await importOne(row as Body);
    if ("error" in result) errors.push({ id: result.id, error: result.error });
    else items.push(result.item);
  }
  return { items, errors };
}

async function importOne(raw: Body): Promise<{ item: unknown } | { id: string; error: string }> {
  const body = normalize(raw);
  const id = clip(raw.id, 80);
  const postKey = clip(body.post_key, 120) || clip(raw.postKey, 120);
  const existing = postKey
    ? await prisma.reviewItem.findUnique({ where: { postKey } })
    : id
      ? await prisma.reviewItem.findUnique({ where: { id } })
      : null;
  const label = existing?.postKey || postKey || id || "";
  if (existing && !PENDING.has(existing.currentStatus)) {
    return { id: label, error: "Only a pending draft can be replaced." };
  }
  if (existing) body.post_key = existing.postKey;
  else if (!body.post_key && id) body.post_key = id;
  if (!body.post_key) return { id: label, error: "post_key or id is required." };
  if (!existing) body.current_status = "needs_review";
  const saved = await upsertReviewItem(body);
  if ("error" in saved) return { id: label, error: saved.error || "Could not import that draft." };
  return { item: saved.item };
}

function normalize(raw: Body): Body {
  const body: Body = { ...raw };
  const pairs: [string, string][] = [
    ["postKey", "post_key"],
    ["itemType", "item_type"],
    ["plannedDate", "planned_date"],
    ["plannedTimeCt", "planned_time_ct"],
    ["authorityAngle", "authority_angle"],
    ["needsFilming", "needs_filming"],
    ["filmingBrief", "filming_brief"],
    ["mediaUrls", "media_urls"],
    ["mediaTypes", "media_types"],
    ["currentStatus", "current_status"],
  ];
  for (const [from, to] of pairs) {
    if (body[to] == null && raw[from] != null) body[to] = raw[from];
  }
  if (body.media_urls == null && Array.isArray(raw.media)) {
    body.media_urls = raw.media.map((item) => (item && typeof item === "object" && "url" in item ? String((item as { url: unknown }).url) : ""));
    body.media_types = raw.media.map((item) => (item && typeof item === "object" && "type" in item ? String((item as { type: unknown }).type) : "file"));
  }
  return body;
}
