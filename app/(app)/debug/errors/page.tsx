import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/auth";
import { formatWhen } from "@/lib/time";

export const metadata = { title: "Server errors" };
export const dynamic = "force-dynamic";

export default async function DebugErrorsPage() {
  await requireStaffPage();
  let rows: { id: string; route: string; method: string; message: string; stack: string; createdAt: Date }[] = [];
  let loadError = "";
  try {
    rows = await prisma.$queryRaw`
      select "id", "route", "method", "message", "stack", "createdAt"
      from "ServerError"
      order by "createdAt" desc
      limit 50
    `;
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Could not read server errors.";
  }

  return (
    <>
      <PageHeader eyebrow="Debug" title="Server errors" subtitle="The last 50 errors the server saved. This page is only for signed-in staff." />
      {loadError ? <p className="rounded-2xl bg-bad px-3 py-2 text-sm font-semibold text-white">{loadError}</p> : null}
      {rows.length === 0 && !loadError ? <p className="text-sm text-muted">No server errors saved yet.</p> : null}
      <ul className="flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-card border border-line bg-card p-4">
            <p className="text-sm font-semibold">
              {row.method} {row.route}
            </p>
            <p className="mt-1 text-sm">{row.message}</p>
            <pre className="mt-2 whitespace-pre-wrap text-xs text-muted">{row.stack}</pre>
            <p className="mt-2 text-xs text-muted">{formatWhen(row.createdAt)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
