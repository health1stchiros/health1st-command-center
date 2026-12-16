import { Shell } from "@/components/shell";
import { countNeedsReview } from "@/lib/review";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const inboxCount = await countNeedsReview();
  return <Shell inboxCount={inboxCount}>{children}</Shell>;
}
