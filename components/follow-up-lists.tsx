import type { GhlFollowUps } from "@/lib/ghl";
import type { FollowUp } from "@/lib/follow-ups";

function List({ title, testId, rows, configured }: { title: string; testId: string; rows: FollowUp[]; configured: boolean }) {
  return (
    <section className="rounded-card border border-line bg-card p-4 shadow-card" data-testid={testId}>
      <h2 className="font-serif text-2xl">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{configured ? "None right now." : "Connects when the GoHighLevel key is added."}</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {rows.map((row, index) => (
            <li key={`${row.who}-${row.reason}-${row.date ?? "none"}-${index}`} className="rounded-2xl bg-soft px-3 py-2">
              <span className="block text-sm font-semibold">{row.who}</span>
              <span className="block text-sm">{row.reason}</span>
              <span className="text-xs text-muted">{row.date ?? "No date"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function FollowUpLists({ data }: { data: GhlFollowUps }) {
  return (
    <div className="mb-3 space-y-3">
      <List title="Needs front desk" testId="needs-front-desk" rows={data.frontDesk} configured={data.configured} />
      <List title="Needs Dr. Gina" testId="needs-dr-gina" rows={data.drGina} configured={data.configured} />
      <p className="px-1 text-xs leading-5 text-muted">
        Open GoHighLevel tasks, plus contacts tagged ig-first, needs-front-desk, or needs-dr-gina. First name and last initial, the reason, and the date. A missing tag leaves that list empty. Nothing here is saved.
      </p>
      {data.note ? <p className="px-1 text-xs text-muted">{data.note}</p> : null}
    </div>
  );
}
