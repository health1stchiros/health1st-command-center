"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ClearSamples() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <section className="rounded-card border border-line bg-card p-4">
      <h2 className="font-serif text-2xl">Sample content</h2>
      <p className="mt-2 text-sm leading-6">Sample posts, sample weeks, sample goals, and sample milestones can be removed. This does not delete anything the team added.</p>
      <button
        type="button"
        disabled={pending}
        className="mt-3 min-h-11 rounded-full border border-bad px-4 text-sm font-semibold text-bad"
        onClick={async () => {
          if (!window.confirm("Remove all sample posts, weeks, goals, and milestones?")) return;
          setPending(true);
          await fetch("/api/samples", { method: "DELETE" });
          setPending(false);
          setDone(true);
          router.refresh();
        }}
      >
        {done ? "Sample content removed" : "Remove sample content"}
      </button>
    </section>
  );
}
