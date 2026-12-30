import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { apiKeyOk, bearer, clip } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

async function PATCHHandler(request: Request, context: { params: Promise<{ id: string }> }) {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  if (!apiKeyOk(provided, process.env.REVIEW_API_KEY)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { processed_result?: string } | null;
  const processed = clip(body?.processed_result, 500);
  if (!processed) return NextResponse.json({ error: "processed_result is required" }, { status: 400 });
  const existing = await prisma.decision.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const row = await prisma.decision.update({ where: { id }, data: { processedResult: processed } });
  return NextResponse.json({ id: row.id, processed_result: row.processedResult });
}

export const PATCH = withWriteErrors("/api/review/decisions/[id]", "PATCH", PATCHHandler);
