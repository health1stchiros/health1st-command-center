import { NextResponse } from "next/server";
import { requireIdentity } from "@/cursor/identity";
import { apiKeyOk, bearer, rejectsHealthFields } from "@/lib/guard";
import { importInboxDrafts } from "@/lib/inbox-import";
import { withWriteErrors } from "@/lib/server-error";

async function authorized(request: Request): Promise<boolean> {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  if (apiKeyOk(provided, process.env.REVIEW_API_KEY)) return true;
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return false;
  if (identity.kind === "key") return true;
  return identity.simulated;
}

async function POSTHandler(request: Request) {
  if (!(await authorized(request))) {
    return NextResponse.json({ error: "Send the app API key as x-cursor-app-token." }, { status: 401 });
  }
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 400_000) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON body required" }, { status: 400 });
  if (rejectsHealthFields(body)) {
    return NextResponse.json({ error: "This app does not store patient health information." }, { status: 400 });
  }
  const result = await importInboxDrafts(body);
  const status = result.items.length === 0 && result.errors.length > 0 ? 400 : 200;
  return NextResponse.json(result, { status });
}

export const POST = withWriteErrors("/api/inbox/import", "POST", POSTHandler);
