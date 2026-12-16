"use client";

import { useRef, useState } from "react";
import { safeLink } from "@/lib/links";

export function SwipeDeck({
  items,
}: {
  items: { title: string; body: string; links?: { label: string; url: string }[] }[];
}) {
  const [index, setIndex] = useState(0);
  const startX = useRef(0);
  const count = items.length;
  const item = items[Math.min(index, Math.max(0, count - 1))];
  if (!item) return null;

  function go(next: number) {
    setIndex(Math.min(count - 1, Math.max(0, next)));
  }

  return (
    <section
      className="rounded-card border border-line bg-card p-4 shadow-card"
      onTouchStart={(event) => {
        startX.current = event.changedTouches[0]?.clientX ?? 0;
      }}
      onTouchEnd={(event) => {
        const dx = (event.changedTouches[0]?.clientX ?? 0) - startX.current;
        if (dx < -40) go(index + 1);
        if (dx > 40) go(index - 1);
      }}
    >
      <div className="flex items-center justify-between text-xs font-semibold text-muted">
        <span>
          {index + 1} of {count}
        </span>
        <span>Swipe</span>
      </div>
      <h2 className="mt-2 font-serif text-2xl">{item.title}</h2>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.body}</p>
      {item.links && item.links.length > 0 ? (
        <div className="mt-3 flex flex-col gap-2">
          {item.links.map((link) => {
            const href = safeLink(link.url);
            if (!href) return null;
            return (
              <a key={`${link.label}-${href}`} href={href} className="min-h-11 rounded-full bg-soft px-4 py-3 text-sm font-semibold text-accent-deep">
                {link.label}
              </a>
            );
          })}
        </div>
      ) : null}
      <div className="mt-4 flex gap-2">
        <button type="button" className="min-h-11 flex-1 rounded-full border border-line" onClick={() => go(index - 1)} disabled={index === 0}>
          ‹ Prev
        </button>
        <button type="button" className="min-h-11 flex-1 rounded-full bg-accent text-white" data-testid="briefing-next" onClick={() => go(index + 1)} disabled={index === count - 1}>
          Next ›
        </button>
      </div>
      <div className="mt-3 flex justify-center gap-1" aria-hidden>
        {items.map((entry, dot) => (
          <span key={entry.title} className={`h-1.5 w-1.5 rounded-full ${dot === index ? "bg-accent" : "bg-line"}`} />
        ))}
      </div>
    </section>
  );
}
