"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type GinaFilm = { id: string; title: string; reelKey: string | null; status: string };
export type GinaLetter = { id: string; title: string; status: string; editNote: string | null };

const STATUS: Record<string, string> = {
  needs_gina: "Needs Dr. Gina approval",
  approved: "Approved by Dr. Gina",
  edits: "Edits suggested",
  filmed: "Filmed",
};

export function DrGinaQueues({ film, letters }: { film: GinaFilm[]; letters: GinaLetter[] }) {
  return (
    <div className="mt-3 space-y-3 border-t border-line pt-3">
      <div>
        <h3 className="text-sm font-semibold">To film</h3>
        {film.length === 0 ? <p className="mt-1 text-sm text-muted">No talking pieces waiting.</p> : null}
        <ul className="mt-2 space-y-2">
          {film.map((item) => (
            <li key={item.id} className="rounded-2xl bg-soft px-3 py-2">
              <span className="block text-sm font-semibold">{item.title}</span>
              {item.reelKey ? (
                <a className="text-sm font-semibold text-accent-deep" href={`/studio?reel=${encodeURIComponent(item.reelKey)}`}>
                  Open teleprompter script
                </a>
              ) : null}
              <FilmedButton id={item.id} />
            </li>
          ))}
        </ul>
      </div>
      <div data-testid="dr-gina-approve">
        <h3 className="text-sm font-semibold">Dr. Gina approve</h3>
        <p className="mt-1 text-xs text-muted">Newsletter approval is separate from Raquel's post approvals.</p>
        {letters.length === 0 ? <p className="mt-1 text-sm text-muted">No newsletters waiting.</p> : null}
        <ul className="mt-2 space-y-2">
          {letters.map((item) => (
            <li key={item.id} className="rounded-2xl bg-soft px-3 py-2">
              <span className="block text-sm font-semibold">{item.title}</span>
              <span className="text-xs text-muted">{STATUS[item.status] ?? item.status}</span>
              {item.editNote ? <span className="mt-1 block text-sm">Edit note: {item.editNote}</span> : null}
              <LetterActions id={item.id} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function FilmedButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="mt-1 text-sm font-semibold"
      onClick={() =>
        void fetch("/api/playbook", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ type: "gina", id, action: "filmed" }),
        }).then(() => router.refresh())
      }
    >
      Done filming
    </button>
  );
}

function LetterActions({ id }: { id: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  async function send(action: "approve" | "edit") {
    await fetch("/api/playbook", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "gina", id, action, editNote: note }),
    });
    router.refresh();
  }
  return (
    <div className="mt-2 flex flex-col gap-2">
      <button type="button" className="min-h-11 rounded-full bg-good text-sm font-semibold text-white" onClick={() => void send("approve")}>
        Approve
      </button>
      {open ? (
        <>
          <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="What should change?" className="rounded-2xl border border-line bg-card px-3 py-2 text-sm" rows={2} />
          <button type="button" className="min-h-11 rounded-full border border-line text-sm font-semibold" onClick={() => void send("edit")}>
            Send edit note
          </button>
        </>
      ) : (
        <button type="button" className="min-h-11 rounded-full border border-line text-sm font-semibold" onClick={() => setOpen(true)}>
          Suggest edit
        </button>
      )}
    </div>
  );
}
