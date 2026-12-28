import { PageHeader } from "@/components/page-header";
import { requireStaffPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trending Reels" };

export default async function TrendingPage() {
  await requireStaffPage();
  const rows = await prisma.trendingVideo.findMany({ orderBy: { id: "asc" } });
  return (
    <>
      <PageHeader eyebrow="This week" title="Trending Reels" subtitle="Five formats for the week of Dec 28, 2026. Film the Health 1st version. Keywords stay off until a trigger is live." />
      <div className="space-y-3">
        {rows.map((row) => (
          <article key={row.id} className="rounded-card border border-line bg-card p-4 shadow-card" data-testid="trend-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{row.weekLabel}</p>
            <h2 className="mt-1 font-serif text-2xl leading-tight">{row.title}</h2>
            <p className="mt-1 text-sm text-muted">{row.reachBadge}</p>
            <p className="mt-3 text-sm leading-6">
              <span className="font-semibold">Hook: </span>
              {row.hook}
            </p>
            <p className="mt-2 text-sm leading-6">
              <span className="font-semibold">Example: </span>
              {row.viralExample}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              <span className="font-semibold">Health 1st version: </span>
              {row.readyVersion}
            </p>
            {row.keyword ? (
              <p className="mt-2 text-sm">
                <span className="font-semibold">Suggested keyword: </span>
                {row.keyword}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
