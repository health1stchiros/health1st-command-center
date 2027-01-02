"use client";

import { useEffect, useMemo, useState } from "react";
import { MediaPreview } from "@/components/media-preview";
import type { ReviewCard } from "@/lib/review";

const TABS = [
  { id: "pending", label: "Pending" },
  { id: "needs_edits", label: "Needs Edits" },
  { id: "approved", label: "Approved" },
  { id: "scheduled", label: "Scheduled" },
  { id: "denied", label: "Denied" },
  { id: "all", label: "All" },
] as const;

type Tab = (typeof TABS)[number]["id"];

function inTab(item: ReviewCard, tab: Tab) {
  if (tab === "all") return true;
  if (tab === "pending") return !item.needsFilming && (item.currentStatus === "needs_review" || item.currentStatus === "edited");
  if (tab === "needs_edits") return item.currentStatus === "needs_edits" || item.currentStatus === "edits_requested";
  if (tab === "approved") return item.currentStatus === "approved";
  if (tab === "scheduled") return item.currentStatus === "scheduled" || item.currentStatus === "posted";
  return item.currentStatus === "denied";
}

export function InboxBoard({ items: initial, initialKey }: { items: ReviewCard[]; initialKey: string | null }) {
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<Tab>("pending");
  const [listView, setListView] = useState(false);
  const visible = useMemo(() => items.filter((item) => !item.isSample && inTab(item, tab)), [items, tab]);
  const start = Math.max(0, visible.findIndex((item) => item.postKey === initialKey));
  const [index, setIndex] = useState(start < 0 ? 0 : start);
  const [toast, setToast] = useState("");
  const [undoKey, setUndoKey] = useState<string | null>(null);
  const [jumpKey, setJumpKey] = useState<string | null>(null);

  useEffect(() => {
    if (!jumpKey) return;
    const found = visible.findIndex((item) => item.postKey === jumpKey);
    if (found >= 0) setIndex(found);
    setJumpKey(null);
  }, [jumpKey, visible]);
  const current = visible[Math.min(index, Math.max(0, visible.length - 1))] ?? null;

  function replace(next: ReviewCard) {
    setItems((currentItems) => currentItems.map((item) => (item.postKey === next.postKey ? next : item)));
  }

  function decided(next: ReviewCard, message: string) {
    replace(next);
    setUndoKey(next.postKey);
    setToast(message);
    if (next.currentStatus === "needs_edits" || next.currentStatus === "edits_requested") {
      setTab("needs_edits");
      setJumpKey(next.postKey);
      return;
    }
    setIndex((value) => value);
  }

  return (
    <div>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1" role="tablist">
        {TABS.map((entry) => {
          const count = items.filter((item) => !item.isSample && inTab(item, entry.id)).length;
          return (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id}
              data-testid={`tab-${entry.id}`}
              className={`min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold ${tab === entry.id ? "bg-accent text-white" : "border border-line bg-card"}`}
              onClick={() => {
                setTab(entry.id);
                setIndex(0);
              }}
            >
              {entry.label} · {count}
            </button>
          );
        })}
      </div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold" data-testid="review-progress">
          {visible.length === 0 ? "0 of 0" : `${Math.min(index, visible.length - 1) + 1} of ${visible.length}`}
        </p>
        <button type="button" className="min-h-11 rounded-full border border-line px-3 text-sm font-semibold" onClick={() => setListView((value) => !value)}>
          {listView ? "One at a time" : "View full list"}
        </button>
      </div>
      {toast ? (
        <p className="mb-3 rounded-2xl bg-soft px-3 py-2 text-sm font-semibold" data-testid="decision-toast">
          {toast}{" "}
          {undoKey ? (
            <button
              type="button"
              className="font-semibold text-accent-deep"
              onClick={() => {
                setTab("all");
                setListView(false);
                setJumpKey(undoKey);
              }}
            >
              Jump back
            </button>
          ) : null}
        </p>
      ) : null}
      {visible.length === 0 ? <p className="rounded-card border border-line bg-card p-4 text-sm">Nothing in this tab.</p> : null}
      {listView ? (
        <div className="space-y-4">
          {visible.map((card) => (
            <InboxCard key={card.postKey} card={card} focused={card.postKey === initialKey} onChange={replace} onDecided={decided} />
          ))}
        </div>
      ) : current ? (
        <div>
          <InboxCard key={current.postKey} card={current} focused onChange={replace} onDecided={decided} />
          <div className="mt-3 flex gap-2">
            <button type="button" data-testid="card-prev" className="min-h-11 flex-1 rounded-full border border-line font-semibold" disabled={index <= 0} onClick={() => setIndex((value) => Math.max(0, value - 1))}>
              Previous
            </button>
            <button type="button" data-testid="card-next" className="min-h-11 flex-1 rounded-full border border-line font-semibold" disabled={index >= visible.length - 1} onClick={() => setIndex((value) => Math.min(visible.length - 1, value + 1))}>
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function saveErrorText(
  status: number,
  raw: string,
  body: { error?: string; message?: string; stack?: string[] } | null,
) {
  const message = body?.message || body?.error || (raw.trim().startsWith("<") ? "The server returned a page instead of a save result." : raw.trim() || "No response body.");
  return `Could not save (${status}): ${message}`;
}

function InboxCard({
  card,
  focused,
  onChange,
  onDecided,
}: {
  card: ReviewCard;
  focused: boolean;
  onChange: (card: ReviewCard) => void;
  onDecided: (card: ReviewCard, message: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [denying, setDenying] = useState(false);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [pickDay, setPickDay] = useState("");
  const [pickTime, setPickTime] = useState("12:00");
  const code = card.postKey.replace(/^dec21-/, "").toUpperCase();

  async function moveBack() {
    if (!window.confirm("Move this post back to the Inbox? If it is scheduled in GoHighLevel, that scheduled post will be removed first.")) return;
    setPending(true);
    setError("");
    const response = await fetch(`/api/review/items/${encodeURIComponent(card.postKey)}/unapprove`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: { accept: "application/json" },
    });
    const raw = await response.text();
    let body: { error?: string; message?: string; item?: ReviewCard } | null = null;
    try {
      body = raw ? (JSON.parse(raw) as { error?: string; message?: string; item?: ReviewCard }) : null;
    } catch {
      body = null;
    }
    setPending(false);
    if (!response.ok || !body?.item) {
      const detail = saveErrorText(response.status, raw, body);
      setError(detail);
      onDecided(card, detail);
      return;
    }
    onChange(body.item);
    onDecided(body.item, body.message || "Moved back to the Inbox.");
  }

  async function schedule(auto: boolean) {
    setPending(true);
    setError("");
    let response = await fetch(`/api/review/items/${encodeURIComponent(card.postKey)}/schedule`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(auto ? { auto: true } : { day: pickDay, time: pickTime }),
    });
    let raw = await response.text();
    if (!raw.trim().startsWith("{")) {
      const form = new URLSearchParams(auto ? { auto: "1" } : { day: pickDay, time: pickTime });
      const retry = await fetch(`/api/review/items/${encodeURIComponent(card.postKey)}/schedule`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
        body: form,
      });
      raw = await retry.text();
      if (!retry.ok || !raw.trim().startsWith("{")) {
        setPending(false);
        setError("Could not schedule this post.");
        return;
      }
      response = retry;
    }
    let body: { error?: string; message?: string; item?: ReviewCard } | null = null;
    try {
      body = raw ? (JSON.parse(raw) as { error?: string; message?: string; item?: ReviewCard }) : null;
    } catch {
      body = null;
    }
    setPending(false);
    if (!response.ok || !body?.item) {
      setError(body?.error || "Could not schedule this post.");
      return;
    }
    onChange(body.item);
    onDecided(body.item, body.message || "Scheduled.");
  }

  async function decide(decision: "approve" | "deny" | "edit", editNote?: string) {
    setPending(true);
    setError("");
    const payload = JSON.stringify({ decision, editNote: editNote ?? "" });
    const headers = { "content-type": "application/json", accept: "application/json" };
    let response = await fetch(`/api/review/items/${encodeURIComponent(card.postKey)}/decision`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers,
      body: payload,
    });
    let raw = await response.text();
    if (!raw.trim().startsWith("{")) {
      const form = new URLSearchParams({ postKey: card.postKey, decision, editNote: editNote ?? "" });
      response = await fetch("/api/inbox", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
        body: form,
      });
      raw = await response.text();
    }
    let body: { error?: string; message?: string; stack?: string[]; item?: ReviewCard } | null = null;
    try {
      body = raw ? (JSON.parse(raw) as { error?: string; message?: string; stack?: string[]; item?: ReviewCard }) : null;
    } catch {
      body = null;
    }
    setPending(false);
    if (!response.ok || !body?.item) {
      const detail = saveErrorText(response.status, raw, body);
      setError(detail);
      onDecided(card, detail);
      return;
    }
    onChange(body.item);
    onDecided(
      body.item,
      decision === "approve" ? body.message || "Approved." : decision === "deny" ? "Denied." : "Edit note saved.",
    );
    setEditing(false);
    setDenying(false);
    setNote("");
  }

  return (
    <article id={card.postKey} className={`rounded-card border bg-card p-4 shadow-card ${focused ? "border-accent" : "border-line"}`} data-testid="inbox-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-soft px-2 py-1 text-xs font-semibold">{code}</span>
        {card.readiness ? (
          <span className={`rounded-full px-2 py-1 text-xs font-semibold ${card.readiness === "Ready to approve" ? "bg-good text-white" : "bg-butter"}`}>
            {card.readiness}
          </span>
        ) : null}
        <StatusBadge status={card.currentStatus} />
      </div>
      <h2 className="mt-2 font-serif text-3xl leading-tight" data-testid="card-title">
        {card.title}
      </h2>
      <p className="mt-1 text-sm text-muted">
        {[card.format, card.platforms.join(" · "), card.suggestedSchedule].filter(Boolean).join(" · ")}
      </p>
      <div className="mt-2 flex flex-wrap gap-2" data-testid="formula-tags">
        {card.purpose ? <span className="rounded-full bg-soft px-2 py-1 text-xs font-semibold">Purpose · {card.purpose}</span> : null}
        {card.authorityAngle ? <span className="rounded-full bg-soft px-2 py-1 text-xs font-semibold">Authority · {card.authorityAngle}</span> : null}
        {card.offer ? <span className="rounded-full bg-soft px-2 py-1 text-xs font-semibold">Offer · {card.offer}</span> : null}
        {card.cta ? <span className="rounded-full bg-soft px-2 py-1 text-xs font-semibold">CTA · {card.cta}</span> : null}
        {card.format ? <span className="rounded-full bg-soft px-2 py-1 text-xs font-semibold">Format · {card.format}</span> : null}
        {card.needsFilming ? <span className="rounded-full bg-butter px-2 py-1 text-xs font-semibold">Needs filming</span> : null}
        {card.badges.filter((badge) => /hold/i.test(badge)).map((badge) => (
          <span key={badge} className="rounded-full bg-bad px-2 py-1 text-xs font-semibold text-white">{badge}</span>
        ))}
      </div>
      {card.filmingBrief ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{card.filmingBrief}</p> : null}
      {card.readinessNote ? <p className="mt-2 rounded-2xl bg-butter px-3 py-2 text-sm">{card.readinessNote}</p> : null}
      <MediaPreview media={card.media} title={card.title} />
      {card.hook ? (
        <p className="mt-3 text-sm">
          <span className="font-semibold">On-screen hook: </span>
          {card.hook}
        </p>
      ) : null}
      {card.script ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{card.script}</p> : null}
      {card.caption ? <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{card.caption}</p> : null}
      {card.keyword ? (
        <p className="mt-2 text-sm">
          <span className="font-semibold">Suggested keyword: </span>
          {card.keyword}
        </p>
      ) : null}
      {card.cta ? (
        <p className="mt-1 text-sm">
          <span className="font-semibold">CTA: </span>
          {card.cta}
        </p>
      ) : null}
      {card.notes ? <p className="mt-2 text-sm text-muted">{card.notes}</p> : null}
      {card.currentStatus === "scheduled" && card.scheduledFor ? (
        <p className="mt-3 rounded-2xl bg-good px-3 py-2 text-sm font-semibold text-white" data-testid="scheduled-badge">
          Scheduled · {new Date(card.scheduledFor).toLocaleString("en-US", { timeZone: "America/Chicago" })}
          {card.scheduledPlatforms.length ? ` · ${card.scheduledPlatforms.join(", ")}` : ""}
        </p>
      ) : null}
      {card.scheduleReason ? (
        <p className="mt-2 text-sm" data-testid="schedule-reason">
          {card.suggestedSchedule ? `${card.suggestedSchedule}. ` : ""}
          {card.scheduleReason}
        </p>
      ) : null}
      {card.currentStatus === "approved" && card.approvedAt ? (
        <p className="mt-3 rounded-full bg-good px-3 py-1 text-sm font-semibold text-white" data-testid="approved-badge">
          {card.progress === "queued" ? "Approved – queued for scheduling" : "Approved"}
          {card.scheduledFor ? ` · ${new Date(card.scheduledFor).toLocaleString("en-US", { timeZone: "America/Chicago" })}` : ` · ${new Date(card.approvedAt).toLocaleString("en-US", { timeZone: "America/Chicago" })}`}
        </p>
      ) : null}
      {card.scheduleError ? (
        <p className="mt-3 rounded-2xl bg-bad px-3 py-2 text-sm font-semibold text-white" data-testid="schedule-error">
          {card.scheduleError}
        </p>
      ) : null}
      {card.currentStatus === "approved" || card.currentStatus === "scheduled" ? (
        <button
          type="button"
          data-testid="move-back"
          disabled={pending}
          className="mt-3 min-h-11 w-full rounded-full border border-line font-semibold"
          onClick={() => void moveBack()}
        >
          Move back to Inbox
        </button>
      ) : null}
      {card.currentStatus === "approved" && (card.itemType === "post" || card.itemType === "reel") ? (
        <div className="mt-3 flex flex-col gap-2" data-testid="schedule-override">
          <button
            type="button"
            data-testid="schedule-now"
            disabled={pending}
            className="min-h-11 rounded-full bg-accent font-semibold text-white"
            onClick={() => void schedule(true)}
          >
            Schedule now
          </button>
          <label className="text-sm font-semibold">
            Pick a time
            <span className="mt-1 flex gap-2">
              <input type="date" value={pickDay} onChange={(event) => setPickDay(event.target.value)} className="min-h-11 flex-1 rounded-2xl border border-line px-3" />
              <input type="time" value={pickTime} onChange={(event) => setPickTime(event.target.value)} className="min-h-11 rounded-2xl border border-line px-3" />
            </span>
          </label>
          <button type="button" data-testid="schedule-picked" disabled={pending || !pickDay} className="min-h-11 rounded-full border border-line font-semibold" onClick={() => void schedule(false)}>
            Schedule at this time
          </button>
        </div>
      ) : null}
      {card.editNote && (card.currentStatus === "needs_edits" || card.currentStatus === "edits_requested" || card.currentStatus === "denied") ? (
        <p className="mt-3 rounded-2xl bg-soft px-3 py-2 text-sm">
          <span className="font-semibold">{card.currentStatus === "denied" ? "Deny reason: " : "Edit note: "}</span>
          {card.editNote}
        </p>
      ) : null}
      {card.currentStatus === "needs_review" || card.currentStatus === "edited" || card.currentStatus === "needs_edits" ? (
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" data-testid="approve" disabled={pending} className="min-h-11 rounded-full bg-good font-semibold text-white" onClick={() => void decide("approve")}>
            Approve
          </button>
          <button type="button" data-testid="deny" disabled={pending} className="min-h-11 rounded-full bg-bad font-semibold text-white" onClick={() => setDenying(true)}>
            Deny
          </button>
          <button type="button" data-testid="suggest-edit" className="min-h-11 rounded-full border border-line font-semibold" onClick={() => setEditing(true)}>
            Suggest edits
          </button>
        </div>
      ) : null}
      {denying ? (
        <form
          className="mt-3"
          onSubmit={(event) => {
            event.preventDefault();
            void decide("deny", reason);
          }}
        >
          <label className="text-sm font-semibold">
            Reason, optional
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 w-full rounded-2xl border border-line p-3" rows={2} />
          </label>
          <button type="submit" disabled={pending} className="mt-2 min-h-11 w-full rounded-full bg-bad font-semibold text-white">
            Save deny
          </button>
        </form>
      ) : null}
      {editing ? (
        <form
          className="mt-3"
          onSubmit={(event) => {
            event.preventDefault();
            void decide("edit", note);
          }}
        >
          <label className="text-sm font-semibold">
            What should change?
            <textarea data-testid="edit-note" value={note} onChange={(event) => setNote(event.target.value)} className="mt-1 w-full rounded-2xl border border-line p-3" rows={3} />
          </label>
          <button type="submit" data-testid="save-edit" disabled={pending || !note.trim()} className="mt-2 min-h-11 w-full rounded-full bg-accent font-semibold text-white disabled:opacity-50">
            Save edit note
          </button>
        </form>
      ) : null}
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
    </article>
  );
}

function StatusBadge({ status }: { status: string }) {
  const label =
    status === "approved"
      ? "Approved"
      : status === "denied"
        ? "Denied"
        : status === "needs_edits" || status === "edits_requested"
          ? "Needs edits"
          : status === "scheduled" || status === "posted"
            ? "Scheduled"
            : "Pending";
  return <span className="rounded-full border border-line px-2 py-1 text-xs font-semibold">{label}</span>;
}
