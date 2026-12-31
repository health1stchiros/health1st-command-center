import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const STATUSES = new Set(["draft", "needs_gina", "approved", "sent"]);

export async function importNewsletters(client, root) {
  await client.query(`
    create table if not exists "Newsletter" (
      "id" text not null,
      "subject" text not null,
      "previewText" text not null default '',
      "status" text not null default 'draft',
      "ginaNote" text not null default '',
      "healthTip" text not null default '',
      "events" text not null default '',
      "offerCta" text not null default '',
      "foundations" text not null default '',
      "bodyHtml" text not null default '',
      "bodyText" text not null default '',
      "imageUrls" text not null default '[]',
      "editComment" text,
      "version" integer not null default 1,
      "month" text,
      "createdAt" timestamp(3) not null default current_timestamp,
      "updatedAt" timestamp(3) not null default current_timestamp,
      constraint "Newsletter_pkey" primary key ("id")
    )
  `);
  const dir = path.join(root, "prisma/newsletters");
  let files = [];
  try {
    files = (await readdir(dir)).filter((name) => name.endsWith(".json")).sort();
  } catch {
    files = [];
  }
  let imported = 0;
  for (const file of files) {
    const raw = JSON.parse(await readFile(path.join(dir, file), "utf8"));
    const items = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [raw];
    for (const item of items) {
      const id = text(item.id, 80);
      if (!id) continue;
      const existing = await client.query(`select "status" from "Newsletter" where "id" = $1`, [id]);
      const status = existing.rows[0]?.status;
      if (status && status !== "draft") continue;
      const nextStatus = STATUSES.has(item.status) ? item.status : "draft";
      const sections = item.sections && typeof item.sections === "object" ? item.sections : {};
      const values = [
        id,
        text(item.subject, 200) || id,
        text(item.previewText ?? item.preview_text, 200) || "",
        nextStatus,
        text(item.ginaNote ?? item.gina_note ?? sections.ginaNote ?? sections["Dr. Gina's note"], 4000) || "",
        text(item.healthTip ?? item.health_tip ?? sections.healthTip ?? sections["Health tip"], 4000) || "",
        text(item.events ?? sections.events ?? sections.Events, 4000) || "",
        text(item.offerCta ?? item.offer_cta ?? sections.offer ?? sections["Offer/CTA"], 4000) || "",
        text(item.foundations ?? sections.foundations ?? sections["Foundations of Health"], 4000) || "",
        text(item.bodyHtml ?? item.html ?? item.body, 20000) || "",
        text(item.bodyText ?? item.text, 20000) || "",
        JSON.stringify(Array.isArray(item.imageUrls ?? item.image_urls) ? item.imageUrls ?? item.image_urls : []),
        text(item.month, 20),
      ];
      if (existing.rowCount) {
        await client.query(
          `update "Newsletter" set
            "subject"=$2, "previewText"=$3, "status"=$4, "ginaNote"=$5, "healthTip"=$6, "events"=$7,
            "offerCta"=$8, "foundations"=$9, "bodyHtml"=$10, "bodyText"=$11, "imageUrls"=$12, "month"=$13,
            "updatedAt"=current_timestamp
           where "id"=$1`,
          values,
        );
      } else {
        await client.query(
          `insert into "Newsletter" (
            "id","subject","previewText","status","ginaNote","healthTip","events","offerCta","foundations",
            "bodyHtml","bodyText","imageUrls","month"
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
          values,
        );
      }
      imported += 1;
    }
  }
  if (imported) console.log(`bootstrap: imported ${imported} newsletter draft${imported === 1 ? "" : "s"}`);
}

function text(value, max) {
  if (value == null) return null;
  const out = String(value).replace(/\u0000/g, "").trim();
  if (!out) return null;
  return out.slice(0, max);
}
