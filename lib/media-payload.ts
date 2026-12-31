import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const MAX_BYTES = 15 * 1024 * 1024;

export type MediaBase64Item =
  | { filename: string; mime: string; data: string }
  | { filename: string; mime: string; too_large: true };

export async function mediaBase64Payload(media: { url: string; type: string }[]): Promise<MediaBase64Item[]> {
  const items: MediaBase64Item[] = [];
  for (const file of media) {
    const loaded = await loadMedia(file);
    if (!loaded) continue;
    if (loaded.tooLarge) {
      items.push({ filename: loaded.filename, mime: loaded.mime, too_large: true });
      continue;
    }
    items.push({ filename: loaded.filename, mime: loaded.mime, data: loaded.bytes.toString("base64") });
  }
  return items;
}

async function loadMedia(
  file: { url: string; type: string },
): Promise<{ filename: string; mime: string; bytes: Buffer; tooLarge: boolean } | null> {
  const local = localMediaPath(file.url);
  if (local) {
    try {
      const info = await stat(local);
      const filename = path.basename(local);
      const mime = mimeFor(filename, file.type);
      if (info.size > MAX_BYTES) return { filename, mime, bytes: Buffer.alloc(0), tooLarge: true };
      return { filename, mime, bytes: await readFile(local), tooLarge: false };
    } catch {
      return null;
    }
  }
  if (!/^https:\/\//i.test(file.url)) return null;
  try {
    const response = await fetch(file.url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) return null;
    const filename = path.basename(new URL(file.url).pathname) || "media";
    const mime = response.headers.get("content-type")?.split(";")[0]?.trim() || mimeFor(filename, file.type);
    const length = Number(response.headers.get("content-length") || 0);
    if (length > MAX_BYTES) return { filename, mime, bytes: Buffer.alloc(0), tooLarge: true };
    const bytes = Buffer.from(await response.arrayBuffer());
    return { filename, mime, bytes, tooLarge: bytes.byteLength > MAX_BYTES };
  } catch {
    return null;
  }
}

function localMediaPath(url: string): string | null {
  const clean = url.split("?")[0] ?? "";
  const pathname = clean.startsWith("http") ? safePathname(clean) : clean;
  if (!pathname.startsWith("/media/") || pathname.includes("..")) return null;
  const filename = path.basename(pathname);
  if (!/^[A-Za-z0-9._-]+$/.test(filename)) return null;
  return path.join(process.cwd(), "public", "media", filename);
}

function safePathname(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return "";
  }
}

function mimeFor(filename: string, type: string): string {
  if (type.includes("/")) return type;
  const lower = filename.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (lower.endsWith(".webm")) return "video/webm";
  if (type === "video") return "video/mp4";
  return "image/jpeg";
}
