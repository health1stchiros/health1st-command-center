import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDashboard } from "@/lib/viewer";

const TABLES = ["ReviewItem", "Decision", "DeskTodo", "ClosingCheck", "SopItem", "schema_migrations"];

export async function GET(request: Request) {
  const viewer = await requireDashboard(request);
  if (viewer instanceof Response) return viewer;

  const buildId = await readFile(path.join(process.cwd(), ".next/BUILD_ID"), "utf8")
    .then((value) => value.trim())
    .catch(() => "unknown");

  try {
    await prisma.$queryRaw`select 1`;
    const search = await prisma.$queryRaw<{ search_path: string }[]>`show search_path`;
    const tables: Record<string, boolean> = {};
    for (const table of TABLES) {
      const rows = await prisma.$queryRaw<{ present: boolean }[]>`
        select to_regclass(${`public."${table}"`}) is not null as present
      `;
      tables[table] = Boolean(rows[0]?.present);
    }
    const counts = {
      reviewItems: await prisma.reviewItem.count(),
      decisions: tables.Decision ? await prisma.decision.count() : null,
    };
    let decisionWrite = "skipped";
    if (tables.Decision) {
      const marker = `diagnostic-${Date.now()}`;
      try {
        await prisma.$transaction(async (tx) => {
          await tx.decision.create({
            data: { postKey: marker, decision: "diagnostic", title: "Diagnostics write check" },
          });
          throw new Error("rollback");
        });
      } catch (error) {
        if (!(error instanceof Error) || error.message !== "rollback") throw error;
      }
      const leftover = await prisma.decision.count({ where: { postKey: marker } });
      decisionWrite = leftover === 0 ? "wrote and rolled back" : "rollback left a row";
    }
    console.log("diagnostics ok", { buildId, tables, decisionWrite });
    return NextResponse.json({
      ok: decisionWrite !== "rollback left a row",
      version: "1.0.0",
      buildId,
      database: "connected",
      searchPath: search[0]?.search_path ?? null,
      tables,
      counts,
      decisionWrite,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "database check failed";
    console.error("diagnostics failed", message);
    return NextResponse.json({ ok: false, version: "1.0.0", buildId, database: "error", error: message.slice(0, 240) }, { status: 500 });
  }
}
