import { NextResponse } from "next/server";
import { apiKeyOk, bearer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  if (!apiKeyOk(provided, process.env.REVIEW_API_KEY)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(request.url);
  const since = url.searchParams.get("since");
  const unprocessed = url.searchParams.get("unprocessed");
  const rows = await prisma.decision.findMany({
    where: {
      ...(since ? { decidedAt: { gte: new Date(since) } } : {}),
      ...(unprocessed === "1" ? { processedResult: null } : {}),
    },
    orderBy: { decidedAt: "asc" },
    take: 200,
  });
  return NextResponse.json({
    decisions: rows.map((row) => ({
      id: row.id,
      post_key: row.postKey,
      title: row.title,
      decision: row.decision,
      edit_note: row.editNote,
      destination: row.destination,
      chosen_option: row.chosenOption,
      owner_agent: row.ownerAgent,
      item_type: row.itemType,
      item_version: row.itemVersion,
      actor_name: row.actorName,
      decided_at_iso: row.decidedAt.toISOString(),
      processed_result: row.processedResult,
      push_error: row.pushError,
    })),
  });
}
