import { PageHeader } from "@/components/page-header";
import { requireStaffPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PulseBoard } from "./pulse-board";

export const dynamic = "force-dynamic";
export const metadata = { title: "Patient Pulse" };

export default async function PulsePage() {
  await requireStaffPage();
  const entries = await prisma.patientPulse.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <>
      <PageHeader eyebrow="This week" title="Patient Pulse" subtitle="What we heard from patients this week. Questions, stories, and education topics. No names or health details." />
      <PulseBoard entries={entries.map((entry) => ({ id: entry.id, kind: entry.kind, body: entry.body, createdAt: entry.createdAt.toISOString() }))} />
    </>
  );
}
