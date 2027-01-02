import { readFile } from "node:fs/promises";
import path from "node:path";

const STORE_FILE = "/cursor/stores/bc-94b5ca03-ac26-5ecd-ae0d-d04bcc147ccf/imports/goals.json";
const GOAL_KEYS = ["revenue-month", "new-patients-month", "visits-week", "recall-month"];

export async function applyGoalsUpdate(client, root) {
  const payload = await readPayload(root);
  if (!payload?.id) return { applied: false, reason: "no goals file" };
  await client.query(`
    create table if not exists "AppSetting" (
      "id" text not null,
      "value" text not null,
      "updatedAt" timestamp(3) not null default current_timestamp,
      constraint "AppSetting_pkey" primary key ("id")
    )
  `);
  const marker = `goals-import:${payload.id}`;
  const done = await client.query(`select "id" from "AppSetting" where "id" = $1`, [marker]);
  if (done.rowCount > 0) return { applied: false, reason: "already applied", id: payload.id };

  const goals = payload.goals && typeof payload.goals === "object" ? payload.goals : {};
  for (const key of GOAL_KEYS) {
    if (!(key in goals)) continue;
    const current = Number(goals[key]);
    if (!Number.isFinite(current)) continue;
    await client.query(
      `update "Goal" set "manualCurrent" = $2, "updatedAt" = current_timestamp where "key" = $1`,
      [key, current],
    );
  }

  const weekStart = typeof payload.weekStart === "string" ? payload.weekStart : "";
  const weeklyVisits = Number(payload.weeklyVisits ?? goals["visits-week"]);
  if (/^\d{4}-\d{2}-\d{2}$/.test(weekStart) && Number.isFinite(weeklyVisits)) {
    await client.query(
      `insert into "WeekStat" ("id", "weekStart", "visits", "isSample", "updatedAt")
       values ($1, $2, $3, false, current_timestamp)
       on conflict ("weekStart") do update
       set "visits" = excluded."visits", "isSample" = false, "updatedAt" = current_timestamp`,
      [`week-${weekStart}`, weekStart, weeklyVisits],
    );
  }

  await client.query(
    `insert into "AppSetting" ("id", "value", "updatedAt") values ($1, $2, current_timestamp)
     on conflict ("id") do nothing`,
    [marker, payload.id],
  );
  console.log(`bootstrap: applied goals update ${payload.id}`);
  return { applied: true, id: payload.id };
}

async function readPayload(root) {
  for (const file of [STORE_FILE, path.join(root, "prisma/goals-update.json")]) {
    try {
      const parsed = JSON.parse(await readFile(file, "utf8"));
      if (parsed && typeof parsed === "object" && typeof parsed.id === "string" && parsed.id.trim()) return parsed;
    } catch {
      // The store path is absent on the published host. Fall through to the shipped file.
    }
  }
  return null;
}
