import Link from "next/link";
import { FollowUpLists } from "@/components/follow-up-lists";
import { TodayGoals } from "@/components/today-goals";
import { PageHeader } from "@/components/page-header";
import { RememberedName } from "@/components/remembered-name";
import { SwipeDeck } from "@/components/swipe-deck";
import { readFollowUps } from "@/lib/ghl";
import { prisma } from "@/lib/prisma";
import { applyGoalsUpdateOnLoad } from "@/lib/goals-update";
import { countNeedsGina } from "@/lib/newsletter";
import { countNeedsReview, listCards } from "@/lib/review";
import { buildStand, type GoalRow, type MilestoneRow, type WeekRow } from "@/lib/stand";
import { safeLink } from "@/lib/links";
import { addIsoDays, ageLabel, formatLong, formatShort, formatTimeCt, formatWhen, greeting, mondayOnOrBefore, todayChicago } from "@/lib/time";
import { CLOSING_ITEMS, closeLabel, isOpenDay, openDayLabel, recentOpenDays } from "@/lib/closing";
import { requireStaffPage } from "@/lib/auth";
import { viewerLabel } from "@/lib/viewer";

export const metadata = { title: "Dashboard" };

export default async function TodayPage() {
  await requireStaffPage();
  await applyGoalsUpdateOnLoad();
  const viewer = await viewerLabel();
  const today = todayChicago();
  const weekStart = mondayOnOrBefore(today);
  const thisWeekEnd = addIsoDays(weekStart, 6);
  const nextWeekEnd = addIsoDays(weekStart, 13);
  const historyDays = recentOpenDays(today, 7, false);
  const closingDays = isOpenDay(today) ? [today, ...historyDays] : historyDays;
  const [waitingCount, newsletterCount, openQuestions, cards, briefing, weeks, goals, milestones, followUps, ginaTasks, decisions, deskTodos, closingChecks, sopItems] = await Promise.all([
    countNeedsReview(),
    countNeedsGina().catch(() => 0),
    prisma.reviewItem.count({ where: { itemType: "question", currentStatus: "needs_review", incomplete: false } }),
    listCards(),
    prisma.briefing.findUnique({ where: { id: "latest" } }),
    prisma.weekStat.findMany(),
    prisma.goal.findMany({ orderBy: { title: "asc" } }),
    prisma.milestone.findMany(),
    readFollowUps(),
    prisma.ginaTask.findMany({ where: { status: { in: ["needs_gina", "edits"] } }, orderBy: { createdAt: "asc" } }),
    prisma.decisionPrompt.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.deskTodo.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.closingCheck.findMany({ where: { day: { in: closingDays } } }),
    prisma.sopItem.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const scheduled = cards.filter((card) => {
    if (card.currentStatus !== "scheduled" || !card.scheduledFor) return false;
    const day = todayChicago(new Date(card.scheduledFor));
    return day >= weekStart && day <= nextWeekEnd;
  });
  const stale = cards.filter((card) => {
    if (card.currentStatus !== "approved" || !card.approvedAt) return false;
    if (card.progress && card.progress !== "approved") return false;
    return Date.now() - new Date(card.approvedAt).getTime() >= 2 * 60 * 60 * 1000;
  });
  const stand = buildStand({
    today,
    weekStart: mondayOnOrBefore(today),
    weeks: weeks.map(toWeek),
    goals: goals.map(toGoal),
    milestones: milestones.map(toMilestone),
  });
  const todaysWork = cards.filter((card) => card.plannedDate === today && card.currentStatus !== "denied");
  const priorities = parseList(briefing?.priorities).slice(0, 3);
  const sections = parseSections(briefing?.sections);
  const deck = [
    {
      title: "Top priorities",
      body: priorities.length ? "Tap a priority to open it." : "No priorities yet.",
      links: priorities.map((item) => ({ label: item.text, url: item.url || "/inbox" })),
    },
    ...sections.map((section) => ({ title: section.title, body: section.body })),
  ];
  const reviewPosts = cards.filter((card) => !card.isSample && !card.incomplete && !card.needsFilming && (card.currentStatus === "needs_review" || card.currentStatus === "edited"));
  const firstName = viewer.name.split(" ")[0];

  return (
    <>
      <PageHeader eyebrow={formatLong(today)} title="Dashboard" subtitle={`${greeting()}, ${firstName}. The clinic's day, not a personal briefing.`} />
      {viewer.fromGate ? null : <RememberedName />}
      {briefing?.isSample ? <p className="mb-3 rounded-2xl bg-butter px-3 py-2 text-xs font-semibold">Sample plan. Not a live clinic briefing.</p> : null}
      <TodayGoals
        goals={["revenue-month", "new-patients-month", "visits-week", "recall-month"].map((key) => {
          const goal = goals.find((row) => row.key === key);
          return {
            key,
            title: goal?.title || key,
            unit: goal?.unit || "",
            target: goal?.target || 0,
            current: goal?.manualCurrent ?? 0,
          };
        })}
      />
      <Link href="/inbox" className="mb-3 block rounded-card bg-butter p-4 shadow-card" data-testid="today-inbox">
        <p className="font-serif text-2xl">{waitingCount ? `${waitingCount} waiting for you` : "Inbox is clear"}</p>
        <p className="mt-1 text-sm">Open Inbox to approve posts one at a time.</p>
      </Link>
      <Link href="/newsletter?status=needs_gina" className="mb-3 block rounded-card border border-line bg-card p-4 shadow-card" data-testid="today-newsletter">
        <p className="font-serif text-2xl">{newsletterCount ? `${newsletterCount} Needs Dr. Gina` : "No newsletters waiting on Dr. Gina"}</p>
        <p className="mt-1 text-sm">Open Newsletter to review the letters.</p>
      </Link>
      <ScheduledCard items={scheduled} thisWeekEnd={thisWeekEnd} />
      <FollowUpLists
        data={followUps}
        film={ginaTasks.filter((task) => task.kind === "film").map((task) => ({ id: task.id, title: task.title, reelKey: task.reelKey, status: task.status }))}
        letters={ginaTasks.filter((task) => task.kind === "newsletter").map((task) => ({ id: task.id, title: task.title, status: task.status, editNote: task.editNote }))}
        closing={{
          dayLabel: formatLong(today),
          closeLabel: closeLabel(today),
          openToday: isOpenDay(today),
          items: CLOSING_ITEMS.map((item) => ({ key: item.key, label: item.label, note: item.note })),
          ticks: closingChecks
            .filter((row) => row.day === today)
            .map((row) => ({
              itemKey: row.itemKey,
              done: row.done,
              actorName: row.actorName,
              tickedAt: row.tickedAt.toISOString(),
            })),
          history: historyDays.map((day) => ({
            day,
            label: openDayLabel(day),
            phoneForwarded: closingChecks.some((row) => row.day === day && row.itemKey === "phone_forward" && row.done),
          })),
        }}
        sops={sopItems.map((item) => ({
          id: item.id,
          name: item.name,
          status: item.status,
          loomBadge: item.loomBadge,
          note: item.note,
          done: item.done,
        }))}
        todos={deskTodos.map((todo) => ({
          id: todo.id,
          title: todo.title,
          note: todo.note,
          link: todo.link,
          done: todo.done,
        }))}
        decisions={decisions.map((card) => ({
          id: card.id,
          audience: card.audience,
          kind: card.kind,
          title: card.title,
          prompt: card.prompt,
          linkedKeys: card.linkedKeys,
          answer: card.answer,
          notes: card.notes,
          status: card.status,
        }))}
      />
      <section className="mb-3 rounded-card border border-line bg-card p-4 shadow-card" data-testid="clinic-milestones">
        <h2 className="font-serif text-2xl">Clinic milestones</h2>
        {stand.nextUp.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No milestones waiting.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {stand.nextUp.slice(0, 4).map((item) => (
              <li key={item.key} className="rounded-2xl bg-soft px-3 py-2 text-sm">
                <span className="font-semibold">{item.title}</span>
                <span className="mt-1 block text-muted">{item.current} of {item.target}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4 shadow-card" data-testid="needs-review">
        <h2 className="font-serif text-2xl">Needs review</h2>
        {reviewPosts.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing is waiting for approval.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {reviewPosts.map((card) => (
              <li key={card.postKey}>
                <Link href={`/inbox?item=${card.postKey}`} className="block min-h-11 rounded-2xl bg-soft px-3 py-2">
                  <span className="block text-sm font-semibold">{card.title}</span>
                  <span className="text-xs text-muted">
                    {[card.format || "Post", "Instagram", card.badges.find((badge) => badge.startsWith("Due tomorrow"))]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4 shadow-card">
        <h2 className="font-serif text-2xl">Waiting on the team</h2>
        {stale.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing approved has been sitting for 2 hours.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {stale.slice(0, 8).map((card) => (
              <li key={card.postKey}>
                <Link href={`/inbox?item=${card.postKey}`} className="block min-h-11 rounded-2xl bg-soft px-3 py-2">
                  <span className="block text-sm font-semibold">{card.title}</span>
                  <span className="text-xs text-muted">
                    {card.ownerAgent || "Unassigned"} · {card.approvedAt ? ageLabel(new Date(card.approvedAt)) : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {stale.length > 8 ? <p className="mt-2 text-sm">+{stale.length - 8} more in Inbox, Approved tab</p> : null}
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4 shadow-card">
        <h2 className="font-serif text-2xl">On the plan today</h2>
        {todaysWork.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing is dated for today.</p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm">
            {todaysWork.map((card) => (
              <li key={card.postKey} className="flex justify-between gap-3">
                <span>
                  {formatTimeCt(card.plannedTimeCt)} {card.title}
                </span>
                <span className="text-muted">{card.assignee || "Unassigned"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Link href="/grow" className="mb-3 block rounded-card border border-line bg-card p-4 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Where the clinic stands</p>
        <p className="mt-1 text-sm leading-6" data-testid="today-headline">
          {stand.headline}
        </p>
        <p className="mt-2 text-sm text-accent-deep">
          This week: {stand.thisWeek.entered ? `${stand.thisWeek.visits ?? "—"} visits` : "totals not entered"}
          {stand.nextUp[0] ? ` · Next up: ${stand.nextUp[0].title}` : ""}
        </p>
      </Link>
      {deck.length > 0 && deck[0].title !== "Top priorities" || sections.length || priorities.length ? <SwipeDeck items={deck} /> : null}
      {briefing && briefing.date !== today ? <p className="mt-2 text-xs text-muted">Plan notes from {formatShort(briefing.date)}.</p> : null}
    </>
  );
}

function parseList(value: string | null | undefined): { text: string; url?: string }[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    const items: { text: string; url?: string }[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const row = item as { text?: unknown; url?: unknown };
      if (typeof row.text !== "string") continue;
      const url = typeof row.url === "string" ? safeLink(row.url) : null;
      items.push({ text: row.text, url: url ?? undefined });
    }
    return items;
  } catch {
    return [];
  }
}

function parseSections(value: string | null | undefined): { title: string; body: string }[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const row = item as { title?: unknown; body?: unknown };
        if (typeof row.title !== "string") return null;
        return { title: row.title, body: typeof row.body === "string" ? row.body : "" };
      })
      .filter((item): item is { title: string; body: string } => Boolean(item));
  } catch {
    return [];
  }
}

function toWeek(row: {
  weekStart: string;
  visits: number | null;
  newPatients: number | null;
  reactivations: number | null;
  collectionsCents: number | null;
  collectionsGoalCents: number | null;
  isSample: boolean;
  note: string | null;
}): WeekRow {
  return row;
}

function ScheduledCard({
  items,
  thisWeekEnd,
}: {
  items: { postKey: string; title: string; scheduledFor: string | null; scheduledPlatforms: string[] }[];
  thisWeekEnd: string;
}) {
  const thisWeek = items.filter((item) => item.scheduledFor && todayChicago(new Date(item.scheduledFor)) <= thisWeekEnd);
  const nextWeek = items.filter((item) => item.scheduledFor && todayChicago(new Date(item.scheduledFor)) > thisWeekEnd);
  return (
    <section className="mb-3 rounded-card border border-line bg-card p-4 shadow-card" data-testid="today-scheduled">
      <h2 className="font-serif text-2xl">Scheduled posts</h2>
      <ScheduleGroup label="This week" items={thisWeek} />
      <ScheduleGroup label="Next week" items={nextWeek} />
    </section>
  );
}

function ScheduleGroup({
  label,
  items,
}: {
  label: string;
  items: { postKey: string; title: string; scheduledFor: string | null; scheduledPlatforms: string[] }[];
}) {
  return (
    <div className="mt-3">
      <p className="text-sm font-semibold">{label}</p>
      {items.length === 0 ? <p className="mt-1 text-sm text-muted">Nothing scheduled.</p> : null}
      <ul className="mt-1 flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.postKey} className="text-sm">
            <Link href={`/inbox?item=${encodeURIComponent(item.postKey)}`} className="font-semibold text-accent-deep">
              {item.title}
            </Link>
            <span className="text-muted">
              {" "}
              · {item.scheduledFor ? formatWhen(new Date(item.scheduledFor)) : ""}
              {item.scheduledPlatforms.length ? ` · ${item.scheduledPlatforms.join(", ")}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function toGoal(row: {
  key: string;
  title: string;
  unit: string;
  target: number;
  deadline: string | null;
  startDate: string | null;
  startValue: number;
  manualCurrent: number | null;
  statSource: string | null;
  window: string;
  status: string;
  isSample: boolean;
}): GoalRow {
  return row;
}

function toMilestone(row: {
  key: string;
  title: string;
  targetCount: number;
  manualCount: number | null;
  statSource: string | null;
  year: number;
  celebrated: boolean;
  isSample: boolean;
  note: string | null;
}): MilestoneRow {
  return row;
}
