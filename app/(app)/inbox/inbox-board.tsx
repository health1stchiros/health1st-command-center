"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { rememberedName } from "@/components/remembered-name";
import { safeLink } from "@/lib/links";
import type { ReviewCard } from "@/lib/review";
import { formatShort, formatTimeCt } from "@/lib/time";

const TABS = [
  { id: "needs_review", label: "Needs review" },
  { id: "approved", label: "Approved" },
  { id: "denied", label: "Denied" },
] as const;

const FILTERS = [
  { id: "all", label: "All" },
  { id: "posts", label: "Posts" },
  { id: "emails", label: "Emails" },
  { id: "docs", label: "Docs" },
  { id: "questions", label: "Questions" },
] as const;

type Tab = (typeof TABS)[number]["id"];
type Filter = (typeof FILTERS)[number]["id"];

export function InboxBoard({ items: initial, initialKey }: { items: ReviewCard[]; initialKey: string | null }) {
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<Tab>("needs_review");
  const [filter, setFilter] = useState<Filter>("all");
  const [index, setIndex] = useState(0);
  const [focus, setFocus] = useState<string | null>(initialKey);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const startX = useRef(0);

  useEffect(() => {
    setItems(initial);
  }, [initial]);

  const building = items.filter((item) => item.incomplete);
  const visible = useMemo(() => {
    return items
      .filter((item) => !item.incomplete)
      .filter((item) => inTab(item, tab))
      .filter((item) => inFilter(item, filter))
      .sort(sortCards);
  }, [items, tab, filter]);

  useEffect(() => {
    if (!focus) return;
    const found = visible.findIndex((item) => item.postKey === focus);
    if (found >= 0) setIndex(found);
  }, [focus, visible]);

  const card = visible[Math.min(index, Math.max(0, visible.length - 1))] ?? null;
  const originalHref = safeLink(card?.originalTakeUrl);
  const linkHref = safeLink(card?.link);
  const waiting = items.filter((item) => item.currentStatus === "approved" && (!item.progress || item.progress === "approved")).length;

  async function decide(decision: string, extra?: { editNote?: string; chosenOption?: string }) {
    if (!card) return;
    setPending(true);
    setError("");
    const response = await fetch(`/api/review/items/${encodeURIComponent(card.postKey)}/decision`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decision, label: rememberedName(), ...extra }),
    });
    const body = (await response.json().catch(() => null)) as { message?: string; error?: string; item?: ReviewCard } | null;
    setPending(false);
    if (!response.ok || !body?.item) {
      setError(body?.error || "Could not save that.");
      return;
    }
    setItems((current) => current.map((item) => (item.postKey === body.item!.postKey ? { ...item, ...body.item } : item)));
    setMessage(body.message || "Saved.");
    setConfirming(false);
    setEditing(false);
    setNote("");
    if (body.item.currentStatus === "approved" || body.item.currentStatus === "edits_requested" || body.item.currentStatus === "posted") {
      setTab("approved");
      setFocus(body.item.postKey);
    } else if (body.item.currentStatus === "denied") {
      setTab("denied");
      setFocus(body.item.postKey);
    } else {
      setFocus(body.item.postKey);
    }
  }

  function go(delta: number) {
    setFocus(null);
    setConfirming(false);
    setEditing(false);
    setIndex((current) => Math.min(visible.length - 1, Math.max(0, current + delta)));
  }

  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-full bg-soft p-1" role="tablist">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            data-testid={`tab-${entry.id}`}
            className={`min-h-11 rounded-full text-xs font-semibold ${tab === entry.id ? "bg-card text-ink shadow-card" : "text-muted"}`}
            onClick={() => {
              setTab(entry.id);
              setIndex(0);
              setFocus(null);
              setConfirming(false);
              setEditing(false);
            }}
          >
            {entry.label}
            {entry.id === "approved" && waiting > 0 ? ` · ${waiting}` : ""}
          </button>
        ))}
      </div>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            data-testid={`filter-${entry.id}`}
            className={`min-h-11 shrink-0 rounded-full px-3 text-sm ${filter === entry.id ? "bg-accent text-white" : "border border-line bg-card"}`}
            onClick={() => {
              setFilter(entry.id);
              setIndex(0);
              setFocus(null);
            }}
          >
            {entry.label}
          </button>
        ))}
      </div>
      {message ? (
        <p className="mb-3 rounded-2xl bg-soft px-3 py-2 text-sm font-semibold text-accent-deep" data-testid="decision-message">
          {message}
        </p>
      ) : null}
      {error ? <p className="mb-3 text-sm text-bad">{error}</p> : null}
      {!card ? (
        <p className="rounded-card border border-line bg-card p-4 text-sm" data-testid="inbox-empty">
          {tab === "needs_review" ? "Nothing is waiting in this filter." : "Nothing in this tab yet."}
        </p>
      ) : (
        <article
          className="rounded-card border border-line bg-card p-4 shadow-card"
          data-testid="inbox-card"
          onTouchStart={(event) => {
            startX.current = event.changedTouches[0]?.clientX ?? 0;
          }}
          onTouchEnd={(event) => {
            const dx = (event.changedTouches[0]?.clientX ?? 0) - startX.current;
            if (dx < -48) go(1);
            if (dx > 48) go(-1);
          }}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span data-testid="card-count">
              {Math.min(index, visible.length - 1) + 1} of {visible.length}
            </span>
            <span>Swipe left or right</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {card.isSample ? <Pill>Sample</Pill> : null}
            <Pill>{labelType(card.itemType)}</Pill>
            {card.teamUpdated && tab === "needs_review" ? <Pill>Updated by the team</Pill> : null}
            {card.currentStatus === "edits_requested" ? <Pill testId="badge-edits">Edits requested</Pill> : null}
            {card.complianceHold ? <Pill>Compliance hold</Pill> : null}
          </div>
          <h2 className="mt-2 font-serif text-3xl leading-tight" data-testid="card-title">
            {card.title}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {[card.format ? `Format: ${card.format}` : null, card.platforms.join(" · "), card.plannedDate ? formatShort(card.plannedDate) : null, formatTimeCt(card.plannedTimeCt)]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {card.badges.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1">
              {card.badges.map((badge) => (
                <span key={badge} className="rounded-full bg-butter px-3 py-1 text-xs font-semibold">
                  {badge}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-3 flex h-36 items-center justify-center rounded-3xl bg-soft text-sm text-muted">
            {card.media[0]
              ? card.media.every((item) => item.url.includes("canva.com"))
                ? "Opens in Canva"
                : "Media attached"
              : card.isSample
                ? "Sample · no clinic photo yet"
                : "Photo not attached yet. See the photo notes."}
          </div>
          {card.hook ? <p className="mt-3 text-sm font-semibold">Hook: {card.hook}</p> : null}
          {card.caption ? (
            <details className="mt-2" open>
              <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Full caption</summary>
              <p className="whitespace-pre-wrap text-sm leading-6">{card.caption}</p>
            </details>
          ) : null}
          {card.cta ? <p className="mt-2 text-sm"><span className="font-semibold">CTA: </span>{card.cta}</p> : null}
          {card.hashtags ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">Hashtags: </span>{card.hashtags}</p> : null}
          {card.audioNote ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">Audio: </span>{card.audioNote}</p> : null}
          {card.googleCopy ? (
            <details className="mt-2">
              <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Google Business version</summary>
              <p className="whitespace-pre-wrap text-sm leading-6">{card.googleCopy}</p>
            </details>
          ) : null}
          {card.script ? (
            <details className="mt-1">
              <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Slides</summary>
              <p className="whitespace-pre-wrap text-sm leading-6">{card.script}</p>
            </details>
          ) : null}
          {card.needsVoiceover ? (
            <p className="mt-2 rounded-2xl bg-butter px-3 py-2 text-sm">This video needs a voiceover. Recording is not built into this version. Read the script, then send the audio to the social coordinator.</p>
          ) : null}
          {card.notes ? <p className="mt-2 text-sm text-muted">Team notes: {card.notes}</p> : null}
          <p className="mt-2 text-sm">
            From {card.ownerAgent || "the team"}
            {card.destination ? ` · Goes to ${card.destination}` : ""}
            {card.assignee ? ` · ${card.assignee}` : ""}
          </p>
          {originalHref ? (
            <a className="mt-1 inline-block text-sm font-semibold text-accent-deep" href={originalHref}>
              Original take
            </a>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2">
            {linkHref ? (
              <a className="inline-flex min-h-11 items-center rounded-full bg-accent px-4 text-sm font-semibold text-white" href={linkHref} target="_blank" rel="noreferrer">
                {linkHref.includes("canva.com") ? "Open in Canva" : "Open link"}
              </a>
            ) : null}
            {card.canvaAlt ? (
              <a className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold" href={card.canvaAlt} target="_blank" rel="noreferrer">
                Alt design in Canva
              </a>
            ) : null}
            {card.media
              .filter((item) => item.url !== linkHref)
              .map((item) => (
                <a key={item.url} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold" href={item.url} target="_blank" rel="noreferrer">
                  {item.type === "gbp" ? "Google version in Canva" : item.type.startsWith("Frame") ? `${item.type} in Canva` : "Open in Canva"}
                </a>
              ))}
          </div>
          {progressLabel(card) ? (
            <p className="mt-3 inline-flex rounded-full bg-soft px-3 py-1 text-sm font-semibold" data-testid="progress-pill">
              {progressLabel(card)}
            </p>
          ) : null}
          {card.editNote && card.currentStatus === "edits_requested" ? <p className="mt-2 text-sm">Edit note: {card.editNote}</p> : null}

          {card.itemType === "question" ? (
            <div className="mt-4 flex flex-col gap-2">
              {card.chosenOption ? <p className="text-sm font-semibold">You picked '{card.chosenOption}'. You can change it.</p> : <p className="text-sm">Needs your answer</p>}
              {card.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={pending}
                  className={`min-h-11 rounded-full px-4 text-sm font-semibold ${card.chosenOption === option ? "bg-accent text-white" : "border border-line"}`}
                  onClick={() => decide("choose", { chosenOption: option })}
                >
                  {option}
                </button>
              ))}
            </div>
          ) : null}

          {card.itemType === "todo" && tab === "needs_review" ? (
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" className="min-h-11 rounded-full bg-accent font-semibold text-white" disabled={pending} onClick={() => decide("todo_done")}>
                Mark done
              </button>
              <button type="button" className="min-h-11 rounded-full border border-line" onClick={() => setEditing(true)}>
                Need help
              </button>
            </div>
          ) : null}

          {card.itemType !== "question" && card.itemType !== "todo" && tab === "needs_review" ? (
            <div className="mt-4 flex flex-col gap-2">
              {card.badges.includes("On hold: release needed") ? null : (
                <button type="button" data-testid="approve" className="min-h-11 rounded-full bg-good font-semibold text-white" onClick={() => setConfirming(true)}>
                  Approve
                </button>
              )}
              <button type="button" data-testid="deny" className="min-h-11 rounded-full bg-bad font-semibold text-white" disabled={pending} onClick={() => decide("deny")}>
                Deny
              </button>
              <button type="button" data-testid="suggest-edit" className="min-h-11 rounded-full border border-line font-semibold" onClick={() => setEditing(true)}>
                Suggest edit
              </button>
            </div>
          ) : null}

          {confirming ? (
            <div className="mt-4 rounded-3xl bg-soft p-3" role="dialog" aria-modal="true">
              <p className="text-sm font-semibold">
                {card.complianceHold ? "This item still needs clinic compliance sign-off. " : ""}
                {card.itemType === "guide" || card.itemType === "landing_page" || card.itemType === "email"
                  ? `Approve this to go live? It will be sent to ${card.ownerAgent || "the owner"} to publish.`
                  : "Approve this post? The team will schedule it to go live."}
              </p>
              <div className="mt-3 flex gap-2">
                <button type="button" data-testid="confirm-approve" disabled={pending} className="min-h-11 flex-1 rounded-full bg-good font-semibold text-white" onClick={() => decide("approve")}>
                  Yes, approve
                </button>
                <button type="button" data-testid="cancel-approve" className="min-h-11 flex-1 rounded-full border border-line" onClick={() => setConfirming(false)}>
                  Not yet
                </button>
              </div>
            </div>
          ) : null}

          {editing ? (
            <form
              className="mt-4"
              onSubmit={(event) => {
                event.preventDefault();
                decide(card.itemType === "todo" ? "todo_help" : "edit", { editNote: note });
              }}
            >
              <label className="text-sm font-semibold" htmlFor="edit-note">
                {card.itemType === "todo" ? "What do you need?" : "What should change?"}
                <textarea
                  id="edit-note"
                  data-testid="edit-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="mt-1 w-full rounded-2xl border border-line p-3"
                  rows={3}
                  placeholder="No patient names or health details."
                />
              </label>
              <button type="submit" data-testid="save-edit" disabled={pending || !note.trim()} className="mt-2 min-h-11 w-full rounded-full bg-accent font-semibold text-white disabled:opacity-50">
                Save note
              </button>
            </form>
          ) : null}

          <div className="mt-4 flex gap-2">
            <button type="button" className="min-h-11 flex-1 rounded-full border border-line" data-testid="card-prev" onClick={() => go(-1)} disabled={index === 0}>
              ‹ Prev
            </button>
            <button type="button" className="min-h-11 flex-1 rounded-full border border-line" data-testid="card-next" onClick={() => go(1)} disabled={index >= visible.length - 1}>
              Next ›
            </button>
          </div>
        </article>
      )}

      {tab === "needs_review" && building.length > 0 ? (
        <section className="mt-4">
          <h2 className="font-serif text-2xl">Still building / missing something ({building.length})</h2>
          <ul className="mt-2 space-y-2">
            {building.map((item) => (
              <li key={item.postKey} className="rounded-3xl border border-line bg-card px-3 py-3 text-sm">
                <span className="font-semibold">{item.title}</span>
                <span className="mt-1 block text-muted">{item.missingReason || "Missing a file"}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function inTab(item: ReviewCard, tab: Tab) {
  if (tab === "needs_review") return item.currentStatus === "needs_review" || item.currentStatus === "edited";
  if (tab === "approved") return ["approved", "edits_requested", "scheduled", "posted"].includes(item.currentStatus);
  return item.currentStatus === "denied";
}

function inFilter(item: ReviewCard, filter: Filter) {
  if (filter === "posts") return item.itemType === "post";
  if (filter === "emails") return item.itemType === "email";
  if (filter === "docs") return item.itemType === "guide" || item.itemType === "landing_page";
  if (filter === "questions") return item.itemType === "question";
  return true;
}

function sortCards(a: ReviewCard, b: ReviewCard) {
  const adue = a.badges.some((badge) => badge.startsWith("Due tomorrow")) ? 0 : 1;
  const bdue = b.badges.some((badge) => badge.startsWith("Due tomorrow")) ? 0 : 1;
  if (adue !== bdue) return adue - bdue;
  const ad = a.plannedDate ?? "9999-99-99";
  const bd = b.plannedDate ?? "9999-99-99";
  if (ad !== bd) return ad < bd ? -1 : 1;
  return (a.plannedTimeCt ?? "99:99").localeCompare(b.plannedTimeCt ?? "99:99");
}

function progressLabel(card: ReviewCard) {
  if (card.currentStatus === "edits_requested") return "Edits requested";
  if (card.currentStatus !== "approved" && card.currentStatus !== "scheduled" && card.currentStatus !== "posted") return "";
  if (card.progress === "in_progress") return `In progress${card.progressNote ? ` · ${card.progressNote}` : ""}`;
  if (card.progress === "done" || card.currentStatus === "posted" || card.currentStatus === "scheduled") {
    return `Done${card.scheduledFor ? ` · ${card.scheduledFor}` : ""}`;
  }
  return "Approved · waiting on the team";
}

function labelType(type: string) {
  if (type === "landing_page") return "Landing page";
  return type.replaceAll("_", " ");
}

function Pill({ children, testId }: { children: React.ReactNode; testId?: string }) {
  return (
    <span data-testid={testId} className="rounded-full bg-butter px-2 py-1 text-[11px] font-semibold uppercase tracking-wide">
      {children}
    </span>
  );
}
