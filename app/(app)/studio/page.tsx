import { headers } from "next/headers";
import { PageHeader } from "@/components/page-header";
import { StudioBoard } from "@/components/studio-board";
import { prisma } from "@/lib/prisma";
import { getIdentity } from "../../../cursor/identity";

export const dynamic = "force-dynamic";
export const metadata = { title: "Studio" };

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ reel?: string }> }) {
  const params = await searchParams;
  const identity = await getIdentity(await headers());
  if (!identity.verified) {
    return (
      <>
        <PageHeader eyebrow="Recording studio" title="Studio" subtitle="Sign in with Grok to open the studio." />
        <p className="text-sm text-muted">The clinic studio stays closed until the team sign-in is present.</p>
      </>
    );
  }
  const [reels, shots, assets, memos, ideas] = await Promise.all([
    prisma.studioReel.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
    prisma.studioShot.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
    prisma.studioAsset.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, kind: true, title: true, tag: true, mime: true },
    }),
    prisma.studioMemo.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, idea: true, mime: true },
    }),
    prisma.studioIdea.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Recording studio"
        title="Studio"
        subtitle="Talking reels, B-roll, uploads, voice memos, and the idea banks. Clinic content only."
      />
      <StudioBoard
        reels={reels.map((reel) => ({ id: reel.id, reelKey: reel.reelKey, title: reel.title, script: reel.script }))}
        shots={shots}
        assets={assets}
        memos={memos}
        ideas={ideas}
        initialReel={params.reel}
      />
    </>
  );
}
