"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { newsletterEmailHtml, statusLabel } from "@/lib/newsletter-html";
import type { NewsletterCard } from "@/lib/newsletter";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "needs_gina", label: "Needs Dr. Gina" },
  { id: "approved", label: "Approved" },
  { id: "sent", label: "Sent" },
] as const;

type VersionRow = { id: string; version: number; subject: string; createdBy: string; createdAt: string };

export function NewsletterBoard({
  initial,
  initialId,
  initialStatus,
}: {
  initial: NewsletterCard[];
  initialId: string | null;
  initialStatus: string | null;
}) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState(initialStatus || "all");
  const [openId, setOpenId] = useState(initialId);
  const visible = useMemo(() => items.filter((item) => filter === "all" || item.status === filter), [items, filter]);
  const open = items.find((item) => item.id === openId) ?? null;

  function replace(next: NewsletterCard) {
    setItems((current) => current.map((item) => (item.id === next.id ? next : item)));
  }

  return (
    <>
      <PageHeader eyebrow="Clinic letters" title="Newsletter" subtitle="Draft, send to Dr. Gina, and keep each version. Nothing is emailed from this page by itself." />
      <RequestForm />
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={`min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold ${filter === entry.id ? "bg-accent text-white" : "border border-line bg-card"}`}
            onClick={() => setFilter(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </div>
      {open ? (
        <Editor card={open} onBack={() => setOpenId(null)} onChange={replace} />
      ) : (
        <div className="space-y-3">
          {visible.length === 0 ? <p className="text-sm text-muted">No newsletters in this list.</p> : null}
          {visible.map((item) => (
            <button key={item.id} type="button" className="block w-full rounded-card border border-line bg-card p-4 text-left shadow-card" onClick={() => setOpenId(item.id)}>
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">{statusLabel(item.status)}</span>
              <span className="mt-1 block font-serif text-2xl">{item.subject}</span>
              <span className="mt-1 block text-sm text-muted">{item.previewText || "No preview text yet."}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function RequestForm() {
  const [topic, setTopic] = useState("");
  const [month, setMonth] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/newsletter/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topic, month, notes }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setMessage(response.ok ? "Draft request sent." : body?.error || "Could not send that request.");
    if (response.ok) {
      setTopic("");
      setNotes("");
    }
  }

  return (
    <form className="mb-4 space-y-2 rounded-card border border-line bg-card p-4" onSubmit={(event) => void submit(event)}>
      <h2 className="font-serif text-2xl">Draft one for me</h2>
      <input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="Topic" className="min-h-11 w-full rounded-2xl border border-line px-3" />
      <input value={month} onChange={(event) => setMonth(event.target.value)} placeholder="Month" className="min-h-11 w-full rounded-2xl border border-line px-3" />
      <textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Notes" className="w-full rounded-2xl border border-line p-3" rows={3} />
      <button type="submit" className="min-h-11 w-full rounded-full bg-accent font-semibold text-white">Request draft</button>
      {message ? <p className="text-sm">{message}</p> : null}
    </form>
  );
}

function Editor({ card, onBack, onChange }: { card: NewsletterCard; onBack: () => void; onChange: (card: NewsletterCard) => void }) {
  const [draft, setDraft] = useState(card);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(false);
  const [comment, setComment] = useState("");
  const [versions, setVersions] = useState<VersionRow[]>([]);
  const bodyRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setDraft(card);
    if (bodyRef.current) bodyRef.current.innerHTML = card.bodyHtml;
    void fetch(`/api/newsletter/${encodeURIComponent(card.id)}`)
      .then((response) => response.json())
      .then((body: { versions?: VersionRow[] }) => setVersions(body.versions ?? []))
      .catch(() => setVersions([]));
  }, [card.id]);

  function queueSave(next: NewsletterCard) {
    setDraft(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void save(next, false), 1200);
  }

  async function save(next: NewsletterCard, version: boolean) {
    const response = await fetch(`/api/newsletter/${encodeURIComponent(next.id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...next, saveVersion: version }),
    });
    const body = (await response.json().catch(() => null)) as { newsletter?: NewsletterCard; error?: string } | null;
    if (!response.ok || !body?.newsletter) {
      setMessage(body?.error || "Could not save.");
      return;
    }
    onChange(body.newsletter);
    setMessage(version ? "Saved." : "Autosaved.");
  }

  async function act(action: string) {
    if (timer.current) window.clearTimeout(timer.current);
    await save({ ...draft, bodyHtml: bodyRef.current?.innerHTML || draft.bodyHtml }, true);
    const response = await fetch(`/api/newsletter/${encodeURIComponent(draft.id)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, comment }),
    });
    const body = (await response.json().catch(() => null)) as { newsletter?: NewsletterCard; error?: string } | null;
    if (!response.ok || !body?.newsletter) {
      setMessage(body?.error || "Could not update that newsletter.");
      return;
    }
    onChange(body.newsletter);
    setMessage(statusLabel(body.newsletter.status));
  }

  async function upload(file: File | null) {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/newsletter/images", { method: "POST", body: form });
    const body = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (!response.ok || !body?.url) {
      setMessage(body?.error || "Could not upload that image.");
      return;
    }
    queueSave({ ...draft, imageUrls: [...draft.imageUrls, body.url] });
  }

  const previewHtml = newsletterEmailHtml({ ...draft, bodyHtml: bodyRef.current?.innerHTML || draft.bodyHtml });

  return (
    <section className="space-y-3">
      <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold" onClick={onBack}>All newsletters</button>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{statusLabel(draft.status)}</p>
      <label className="block text-sm font-semibold">Subject<input value={draft.subject} onChange={(event) => queueSave({ ...draft, subject: event.target.value })} className="mt-1 min-h-11 w-full rounded-2xl border border-line px-3" /></label>
      <label className="block text-sm font-semibold">Preview text<input value={draft.previewText} onChange={(event) => queueSave({ ...draft, previewText: event.target.value })} className="mt-1 min-h-11 w-full rounded-2xl border border-line px-3" /></label>
      <Section label="Dr. Gina's note" value={draft.ginaNote} onChange={(ginaNote) => queueSave({ ...draft, ginaNote })} />
      <Section label="Health tip" value={draft.healthTip} onChange={(healthTip) => queueSave({ ...draft, healthTip })} />
      <Section label="Events" value={draft.events} onChange={(events) => queueSave({ ...draft, events })} />
      <Section label="Offer/CTA" value={draft.offerCta} onChange={(offerCta) => queueSave({ ...draft, offerCta })} />
      <Section label="Foundations of Health" value={draft.foundations} onChange={(foundations) => queueSave({ ...draft, foundations })} />
      <div>
        <p className="text-sm font-semibold">Body</p>
        <div className="mt-1 flex gap-2">
          <button type="button" className="min-h-11 rounded-full border border-line px-3 text-sm font-semibold" onClick={() => document.execCommand("bold")}>Bold</button>
          <button type="button" className="min-h-11 rounded-full border border-line px-3 text-sm font-semibold" onClick={() => document.execCommand("italic")}>Italic</button>
        </div>
        <div
          ref={bodyRef}
          contentEditable
          className="mt-2 min-h-32 rounded-2xl border border-line bg-card p-3 text-sm leading-6"
          onInput={() => queueSave({ ...draft, bodyHtml: bodyRef.current?.innerHTML || "" })}
        />
      </div>
      <label className="block text-sm font-semibold">Image<input type="file" accept="image/*" className="mt-1 block w-full text-sm" onChange={(event) => void upload(event.target.files?.[0] ?? null)} /></label>
      {draft.imageUrls.map((url) => <img key={url} src={url} alt="" className="max-h-40 rounded-2xl" />)}
      {draft.editComment ? <p className="rounded-2xl bg-butter px-3 py-2 text-sm">Edit note: {draft.editComment}</p> : null}
      <div className="flex flex-col gap-2">
        <button type="button" className="min-h-11 rounded-full bg-accent font-semibold text-white" onClick={() => void save({ ...draft, bodyHtml: bodyRef.current?.innerHTML || draft.bodyHtml }, true)}>Save</button>
        <button type="button" className="min-h-11 rounded-full border border-line font-semibold" onClick={() => setPreview(true)}>Preview</button>
        <button type="button" className="min-h-11 rounded-full border border-line font-semibold" onClick={() => void act("submit")}>Send to Dr. Gina for approval</button>
        <button type="button" className="min-h-11 rounded-full bg-good font-semibold text-white" onClick={() => void act("approve")}>Approve</button>
        <textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Edit comment" className="w-full rounded-2xl border border-line p-3" rows={2} />
        <button type="button" className="min-h-11 rounded-full border border-line font-semibold" onClick={() => void act("edits")}>Suggest edits</button>
        <button type="button" className="min-h-11 rounded-full border border-line font-semibold" onClick={() => void act("draft")}>Move back to draft</button>
      </div>
      {message ? <p className="text-sm">{message}</p> : null}
      <div>
        <h2 className="font-serif text-2xl">Version history</h2>
        {versions.length === 0 ? <p className="mt-1 text-sm text-muted">No saved versions yet.</p> : null}
        <ul className="mt-2 space-y-2">
          {versions.map((version) => (
            <li key={version.id} className="rounded-2xl bg-soft px-3 py-2 text-sm">Version {version.version} · {version.subject} · {version.createdBy}</li>
          ))}
        </ul>
      </div>
      {preview ? (
        <div className="fixed inset-0 z-20 overflow-y-auto bg-black/40 p-3" onClick={() => setPreview(false)}>
          <div className="mx-auto max-w-[600px] rounded-2xl bg-white p-2" onClick={(event) => event.stopPropagation()}>
            <iframe title="Email preview" className="h-[70vh] w-full rounded-xl" srcDoc={previewHtml} />
            <button type="button" className="mt-2 min-h-11 w-full rounded-full border border-line font-semibold" onClick={() => setPreview(false)}>Close preview</button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Section({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <textarea value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-2xl border border-line p-3 font-normal" rows={3} />
    </label>
  );
}
