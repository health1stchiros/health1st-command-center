import type { GhlFollowUps } from "@/lib/ghl";
import type { FollowUp } from "@/lib/follow-ups";
import { DrGinaQueues, type GinaFilm, type GinaLetter } from "@/components/dr-gina-queues";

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

export function FollowUpLists({
  data,
  film,
  letters,
}: {
  data: GhlFollowUps;
  film: GinaFilm[];
  letters: GinaLetter[];
}) {
  return (
    <div className="mb-3 space-y-3">
      <List title="Needs front desk" testId="needs-front-desk" rows={data.frontDesk} configured={data.configured} />
      <section className="rounded-card border border-line bg-card p-4 shadow-card" data-testid="needs-dr-gina">
        <h2 className="font-serif text-2xl">Needs Dr. Gina</h2>
        {data.drGina.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{data.configured ? "No tagged contacts right now." : "Tagged contacts connect when the GoHighLevel key is added."}</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {data.drGina.map((row, index) => (
              <li key={`${row.who}-${row.reason}-${row.date ?? "none"}-${index}`} className="rounded-2xl bg-soft px-3 py-2">
                <span className="block text-sm font-semibold">{row.who}</span>
                <span className="block text-sm">{row.reason}</span>
                <span className="text-xs text-muted">{row.date ?? "No date"}</span>
              </li>
            ))}
          </ul>
        )}
        <DrGinaQueues film={film} letters={letters} />
      </section>
      <p className="px-1 text-xs leading-5 text-muted">
        Open GoHighLevel tasks, plus contacts tagged ig-first, needs-front-desk, or needs-dr-gina. First name and last initial, the reason, and the date. A missing tag leaves that list empty. Nothing here is saved.
      </p>
      {data.note ? <p className="px-1 text-xs text-muted">{data.note}</p> : null}
    </div>
  );
}
