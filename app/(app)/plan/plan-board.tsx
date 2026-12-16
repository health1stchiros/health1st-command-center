"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ASSIGNEES, POSTING_WINDOWS } from "@/lib/clinic";
import type { GhlPost } from "@/lib/ghl";
import type { ReviewCard } from "@/lib/review";
import { formatShort, formatTimeCt } from "@/lib/time";

const OPEN = new Set(["planned", "needs_review", "edited", "approved", "edits_requested", "scheduled"]);

export function PlanBoard({
  items,
  ideas,
  days,
  today,
  ghlConnected,
  ghlPosts,
}: {
  items: ReviewCard[];
  ideas: { id: string; text: string; isSample: boolean }[];
  days: string[];
  today: string;
  ghlConnected: boolean;
  ghlPosts: GhlPost[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"queue" | "calendar" | "team">("queue");
  const [error, setError] = useState("");
  const open = items.filter((item) => OPEN.has(item.currentStatus) || (item.incomplete && item.currentStatus !== "denied"));

  async function post(body: Record<string, unknown>) {
    setError("");
    const response = await fetch("/api/plan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error || "Could not save.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-full bg-soft p-1">
        {(["queue", "calendar", "team"] as const).map((id) => (
          <button key={id} type="button" className={`min-h-11 rounded-full text-sm font-semibold capitalize ${tab === id ? "bg-card shadow-card" : "text-muted"}`} onClick={() => setTab(id)}>
            {id === "team" ? "Who" : id}
          </button>
        ))}
      </div>
      {error ? <p className="mb-3 text-sm text-bad">{error}</p> : null}

      {tab === "queue" ? (
        <div className="space-y-2">
          {open.map((item) => (
            <article key={item.postKey} className="rounded-3xl border border-line bg-card px-3 py-3">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{item.title}</h2>
                {item.isSample ? <span className="text-xs font-semibold text-warn">Sample</span> : null}
              </div>
              <p className="mt-1 text-sm text-muted">
                {item.plannedDate ? formatShort(item.plannedDate) : "No date"} · {formatTimeCt(item.plannedTimeCt) || "Time open"} · {item.assignee || "Unassigned"} · {statusLabel(item)}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <label className="text-xs font-semibold">
                  Assign
                  <select
                    className="ml-1 min-h-11 rounded-full border border-line bg-card px-2"
                    defaultValue={item.assignee || "Unassigned"}
                    onChange={(event) => post({ action: "assign", postKey: item.postKey, assignee: event.target.value })}
                  >
                    {ASSIGNEES.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
                {item.currentStatus === "planned" ? (
                  <button type="button" className="min-h-11 rounded-full bg-accent px-3 text-sm font-semibold text-white" onClick={() => post({ action: "ready", postKey: item.postKey })}>
                    Send for approval
                  </button>
                ) : null}
              </div>
            </article>
          ))}
          <form
            className="rounded-card border border-line bg-card p-4"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const platforms = ["instagram", "facebook", "tiktok"].filter((name) => form.get(name) === "on");
              post({
                title: form.get("title"),
                plannedDate: form.get("plannedDate"),
                plannedTimeCt: form.get("plannedTimeCt"),
                assignee: form.get("assignee"),
                format: form.get("format"),
                notes: form.get("notes"),
                platforms,
              });
              event.currentTarget.reset();
            }}
          >
            <h2 className="font-serif text-2xl">Add to the queue</h2>
            <input name="title" required placeholder="Working title" className="mt-2 w-full min-h-11 rounded-2xl border border-line px-3" />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input name="plannedDate" type="date" defaultValue={today} className="min-h-11 rounded-2xl border border-line px-3" />
              <select name="plannedTimeCt" className="min-h-11 rounded-2xl border border-line px-3">
                {POSTING_WINDOWS.map((time) => (
                  <option key={time} value={time}>
                    {time} CT
                  </option>
                ))}
              </select>
            </div>
            <select name="assignee" className="mt-2 w-full min-h-11 rounded-2xl border border-line px-3">
              {ASSIGNEES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <select name="format" className="mt-2 w-full min-h-11 rounded-2xl border border-line px-3">
              <option value="reel">Reel</option>
              <option value="carousel">Carousel</option>
              <option value="story">Story</option>
              <option value="single">Single image</option>
            </select>
            <textarea name="notes" rows={2} placeholder="Notes. No patient names or health details." className="mt-2 w-full rounded-2xl border border-line p-3" />
            <div className="mt-2 flex gap-3 text-sm">
              <label><input type="checkbox" name="instagram" defaultChecked /> Instagram</label>
              <label><input type="checkbox" name="facebook" defaultChecked /> Facebook</label>
              <label><input type="checkbox" name="tiktok" /> TikTok</label>
            </div>
            <button type="submit" className="mt-3 min-h-11 w-full rounded-full bg-accent font-semibold text-white">
              Add task
            </button>
          </form>
        </div>
      ) : null}

      {tab === "calendar" ? (
        <div className="space-y-3">
          <p className="text-xs text-muted">Sample posting windows are 7:30 AM, 12:30 PM, and 7:30 PM CT until the clinic sets its own.</p>
          {days.map((day) => {
            const rows = items.filter((item) => item.plannedDate === day && item.currentStatus !== "denied");
            return (
              <section key={day}>
                <h2 className="text-sm font-semibold">{formatShort(day)}{day === today ? " · today" : ""}</h2>
                {rows.length === 0 ? <p className="text-sm text-muted">Open</p> : null}
                {rows.map((item) => (
                  <p key={item.postKey} className="text-sm">
                    {formatTimeCt(item.plannedTimeCt)} {item.title} · {item.assignee || "Unassigned"}
                    {item.isSample ? " · Sample" : ""}
                  </p>
                ))}
              </section>
            );
          })}
          <section className="rounded-3xl border border-line bg-card p-3">
            <h2 className="font-semibold">Social Planner</h2>
            {!ghlConnected ? (
              <p className="mt-1 text-sm text-muted">GoHighLevel posts will show here after the private integration key is added. The queue above is the clinic's own plan.</p>
            ) : ghlPosts.length === 0 ? (
              <p className="mt-1 text-sm">No posts returned.</p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {ghlPosts.map((post) => (
                  <li key={post.id}>
                    {post.status} · {post.platform || "platform"} · {post.summary || "No caption preview"}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {tab === "team" ? (
        <div className="space-y-3">
          {ASSIGNEES.map((name) => {
            const rows = open.filter((item) => (item.assignee || "Unassigned") === name);
            return (
              <section key={name} className="rounded-3xl border border-line bg-card p-3">
                <h2 className="font-semibold">{name}</h2>
                {rows.length === 0 ? <p className="text-sm text-muted">Nothing open.</p> : null}
                <ul className="mt-1 text-sm">
                  {rows.map((item) => (
                    <li key={item.postKey}>
                      {item.title} · {statusLabel(item)}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : null}

      <section className="mt-4">
        <h2 className="font-serif text-2xl">Idea bank</h2>
        <ul className="mt-2 space-y-2">
          {ideas.map((idea) => (
            <li key={idea.id} className="flex items-start justify-between gap-2 rounded-2xl bg-card px-3 py-2 text-sm">
              <span>
                {idea.text} {idea.isSample ? <em className="text-warn">Sample</em> : null}
              </span>
              <button type="button" className="min-h-11 shrink-0 text-sm font-semibold text-accent-deep" onClick={() => post({ action: "idea-used", id: idea.id })}>
                Used
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            post({ action: "idea", text: form.get("text") });
            event.currentTarget.reset();
          }}
        >
          <input name="text" placeholder="Park an idea" className="min-h-11 flex-1 rounded-full border border-line px-3" />
          <button type="submit" className="min-h-11 rounded-full bg-accent px-4 font-semibold text-white">
            Save
          </button>
        </form>
      </section>
    </div>
  );
}

function statusLabel(item: ReviewCard) {
  if (item.incomplete) return item.missingReason || "Still building";
  if (item.currentStatus === "edits_requested") return "Edits requested";
  if (item.progress === "in_progress") return "In progress";
  if (item.progress === "done") return "Done";
  return item.currentStatus.replaceAll("_", " ");
}
