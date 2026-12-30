"use client";

import { useEffect } from "react";

const VERSION = "2026-12-30-save";

export function SwRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => Promise.all(registrations.map((registration) => registration.update())))
      .catch(() => undefined);
    navigator.serviceWorker.register(`/sw.js?v=${VERSION}`).catch(() => undefined);
  }, []);
  return null;
}
