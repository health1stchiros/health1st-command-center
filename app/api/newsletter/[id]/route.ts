import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { changeNewsletterStatus, saveNewsletter, toNewsletter, type NewsletterStatus } from "@/lib/newsletter";
import { requireDashboard } from "@/lib/viewer";
import { withWriteErrors } from "@/lib/server-error";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const row = await prisma.newsletter.findUnique({ where: { id } });
  if (!row) return NextResponse.json({ error: "Newsletter not found" }, { status: 404 });
  const versions = await prisma.newsletterVersion.findMany({
    where: { newsletterId: id },
    orderBy: { version: "desc" },
    take: 20,
    select: { id: true, version: true, subject: true, createdBy: true, createdAt: true },
  });
  return NextResponse.json({
    newsletter: toNewsletter(row),
    versions: versions.map((version) => ({ ...version, createdAt: version.createdAt.toISOString() })),
  });
}

async function PATCHHandler(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON required" }, { status: 400 });
  const saved = await saveNewsletter(id, body, viewer.name, body.saveVersion === true);
  if ("error" in saved) return NextResponse.json({ error: saved.error }, { status: saved.status });
  return NextResponse.json({ newsletter: saved });
}

async function POSTHandler(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { action?: string; comment?: string } | null;
  const action = body?.action || "";
  const comment = typeof body?.comment === "string" ? body.comment.trim().slice(0, 1000) : "";
  const map: Record<string, { status: NewsletterStatus; event: string | null }> = {
    submit: { status: "needs_gina", event: "newsletter_submitted" },
    approve: { status: "approved", event: "newsletter_approved" },
    edits: { status: "draft", event: "newsletter_edits_requested" },
    draft: { status: "draft", event: null },
  };
  const next = map[action];
  if (!next) return NextResponse.json({ error: "Unknown newsletter action" }, { status: 400 });
  if (action === "edits" && !comment) return NextResponse.json({ error: "Write the edit comment." }, { status: 400 });
  const saved = await changeNewsletterStatus(id, next.status, comment || null, next.event);
  if ("error" in saved) return NextResponse.json({ error: saved.error }, { status: saved.status });
  return NextResponse.json({ newsletter: saved });
}

export const PATCH = withWriteErrors("/api/newsletter/[id]", "PATCH", PATCHHandler);
export const POST = withWriteErrors("/api/newsletter/[id]", "POST", POSTHandler);
