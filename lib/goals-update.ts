import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "./prisma";

const STORE_FILE = "/cursor/stores/bc-94b5ca03-ac26-5ecd-ae0d-d04bcc147ccf/imports/goals.json";
const GOAL_KEYS = ["revenue-month", "new-patients-month", "visits-week", "recall-month"] as const;

/** Apply a new goals file once. Later manual edits stay until a file with a new id arrives. */
export async function applyGoalsUpdateOnLoad(): Promise<void> {
  try {
    const payload = await readPayload();
    if (!payload) return;
    const marker = `goals-import:${payload.id}`;
    const done = await prisma.appSetting.findUnique({ where: { id: marker } });
    if (done) return;

    for (const key of GOAL_KEYS) {
      const current = Number(payload.goals?.[key]);
      if (!Number.isFinite(current)) continue;
      await prisma.goal.updateMany({ where: { key }, data: { manualCurrent: current } });
    }

    const weeklyVisits = Number(payload.weeklyVisits ?? payload.goals?.["visits-week"]);
    if (payload.weekStart && /^\d{4}-\d{2}-\d{2}$/.test(payload.weekStart) && Number.isFinite(weeklyVisits)) {
      await prisma.weekStat.upsert({
        where: { weekStart: payload.weekStart },
        create: { id: `week-${payload.weekStart}`, weekStart: payload.weekStart, visits: weeklyVisits, isSample: false },
        update: { visits: weeklyVisits, isSample: false },
      });
    }

    await prisma.appSetting.create({ data: { id: marker, value: payload.id } }).catch(() => undefined);
  } catch (error) {
    const message = error instanceof Error ? error.message : "goals update failed";
    console.error("goals update failed", message.slice(0, 180));
  }
}

async function readPayload(): Promise<{
  id: string;
  weekStart?: string;
  weeklyVisits?: number;
  goals?: Record<string, number>;
} | null> {
  for (const file of [STORE_FILE, path.join(process.cwd(), "prisma/goals-update.json")]) {
    try {
      const parsed = JSON.parse(await readFile(file, "utf8")) as { id?: unknown };
      if (parsed && typeof parsed.id === "string" && parsed.id.trim()) {
        return parsed as { id: string; weekStart?: string; weeklyVisits?: number; goals?: Record<string, number> };
      }
    } catch {
      // The published host does not mount the agent store.
    }
  }
  return null;
}
