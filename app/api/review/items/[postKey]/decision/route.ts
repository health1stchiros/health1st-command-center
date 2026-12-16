import { NextResponse } from "next/server";
import { applyDecision, type DecisionName } from "@/lib/decisions";
import { viewerLabel } from "@/lib/viewer";

const NAMES: DecisionName[] = ["approve", "deny", "edit", "choose", "todo_done", "todo_help"];

export async function POST(request: Request, context: { params: Promise<{ postKey: string }> }) {
  const { postKey } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    decision?: DecisionName;
    editNote?: string;
    chosenOption?: string;
    label?: string;
  } | null;
  if (!body?.decision || !NAMES.includes(body.decision)) {
    return NextResponse.json({ error: "Unknown decision" }, { status: 400 });
  }
  const viewer = await viewerLabel(request, body.label);
  const result = await applyDecision({
    postKey: decodeURIComponent(postKey),
    decision: body.decision,
    editNote: body.editNote,
    chosenOption: body.chosenOption,
    actorName: viewer.name,
  });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result);
}
