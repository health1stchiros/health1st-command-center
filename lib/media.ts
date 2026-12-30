export const VIDEO_MAX = 24 * 1024 * 1024;
export const PHOTO_MAX = 8 * 1024 * 1024;
export const AUDIO_MAX = 8 * 1024 * 1024;

const VIDEO = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const PHOTO = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"]);
const AUDIO = new Set(["audio/mp4", "audio/webm", "audio/mpeg", "audio/wav", "audio/aac", "audio/x-m4a", "audio/mp3"]);

export function baseMime(value: string): string {
  return value.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function mediaLimit(kind: "video" | "photo" | "audio", mime: string): number | null {
  const type = baseMime(mime);
  if (kind === "video" && VIDEO.has(type)) return VIDEO_MAX;
  if (kind === "photo" && PHOTO.has(type)) return PHOTO_MAX;
  if (kind === "audio" && AUDIO.has(type)) return AUDIO_MAX;
  return null;
}

export function fileName(title: string, mime: string): string {
  const stem = title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40) || "studio";
  const type = baseMime(mime);
  const ext = type.includes("webm") ? "webm" : type.includes("png") ? "png" : type.includes("wav") ? "wav" : type.includes("mpeg") || type.includes("mp3") ? "mp3" : type.startsWith("audio/") ? "m4a" : type.startsWith("image/") ? "jpg" : "mp4";
  return `${stem}.${ext}`;
}
