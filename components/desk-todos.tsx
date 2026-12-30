"use client";

import { useState } from "react";

export type DeskTodoRow = {
  id: string;
  title: string;
  note: string | null;
  link: string;
  done: boolean;
};

export function DeskTodos({ items }: { items: DeskTodoRow[] }) {
  const [rows, setRows] = useState(items);
  const [error, setError] = useState("");

  async function toggle(id: string, done: boolean) {
    setError("");
    setRows((current) => current.map((row) => (row.id === id ? { ...row, done } : row)));
    const response = await fetch("/api/desk-todos", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, done }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string; todo?: { done: boolean } } | null;
    if (!response.ok || !body?.todo) {
      setRows((current) => current.map((row) => (row.id === id ? { ...row, done: !done } : row)));
      setError(body?.error || "Could not save that.");
      return;
    }
    setRows((current) => current.map((row) => (row.id === id ? { ...row, done: body.todo!.done } : row)));
  }

  if (rows.length === 0) return null;
  return (
    <div className="mt-3" data-testid="desk-todos">
      <h3 className="text-sm font-semibold">Raquel to-do</h3>
      <ul className="mt-2 space-y-2">
        {rows.map((row) => (
          <li key={row.id} className="rounded-2xl bg-soft px-3 py-2">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={row.done}
                data-testid={`desk-todo-${row.id}`}
                onChange={(event) => void toggle(row.id, event.target.checked)}
              />
              <span>
                <span className={`block text-sm font-semibold ${row.done ? "text-muted line-through" : ""}`}>{row.title}</span>
                {row.note ? <span className="mt-1 block text-sm">{row.note}</span> : null}
                <a className="mt-1 inline-block text-sm font-semibold text-accent-deep" href={row.link} target="_blank" rel="noreferrer">
                  Open SOP drafts
                </a>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
    </div>
  );
}
