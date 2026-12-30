import { PageHeader } from "@/components/page-header";
import { CLINIC, FOUNDATIONS_URL, FRAME_ANCESTORS, GHL_LOCATION_ID } from "@/lib/clinic";
import { prisma } from "@/lib/prisma";
import { formatWhen } from "@/lib/time";
import { requireStaffPage } from "@/lib/auth";
import { ClearSamples } from "./clear-samples";

export const metadata = { title: "Settings" };

const RULES = [
  "Every finished post is prepared for Facebook and Instagram. Reels are also prepared for TikTok once that account exists.",
  "Raquel approves clinic posts for now. Approve means the team may schedule that specific item. Nothing posts without that yes.",
  "Do not claim the schedule is full unless it is true. Do not use fear, shame, or guaranteed outcomes.",
  "Write for search: name the person the post is for, and put plain keywords in the caption and on-screen text. Hashtags are not the plan.",
  "Use the clinic's own photos. Bright and recognizable. No patient photo, story, or testimonial without written consent.",
  "Calls to action go only to live pages. Foundations of Health, if the clinic signs off, uses Dr. Gina's link only.",
  "The yearly theme calendar is not planned yet. Until it is, posts come from the clinic's own services and the queue in Plan.",
];

export default async function SettingsPage() {
  await requireStaffPage();
  const decisions = await prisma.decision.findMany({ orderBy: { decidedAt: "desc" }, take: 20 });
  const ghlOn = Boolean(process.env.GHL_API_KEY?.trim());
  const scheduleOn = Boolean(process.env.GHL_PRIVATE_KEY?.trim());
  return (
    <>
      <PageHeader eyebrow="Clinic" title="Settings" subtitle="Team, brand placeholders, rules, and the decision log. The original app had no Settings design, so this page is a simple version." />
      <section className="mb-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-serif text-2xl">Clinic</h2>
        <p className="mt-2 text-sm leading-6">
          {CLINIC.name}
          <br />
          {CLINIC.address}
          <br />
          <a href={`tel:${CLINIC.phoneTel}`}>{CLINIC.phone}</a>
          <br />
          Instagram {CLINIC.instagram}
          <br />
          {CLINIC.doctor} ({CLINIC.doctorShort})
        </p>
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-serif text-2xl">Who approves</h2>
        <p className="mt-2 text-sm leading-6">
          Raquel Diehl approves clinic posts for now. Later the clinic can name its own approver. Opening the app uses the clinic's Grok Bot sign-in. Decisions are labeled with that name.
        </p>
        <ul className="mt-2 list-disc pl-5 text-sm leading-6">
          <li>Raquel Diehl — approval</li>
          <li>Social coordinator — drafts, edits, scheduling after approval</li>
          <li>Front desk — stories and the phone number patients already know</li>
          <li>Dr. Gina — on camera when the clinic schedules it</li>
          <li>Reporting — weekly totals in Grow</li>
        </ul>
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-serif text-2xl">Brand kit</h2>
        <p className="mt-2 text-sm leading-6">No clinic brand guide is on file. Colors, type, and the mark are placeholders. Change the variables at the top of app/globals.css and replace public/brand/mark.svg.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <Swatch name="Background" value="#f3f0ea" />
          <Swatch name="Ink" value="#1c2430" />
          <Swatch name="Accent" value="#1f6f68" />
          <Swatch name="Butter" value="#f6e8c4" />
        </div>
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-serif text-2xl">Social rules</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm">
          Foundations link, held for compliance sign-off:{" "}
          <a className="font-semibold text-accent-deep" href={FOUNDATIONS_URL}>
            Dr. Gina's link
          </a>
        </p>
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-serif text-2xl">GoHighLevel embed</h2>
        <p className="mt-2 text-sm leading-6">
          Paste the public app URL ending in <span className="font-semibold">/today</span> into the Custom Menu Link. This build allows framing from {FRAME_ANCESTORS.join(", ")}.
        </p>
        <p className="mt-2 text-sm">Location id {GHL_LOCATION_ID}. Private integration key: {ghlOn ? "saved on the server" : "not added"}.</p>
        <p className="mt-2 text-sm">Social Planner scheduling key: {scheduleOn ? "saved on the server" : "not added"}. Approving a post schedules it only after that key is saved.</p>
        <p className="mt-2 text-sm text-muted">
          Read-only. Today lists open tasks and contacts tagged ig-first, needs-front-desk, or needs-dr-gina. The screen shows a first name, last initial, reason, and date. Contact records are not stored.
        </p>
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-serif text-2xl">Yearly calendar</h2>
        <p className="mt-2 text-sm leading-6">No monthly themes, events, discounts, or launches are confirmed for the clinic. Do not invent them. Plan from the queue until the clinic fills the year.</p>
      </section>
      <section className="mb-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-serif text-2xl">Activity</h2>
        {decisions.length === 0 ? <p className="mt-2 text-sm text-muted">No decisions yet.</p> : null}
        <ul className="mt-2 space-y-2 text-sm">
          {decisions.map((row) => (
            <li key={row.id}>
              <span className="font-semibold">{row.actorName || "Team"}</span> {row.decision} · {row.title}
              <span className="block text-xs text-muted">
                {formatWhen(row.decidedAt)}
                {row.processedResult ? ` · ${row.processedResult}` : ""}
                {row.pushError ? ` · push failed` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <ClearSamples />
      <form className="mt-4" action="/api/auth/logout" method="post">
        <button type="submit" className="min-h-11 w-full rounded-full border border-line text-sm font-semibold">
          Sign out
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-muted">Health 1st Chiropractic & Wellness Center · team</p>
    </>
  );
}

function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-line px-2 py-2">
      <span className="h-6 w-6 rounded-full border border-line" style={{ background: value }} />
      <span>
        {name}
        <span className="block text-muted">{value}</span>
      </span>
    </div>
  );
}
