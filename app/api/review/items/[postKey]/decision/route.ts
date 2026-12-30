import { NextResponse } from "next/server";
import { applyDecision, type DecisionName } from "@/lib/decisions";
import { namedBy, requireDashboard } from "@/lib/viewer";
import { serverErrorResponse, withWriteErrors } from "@/lib/server-error";

const NAMES: DecisionName[] = ["approve", "deny", "edit", "choose", "todo_done", "todo_help"];

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

async function readDecisionBody(request: Request): Promise<{ decision?: DecisionName; editNote?: string; chosenOption?: string; label?: string } | null> {
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    if (!form) return null;
    return {
      decision: String(form.get("decision") || "") as DecisionName,
      editNote: String(form.get("editNote") || ""),
      chosenOption: String(form.get("chosenOption") || ""),
      label: String(form.get("label") || ""),
    };
  }
  const raw = await request.text();
  try {
    return raw ? (JSON.parse(raw) as { decision?: DecisionName; editNote?: string; chosenOption?: string; label?: string }) : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;
    return NextResponse.json({ ok: true, route: "decision", signedIn: true, nameLength: viewer.name.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "decision route failed";
    console.error("decision route get failed", message);
    return jsonError(message.slice(0, 240), 500);
  }
}

async function POSTHandler(request: Request, context: { params: Promise<{ postKey: string }> }) {
  try {
    const viewer = await requireDashboard(request);
    if (viewer instanceof Response) return viewer;

    const params = await context.params;
    let key = params.postKey || "";
    try {
      key = decodeURIComponent(key);
    } catch {
      return jsonError("That post id could not be read.", 400);
    }

    const body = await readDecisionBody(request);
    if (!body) return jsonError("The save request could not be read.", 400);
    console.log("decision save start", { postKey: key, decision: body.decision, actor: viewer.name });
    if (!body?.decision || !NAMES.includes(body.decision)) {
      return jsonError("Unknown decision", 400);
    }

    const result = await applyDecision({
      postKey: key,
      decision: body.decision,
      editNote: typeof body.editNote === "string" ? body.editNote : undefined,
      chosenOption: typeof body.chosenOption === "string" ? body.chosenOption : undefined,
      actorName: namedBy(viewer.name, body.label),
    });
    if ("error" in result) {
      console.error("decision save rejected", { postKey: key, decision: body.decision, status: result.status, error: result.error });
      return jsonError(result.error, result.status);
    }
    console.log("decision save ok", { postKey: key, decision: body.decision, status: result.item.currentStatus });
    return NextResponse.json(result);
  } catch (error) {
    return serverErrorResponse(error, "/api/review/items/[postKey]/decision", "POST");
  }
}

export const POST = withWriteErrors("/api/review/items/[postKey]/decision", "POST", POSTHandler);
