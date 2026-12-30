import { requireIdentity } from "../cursor/identity";
import { apiKeyOk, bearer } from "./guard";

const FALLBACK_NAME = "Raquel";

export async function viewerLabel(): Promise<{ name: string; fromGate: boolean }> {
  try {
    const { headers } = await import("next/headers");
    const { getIdentity } = await import("../cursor/identity");
    const identity = await getIdentity(await headers());
    if (!identity.verified) return { name: FALLBACK_NAME, fromGate: false };
    return { name: safeName(identity.name), fromGate: true };
  } catch {
    return { name: FALLBACK_NAME, fromGate: false };
  }
}

export async function requireDashboard(request: Request): Promise<{ name: string }> {
  try {
    const provided = request.headers.get("x-review-api-key") || bearer(request);
    if (process.env.REVIEW_API_KEY && apiKeyOk(provided, process.env.REVIEW_API_KEY)) {
      return { name: "Clinic assistant" };
    }
    const identity = await requireIdentity(request);
    if (identity instanceof Response) return { name: FALLBACK_NAME };
    return { name: safeName(identity.name) };
  } catch {
    return { name: FALLBACK_NAME };
  }
}

export function namedBy(gateName: string, fallback?: string | null): string {
  const primary = safeName(gateName);
  if (primary !== FALLBACK_NAME) return primary;
  return safeName(fallback);
}

function safeName(value: unknown): string {
  if (typeof value !== "string") return FALLBACK_NAME;
  const cleaned = value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 120);
  return cleaned || FALLBACK_NAME;
}
