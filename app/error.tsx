"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg p-6">
      <h1 className="font-serif text-3xl">This page could not load</h1>
      <p className="mt-3 text-sm">{error.message || "The server hit an error."}</p>
      <button type="button" className="mt-4 min-h-11 rounded-full bg-accent px-4 font-semibold text-white" onClick={() => reset()}>
        Try again
      </button>
    </main>
  );
}
