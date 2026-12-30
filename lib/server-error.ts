import { NextResponse } from "next/server";
import { prisma } from "./prisma";

export type ErrorReport = {
  error: string;
  message: string;
  stack: string[];
  route: string;
  method: string;
};

export function errorReport(error: unknown, route: string, method: string): ErrorReport {
  const message = redact(error instanceof Error ? error.message : String(error || "request failed"));
  const stack = (error instanceof Error ? error.stack ?? "" : "")
    .split("\n")
    .map((line) => redact(line.trim()))
    .filter(Boolean)
    .slice(0, 5);
  return {
    error: message.slice(0, 500),
    message: message.slice(0, 500),
    stack,
    route,
    method,
  };
}

export async function recordServerError(report: ErrorReport) {
  try {
    await prisma.$executeRawUnsafe(`
      create table if not exists "ServerError" (
        "id" text not null,
        "route" text not null,
        "method" text not null,
        "message" text not null,
        "stack" text not null,
        "createdAt" timestamp(3) not null default current_timestamp,
        constraint "ServerError_pkey" primary key ("id")
      )
    `);
    const id = `err_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    await prisma.$executeRaw`
      insert into "ServerError" ("id", "route", "method", "message", "stack")
      values (${id}, ${report.route}, ${report.method}, ${report.message}, ${report.stack.join("\n")})
    `;
    await prisma.$executeRaw`
      delete from "ServerError"
      where "id" not in (
        select "id" from "ServerError" order by "createdAt" desc limit 50
      )
    `;
  } catch (error) {
    const message = error instanceof Error ? error.message : "could not store server error";
    console.error("server error store failed", redact(message));
  }
}

export async function serverErrorResponse(error: unknown, route: string, method: string) {
  const report = errorReport(error, route, method);
  console.error("write failed", report);
  await recordServerError(report);
  return NextResponse.json(
    { error: report.error, message: report.message, route: report.route, method: report.method },
    { status: 500 },
  );
}

export function withWriteErrors<C>(
  route: string,
  method: string,
  handler: (request: Request, context: C) => Promise<Response>,
) {
  return async (request: Request, context: C) => {
    try {
      return await handler(request, context);
    } catch (error) {
      return serverErrorResponse(error, route, method);
    }
  };
}

function redact(value: string) {
  return value.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://redacted").slice(0, 500);
}
