"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type TodayGoal = {
  key: string;
  title: string;
  unit: string;
  target: number;
  current: number;
};

function label(value: number, unit: string) {
  if (unit === "USD") return `$${Math.round(value).toLocaleString("en-US")}`;
  return String(value);
}

export function TodayGoals({ goals }: { goals: TodayGoal[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [current, setCurrent] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");

  async function save(goal: TodayGoal) {
    const response = await fetch("/api/goals", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        key: goal.key,
        title: goal.title,
        unit: goal.unit,
        target: Number(target),
        manualCurrent: Number(current),
      }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setError(body?.error || "Could not save that goal.");
      return;
    }
    setEditing(null);
    setError("");
    router.refresh();
  }

  return (
    <section className="mb-3 rounded-card border border-line bg-card p-4 shadow-card" data-testid="today-goals">
      <h2 className="font-serif text-2xl">Today&apos;s Goals</h2>
      <div className="mt-3 space-y-3">
        {goals.map((goal) => {
          const pct = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;
          return (
            <article key={goal.key} data-testid={`today-goal-${goal.key}`}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold">{goal.title}</h3>
                <p className="text-sm">
                  {label(goal.current, goal.unit)} / {label(goal.target, goal.unit)}
                </p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-soft">
                <div className="h-full rounded-full bg-accent" style={{ width: `${goal.current > 0 ? Math.max(pct, 2) : 0}%` }} data-testid={`today-goal-${goal.key}-bar`} />
              </div>
              <p className="mt-1 text-xs text-muted">{pct}%</p>
              <button
                type="button"
                className="mt-1 min-h-11 text-sm font-semibold text-accent-deep"
                onClick={() => {
                  setEditing(goal.key);
                  setCurrent(String(goal.current));
                  setTarget(String(goal.target));
                }}
              >
                Edit
              </button>
              {editing === goal.key ? (
                <form
                  className="mt-2 flex flex-col gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void save(goal);
                  }}
                >
                  <label className="text-xs font-semibold">
                    Current
                    <input value={current} onChange={(event) => setCurrent(event.target.value)} className="mt-1 min-h-11 w-full rounded-2xl border border-line px-3" inputMode="decimal" />
                  </label>
                  <label className="text-xs font-semibold">
                    Target
                    <input value={target} onChange={(event) => setTarget(event.target.value)} className="mt-1 min-h-11 w-full rounded-2xl border border-line px-3" inputMode="decimal" />
                  </label>
                  <button type="submit" className="min-h-11 rounded-full bg-accent text-sm font-semibold text-white">
                    Save goal
                  </button>
                </form>
              ) : null}
            </article>
          );
        })}
      </div>
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
    </section>
  );
}
