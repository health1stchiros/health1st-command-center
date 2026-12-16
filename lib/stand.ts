import { paceFor, formatValue, type PaceState } from "./pace";
import { monthBounds, quarterBounds, yearBounds } from "./time";

export type WeekRow = {
  weekStart: string;
  visits: number | null;
  newPatients: number | null;
  reactivations: number | null;
  collectionsCents: number | null;
  collectionsGoalCents: number | null;
  isSample: boolean;
  note: string | null;
};

export type GoalRow = {
  key: string;
  title: string;
  unit: string;
  target: number;
  deadline: string | null;
  startDate: string | null;
  startValue: number;
  manualCurrent: number | null;
  statSource: string | null;
  window: string;
  status: string;
  isSample: boolean;
};

export type MilestoneRow = {
  key: string;
  title: string;
  targetCount: number;
  manualCount: number | null;
  statSource: string | null;
  year: number;
  celebrated: boolean;
  isSample: boolean;
  note: string | null;
};

export type GoalView = GoalRow & {
  current: number;
  currentLabel: string;
  targetLabel: string;
  pct: number;
  state: PaceState;
  stateLabel: string;
  paceText: string;
  usingSample: boolean;
};

export type MilestoneView = {
  key: string;
  title: string;
  current: number;
  target: number;
  remaining: number;
  celebrated: boolean;
  isSample: boolean;
  usingSample: boolean;
  note: string | null;
};

export type Stand = {
  today: string;
  weekStart: string;
  usingSample: boolean;
  banner: string;
  headline: string;
  thisWeek: {
    start: string;
    entered: boolean;
    isSample: boolean;
    visits: number | null;
    newPatients: number | null;
    reactivations: number | null;
    collections: number | null;
    collectionsGoal: number | null;
  };
  goals: GoalView[];
  nextUp: MilestoneView[];
  reached: MilestoneView[];
};

const SOURCE_FIELD: Record<string, keyof WeekRow> = {
  visits: "visits",
  new_patients: "newPatients",
  reactivations: "reactivations",
  collections: "collectionsCents",
};

export function buildStand(input: {
  today: string;
  weekStart: string;
  weeks: WeekRow[];
  goals: GoalRow[];
  milestones: MilestoneRow[];
}): Stand {
  const thisWeekRow = input.weeks.find((week) => week.weekStart === input.weekStart) ?? null;
  const goals = input.goals.map((goal) => toGoalView(goal, input.weeks, input.today));
  const sampleInGoals = goals.some((goal) => goal.usingSample || goal.isSample);
  const milestones = input.milestones.map((milestone) => toMilestone(milestone, input.weeks, input.today));
  const reached = milestones.filter((milestone) => milestone.current >= milestone.target);
  const nextUp = milestones
    .filter((milestone) => milestone.current < milestone.target)
    .sort((a, b) => a.remaining - b.remaining);
  const money = goals.find((goal) => goal.unit === "USD") ?? goals[0];
  const headline = money
    ? `${money.title.replace(/^Sample:\s*/i, "Sample: ")} is ${money.currentLabel} of ${money.targetLabel}, ${money.stateLabel.toLowerCase()}.`
    : "Add a clinic goal to see where things stand.";
  const usingSample = sampleInGoals || Boolean(thisWeekRow?.isSample);
  return {
    today: input.today,
    weekStart: input.weekStart,
    usingSample,
    banner: usingSample
      ? "Sample numbers. These are not the clinic's real totals or money targets. Edit a goal, or enter this week's stats, to replace them."
      : "Showing clinic entries. Sample weeks are hidden once a real week is saved in the same period.",
    headline,
    thisWeek: {
      start: input.weekStart,
      entered: Boolean(thisWeekRow),
      isSample: Boolean(thisWeekRow?.isSample),
      visits: thisWeekRow?.visits ?? null,
      newPatients: thisWeekRow?.newPatients ?? null,
      reactivations: thisWeekRow?.reactivations ?? null,
      collections: thisWeekRow?.collectionsCents != null ? thisWeekRow.collectionsCents / 100 : null,
      collectionsGoal: thisWeekRow?.collectionsGoalCents != null ? thisWeekRow.collectionsGoalCents / 100 : null,
    },
    goals,
    nextUp,
    reached,
  };
}

function windowFor(goal: GoalRow, today: string): { start: string; end: string } {
  if (goal.deadline && goal.startDate) return { start: goal.startDate, end: goal.deadline };
  if (goal.window === "quarter") return quarterBounds(today);
  if (goal.window === "year") return yearBounds(today);
  if (goal.window === "deadline" && goal.deadline) {
    return { start: goal.startDate || `${today.slice(0, 4)}-01-01`, end: goal.deadline };
  }
  return monthBounds(today);
}

function selectWeeks(weeks: WeekRow[], start: string, end: string) {
  const inWindow = weeks.filter((week) => week.weekStart >= start && week.weekStart <= end);
  const real = inWindow.filter((week) => !week.isSample);
  if (real.length) return { rows: real, usingSample: false };
  return { rows: inWindow.filter((week) => week.isSample), usingSample: inWindow.some((week) => week.isSample) };
}

function sumSource(rows: WeekRow[], source: string): number {
  const field = SOURCE_FIELD[source];
  if (!field) return 0;
  const total = rows.reduce((sum, row) => sum + (Number(row[field]) || 0), 0);
  return source === "collections" ? total / 100 : total;
}

function toGoalView(goal: GoalRow, weeks: WeekRow[], today: string): GoalView {
  const bounds = windowFor(goal, today);
  let current = goal.manualCurrent ?? 0;
  let usingSample = false;
  if (goal.statSource && SOURCE_FIELD[goal.statSource]) {
    const selected = selectWeeks(weeks, bounds.start, bounds.end);
    current = sumSource(selected.rows, goal.statSource);
    usingSample = selected.usingSample;
  }
  const pace = paceFor({
    current,
    target: goal.target,
    startValue: goal.startValue ?? 0,
    start: bounds.start,
    end: bounds.end,
    today,
    money: goal.unit === "USD",
  });
  return {
    ...goal,
    current,
    currentLabel: formatValue(current, goal.unit),
    targetLabel: formatValue(goal.target, goal.unit),
    pct: pace.pct,
    state: pace.state,
    stateLabel: pace.label,
    paceText: pace.paceText,
    usingSample,
  };
}

function toMilestone(milestone: MilestoneRow, weeks: WeekRow[], today: string): MilestoneView {
  const year = String(milestone.year || today.slice(0, 4));
  const selected = selectWeeks(weeks, `${year}-01-01`, `${year}-12-31`);
  let current = milestone.manualCount ?? 0;
  let usingSample = false;
  if (milestone.statSource && SOURCE_FIELD[milestone.statSource]) {
    current = sumSource(selected.rows, milestone.statSource);
    usingSample = selected.usingSample;
  }
  const target = milestone.targetCount;
  return {
    key: milestone.key,
    title: milestone.title,
    current: Math.round(current),
    target,
    remaining: Math.max(0, target - Math.round(current)),
    celebrated: milestone.celebrated,
    isSample: milestone.isSample,
    usingSample,
    note: milestone.note,
  };
}
