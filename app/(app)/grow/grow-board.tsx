"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { GhlSnapshot } from "@/lib/ghl";
import type { GoalView, Stand } from "@/lib/stand";
import { formatShort } from "@/lib/time";

export function GrowBoard({ stand, ghl }: { stand: Stand; ghl: GhlSnapshot }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const money = stand.goals.find((goal) => goal.unit === "USD");

  async function saveWeek(form: FormData) {
    setPending(true);
    setError("");
    const response = await fetch("/api/weeks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        weekStart: stand.weekStart,
        visits: form.get("visits"),
        newPatients: form.get("newPatients"),
        reactivations: form.get("reactivations"),
        collections: form.get("collections"),
        collectionsGoal: form.get("collectionsGoal"),
      }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error || "Could not save the week.");
      return;
    }
    router.refresh();
  }

  async function saveGoal(goal: GoalView, form: FormData) {
    setPending(true);
    setError("");
    const response = await fetch("/api/goals", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        key: goal.key,
        title: form.get("title"),
        target: Number(form.get("target")),
        unit: form.get("unit"),
        window: form.get("window"),
        deadline: form.get("deadline") || null,
        statSource: form.get("statSource") || null,
      }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error || "Could not save the goal.");
      return;
    }
    setEditing(null);
    router.refresh();
  }

  async function celebrate(key: string) {
    await fetch("/api/milestones", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, action: "celebrate" }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <p className={`rounded-2xl px-3 py-2 text-sm ${stand.usingSample ? "bg-butter" : "bg-soft"}`} data-testid="stand-banner">
        {stand.banner}
      </p>
      <section className="rounded-card border border-line bg-card p-4 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">This week · {formatShort(stand.weekStart)}</p>
        <p className="mt-2 font-serif text-2xl leading-snug" data-testid="grow-headline">
          {stand.headline}
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-2">
          <Stat label="Visits" value={showCount(stand.thisWeek.visits, stand.thisWeek.entered)} testId="stat-visits" />
          <Stat label="New patients" value={showCount(stand.thisWeek.newPatients, stand.thisWeek.entered)} testId="stat-new" />
          <Stat label="Reactivations" value={showCount(stand.thisWeek.reactivations, stand.thisWeek.entered)} testId="stat-reactivations" />
          <Stat
            label="Collections vs goal"
            value={
              stand.thisWeek.entered
                ? `${moneyText(stand.thisWeek.collections)} of ${moneyText(stand.thisWeek.collectionsGoal)}`
                : "Not entered"
            }
            testId="stat-collections"
          />
        </dl>
        {stand.thisWeek.isSample ? <p className="mt-2 text-xs text-warn">This week is still a sample row.</p> : null}
      </section>

      <section>
        <h2 className="font-serif text-3xl">Goals</h2>
        <p className="mt-1 text-sm text-muted">Money amounts are samples until the clinic edits them. Progress uses weekly totals for the goal's period.</p>
        <div className="mt-3 space-y-3">
          {stand.goals.length === 0 ? <p className="text-sm">No goals yet.</p> : null}
          {stand.goals.map((goal) => (
            <article key={goal.key} className="rounded-card border border-line bg-card p-4 shadow-card" data-testid={`goal-${goal.key}`}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-serif text-2xl leading-tight">{goal.title}</h3>
                <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${tone(goal.state)}`}>{goal.stateLabel}</span>
              </div>
              {goal.isSample || goal.usingSample ? <p className="mt-1 text-xs font-semibold text-warn">Sample</p> : null}
              <p className="mt-2 text-sm" data-testid={`goal-${goal.key}-current`}>
                {goal.currentLabel} of {goal.targetLabel}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-soft">
                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, Math.round(goal.pct * 100))}%` }} />
              </div>
              <p className="mt-2 text-sm" data-testid={`goal-${goal.key}-pace`}>
                {goal.paceText}
              </p>
              <button type="button" className="mt-3 min-h-11 rounded-full border border-line px-4 text-sm font-semibold" data-testid={goal.key === "collections-month" ? "goal-edit" : undefined} onClick={() => setEditing(editing === goal.key ? null : goal.key)}>
                {editing === goal.key ? "Close" : "Edit goal"}
              </button>
              {editing === goal.key ? (
                <form
                  className="mt-3 flex flex-col gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    saveGoal(goal, new FormData(event.currentTarget));
                  }}
                >
                  <label className="text-sm font-semibold">
                    Title
                    <input name="title" defaultValue={goal.title} data-testid={goal.key === "collections-month" ? "goal-title-input" : undefined} className="mt-1 w-full min-h-11 rounded-2xl border border-line px-3" />
                  </label>
                  <label className="text-sm font-semibold">
                    Target
                    <input name="target" type="number" min="0" step="1" defaultValue={goal.target} data-testid={goal.key === "collections-month" ? "goal-target-input" : undefined} className="mt-1 w-full min-h-11 rounded-2xl border border-line px-3" />
                  </label>
                  <label className="text-sm font-semibold">
                    Unit
                    <select name="unit" defaultValue={goal.unit} className="mt-1 w-full min-h-11 rounded-2xl border border-line px-3">
                      <option value="USD">Dollars</option>
                      <option value="visits">Visits</option>
                      <option value="patients">Patients</option>
                      <option value="count">Count</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold">
                    Period
                    <select name="window" defaultValue={goal.window} className="mt-1 w-full min-h-11 rounded-2xl border border-line px-3">
                      <option value="month">This month</option>
                      <option value="quarter">This quarter</option>
                      <option value="year">This year</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold">
                    Counts from
                    <select name="statSource" defaultValue={goal.statSource || ""} className="mt-1 w-full min-h-11 rounded-2xl border border-line px-3">
                      <option value="collections">Weekly collections</option>
                      <option value="visits">Weekly visits</option>
                      <option value="new_patients">Weekly new patients</option>
                      <option value="reactivations">Weekly reactivations</option>
                    </select>
                  </label>
                  <input type="hidden" name="deadline" value={goal.deadline || ""} />
                  <button type="submit" data-testid={goal.key === "collections-month" ? "goal-save" : undefined} disabled={pending} className="min-h-11 rounded-full bg-accent font-semibold text-white">
                    Save goal
                  </button>
                </form>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-serif text-3xl">Milestones</h2>
        <h3 className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Next up</h3>
        <ul className="mt-2 space-y-2" data-testid="milestone-next">
          {stand.nextUp.length === 0 ? <li className="text-sm text-muted">Nothing waiting.</li> : null}
          {stand.nextUp.map((milestone) => (
            <li key={milestone.key} className="rounded-3xl border border-line bg-card px-3 py-3">
              <p className="font-semibold">{milestone.title}</p>
              <p className="text-sm text-muted">
                {milestone.current} of {milestone.target} · {milestone.remaining} to go
                {milestone.isSample || milestone.usingSample ? " · Sample" : ""}
              </p>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide text-muted">Reached</h3>
        <ul className="mt-2 space-y-2" data-testid="milestone-reached">
          {stand.reached.length === 0 ? <li className="text-sm text-muted">None reached yet.</li> : null}
          {stand.reached.map((milestone) => (
            <li key={milestone.key} className="rounded-3xl bg-soft px-3 py-3">
              <p className="font-semibold">{milestone.title}</p>
              <p className="text-sm">
                {milestone.current} of {milestone.target}
                {milestone.celebrated ? " · Celebrated" : ""}
                {milestone.isSample || milestone.usingSample ? " · Sample count, not a named patient" : ""}
              </p>
              {!milestone.celebrated ? (
                <button type="button" className="mt-2 min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white" onClick={() => celebrate(milestone.key)}>
                  Mark celebrated
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-card border border-line bg-card p-4 shadow-card">
        <h2 className="font-serif text-2xl">Enter this week's totals</h2>
        <p className="mt-1 text-sm text-muted">Visits, new patients, reactivations, and collections. Do not type names or health details.</p>
        <form
          className="mt-3 grid grid-cols-2 gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            saveWeek(new FormData(event.currentTarget));
          }}
        >
          <Field name="visits" label="Visits" testId="week-visits" defaultValue={stand.thisWeek.isSample ? null : stand.thisWeek.visits} />
          <Field name="newPatients" label="New patients" testId="week-new" defaultValue={stand.thisWeek.isSample ? null : stand.thisWeek.newPatients} />
          <Field name="reactivations" label="Reactivations" testId="week-react" defaultValue={stand.thisWeek.isSample ? null : stand.thisWeek.reactivations} />
          <Field name="collections" label="Collections $" testId="week-collections" defaultValue={stand.thisWeek.isSample ? null : stand.thisWeek.collections} />
          <Field name="collectionsGoal" label="Week goal $" testId="week-goal" defaultValue={stand.thisWeek.isSample ? null : stand.thisWeek.collectionsGoal} />
          <button type="submit" data-testid="week-save" disabled={pending} className="col-span-2 min-h-11 rounded-full bg-accent font-semibold text-white">
            Save this week
          </button>
        </form>
        {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
        {money ? <p className="mt-2 text-xs text-muted">Saving a real week replaces sample weeks inside each goal's period.</p> : null}
      </section>

      <GhlPanel ghl={ghl} />
    </div>
  );
}

function Stat({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="rounded-2xl bg-soft px-3 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-lg font-semibold" data-testid={testId}>
        {value}
      </dd>
    </div>
  );
}

function Field({ name, label, testId, defaultValue }: { name: string; label: string; testId: string; defaultValue: number | null | undefined }) {
  return (
    <label className="text-sm font-semibold">
      {label}
      <input name={name} data-testid={testId} inputMode="decimal" defaultValue={defaultValue ?? ""} className="mt-1 w-full min-h-11 rounded-2xl border border-line px-3" />
    </label>
  );
}

function GhlPanel({ ghl }: { ghl: GhlSnapshot }) {
  return (
    <section className="rounded-card border border-line bg-card p-4" data-testid="ghl-status">
      <h2 className="font-serif text-2xl">GoHighLevel</h2>
      {!ghl.configured ? (
        <p className="mt-2 text-sm leading-6">
          Not connected. Weekly stats above stay manual or sample until a private integration key is added on the server. The app only reads counts and Social Planner posts. It does not write to GoHighLevel and it does not store contact records.
        </p>
      ) : (
        <div className="mt-2 text-sm leading-6">
          <p>Read-only · location {ghl.locationId}</p>
          <p>Contacts: {ghl.contactsTotal ?? "unavailable"}</p>
          <p>New contacts this week: {ghl.newContactsThisWeek ?? "unavailable"}</p>
          <p>Open opportunities: {ghl.openOpportunities ?? "unavailable"}</p>
          {ghl.errors.map((error) => (
            <p key={error} className="text-warn">
              {error}
            </p>
          ))}
          {ghl.posts.length > 0 ? (
            <ul className="mt-2 space-y-2">
              {ghl.posts.map((post) => (
                <li key={post.id} className="rounded-2xl bg-soft px-3 py-2">
                  <span className="font-semibold">
                    {post.status} · {post.platform || "platform"} · {post.kind || "post"}
                  </span>
                  {post.summary ? <span className="mt-1 block">{post.summary}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2">No Social Planner posts returned.</p>
          )}
        </div>
      )}
    </section>
  );
}

function showCount(value: number | null, entered: boolean) {
  if (!entered || value == null) return "—";
  return String(value);
}

function moneyText(value: number | null) {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function tone(state: string) {
  if (state === "reached" || state === "ahead") return "bg-soft text-good";
  if (state === "behind") return "bg-butter text-warn";
  return "bg-soft text-ink";
}
