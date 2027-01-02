import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiKeyOk, bearer } from "@/lib/guard";
import { requireDashboard } from "@/lib/viewer";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  if (!apiKeyOk(provided, process.env.REVIEW_API_KEY)) {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;
  }
  const { id } = await context.params;
  const idea = await prisma.postIdea.findUnique({ where: { id } });
  if (!idea?.mediaBytes || !idea.mediaMime) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(Buffer.from(idea.mediaBytes), {
    headers: { "content-type": idea.mediaMime, "cache-control": "private, no-store" },
  });
}
