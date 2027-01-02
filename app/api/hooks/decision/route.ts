import { withWriteErrors } from "@/lib/server-error";
import { NextResponse } from "next/server";
import { verifyPushSignature } from "@/lib/decisions";
import { prisma } from "@/lib/prisma";

async function POSTHandler(request: Request) {
  const raw = await request.text();
  const header = request.headers.get("x-hh-signature") || "";
  const secret = process.env.DECISION_PUSH_SECRET || "";
  if (!verifyPushSignature(header, raw, secret)) {
    return NextResponse.json({ error: "Bad signature" }, { status: 401 });
  }
  const body = JSON.parse(raw) as { id?: string };
  let matched = false;
  if (body.id) {
    const updated = await prisma.decision.updateMany({
      where: { id: body.id },
      data: { processedResult: "received by clinic decision stub" },
    });
    matched = updated.count > 0;
  }
  return NextResponse.json({ ok: true, stub: true, matched });
}

export const POST = withWriteErrors("/api/hooks/decision", "POST", POSTHandler);
