import { PageHeader } from "@/components/page-header";
import { readGhl } from "@/lib/ghl";
import { prisma } from "@/lib/prisma";
import { buildStand, type GoalRow, type MilestoneRow, type WeekRow } from "@/lib/stand";
import { formatShort, mondayOnOrBefore, todayChicago } from "@/lib/time";
import { requireStaffPage } from "@/lib/auth";
import { applyGoalsUpdateOnLoad } from "@/lib/goals-update";
import { GrowBoard } from "./grow-board";

export const metadata = { title: "Grow" };

export default async function GrowPage() {
  await requireStaffPage();
  await applyGoalsUpdateOnLoad();
  const today = todayChicago();
  const weekStart = mondayOnOrBefore(today);
  const [weeks, goals, milestones, ghl] = await Promise.all([
    prisma.weekStat.findMany({ orderBy: { weekStart: "asc" } }),
    prisma.goal.findMany({ orderBy: { title: "asc" } }),
    prisma.milestone.findMany({ orderBy: { title: "asc" } }),
    readGhl(),
  ]);
  const stand = buildStand({
    today,
    weekStart,
    weeks: weeks.map(toWeek),
    goals: goals.map(toGoal),
    milestones: milestones.map(toMilestone),
  });
  return (
    <>
      <PageHeader
        eyebrow={`Week of ${formatShort(weekStart)}`}
        title="Where we stand"
        subtitle="Clinic goals and milestones against the weekly totals. Counts and money only. No patient names."
      />
      <GrowBoard stand={stand} ghl={ghl} />
    </>
  );
}

function toWeek(row: WeekRow): WeekRow {
  return {
    weekStart: row.weekStart,
    visits: row.visits,
    newPatients: row.newPatients,
    reactivations: row.reactivations,
    collectionsCents: row.collectionsCents,
    collectionsGoalCents: row.collectionsGoalCents,
    isSample: row.isSample,
    note: row.note,
  };
}

function toGoal(row: GoalRow): GoalRow {
  return {
    key: row.key,
    title: row.title,
    unit: row.unit,
    target: row.target,
    deadline: row.deadline,
    startDate: row.startDate,
    startValue: row.startValue,
    manualCurrent: row.manualCurrent,
    statSource: row.statSource,
    window: row.window,
    status: row.status,
    isSample: row.isSample,
  };
}

function toMilestone(row: MilestoneRow): MilestoneRow {
  return {
    key: row.key,
    title: row.title,
    targetCount: row.targetCount,
    manualCount: row.manualCount,
    statSource: row.statSource,
    year: row.year,
    celebrated: row.celebrated,
    isSample: row.isSample,
    note: row.note,
  };
}
