import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./prisma";

const SETTING_ID = "media-signing-secret";
const TTL_SECONDS = 7 * 24 * 60 * 60;

export function publicAppOrigin(): string {
  const configured = process.env.APP_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.CURSOR_APP_ID?.trim()) return "https://health1st-command.apps.grok.bot";
  return "http://127.0.0.1:3000";
}

export async function signedMediaUrls(urls: string[]): Promise<string[]> {
  const secret = await mediaSigningSecret();
  const origin = publicAppOrigin();
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  return urls.filter(Boolean).map((url) => signOne(origin, url, secret, exp));
}

export async function mediaSignatureOk(file: string, exp: string, sig: string): Promise<boolean> {
  const expires = Number(exp);
  if (!file || !sig || !Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return false;
  const secret = await mediaSigningSecret();
  const expected = signMedia(secret, file, expires);
  const left = Buffer.from(expected);
  const right = Buffer.from(sig);
  return left.length === right.length && timingSafeEqual(left, right);
}

function signOne(origin: string, url: string, secret: string, exp: number): string {
  if (/^https?:\/\//i.test(url) && !url.includes("/media/")) return url;
  const file = fileName(url);
  if (!file) return url.startsWith("/") ? `${origin}${url}` : url;
  const sig = signMedia(secret, file, exp);
  return `${origin}/media-signed/${encodeURIComponent(file)}?exp=${exp}&sig=${sig}`;
}

function fileName(url: string): string | null {
  const path = url.startsWith("http") ? new URL(url).pathname : url;
  const match = path.match(/\/media\/([A-Za-z0-9._-]+)$/);
  return match?.[1] ?? null;
}

function signMedia(secret: string, file: string, exp: number): string {
  return createHmac("sha256", secret).update(`${file}.${exp}`).digest("hex");
}

async function mediaSigningSecret(): Promise<string> {
  const existing = await prisma.appSetting.findUnique({ where: { id: SETTING_ID } });
  if (existing?.value) return existing.value;
  throw new Error("Media signing is not ready.");
}
