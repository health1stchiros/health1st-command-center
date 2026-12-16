import { headers } from "next/headers";
import { PageHeader } from "@/components/page-header";
import { PlaybookTools } from "@/components/playbook-tools";
import { prisma } from "@/lib/prisma";
import { safeLink } from "@/lib/links";
import { getIdentity } from "../../../cursor/identity";

export const dynamic = "force-dynamic";
export const metadata = { title: "Playbook" };

const RULES: { title: string; lines: string[] }[] = [
  {
    title: "Posting",
    lines: [
      "4–5 posts a week: about 2 reels, 1 carousel, 1 single image, and 1 story set with a link sticker or poll.",
      "Every reel also goes to TikTok.",
      "Plus 2–3 Google Business posts a week.",
    ],
  },
  {
    title: "Content mix",
    lines: [
      "About 50% Foundations of Health, the clinic's current 12-week program.",
      "About 30% chiropractic education: posture, nervous system, headaches, back and neck, whole-family care, pediatric chiro for focus, colic, and sleep, desk and phone habits, and kids and pregnancy care.",
      "About 20% office life: meet the team, Finn the office dog, patient wins with written consent, Inver Grove Heights community, and holidays.",
    ],
  },
  {
    title: "Content types",
    lines: [
      "Talking reels: Dr. Gina to camera, script in Studio.",
      "Trending-audio reels: the sound stays low under her voice.",
      "Trend remixes: one clinic fact in the trend's format.",
      "Carousels: one idea per slide, a real photo on almost every graphic.",
      "Tip or quote posts: one useful line, not a lecture.",
      "Story polls: one question, then a reply in the next story.",
      "Behind the scenes: front desk, Finn, the team.",
      "B-roll montages: the shot list in Studio.",
    ],
  },
  {
    title: "Video rules",
    lines: [
      "Hook on screen in the first 1–2 seconds, large, inside the safe zone.",
      "Fast cuts: a new shot or zoom every 2–3 seconds. No ums.",
      "Auto-captions in the brand font, spell-checked.",
      "Don't pile text on self-edited videos.",
      "Export 1080×1920.",
    ],
  },
  {
    title: "Captions",
    lines: [
      "A scroll-stopping first line.",
      "3–5 short warm first-person lines. 'At our office we see…'",
      "One clear call to action.",
      "5–8 hashtags, local plus niche.",
    ],
  },
  {
    title: "Photo rules",
    lines: [
      "Real office photos and video. No stock unless there is nothing else.",
      "Use Canva clinic photos plus team and Dr. Gina phone uploads, newest first, but a mix.",
      "Never the same photo twice in a carousel or in back-to-back posts.",
      "Bright, clear edits: lift exposure, a little contrast and warmth, crisp whites, no faded filters.",
      "Vertical, natural window light, clean background.",
    ],
  },
  {
    title: "Design",
    lines: [
      "Canva brand-kit colors and logo.",
      "A bold headline font plus one cursive accent word.",
      "A real photo on almost every graphic.",
      "A soft warm palette with one richer accent.",
    ],
  },
  {
    title: "Voice and rules",
    lines: [
      "Warm, trustworthy, local, educational. Never salesy or scary.",
      "No fear-based marketing, no cure or treatment claims, no result promises.",
      "Say 'get to the why'.",
      "Patient stories and photos only with written consent, and no health details.",
      "Say Dr. Gina, or Dr. Gina Rivas-Castro, D.C. Never Virginia.",
      "Don't name any naturopath or other provider.",
      "Services are only family, prenatal, and pediatric chiropractic, INSiGHT scans, infrared sauna, and SoftWave.",
      "No exam discounts. The only offer is New-patient VIP self-pay $149 (a $249 value).",
      "Don't claim workshops are free.",
      "Never claim spots are running out unless that is true.",
      "Faith can appear naturally in Foundations posts. Clinic posts stay welcoming to everyone.",
      "Nothing goes live without Raquel's approval in the dashboard.",
    ],
  },
  {
    title: "Workflow",
    lines: [
      "Batch a week at a time.",
      "Review the week's top posts: reach, saves, shares, and DMs.",
      "Do more of what worked.",
    ],
  },
];

export default async function PlaybookPage() {
  const identity = await getIdentity(await headers());
  if (!identity.verified) {
    return (
      <>
        <PageHeader eyebrow="Social" title="Playbook" subtitle="Sign in with Grok to read the playbook." />
      </>
    );
  }
  const [trends, ideas] = await Promise.all([
    prisma.trendSound.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.funIdea.findMany({ orderBy: { createdAt: "asc" } }),
  ]);
  return (
    <>
      <PageHeader eyebrow="Social" title="Playbook" subtitle="The clinic's rules and fun ideas, next to the work in Studio." />
      <div className="mb-6 space-y-3">
        {RULES.map((rule) => (
          <section key={rule.title} className="rounded-card border border-line bg-card p-4">
            <h2 className="font-serif text-2xl">{rule.title}</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6">
              {rule.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <PlaybookTools
        trends={trends.map((trend) => ({
          id: trend.id,
          name: trend.name,
          link: trend.link ? safeLink(trend.link) : null,
          platform: trend.platform,
          why: trend.why,
          expiresOn: trend.expiresOn,
          used: trend.used,
        }))}
        ideas={ideas.map((idea) => ({ id: idea.id, kind: idea.kind, text: idea.text }))}
      />
    </>
  );
}
