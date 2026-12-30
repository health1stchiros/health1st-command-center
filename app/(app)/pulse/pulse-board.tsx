"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Entry = { id: string; kind: string; body: string; createdAt: string };

export function PulseBoard({ entries }: { entries: Entry[] }) {
  const router = useRouter();
  const [kind, setKind] = useState("question");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/patient-pulse", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, body }),
    });
    const result = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setError(result?.error || "Could not save that.");
      return;
    }
    setBody("");
    setError("");
    router.refresh();
  }

  return (
    <div>
      <form className="rounded-card border border-line bg-card p-4 shadow-card" onSubmit={(event) => void save(event)}>
        <label className="text-sm font-semibold">
          Kind
          <select value={kind} onChange={(event) => setKind(event.target.value)} className="mt-1 min-h-11 w-full rounded-2xl border border-line px-3">
            <option value="question">Patient question</option>
            <option value="story">Patient story</option>
            <option value="topic">Education topic</option>
          </select>
        </label>
        <label className="mt-3 block text-sm font-semibold">
          What we heard
          <textarea value={body} onChange={(event) => setBody(event.target.value)} className="mt-1 w-full rounded-2xl border border-line p-3" rows={3} placeholder="No names or health details." />
        </label>
        <button type="submit" className="mt-3 min-h-11 w-full rounded-full bg-accent text-sm font-semibold text-white" disabled={!body.trim()}>
          Save
        </button>
        {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
      </form>
      <ul className="mt-3 space-y-2">
        {entries.map((entry) => (
          <li key={entry.id} className="rounded-2xl bg-soft px-3 py-2 text-sm">
            <span className="font-semibold">{entry.kind}</span>
            <span className="mt-1 block">{entry.body}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
