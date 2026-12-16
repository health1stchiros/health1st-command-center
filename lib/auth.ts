import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { safeEqual } from "./guard";

export const SESSION_COOKIE = "h1_session";
const NINETY_DAYS = 90 * 24 * 60 * 60;

export function passwordConfigured(): boolean {
  const password = process.env.STAFF_PASSWORD ?? "";
  return password.length >= 10;
}

export function checkPassword(input: string): boolean {
  const expected = process.env.STAFF_PASSWORD ?? "";
  if (expected.length < 10) return false;
  return safeEqual(input, expected);
}

export function sessionCookieHeader(token: string, expires: Date): string {
  const secure = process.env.NODE_ENV === "production";
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    "HttpOnly",
    "Path=/",
    `Expires=${expires.toUTCString()}`,
    `Max-Age=${NINETY_DAYS}`,
    secure ? "Secure" : "",
    secure ? "SameSite=None" : "SameSite=Lax",
    secure ? "Partitioned" : "",
  ].filter(Boolean);
  return parts.join("; ");
}

export function clearSessionCookieHeader(): string {
  const secure = process.env.NODE_ENV === "production";
  const parts = [
    `${SESSION_COOKIE}=`,
    "HttpOnly",
    "Path=/",
    "Max-Age=0",
    secure ? "Secure" : "",
    secure ? "SameSite=None" : "SameSite=Lax",
    secure ? "Partitioned" : "",
  ].filter(Boolean);
  return parts.join("; ");
}

export async function createSession(displayName: string): Promise<{ token: string; expires: Date; name: string }> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const name = displayName.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60) || "Clinic team";
  const expires = new Date(Date.now() + NINETY_DAYS * 1000);
  await prisma.session.create({ data: { tokenHash, displayName: name, expiresAt: expires } });
  return { token, expires, name };
}

export async function getSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const session = await prisma.session.findUnique({ where: { tokenHash } });
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  return session;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await prisma.session.deleteMany({ where: { tokenHash } });
}
