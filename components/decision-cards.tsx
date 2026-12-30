"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type DecisionCard = {
  id: string;
  audience: string;
  kind: string;
  title: string;
  prompt: string;
  linkedKeys: string;
  answer: string | null;
  notes: string | null;
  status: string;
};

const TITLES: Record<string, string> = {
  "pin-about-us": "About Dr. Gina",
  "pin-ethan-story": "Proof: Ethan's story",
  "pin-how-to-work": "How to work with us",
  "w1-carousel-yuk": "Week 1 carousel DAHduFB0Yuk",
  "w1-carousel-zc": "Week 1 carousel DAHduGer9Zc",
  "w1-reel-cards": "Week 1 reel DAHduDNlfIc",
  "w1-story-set": "Week 1 story DAHduC0NP30",
  "fd-2-what-is-foundations": "What is Foundations of Health?",
};

export function DecisionCards({ cards }: { cards: DecisionCard[] }) {
  if (cards.length === 0) return null;
  const open = cards.filter((card) => card.kind === "open");
  const rest = cards.filter((card) => card.kind !== "open");
  return (
    <div className="mt-3 space-y-2 border-t border-line pt-3">
      {open.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Open items</h3>
          {open.map((card) => (
            <Card key={card.id} card={card} />
          ))}
        </div>
      ) : null}
      {rest.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Decisions</h3>
          {rest.map((card) => (
            <Card key={card.id} card={card} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Card({ card }: { card: DecisionCard }) {
  const [notes, setNotes] = useState(card.notes ?? "");
  const [line, setLine] = useState(card.kind === "short" || card.id === "decide-gina-line" ? (card.answer ?? "") : "");
  const [message, setMessage] = useState("");
  const notesRef = useRef(notes);
  const lineRef = useRef(line);
  const timer = useRef<number | null>(null);
  notesRef.current = notes;
  lineRef.current = line;
  const links = card.linkedKeys.split(",").filter(Boolean);

  async function saveDraft() {
    if (card.kind === "open") return true;
    const response = await fetch("/api/playbook", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "decision-draft", id: card.id, notes: notesRef.current, line: lineRef.current }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setMessage(response.ok ? "Saved" : body?.error || "Could not save that.");
    return response.ok;
  }

  useEffect(() => {
    const flush = () => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
        void saveDraft();
      }
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  if (card.kind === "open") {
    const link = card.prompt.startsWith("https://") ? card.prompt : "";
    return (
      <article className="rounded-2xl bg-soft px-3 py-2">
        <p className="text-sm leading-6">{card.title}</p>
        {link ? (
          <a className="text-sm font-semibold text-accent-deep" href={link} target="_blank" rel="noreferrer">
            Open the Canva list
          </a>
        ) : null}
      </article>
    );
  }

  function queueSave() {
    setMessage("Saving…");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void saveDraft();
    }, 400);
  }

  async function send(answer: string) {
    if (timer.current) window.clearTimeout(timer.current);
    const response = await fetch("/api/playbook", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "decision", id: card.id, answer, notes: notesRef.current, line: lineRef.current }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setMessage(response.ok ? "Saved" : body?.error || "Could not save that.");
  }

  return (
    <article className="rounded-2xl bg-soft px-3 py-2">
      <p className="text-sm font-semibold">{card.title}</p>
      <p className="mt-1 text-sm leading-6">{card.prompt}</p>
      <p className="mt-1 text-xs">
        {links.map((key) => (
          <Link key={key} href={`/inbox?item=${key}`} className="mr-2 font-semibold text-accent-deep">
            {TITLES[key] ?? key}
          </Link>
        ))}
      </p>
      {card.answer ? <p className="mt-1 text-xs text-muted">Answer: {card.answer}</p> : null}
      <label className="mt-2 block text-xs font-semibold">
        Notes
        <textarea data-testid="decision-notes" value={notes} onChange={(event) => { setNotes(event.target.value); queueSave(); }} onBlur={() => void saveDraft()} className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2 text-sm" rows={2} />
      </label>
      {card.kind === "answer" && card.id === "decide-gina-line" ? (
        <label className="mt-2 block text-xs font-semibold">
          Your line
          <textarea data-testid="decision-line" value={line} onChange={(event) => { setLine(event.target.value); queueSave(); }} onBlur={() => void saveDraft()} className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2 text-sm" rows={2} />
        </label>
      ) : null}
      {card.kind === "short" ? (
        <label className="mt-2 block text-xs font-semibold">
          Answer
          <textarea data-testid="decision-answer" value={line} onChange={(event) => { setLine(event.target.value); queueSave(); }} onBlur={() => void saveDraft()} className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2 text-sm" rows={2} maxLength={500} />
        </label>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">
        {card.kind === "yes_no" ? (
          <>
            <button type="button" className="min-h-11 rounded-full bg-good px-4 text-sm font-semibold text-white" onClick={() => void send("yes")}>
              Yes
            </button>
            <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold" onClick={() => void send("no")}>
              No
            </button>
          </>
        ) : null}
        {card.kind === "choice" ? (
          <>
            <button type="button" className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white" onClick={() => void send("mention")}>
              Mention it in the post
            </button>
            <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold" onClick={() => void send("desk")}>
              Leave it to the front desk
            </button>
          </>
        ) : null}
        {card.kind === "answer" && card.id === "decide-gina-line" ? (
          <>
            <button type="button" className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white" onClick={() => void send("line")}>
              Save line
            </button>
            <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold" onClick={() => void send("delete")}>
              Delete placeholder
            </button>
          </>
        ) : null}
        {card.kind === "answer" && card.id !== "decide-gina-line" ? (
          <button type="button" className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white" onClick={() => void send("noted")}>
            Answer
          </button>
        ) : null}
        {card.kind === "short" ? (
          <button type="button" className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white" onClick={() => void send("saved")}>
            Answer
          </button>
        ) : null}
      </div>
      {message ? <p className="mt-2 text-xs font-semibold" data-testid="decision-saved">{message}</p> : null}
    </article>
  );
}
