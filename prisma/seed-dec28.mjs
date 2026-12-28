import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(path.join(root, "prisma/command-center-import-dec28.json"), "utf8"));

function mediaUrl(filename) {
  const base = filename.replace(/\.mov$/i, ".mp4");
  return `/media/${base}`;
}

function parseWhen(text) {
  const months = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
  const match = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2}),\s+(\d{4})(?:,\s+(\d{1,2}):(\d{2})\s*(AM|PM))?/);
  if (!match) return { date: null, time: null };
  const month = months[match[1]];
  const day = String(match[2]).padStart(2, "0");
  let time = null;
  if (match[4]) {
    let hour = Number(match[4]);
    if (match[6] === "PM" && hour < 12) hour += 12;
    if (match[6] === "AM" && hour === 12) hour = 0;
    time = `${String(hour).padStart(2, "0")}:${match[5]}`;
  }
  return { date: `${match[3]}-${month}-${day}`, time };
}

function keywordOf(cta) {
  const match = String(cta || "").match(/keyword\s+([A-Z]+)/i);
  return match ? match[1].toUpperCase() : "";
}

function shortNote(text) {
  const first = String(text || "").split(/(?<=\.)\s/)[0] || "";
  return first.slice(0, 220);
}

export async function seedDec28(client) {
  for (const draft of data.drafts) {
    const existing = await client.query(`select "currentStatus", "approvedAt" from "ReviewItem" where "postKey" = $1`, [draft.id]);
    const media = (draft.media || []).map((item) => ({
      url: mediaUrl(item.filename),
      type: item.type === "video" ? "video" : "image",
      filename: item.filename.replace(/\.mov$/i, ".mp4"),
    }));
    const when = parseWhen(draft.suggestedDate || "");
    const ready = draft.id.includes("-A");
    const fields = [
      draft.title,
      when.date,
      when.time,
      draft.postType,
      JSON.stringify(String(draft.platform || "").split("+").map((part) => part.trim()).filter(Boolean)),
      draft.hook || null,
      draft.caption || null,
      draft.onScreenText || null,
      draft.releaseNote || null,
      JSON.stringify(media),
      draft.cta || null,
      draft.hashtags || null,
      keywordOf(draft.cta),
      ready ? "Ready to approve" : "Needs quick check",
      ready ? null : shortNote(draft.releaseNote),
      draft.suggestedDate || null,
      JSON.stringify(ready ? ["Ready to approve"] : ["Needs quick check"]),
    ];
    if (existing.rowCount === 0) {
      await client.query(
        `insert into "ReviewItem" (
          "id", "postKey", "version", "itemType", "title", "plannedDate", "plannedTimeCt", "series", "format",
          "platforms", "hook", "caption", "script", "notes", "optionsJson", "currentStatus", "ownerAgent",
          "mediaJson", "incomplete", "cta", "hashtags", "keyword", "readiness", "readinessNote", "suggestedSchedule",
          "badges", "isSample", "complianceHold", "teamUpdated", "createdAt", "updatedAt"
        ) values (
          $1, $1, 1, 'post', $2, $3, $4, 'Dec 28 drafts', $5,
          $6, $7, $8, $9, $10, '[]', 'needs_review', 'Social Media Queen',
          $11, false, $12, $13, $14, $15, $16, $17,
          $18, false, false, false, current_timestamp, current_timestamp
        )`,
        [draft.id, ...fields],
      );
    } else if (existing.rows[0].currentStatus === "needs_review" && !existing.rows[0].approvedAt) {
      await client.query(
        `update "ReviewItem" set
          "title" = $2, "plannedDate" = $3, "plannedTimeCt" = $4, "format" = $5, "platforms" = $6,
          "hook" = $7, "caption" = $8, "script" = $9, "notes" = $10, "mediaJson" = $11,
          "cta" = $12, "hashtags" = $13, "keyword" = $14, "readiness" = $15, "readinessNote" = $16,
          "suggestedSchedule" = $17, "badges" = $18, "updatedAt" = current_timestamp
        where "postKey" = $1 and "currentStatus" = 'needs_review'`,
        [draft.id, ...fields],
      );
    }
  }

  for (const trend of data.trendingVideos) {
    const ready = trend.readyVersion || {};
    const hook = ready.onScreenText || trend.title;
    const readyText = [
      ready.onScreenText,
      ready.spokenScript,
      Array.isArray(ready.shotList) ? ready.shotList.join("\n") : "",
      ready.caption,
      trend.audioNote,
    ]
      .filter(Boolean)
      .join("\n\n");
    await client.query(
      `insert into "TrendingVideo" (
        "id", "weekLabel", "title", "reachBadge", "viralExample", "hook", "readyVersion", "keyword", "filmed", "createdAt", "updatedAt"
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,false,current_timestamp,current_timestamp)
      on conflict ("id") do update set
        "weekLabel" = excluded."weekLabel",
        "title" = excluded."title",
        "reachBadge" = excluded."reachBadge",
        "viralExample" = excluded."viralExample",
        "hook" = excluded."hook",
        "readyVersion" = excluded."readyVersion",
        "keyword" = excluded."keyword",
        "updatedAt" = current_timestamp`,
      [
        trend.id,
        trend.weekLabel,
        trend.title,
        trend.reachBadge,
        trend.viralExample,
        hook,
        readyText,
        keywordOf(ready.cta) || "",
      ],
    );
  }

  const goals = [
    ["revenue-month", "Monthly Revenue", "USD", 24000, 18308, "month"],
    ["new-patients-month", "New Patients", "patients", 20, 5, "month"],
    ["visits-week", "Weekly Visits", "visits", 125, 0, "week"],
    ["recall-month", "Recall Appointments", "recalls", 30, 4, "month"],
  ];
  for (const [key, title, unit, target, current, window] of goals) {
    await client.query(
      `insert into "Goal" ("id", "key", "title", "unit", "target", "manualCurrent", "statSource", "window", "status", "isSample", "startValue", "updatedAt")
       values ($1, $1, $2, $3, $4, $5, null, $6, 'confirmed', false, 0, current_timestamp)
       on conflict ("key") do nothing`,
      [key, title, unit, target, current, window],
    );
  }
}
