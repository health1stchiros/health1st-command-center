"use client";

import { useState } from "react";

export type PreviewMedia = { url: string; type: string };

export function MediaPreview({ media, title }: { media: PreviewMedia[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  if (media.length === 0) {
    return <div className="mt-3 flex h-40 items-center justify-center rounded-3xl bg-soft text-sm text-muted">No photo or video on this card.</div>;
  }
  const current = media[Math.min(index, media.length - 1)];
  const video = current.type === "video" || current.url.endsWith(".mp4");

  return (
    <div className="mt-3">
      <div className="relative overflow-hidden rounded-3xl bg-soft">
        {video ? (
          <video className="max-h-[420px] w-full bg-black" controls playsInline preload="metadata" src={current.url} />
        ) : (
          <button type="button" className="block w-full" onClick={() => setOpen(true)}>
            <img src={current.url} alt={title} className="max-h-[420px] w-full object-contain" />
          </button>
        )}
        {media.length > 1 ? (
          <>
            <button
              type="button"
              className="absolute left-2 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-card/90 text-lg font-semibold"
              onClick={() => setIndex((value) => (value + media.length - 1) % media.length)}
              aria-label="Previous slide"
            >
              ‹
            </button>
            <button
              type="button"
              className="absolute right-2 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-card/90 text-lg font-semibold"
              onClick={() => setIndex((value) => (value + 1) % media.length)}
              aria-label="Next slide"
            >
              ›
            </button>
            <span className="absolute bottom-2 right-2 rounded-full bg-card/90 px-2 py-1 text-xs font-semibold">
              {index + 1} / {media.length}
            </span>
          </>
        ) : null}
      </div>
      {media.length > 1 ? (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {media.map((item, itemIndex) => (
            <button
              key={item.url}
              type="button"
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border ${itemIndex === index ? "border-accent" : "border-line"}`}
              onClick={() => setIndex(itemIndex)}
              aria-label={`Slide ${itemIndex + 1}`}
            >
              {item.type === "video" ? (
                <span className="flex h-full items-center justify-center text-xs">Video</span>
              ) : (
                <img src={item.url} alt="" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      ) : null}
      {open && !video ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true">
          <button type="button" className="absolute right-4 top-4 min-h-11 rounded-full bg-card px-4 text-sm font-semibold" onClick={() => setOpen(false)}>
            Close
          </button>
          <img src={current.url} alt={title} className="max-h-full max-w-full object-contain" />
        </div>
      ) : null}
    </div>
  );
}
