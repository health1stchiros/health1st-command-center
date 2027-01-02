import { Shell } from "@/components/shell";
import { requireStaffPage } from "@/lib/auth";
import { countNeedsReview } from "@/lib/review";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireStaffPage();
  const inboxCount = await countNeedsReview().catch(() => 0);
  return <Shell inboxCount={inboxCount}>{children}</Shell>;
}
