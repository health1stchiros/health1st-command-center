import { PageHeader } from "@/components/page-header";
import { StudioBoard } from "@/components/studio-board";
import { requireStaffPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Studio" };

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ reel?: string }> }) {
  const params = await searchParams;
  await requireStaffPage();
  const [reels, assets, memos, ideas, postIdeas, filming] = await Promise.all([
    prisma.studioReel.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
    prisma.studioAsset.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, kind: true, title: true, tag: true, mime: true },
    }),
    prisma.studioMemo.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, idea: true, mime: true },
    }),
    prisma.studioIdea.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.postIdea.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, kind: true, body: true, link: true, note: true, fromName: true, status: true, mediaMime: true },
    }),
    prisma.reviewItem.findMany({
      where: { needsFilming: true, isSample: false, currentStatus: { in: ["needs_review", "edited", "needs_edits"] } },
      orderBy: { updatedAt: "desc" },
      select: { postKey: true, title: true, filmingBrief: true, assignee: true, format: true },
    }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Recording studio"
        title="Studio"
        subtitle="Talking reels, B-roll, uploads, voice memos, and the idea banks. Clinic content only."
      />
      <StudioBoard
        reels={reels.map((reel) => ({ id: reel.id, reelKey: reel.reelKey, title: reel.title, script: reel.script, notes: reel.notes }))}
        assets={assets}
        memos={memos}
        ideas={ideas}
        postIdeas={postIdeas}
        filming={filming}
        initialReel={params.reel}
      />
    </>
  );
}
