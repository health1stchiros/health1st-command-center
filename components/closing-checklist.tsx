"use client";

import { useState } from "react";

export type ClosingTick = {
  itemKey: string;
  done: boolean;
  actorName: string;
  tickedAt: string;
};

export type ClosingItemView = {
  key: string;
  label: string;
  note: string | null;
};

export type ClosingHistoryRow = {
  day: string;
  label: string;
  complete: boolean;
  doneCount: number;
  phoneForwarded: boolean;
};

export function ClosingChecklist({
  dayLabel,
  closeLabel,
  openToday,
  items,
  ticks: initial,
  history,
}: {
  dayLabel: string;
  closeLabel: string;
  openToday: boolean;
  items: ClosingItemView[];
  ticks: ClosingTick[];
  history: ClosingHistoryRow[];
}) {
  const [ticks, setTicks] = useState(initial);
  const [error, setError] = useState("");
  const doneCount = items.filter((item) => ticks.some((tick) => tick.itemKey === item.key && tick.done)).length;

  async function toggle(itemKey: string, done: boolean) {
    setError("");
    const previous = ticks.find((tick) => tick.itemKey === itemKey);
    setTicks((current) => [
      ...current.filter((tick) => tick.itemKey !== itemKey),
      { itemKey, done, actorName: previous?.actorName || "", tickedAt: previous?.tickedAt || new Date().toISOString() },
    ]);
    const response = await fetch("/api/closing-checklist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemKey, done }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string; check?: ClosingTick } | null;
    if (!response.ok || !body?.check) {
      setTicks((current) => {
        const rest = current.filter((tick) => tick.itemKey !== itemKey);
        return previous ? [...rest, previous] : rest;
      });
      setError(body?.error || "Could not save that.");
      return;
    }
    setTicks((current) => [...current.filter((tick) => tick.itemKey !== itemKey), body.check!]);
  }

  return (
    <div className="mt-3 rounded-2xl bg-soft px-3 py-3" data-testid="closing-checklist">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">Nightly Closing Checklist</h3>
        <span className="text-sm font-semibold" data-testid="closing-progress">
          {doneCount}/{items.length}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {dayLabel}
        {openToday ? ` · ${closeLabel}` : " · Office closed today"}
      </p>
      <ul className="mt-2 space-y-2">
        {items.map((item) => {
          const tick = ticks.find((row) => row.itemKey === item.key);
          const checked = Boolean(tick?.done);
          return (
            <li key={item.key}>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={checked}
                  disabled={!openToday}
                  data-testid={`closing-${item.key}`}
                  onChange={(event) => void toggle(item.key, event.target.checked)}
                />
                <span>
                  <span className="block text-sm">{item.label}</span>
                  {item.note ? <span className="block text-xs text-muted">{item.note}</span> : null}
                  {checked && tick ? (
                    <span className="block text-xs text-muted">
                      {tick.actorName} · {formatTick(tick.tickedAt)}
                    </span>
                  ) : null}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
      <div className="mt-3" data-testid="closing-history">
        <h4 className="text-xs font-semibold">Last 7 open days</h4>
        <ul className="mt-1 space-y-1">
          {history.map((row) => (
            <li key={row.day} className="text-xs">
              {row.label} · {row.complete ? "Complete" : `Incomplete ${row.doneCount}/4`} ·{" "}
              {row.phoneForwarded ? "Phone forwarded" : "Phone not forwarded"}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function formatTick(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}
