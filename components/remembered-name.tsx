"use client";

import { useEffect, useState } from "react";

const KEY = "h1_decision_name";

export function rememberedName(): string {
  try {
    return localStorage.getItem(KEY)?.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60) ?? "";
  } catch {
    return "";
  }
}

export function RememberedName() {
  const [name, setName] = useState("");
  useEffect(() => {
    setName(rememberedName());
  }, []);

  return (
    <label className="mb-3 block text-sm font-semibold" htmlFor="decision-name">
      Your name
      <span className="mt-1 block font-normal leading-5 text-muted">Optional. A label on decisions, saved in this browser only.</span>
      <input
        id="decision-name"
        value={name}
        autoComplete="name"
        placeholder="Shown on approvals"
        className="mt-1 w-full min-h-11 rounded-2xl border border-line bg-card px-3"
        onChange={(event) => {
          const next = event.target.value.slice(0, 60);
          setName(next);
          try {
            localStorage.setItem(KEY, next.trim());
          } catch {
            // The dashboard still works if the browser will not store the label.
          }
        }}
      />
    </label>
  );
}
