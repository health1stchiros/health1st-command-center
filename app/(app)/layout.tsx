import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/auth";
import { countNeedsReview } from "@/lib/review";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const inboxCount = await countNeedsReview();
  return <Shell inboxCount={inboxCount}>{children}</Shell>;
}
