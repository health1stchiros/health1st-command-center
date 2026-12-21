import { NextResponse } from "next/server";
import { getSession, sessionFromToken, SESSION_COOKIE } from "./auth";

export async function viewerLabel(): Promise<{ name: string; fromGate: boolean }> {
  const session = await getSession();
  if (!session) return { name: "Clinic team", fromGate: false };
  return { name: session.displayName || "Clinic team", fromGate: true };
}

export async function requireDashboard(request: Request): Promise<Response | { name: string }> {
  const token = cookieValue(request.headers.get("cookie"), SESSION_COOKIE);
  const session = await sessionFromToken(token);
  if (!session) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return { name: session.displayName || "Clinic team" };
}

export function namedBy(gateName: string, fallback?: string | null): string {
  if (gateName && gateName !== "Clinic team") return gateName;
  return clean(fallback) || "Clinic team";
}

function cookieValue(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

function clean(value: string | null | undefined): string {
  return (value ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60);
}
