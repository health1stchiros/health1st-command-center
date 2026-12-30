import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mediaDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "media");

function slidesFor(postKey) {
  if (!existsSync(mediaDir)) return [];
  const prefix = `post-${postKey}-`;
  return readdirSync(mediaDir)
    .filter((name) => name.startsWith(prefix) && name.endsWith(".jpg"))
    .sort((a, b) => Number(a.slice(prefix.length, -4)) - Number(b.slice(prefix.length, -4)))
    .map((name) => ({ url: `/media/${name}`, type: "image" }));
}

export async function seedInboxMedia(client) {
  const rows = await client.query(`select "postKey", "mediaJson" from "ReviewItem" where "isSample" = false`);
  for (const row of rows.rows) {
    const slides = slidesFor(row.postKey);
    if (slides.length === 0) continue;
    let current = [];
    try {
      current = JSON.parse(row.mediaJson || "[]");
    } catch {
      current = [];
    }
    const alreadyLocal = current.length > 0 && current.every((item) => String(item.url || "").startsWith("/media/post-"));
    if (alreadyLocal) continue;
    await client.query(`update "ReviewItem" set "mediaJson" = $2, "updatedAt" = current_timestamp where "postKey" = $1`, [
      row.postKey,
      JSON.stringify(slides),
    ]);
  }
}
