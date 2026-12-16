import { headers } from "next/headers";
import { getIdentity, requireIdentity, type IdentityRequest } from "../cursor/identity";

export async function viewerLabel(source?: IdentityRequest, fallback?: string | null): Promise<{ name: string; fromGate: boolean }> {
  const identity = await getIdentity(source ?? (await headers()));
  const gate = identity.verified ? clean(identity.name) : "";
  if (gate) return { name: gate, fromGate: true };
  const typed = clean(fallback);
  return { name: typed || "Clinic team", fromGate: false };
}

export async function requireDashboard(request: Request): Promise<Response | { name: string }> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return { name: clean(identity.name) || "Clinic team" };
}

export function namedBy(gateName: string, fallback?: string | null): string {
  if (gateName && gateName !== "Clinic team") return gateName;
  return clean(fallback) || "Clinic team";
}

function clean(value: string | null | undefined): string {
  return (value ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60);
}
