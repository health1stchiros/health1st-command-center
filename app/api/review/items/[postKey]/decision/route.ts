import { NextResponse } from "next/server";
import { applyDecision, type DecisionName } from "@/lib/decisions";
import { namedBy, requireDashboard } from "@/lib/viewer";

const NAMES: DecisionName[] = ["approve", "deny", "edit", "choose", "todo_done", "todo_help"];

export async function POST(request: Request, context: { params: Promise<{ postKey: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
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
  const viewerName = namedBy(viewer.name, body.label);
  try {
    const result = await applyDecision({
      postKey: decodeURIComponent(postKey),
      decision: body.decision,
      editNote: body.editNote,
      chosenOption: body.chosenOption,
      actorName: viewerName,
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    console.error("decision save failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Could not save that decision." }, { status: 500 });
  }
}
