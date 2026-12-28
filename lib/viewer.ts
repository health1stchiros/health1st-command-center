import { requireIdentity } from "../cursor/identity";
import { apiKeyOk, bearer } from "./guard";

export async function viewerLabel(): Promise<{ name: string; fromGate: boolean }> {
  const { headers } = await import("next/headers");
  const { getIdentity } = await import("../cursor/identity");
  const identity = await getIdentity(await headers());
  if (!identity.verified) return { name: "Clinic team", fromGate: false };
  return { name: identity.name || "Clinic team", fromGate: true };
}

export async function requireDashboard(request: Request): Promise<Response | { name: string }> {
  const provided = request.headers.get("x-review-api-key") || bearer(request);
  if (process.env.REVIEW_API_KEY && apiKeyOk(provided, process.env.REVIEW_API_KEY)) {
    return { name: "Clinic assistant" };
  }
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return { name: identity.name || "Clinic team" };
}

export function namedBy(gateName: string, fallback?: string | null): string {
  if (gateName && gateName !== "Clinic team") return gateName;
  return (fallback ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60) || "Clinic team";
}
