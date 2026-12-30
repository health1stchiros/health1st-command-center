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
  const key = decodeURIComponent(postKey);
  console.log("decision save start", { postKey: key, decision: body.decision, actor: viewerName });
  try {
    const result = await applyDecision({
      postKey: key,
      decision: body.decision,
      editNote: body.editNote,
      chosenOption: body.chosenOption,
      actorName: viewerName,
    });
    if ("error" in result) {
      console.error("decision save rejected", { postKey: key, decision: body.decision, status: result.status, error: result.error });
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    console.log("decision save ok", { postKey: key, decision: body.decision, status: result.item.currentStatus });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "decision save failed";
    console.error("decision save failed", { postKey: key, decision: body.decision, error: message });
    return NextResponse.json({ error: message.slice(0, 240) }, { status: 500 });
  }
}
