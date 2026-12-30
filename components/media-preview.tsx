"use client";

import { useState } from "react";

export type PreviewMedia = { url: string; type: string };

function isVideo(item: PreviewMedia) {
  return item.type === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(item.url);
}

function isImage(item: PreviewMedia) {
  if (isVideo(item)) return false;
  if (item.type === "image" || item.type === "photo") return true;
  return /\.(jpe?g|png|webp|gif)(\?|$)/i.test(item.url) || item.url.startsWith("/media/");
}

export function MediaPreview({ media, title }: { media: PreviewMedia[]; title: string }) {
  const slides = media.filter((item) => isVideo(item) || isImage(item));
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  if (slides.length === 0) {
    return <div className="mt-3 flex h-40 items-center justify-center rounded-3xl bg-soft text-sm text-muted">No photo or video on this card.</div>;
  }
  const current = slides[Math.min(index, slides.length - 1)];
  const video = isVideo(current);
  const broken = Boolean(failed[current.url]);

  return (
    <div className="mt-3" data-testid="post-media">
      <div className="relative overflow-hidden rounded-3xl bg-soft">
        {broken ? (
          <div className="flex h-40 items-center justify-center px-4 text-center text-sm text-muted">This photo or video could not be loaded.</div>
        ) : video ? (
          <video
            className="max-h-[420px] w-full bg-black"
            controls
            playsInline
            preload="metadata"
            src={current.url}
            onError={() => setFailed((currentFailed) => ({ ...currentFailed, [current.url]: true }))}
          />
        ) : (
          <button type="button" className="block w-full" onClick={() => setOpen(true)}>
            <img
              src={current.url}
              alt={title}
              className="max-h-[420px] w-full object-contain"
              onError={() => setFailed((currentFailed) => ({ ...currentFailed, [current.url]: true }))}
            />
          </button>
        )}
        {slides.length > 1 ? (
          <>
            <button
              type="button"
              className="absolute left-2 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-card/90 text-lg font-semibold"
              onClick={() => setIndex((value) => (value + slides.length - 1) % slides.length)}
              aria-label="Previous slide"
            >
              ‹
            </button>
            <button
              type="button"
              className="absolute right-2 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-card/90 text-lg font-semibold"
              onClick={() => setIndex((value) => (value + 1) % slides.length)}
              aria-label="Next slide"
            >
              ›
            </button>
            <span className="absolute bottom-2 right-2 rounded-full bg-card/90 px-2 py-1 text-xs font-semibold">
              {index + 1} / {slides.length}
            </span>
          </>
        ) : null}
      </div>
      {slides.length > 1 ? (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {slides.map((item, itemIndex) => (
            <button
              key={`${item.url}-${itemIndex}`}
              type="button"
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border ${itemIndex === index ? "border-accent" : "border-line"}`}
              onClick={() => setIndex(itemIndex)}
              aria-label={`Slide ${itemIndex + 1}`}
            >
              {isVideo(item) ? (
                <span className="flex h-full items-center justify-center text-xs">Video</span>
              ) : (
                <img src={item.url} alt="" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      ) : null}
      {open && !video && !broken ? (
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
