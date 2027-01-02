import { requireIdentity } from "../cursor/identity";
import { apiKeyOk, bearer } from "./guard";

export async function viewerLabel(): Promise<{ name: string; fromGate: boolean }> {
  try {
    const { headers } = await import("next/headers");
    const { getIdentity } = await import("../cursor/identity");
    const identity = await getIdentity(await headers());
    if (!identity.verified) return { name: "Clinic team", fromGate: false };
    return { name: safeName(identity.name) || "Clinic team", fromGate: true };
  } catch {
    return { name: "Clinic team", fromGate: false };
  }
}

export async function requireDashboard(request: Request): Promise<Response | { name: string }> {
  try {
    const provided = request.headers.get("x-review-api-key") || bearer(request);
    if (process.env.REVIEW_API_KEY && apiKeyOk(provided, process.env.REVIEW_API_KEY)) {
      return { name: "Clinic assistant" };
    }
    const identity = await requireIdentity(request);
    if (identity instanceof Response) return identity;
    return { name: safeName(identity.name) || "Clinic team" };
  } catch {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
}

export function namedBy(gateName: string, fallback?: string | null): string {
  const primary = safeName(gateName);
  if (primary && primary !== "Clinic team") return primary;
  return safeName(fallback) || "Clinic team";
}

function safeName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 120);
}
