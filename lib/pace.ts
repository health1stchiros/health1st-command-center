export type PaceState = "reached" | "ahead" | "on_pace" | "behind";

export type Pace = {
  state: PaceState;
  label: string;
  pct: number;
  actualPerWeek: number;
  neededPerWeek: number;
  paceText: string;
};

export function paceFor(input: {
  current: number;
  target: number;
  startValue: number;
  start: string;
  end: string;
  today: string;
  money: boolean;
}): Pace {
  const { current, target, startValue, start, end, today, money } = input;
  const totalDays = Math.max(1, days(start, end));
  const elapsed = clamp(days(start, today), 0, totalDays);
  const remaining = Math.max(0, days(today, end));
  const span = Math.max(0.0001, target - startValue);
  const expected = startValue + span * (elapsed / totalDays);
  const actualPerDay = elapsed > 0 ? (current - startValue) / elapsed : 0;
  const neededPerDay = remaining > 0 ? Math.max(0, target - current) / remaining : current >= target ? 0 : target - current;
  let state: PaceState = "on_pace";
  if (current >= target && target > 0) state = "reached";
  else if (current + 0.001 >= expected * 1.05) state = "ahead";
  else if (current < expected * 0.95) state = "behind";
  const labels: Record<PaceState, string> = {
    reached: "Reached",
    ahead: "Ahead of pace",
    on_pace: "On pace",
    behind: "Behind the pace",
  };
  const actualPerWeek = actualPerDay * 7;
  const neededPerWeek = neededPerDay * 7;
  const fmt = (n: number) => (money ? moneyFmt(n) : countFmt(n));
  const paceText =
    state === "reached"
      ? "Target met"
      : `Actual ${fmt(actualPerWeek)}/week · Needed ${fmt(neededPerWeek)}/week`;
  return {
    state,
    label: labels[state],
    pct: target > 0 ? Math.max(0, current / target) : 0,
    actualPerWeek,
    neededPerWeek,
    paceText,
  };
}

function days(start: string, end: string): number {
  const [ys, ms, ds] = start.split("-").map(Number);
  const [ye, me, de] = end.split("-").map(Number);
  return Math.round((Date.UTC(ye, me - 1, de) - Date.UTC(ys, ms - 1, ds)) / 86400000);
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function moneyFmt(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

function countFmt(n: number) {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatValue(n: number, unit: string): string {
  if (unit === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Math.round(n));
  }
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n));
}
