import { PageHeader } from "@/components/page-header";
import { listCards } from "@/lib/review";
import { requireStaffPage } from "@/lib/auth";
import { InboxBoard } from "./inbox-board";

export const metadata = { title: "Inbox" };

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  await requireStaffPage();
  const params = await searchParams;
  const items = await listCards();
  return (
    <>
      <PageHeader
        eyebrow="Approvals"
        title="Inbox"
        subtitle="Raquel gives the final yes for now. Approve means schedule. Nothing goes live from this page by itself."
      />
      <InboxBoard items={items} initialKey={params.item ?? null} />
    </>
  );
}
