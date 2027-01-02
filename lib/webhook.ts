import { createHmac, randomBytes } from "crypto";
import { prisma } from "./prisma";

const ROUTINE_URL = "https://api2.cursor.sh/automations/webhook/adb8a74a-f35b-560a-ae8f-ddf7564484ea";
const SETTING_ID = "webhook-signing-secret";

export type RoutineEvent = {
  id: string;
  type: string;
  text: string;
  link: string | null;
  media_urls: string[];
  from: string;
  created_at: string;
};

export function appOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
  const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "") || "https";
  return `${proto}://${host}`;
}

export function absoluteMedia(origin: string, urls: string[]): string[] {
  return urls.filter(Boolean).map((url) => (url.startsWith("/") ? `${origin}${url}` : url));
}

export function signWebhookBody(secret: string, raw: string, unixSeconds = Math.floor(Date.now() / 1000)): string {
  const digest = createHmac("sha256", secret).update(`${unixSeconds}.${raw}`).digest("hex");
  return `t=${unixSeconds},v1=${digest}`;
}

export async function webhookSigningSecret(): Promise<string> {
  const existing = await prisma.appSetting.findUnique({ where: { id: SETTING_ID } });
  if (existing?.value) return existing.value;
  const value = randomBytes(32).toString("hex");
  try {
    await prisma.appSetting.create({ data: { id: SETTING_ID, value } });
    return value;
  } catch {
    const raced = await prisma.appSetting.findUnique({ where: { id: SETTING_ID } });
    if (raced?.value) return raced.value;
    throw new Error("Could not store the webhook signing secret.");
  }
}

export async function notifyRoutinePayload(payload: Record<string, unknown>): Promise<void> {
  try {
    const secret = await webhookSigningSecret();
    const raw = JSON.stringify(payload);
    await fetch(ROUTINE_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-H1-Signature": signWebhookBody(secret, raw),
      },
      body: raw,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "webhook failed";
    console.error("routine webhook failed", message.slice(0, 180));
  }
}

/** Fire-and-forget. A failed POST must not undo the save. Never log the secret or the signature. */
export async function notifyRoutine(event: RoutineEvent): Promise<void> {
  await notifyRoutinePayload(event);
}
