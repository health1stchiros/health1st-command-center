"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/today", label: "Dashboard", testId: "nav-today" },
  { href: "/inbox", label: "Inbox", testId: "nav-inbox" },
  { href: "/studio", label: "Studio", testId: "nav-studio" },
  { href: "/pulse", label: "Pulse", testId: "nav-pulse" },
  { href: "/playbook", label: "Playbook", testId: "nav-playbook" },
  { href: "/newsletter", label: "Newsletter", testId: "nav-newsletter" },
];

export function Shell({ inboxCount, children }: { inboxCount: number; children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="mx-auto flex h-dvh w-full max-w-[680px] flex-col">
      <div className="flex items-center justify-between px-4 pb-1 pt-3">
        <Link href="/today" className="flex items-center gap-2">
          <img src="/brand/mark.svg" alt="" className="h-9 w-9" />
          <span className="text-sm font-semibold tracking-wide text-accent-deep">Health 1st</span>
        </Link>
        <Link href="/settings" className="min-h-11 min-w-11 rounded-full px-3 py-2 text-sm font-semibold text-accent-deep" data-testid="nav-settings">
          Settings
        </Link>
      </div>
      <main className="flex-1 overflow-y-auto px-4 pb-4">{children}</main>
      <nav className="grid grid-cols-6 border-t border-line bg-card px-1 pb-[max(8px,env(safe-area-inset-bottom))] pt-1" aria-label="Sections">
        {TABS.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              data-testid={tab.testId}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-11 flex-col items-center justify-center rounded-2xl px-0.5 text-center text-[9px] font-semibold leading-tight ${active ? "bg-soft text-accent-deep" : "text-muted"}`}
            >
              {tab.label}
              {tab.href === "/inbox" && inboxCount > 0 ? (
                <span className="absolute right-3 top-1 rounded-full bg-accent px-1.5 text-[10px] leading-4 text-white">{inboxCount}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      <p className="sr-only">Health 1st Chiropractic & Wellness Center. No patient health information belongs in this app.</p>
    </div>
  );
}
