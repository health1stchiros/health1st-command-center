import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCard } from "@/lib/review";
import { requireDashboard } from "@/lib/viewer";
import { withWriteErrors } from "@/lib/server-error";

async function POSTHandler(request: Request, context: { params: Promise<{ postKey: string }> }) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;
  const { postKey: raw } = await context.params;
  let postKey = raw || "";
  try {
    postKey = decodeURIComponent(postKey);
  } catch {
    return NextResponse.json({ error: "That post id could not be read." }, { status: 400 });
  }
  const item = await prisma.reviewItem.findUnique({ where: { postKey } });
  if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });
  const updated = await prisma.reviewItem.update({
    where: { postKey },
    data: { needsFilming: false },
  });
  return NextResponse.json({ item: toCard(updated), message: "Marked filmed. It is back in the Inbox." });
}

export const POST = withWriteErrors("/api/review/items/[postKey]/filmed", "POST", POSTHandler);
