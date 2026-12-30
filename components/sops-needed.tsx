"use client";

import { useState } from "react";

export type SopRow = {
  id: string;
  name: string;
  status: string;
  loomBadge: string | null;
  note: string | null;
  done: boolean;
};

const SECTIONS = [
  { statuses: ["written_review", "drafted_review"], label: "Written, needs Raquel review" },
  { statuses: ["update_in_progress"], label: "Update in progress" },
  { statuses: ["not_started"], label: "Not started" },
] as const;

const PILLS: Record<string, string> = {
  written_review: "Written - needs Raquel review",
  drafted_review: "Drafted - needs Raquel's review",
  update_in_progress: "Update in progress",
  not_started: "Not started",
};

const DOC = "https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit";

export function SopsNeeded({ items }: { items: SopRow[] }) {
  const [rows, setRows] = useState(items);
  const [open, setOpen] = useState<Record<string, boolean>>({
    "Written, needs Raquel review": true,
    "Update in progress": true,
    "Not started": true,
  });
  const [error, setError] = useState("");

  async function toggle(id: string, done: boolean) {
    setError("");
    setRows((current) => current.map((row) => (row.id === id ? { ...row, done } : row)));
    const response = await fetch("/api/sops", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, done }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string; item?: { done: boolean } } | null;
    if (!response.ok || !body?.item) {
      setRows((current) => current.map((row) => (row.id === id ? { ...row, done: !done } : row)));
      setError(body?.error || "Could not save that.");
      return;
    }
    setRows((current) => current.map((row) => (row.id === id ? { ...row, done: body.item!.done } : row)));
  }

  if (rows.length === 0) return null;
  return (
    <div className="mt-3" data-testid="sops-needed">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">SOPs Needed</h3>
        <a className="text-sm font-semibold text-accent-deep" href={DOC} target="_blank" rel="noreferrer">
          Open SOP drafts
        </a>
      </div>
      {SECTIONS.map((section) => {
        const sectionRows = rows.filter((row) => (section.statuses as readonly string[]).includes(row.status));
        const expanded = open[section.label] !== false;
        return (
          <div key={section.label} className="mt-2">
            <button
              type="button"
              className="flex w-full items-center justify-between rounded-2xl bg-soft px-3 py-2 text-left text-sm font-semibold"
              data-testid={`sop-section-${section.statuses[0]}`}
              aria-expanded={expanded}
              onClick={() => setOpen((current) => ({ ...current, [section.label]: !expanded }))}
            >
              <span>{section.label}</span>
              <span className="text-xs text-muted">{sectionRows.length}</span>
            </button>
            {expanded ? (
              <ul className="mt-2 space-y-2">
                {sectionRows.map((row) => (
                  <li key={row.id} className="rounded-2xl border border-line px-3 py-2">
                    <label className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={row.done}
                        data-testid={`sop-${row.id}`}
                        onChange={(event) => void toggle(row.id, event.target.checked)}
                      />
                      <span className="min-w-0">
                        <span className={`block text-sm font-semibold ${row.done ? "text-muted line-through" : ""}`}>{row.name}</span>
                        <span className="mt-1 flex flex-wrap gap-1">
                          <span className="rounded-full bg-soft px-2 py-0.5 text-xs font-semibold">{PILLS[row.status] ?? row.status}</span>
                          {row.loomBadge ? (
                            <span className="rounded-full bg-butter px-2 py-0.5 text-xs font-semibold">{row.loomBadge}</span>
                          ) : null}
                        </span>
                        {row.note ? <span className="mt-1 block text-xs text-muted">{row.note}</span> : null}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
    </div>
  );
}
