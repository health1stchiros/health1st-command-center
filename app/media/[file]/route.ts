import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireIdentity } from "@/cursor/identity";

const TYPES: Record<string, string> = {
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
};

export async function GET(request: Request, context: { params: Promise<{ file: string }> }) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const { file } = await context.params;
  if (!/^[A-Za-z0-9._-]+$/.test(file)) return new NextResponse("Not found", { status: 404 });
  const ext = path.extname(file).toLowerCase();
  const type = TYPES[ext];
  if (!type) return new NextResponse("Not found", { status: 404 });
  const full = path.join(process.cwd(), "public", "media", file);
  let size = 0;
  try {
    size = (await stat(full)).size;
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }

  const range = request.headers.get("range");
  if (range && type === "video/mp4") {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    const start = match?.[1] ? Number(match[1]) : 0;
    const end = match?.[2] ? Number(match[2]) : size - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
      return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const safeEnd = Math.min(end, size - 1);
    const bytes = await readFile(full);
    const slice = bytes.subarray(start, safeEnd + 1);
    return new NextResponse(slice, {
      status: 206,
      headers: {
        "Content-Type": type,
        "Content-Length": String(slice.length),
        "Content-Range": `bytes ${start}-${safeEnd}/${size}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, no-store",
      },
    });
  }

  const bytes = await readFile(full);
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": type,
      "Content-Length": String(size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
    },
  });
}
