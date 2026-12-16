import { createHash, timingSafeEqual } from "crypto";

export function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

export function apiKeyOk(provided: string, expected: string | undefined, min = 32): boolean {
  if (!expected || expected.length < min || !provided) return false;
  return safeEqual(provided, expected);
}

const BANNED_KEYS = ["diagnosis", "dob", "ssn", "patient_name", "patientName", "medications", "phi", "healthHistory"];

export function rejectsHealthFields(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  return Object.keys(body as Record<string, unknown>).some((key) => BANNED_KEYS.includes(key));
}

export function bearer(req: Request): string {
  const header = req.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? "";
}

export function clip(value: unknown, max: number): string | null {
  if (value == null) return null;
  const text = String(value).replace(/\u0000/g, "").trim();
  if (!text) return null;
  return text.slice(0, max);
}
