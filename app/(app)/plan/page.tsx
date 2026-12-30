import { PageHeader } from "@/components/page-header";
import { readGhl } from "@/lib/ghl";
import { prisma } from "@/lib/prisma";
import { listCards } from "@/lib/review";
import { addIsoDays, mondayOnOrBefore, todayChicago } from "@/lib/time";
import { requireStaffPage } from "@/lib/auth";
import { PlanBoard } from "./plan-board";

export const metadata = { title: "Plan" };

export default async function PlanPage() {
  await requireStaffPage();
  const today = todayChicago();
  const start = mondayOnOrBefore(today);
  const [items, ideas, ghl] = await Promise.all([
    listCards(),
    prisma.idea.findMany({ where: { used: false }, orderBy: { createdAt: "desc" } }),
    readGhl(),
  ]);
  const days = Array.from({ length: 14 }, (_, index) => addIsoDays(start, index));
  return (
    <>
      <PageHeader
        eyebrow="Social"
        title="Plan"
        subtitle="The content queue, the next two weeks, and who is doing what. Sample posts are marked."
      />
      <PlanBoard
        items={items}
        ideas={ideas.map((idea) => ({ id: idea.id, text: idea.text, isSample: idea.isSample }))}
        days={days}
        today={today}
        ghlConnected={ghl.configured}
        ghlPosts={ghl.posts}
      />
    </>
  );
}
