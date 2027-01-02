import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { apiKeyOk, bearer, rejectsHealthFields } from "@/lib/guard";
import { listCards, upsertReviewItem } from "@/lib/review";

function authorized(request: Request) {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  return apiKeyOk(provided, process.env.REVIEW_API_KEY);
}

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const items = await listCards();
  return NextResponse.json({ items });
}

async function POSTHandler(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 200_000) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "JSON body required" }, { status: 400 });
  if (rejectsHealthFields(body)) {
    return NextResponse.json({ error: "This app does not store patient health information." }, { status: 400 });
  }
  const result = await upsertReviewItem(body as Record<string, unknown>);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ item: result.item }, { status: result.status });
}

export const POST = withWriteErrors("/api/review/items", "POST", POSTHandler);
