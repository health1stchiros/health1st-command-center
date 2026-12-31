import { NewsletterBoard } from "./newsletter-board";
import { requireStaffPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toNewsletter } from "@/lib/newsletter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Newsletter" };

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ id?: string; status?: string }> }) {
  await requireStaffPage();
  const params = await searchParams;
  const rows = await prisma.newsletter.findMany({ orderBy: { updatedAt: "desc" } });
  return <NewsletterBoard initial={rows.map(toNewsletter)} initialId={params.id ?? null} initialStatus={params.status ?? null} />;
}
