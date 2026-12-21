"use client";

import { useState } from "react";

export function SignInForm({ ready }: { ready: boolean }) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password, name }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setPending(false);
    if (!response.ok) {
      setError(body?.error || "Could not sign in.");
      return;
    }
    window.location.href = "/today";
  }

  if (!ready) {
    return <p className="mt-4 text-sm leading-6">The staff password is not set yet. The dashboard stays closed.</p>;
  }

  return (
    <form className="mt-4" onSubmit={(event) => void submit(event)}>
      <label className="block text-sm font-semibold" htmlFor="staff-name">
        Your name
        <span className="mt-1 block font-normal leading-5 text-muted">Optional. It labels decisions on this phone or computer.</span>
        <input
          id="staff-name"
          data-testid="staff-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="name"
          className="mt-2 min-h-11 w-full rounded-2xl border border-line bg-card px-3 text-base"
        />
      </label>
      <label className="mt-4 block text-sm font-semibold" htmlFor="staff-password">
        Staff password
        <input
          id="staff-password"
          data-testid="staff-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          className="mt-2 min-h-11 w-full rounded-2xl border border-line bg-card px-3 text-base"
        />
      </label>
      {error ? (
        <p className="mt-3 text-sm text-bad" data-testid="sign-in-error">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        data-testid="sign-in-submit"
        disabled={pending || !password}
        className="mt-4 min-h-11 w-full rounded-full bg-accent px-4 text-sm font-semibold text-white disabled:opacity-50"
      >
        {pending ? "Signing in…" : "Open the dashboard"}
      </button>
    </form>
  );
}
