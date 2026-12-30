import type { GhlFollowUps } from "@/lib/ghl";
import { DrGinaQueues, type GinaFilm, type GinaLetter } from "@/components/dr-gina-queues";
import { DecisionCards, type DecisionCard } from "@/components/decision-cards";
import { DeskTodos, type DeskTodoRow } from "@/components/desk-todos";
import { ClosingChecklist, type ClosingHistoryRow, type ClosingItemView, type ClosingTick } from "@/components/closing-checklist";
import { SopsNeeded, type SopRow } from "@/components/sops-needed";

export function FollowUpLists({
  data,
  film,
  letters,
  decisions,
  todos,
  closing,
  sops,
}: {
  data: GhlFollowUps;
  film: GinaFilm[];
  letters: GinaLetter[];
  decisions: DecisionCard[];
  todos: DeskTodoRow[];
  sops: SopRow[];
  closing: {
    dayLabel: string;
    closeLabel: string;
    openToday: boolean;
    items: ClosingItemView[];
    ticks: ClosingTick[];
    history: ClosingHistoryRow[];
  };
}) {
  return (
    <div className="mb-3 space-y-3">
      <section className="rounded-card border border-line bg-card p-4 shadow-card" data-testid="needs-front-desk">
        <h2 className="font-serif text-2xl">Needs Front Desk / To Do</h2>
        <ClosingChecklist {...closing} />
        <DeskTodos items={todos} />
        <SopsNeeded items={sops} />
        {data.frontDesk.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{data.configured ? "None right now." : "Connects when the GoHighLevel key is added."}</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {data.frontDesk.map((row, index) => (
              <li key={`${row.who}-${row.reason}-${row.date ?? "none"}-${index}`} className="rounded-2xl bg-soft px-3 py-2">
                <span className="block text-sm font-semibold">{row.who}</span>
                <span className="block text-sm">{row.reason}</span>
                <span className="text-xs text-muted">{row.date ?? "No date"}</span>
              </li>
            ))}
          </ul>
        )}
        <DecisionCards cards={decisions.filter((card) => card.audience === "desk")} />
      </section>
      <section className="rounded-card border border-line bg-card p-4 shadow-card" data-testid="needs-dr-gina">
        <h2 className="font-serif text-2xl">Needs Dr. Gina</h2>
        <p className="mt-1 text-sm text-muted">To-dos, newsletter approvals, and talking-video or photo prompts.</p>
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
        <DecisionCards cards={decisions.filter((card) => card.audience === "gina")} />
      </section>
      <p className="px-1 text-xs leading-5 text-muted">
        Open GoHighLevel tasks, plus contacts tagged ig-first, needs-front-desk, or needs-dr-gina. First name and last initial, the reason, and the date. A missing tag leaves that list empty. Nothing here is saved.
      </p>
      {data.note ? <p className="px-1 text-xs text-muted">{data.note}</p> : null}
    </div>
  );
}
