"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function SignInForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: form.get("password"), name: form.get("name") }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error || "Could not sign in.");
      return;
    }
    router.replace("/today");
    router.refresh();
  }

  if (!configured) {
    return (
      <p className="mt-6 rounded-card bg-butter p-4 text-sm" data-testid="sign-in-locked">
        Staff access is not turned on yet. The shared password has not been generated.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} data-hydrated={ready ? "yes" : "no"} className="mt-6 flex flex-col gap-3">
      <label className="text-sm font-semibold" htmlFor="name">
        Name on decisions
        <span className="mt-1 block text-sm font-normal leading-5 text-muted">A label only. It is not an account, and it is not checked.</span>
        <input id="name" name="name" data-testid="staff-name" autoComplete="name" placeholder="Shown on approvals" className="mt-1 w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
      </label>
      <label className="text-sm font-semibold" htmlFor="password">
        Staff password
        <span className="mt-1 block text-sm font-normal leading-5 text-muted">The shared password is the only way in.</span>
        <input id="password" name="password" type="password" required data-testid="staff-password" autoComplete="current-password" className="mt-1 w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
      </label>
      {error ? (
        <p className="text-sm text-bad" data-testid="sign-in-error" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" data-testid="sign-in-submit" disabled={pending} className="min-h-11 rounded-full bg-accent font-semibold text-white disabled:opacity-60">
        {pending ? "Checking…" : "Enter the command center"}
      </button>
    </form>
  );
}
