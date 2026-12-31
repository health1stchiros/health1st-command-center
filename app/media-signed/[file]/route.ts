import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { mediaSignatureOk } from "@/lib/media-sign";

const TYPES: Record<string, string> = {
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
};

export async function GET(request: Request, context: { params: Promise<{ file: string }> }) {
  const { file: raw } = await context.params;
  const file = decodeURIComponent(raw || "");
  const url = new URL(request.url);
  const ok = await mediaSignatureOk(file, url.searchParams.get("exp") || "", url.searchParams.get("sig") || "");
  if (!ok) return NextResponse.json({ error: "This media link is missing or expired." }, { status: 401 });
  if (!/^[A-Za-z0-9._-]+$/.test(file)) return new NextResponse("Not found", { status: 404 });
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) return new NextResponse("Not found", { status: 404 });
  const full = path.join(process.cwd(), "public", "media", file);
  try {
    await stat(full);
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
  const bytes = await readFile(full);
  return new NextResponse(bytes, {
    headers: {
      "content-type": type,
      "cache-control": "private, max-age=300",
    },
  });
}
