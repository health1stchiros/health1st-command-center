import { NextResponse } from "next/server";
import { apiKeyOk, bearer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { ageLabel } from "@/lib/time";

export async function GET(request: Request) {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  if (!apiKeyOk(provided, process.env.REVIEW_API_KEY)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const hours = Number(new URL(request.url).searchParams.get("hours") || 2);
  const cutoff = new Date(Date.now() - Math.max(1, hours) * 60 * 60 * 1000);
  const rows = await prisma.reviewItem.findMany({
    where: {
      currentStatus: "approved",
      approvedAt: { lte: cutoff },
      OR: [{ progress: null }, { progress: "approved" }],
    },
    orderBy: { approvedAt: "asc" },
    take: 50,
  });
  return NextResponse.json({
    items: rows.map((row) => ({
      post_key: row.postKey,
      title: row.title,
      owner_agent: row.ownerAgent,
      waiting: row.approvedAt ? ageLabel(row.approvedAt) : null,
      approved_at: row.approvedAt?.toISOString() ?? null,
    })),
  });
}
