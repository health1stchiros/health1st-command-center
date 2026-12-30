import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getIdentity } from "../cursor/identity";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "h1_session";
const SESSION_SECONDS = 30 * 24 * 60 * 60;

export function passwordConfigured(): boolean {
  return (process.env.STAFF_PASSWORD ?? "").trim().length > 0;
}

export function checkPassword(input: string): boolean {
  const expected = (process.env.STAFF_PASSWORD ?? "").trim();
  if (!expected) return false;
  const left = createHash("sha256").update(input).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}

export function sessionCookieHeader(token: string, expires: Date, secure: boolean): string {
  return [
    `${SESSION_COOKIE}=${token}`,
    "HttpOnly",
    "Path=/",
    `Expires=${expires.toUTCString()}`,
    `Max-Age=${SESSION_SECONDS}`,
    "SameSite=Lax",
    secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function clearSessionCookieHeader(secure: boolean): string {
  return [`${SESSION_COOKIE}=`, "HttpOnly", "Path=/", "Max-Age=0", "SameSite=Lax", secure ? "Secure" : ""].filter(Boolean).join("; ");
}

export function requestIsSecure(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0]?.trim() === "https";
  const url = new URL(request.url);
  if (url.protocol === "https:") return true;
  return url.hostname !== "localhost" && url.hostname !== "127.0.0.1";
}

export async function createSession(displayName: string): Promise<{ token: string; expires: Date; name: string }> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const name = displayName.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60) || "Clinic team";
  const expires = new Date(Date.now() + SESSION_SECONDS * 1000);
  await prisma.session.create({ data: { tokenHash, displayName: name, expiresAt: expires } });
  return { token, expires, name };
}

export async function sessionFromToken(token: string | undefined) {
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const session = await prisma.session.findUnique({ where: { tokenHash } });
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  return session;
}

export async function getSession() {
  const jar = await cookies();
  return sessionFromToken(jar.get(SESSION_COOKIE)?.value);
}

export async function requireStaffPage() {
  try {
    const identity = await getIdentity(await headers());
    if (!identity.verified) redirect("/sign-in");
    const name = typeof identity.name === "string" ? identity.name.trim() : "";
    return { displayName: name || "Raquel" };
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return { displayName: "Raquel" };
  }
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await prisma.session.deleteMany({ where: { tokenHash } });
}
