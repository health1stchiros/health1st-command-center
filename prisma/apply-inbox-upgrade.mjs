import { readFile } from "node:fs/promises";
import path from "node:path";

const IMPORT_ID = "inbox-upgrade-2026-12-31";
const DROPPED = ["fd-3-countdown", "dec21-A5", "w5-stress-tally", "w6-wind-down", "w6-morning-evening"];
const PENDING = new Set(["needs_review", "edited"]);

export async function applyInboxUpgrade(client, root) {
  await client.query(`
    create table if not exists "AppSetting" (
      "id" text not null,
      "value" text not null,
      "updatedAt" timestamp(3) not null default current_timestamp,
      constraint "AppSetting_pkey" primary key ("id")
    )
  `);
  const done = await client.query(`select "id" from "AppSetting" where "id" = $1`, [IMPORT_ID]);
  if (done.rowCount > 0) {
    console.log("bootstrap: inbox upgrade already applied");
    return;
  }

  const raw = JSON.parse(await readFile(path.join(root, "prisma/inbox-upgrade-2026-12-31.json"), "utf8"));
  const items = Array.isArray(raw?.items) ? raw.items : [];
  let updated = 0;
  let created = 0;
  let skipped = 0;

  for (const item of items) {
    const postKey = text(item.postKey ?? item.post_key, 120);
    if (!postKey) continue;
    const existing = await client.query(`select * from "ReviewItem" where "postKey" = $1`, [postKey]);
    const row = existing.rows[0] ?? null;
    if (row && !PENDING.has(row.currentStatus)) {
      skipped += 1;
      continue;
    }
    const mediaJson = mediaFrom(item, row?.mediaJson ?? "[]");
    const values = fields(item, row, mediaJson, postKey);
    if (row) {
      await client.query(
        `update "ReviewItem" set
          "version" = $2, "itemType" = $3, "title" = $4, "plannedDate" = $5, "plannedTimeCt" = $6,
          "series" = $7, "format" = $8, "platforms" = $9, "hook" = $10, "caption" = $11, "script" = $12,
          "notes" = $13, "optionsJson" = $14, "currentStatus" = 'needs_review', "destination" = $15,
          "originalTakeUrl" = $16, "needsVoiceover" = $17, "voiceoverNote" = $18, "voiceoverScript" = $19,
          "ownerAgent" = $20, "assignee" = $21, "previewUrl" = $22, "mediaJson" = $23, "missingReason" = $24,
          "incomplete" = $25, "link" = $26, "cta" = $27, "hashtags" = $28, "audioNote" = $29, "googleCopy" = $30,
          "badges" = $31, "canvaAlt" = $32, "keyword" = $33, "readiness" = $34, "readinessNote" = $35,
          "suggestedSchedule" = $36, "purpose" = $37, "authorityAngle" = $38, "offer" = $39,
          "needsFilming" = $40, "filmingBrief" = $41, "complianceHold" = $42, "updatedAt" = current_timestamp
        where "postKey" = $1`,
        values,
      );
      updated += 1;
    } else {
      await client.query(
        `insert into "ReviewItem" (
          "id", "postKey", "version", "itemType", "title", "plannedDate", "plannedTimeCt", "series", "format",
          "platforms", "hook", "caption", "script", "notes", "optionsJson", "currentStatus", "destination",
          "originalTakeUrl", "needsVoiceover", "voiceoverNote", "voiceoverScript", "ownerAgent", "assignee",
          "previewUrl", "mediaJson", "missingReason", "incomplete", "link", "cta", "hashtags", "audioNote",
          "googleCopy", "badges", "canvaAlt", "keyword", "readiness", "readinessNote", "suggestedSchedule",
          "purpose", "authorityAngle", "offer", "needsFilming", "filmingBrief", "complianceHold",
          "isSample", "teamUpdated", "createdAt", "updatedAt"
        ) values (
          $43, $1, $2, $3, $4, $5, $6, $7, $8,
          $9, $10, $11, $12, $13, $14, 'needs_review', $15,
          $16, $17, $18, $19, $20, $21,
          $22, $23, $24, $25, $26, $27, $28, $29,
          $30, $31, $32, $33, $34, $35, $36,
          $37, $38, $39, $40, $41, $42,
          false, false, current_timestamp, current_timestamp
        )`,
        [...values, `new-${postKey}`],
      );
      created += 1;
    }
  }

  const archived = await client.query(
    `update "ReviewItem"
     set "currentStatus" = 'archived', "progressNote" = 'Dropped from the Inbox.', "updatedAt" = current_timestamp
     where "postKey" = any($1::text[]) and "currentStatus" <> 'archived'`,
    [DROPPED],
  );

  await client.query(
    `insert into "AppSetting" ("id", "value", "updatedAt") values ($1, $2, current_timestamp)
     on conflict ("id") do nothing`,
    [IMPORT_ID, JSON.stringify({ updated, created, skipped, archived: archived.rowCount })],
  );
  console.log(`bootstrap: inbox upgrade updated ${updated}, created ${created}, skipped ${skipped}, archived ${archived.rowCount}`);
}

function fields(item, row, mediaJson, postKey) {
  const filming = bool(item.needsFilming ?? item.needs_filming, row?.needsFilming ?? false);
  return [
    postKey,
    num(item.version, row?.version ?? 1),
    text(item.itemType ?? item.item_type, 40) || row?.itemType || "post",
    text(item.title, 300) || row?.title || postKey,
    text(item.plannedDate ?? item.planned_date, 20) ?? row?.plannedDate ?? null,
    text(item.plannedTimeCt ?? item.planned_time_ct, 8) ?? row?.plannedTimeCt ?? null,
    text(item.series, 120) ?? row?.series ?? null,
    text(item.format, 40) ?? row?.format ?? null,
    jsonText(item.platforms, row?.platforms ?? "[]"),
    text(item.hook, 500) ?? row?.hook ?? null,
    text(item.caption, 20000) ?? row?.caption ?? null,
    text(item.script, 20000) ?? row?.script ?? null,
    text(item.notes, 5000) ?? row?.notes ?? null,
    jsonText(item.optionsJson ?? item.options, row?.optionsJson ?? "[]"),
    text(item.destination, 80) ?? row?.destination ?? null,
    text(item.originalTakeUrl ?? item.original_take_url, 500) ?? row?.originalTakeUrl ?? null,
    bool(item.needsVoiceover ?? item.needs_voiceover, row?.needsVoiceover ?? false),
    text(item.voiceoverNote ?? item.voiceover_note, 500) ?? row?.voiceoverNote ?? null,
    text(item.voiceoverScript ?? item.voiceover_script, 20000) ?? row?.voiceoverScript ?? null,
    text(item.ownerAgent ?? item.owner_agent, 120) ?? row?.ownerAgent ?? null,
    text(item.assignee, 120) ?? row?.assignee ?? null,
    text(item.previewUrl ?? item.preview_url, 500) ?? row?.previewUrl ?? null,
    mediaJson,
    text(item.missingReason ?? item.missing_reason, 200) ?? row?.missingReason ?? null,
    bool(item.incomplete, row?.incomplete ?? false),
    text(item.link, 500) ?? row?.link ?? null,
    text(item.cta, 500) ?? row?.cta ?? null,
    text(item.hashtags, 500) ?? row?.hashtags ?? null,
    text(item.audioNote ?? item.audio_note, 500) ?? row?.audioNote ?? null,
    text(item.googleCopy ?? item.google_copy, 2000) ?? row?.googleCopy ?? null,
    jsonText(item.badges, row?.badges ?? "[]"),
    text(item.canvaAlt ?? item.canva_alt, 500) ?? row?.canvaAlt ?? null,
    text(item.keyword, 80) ?? row?.keyword ?? null,
    text(item.readiness, 80) ?? row?.readiness ?? null,
    text(item.readinessNote ?? item.readiness_note, 500) ?? row?.readinessNote ?? null,
    text(item.suggestedSchedule ?? item.suggested_schedule, 80) ?? row?.suggestedSchedule ?? null,
    text(item.purpose, 40) ?? row?.purpose ?? null,
    text(item.authorityAngle ?? item.authority_angle, 300) ?? row?.authorityAngle ?? null,
    text(item.offer, 300) ?? row?.offer ?? null,
    filming,
    text(item.filmingBrief ?? item.filming_brief, 4000) ?? row?.filmingBrief ?? null,
    bool(item.complianceHold ?? item.compliance_hold, row?.complianceHold ?? false),
  ];
}

function mediaFrom(item, existingJson) {
  const given = item.media ?? item.mediaUrls ?? item.media_urls ?? item.mediaJson ?? item.media_json;
  if (given == null || given === "" || (Array.isArray(given) && given.length === 0)) return existingJson || "[]";
  if (typeof given === "string") {
    try {
      const parsed = JSON.parse(given);
      return JSON.stringify(normalizeMedia(parsed));
    } catch {
      return existingJson || "[]";
    }
  }
  return JSON.stringify(normalizeMedia(given));
}

function normalizeMedia(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      if (typeof entry === "string") return { url: entry, type: "image" };
      if (!entry || typeof entry !== "object" || typeof entry.url !== "string") return null;
      return { url: entry.url, type: typeof entry.type === "string" ? entry.type : "image" };
    })
    .filter(Boolean);
}

function jsonText(value, fallback) {
  if (value == null || value === "") return fallback;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("[")) return trimmed;
    return JSON.stringify(trimmed.split(",").map((part) => part.trim()).filter(Boolean));
  }
  if (Array.isArray(value)) return JSON.stringify(value);
  return fallback;
}

function text(value, max) {
  if (value == null) return null;
  const out = String(value).replace(/\u0000/g, "").trim();
  if (!out) return null;
  return out.slice(0, max);
}

function bool(value, fallback) {
  if (value == null || value === "") return fallback;
  if (typeof value === "string") return value === "true" || value === "1";
  return Boolean(value);
}

function num(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
