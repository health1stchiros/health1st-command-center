import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { apiKeyOk, bearer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { toCard } from "@/lib/review";

const STATUSES = ["needs_review", "edited", "approved", "edits_requested", "scheduled", "posted", "denied", "archived", "planned"];

async function PATCHHandler(request: Request, context: { params: Promise<{ postKey: string }> }) {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  if (!apiKeyOk(provided, process.env.REVIEW_API_KEY)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { postKey } = await context.params;
  const body = (await request.json().catch(() => null)) as { status?: string; current_status?: string } | null;
  const status = body?.status || body?.current_status || "";
  if (!STATUSES.includes(status)) return NextResponse.json({ error: "Unknown status" }, { status: 400 });
  const existing = await prisma.reviewItem.findUnique({ where: { postKey: decodeURIComponent(postKey) } });
  if (!existing) return NextResponse.json({ error: "Item not found" }, { status: 404 });
  const item = await prisma.reviewItem.update({
    where: { postKey: existing.postKey },
    data: {
      currentStatus: status,
      approvedAt: status === "approved" ? existing.approvedAt ?? new Date() : existing.approvedAt,
    },
  });
  return NextResponse.json({ item: toCard(item) });
}

export const PATCH = withWriteErrors("/api/review/items/[postKey]/status", "PATCH", PATCHHandler);
