"use client";

import { useMemo, useState } from "react";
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
  if (tab === "pending") return item.currentStatus === "needs_review" || item.currentStatus === "edited";
  if (tab === "needs_edits") return item.currentStatus === "needs_edits" || item.currentStatus === "edits_requested";
  if (tab === "approved") return item.currentStatus === "approved";
  if (tab === "scheduled") return item.currentStatus === "scheduled" || item.currentStatus === "posted";
  return item.currentStatus === "denied";
}

export function InboxBoard({ items: initial, initialKey }: { items: ReviewCard[]; initialKey: string | null }) {
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<Tab>("pending");
  const visible = useMemo(() => items.filter((item) => !item.isSample && inTab(item, tab)), [items, tab]);

  function replace(next: ReviewCard) {
    setItems((current) => current.map((item) => (item.postKey === next.postKey ? next : item)));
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
              onClick={() => setTab(entry.id)}
            >
              {entry.label} · {count}
            </button>
          );
        })}
      </div>
      {visible.length === 0 ? <p className="rounded-card border border-line bg-card p-4 text-sm">Nothing in this tab.</p> : null}
      <div className="space-y-4">
        {visible.map((card) => (
          <InboxCard key={card.postKey} card={card} focused={card.postKey === initialKey} onChange={replace} />
        ))}
      </div>
    </div>
  );
}

function InboxCard({ card, focused, onChange }: { card: ReviewCard; focused: boolean; onChange: (card: ReviewCard) => void }) {
  const [editing, setEditing] = useState(false);
  const [denying, setDenying] = useState(false);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const code = card.postKey.replace(/^dec21-/, "").toUpperCase();

  async function decide(decision: "approve" | "deny" | "edit", editNote?: string) {
    setPending(true);
    setError("");
    const response = await fetch(`/api/review/items/${encodeURIComponent(card.postKey)}/decision`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decision, editNote }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string; item?: ReviewCard } | null;
    setPending(false);
    if (!response.ok || !body?.item) {
      setError(body?.error || "Could not save that.");
      return;
    }
    onChange(body.item);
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
      {card.currentStatus === "approved" && card.approvedAt ? (
        <p className="mt-3 rounded-full bg-good px-3 py-1 text-sm font-semibold text-white" data-testid="approved-badge">
          Approved · {new Date(card.approvedAt).toLocaleString("en-US", { timeZone: "America/Chicago" })}
        </p>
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
