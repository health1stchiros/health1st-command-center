import type { Newsletter } from "@prisma/client";
import { prisma } from "./prisma";
import { clip } from "./guard";
import { newsletterEmailHtml, newsletterText, sanitizeNewsletterHtml } from "./newsletter-html";
import { notifyRoutinePayload } from "./webhook";

export const NEWSLETTER_STATUSES = ["draft", "needs_gina", "approved", "sent"] as const;
export type NewsletterStatus = (typeof NEWSLETTER_STATUSES)[number];

export type NewsletterCard = {
  id: string;
  subject: string;
  previewText: string;
  status: string;
  ginaNote: string;
  healthTip: string;
  events: string;
  offerCta: string;
  foundations: string;
  bodyHtml: string;
  bodyText: string;
  imageUrls: string[];
  editComment: string | null;
  version: number;
  month: string | null;
  updatedAt: string;
};

export function toNewsletter(row: Newsletter): NewsletterCard {
  return {
    id: row.id,
    subject: row.subject,
    previewText: row.previewText,
    status: row.status,
    ginaNote: row.ginaNote,
    healthTip: row.healthTip,
    events: row.events,
    offerCta: row.offerCta,
    foundations: row.foundations,
    bodyHtml: row.bodyHtml,
    bodyText: row.bodyText,
    imageUrls: parseUrls(row.imageUrls),
    editComment: row.editComment,
    version: row.version,
    month: row.month,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function countNeedsGina(): Promise<number> {
  return prisma.newsletter.count({ where: { status: "needs_gina" } });
}

export function newsletterPayload(row: Newsletter, event: string, comment: string | null) {
  const card = toNewsletter(row);
  const html = newsletterEmailHtml(card);
  return {
    event,
    id: card.id,
    subject: card.subject,
    preview_text: card.previewText,
    html,
    text: [card.ginaNote, card.healthTip, card.events, card.offerCta, card.foundations, card.bodyText || newsletterText(card.bodyHtml)]
      .filter(Boolean)
      .join("\n\n"),
    comment,
  };
}

export async function saveNewsletter(
  id: string,
  body: Record<string, unknown>,
  actor: string,
  bumpVersion: boolean,
): Promise<NewsletterCard | { error: string; status: number }> {
  const existing = await prisma.newsletter.findUnique({ where: { id } });
  if (!existing) return { error: "Newsletter not found", status: 404 };
  const bodyHtml = sanitizeNewsletterHtml(typeof body.bodyHtml === "string" ? body.bodyHtml : existing.bodyHtml);
  const imageUrls = Array.isArray(body.imageUrls) ? body.imageUrls.map((url) => String(url)).filter((url) => url.startsWith("/") || /^https?:\/\//i.test(url)).slice(0, 8) : parseUrls(existing.imageUrls);
  const nextVersion = bumpVersion ? existing.version + 1 : existing.version;
  const updated = await prisma.newsletter.update({
    where: { id },
    data: {
      subject: clip(body.subject, 200) || existing.subject,
      previewText: clip(body.previewText, 200) ?? existing.previewText,
      ginaNote: clip(body.ginaNote, 4000) ?? existing.ginaNote,
      healthTip: clip(body.healthTip, 4000) ?? existing.healthTip,
      events: clip(body.events, 4000) ?? existing.events,
      offerCta: clip(body.offerCta, 4000) ?? existing.offerCta,
      foundations: clip(body.foundations, 4000) ?? existing.foundations,
      bodyHtml,
      bodyText: newsletterText(bodyHtml),
      imageUrls: JSON.stringify(imageUrls),
      month: clip(body.month, 20) ?? existing.month,
      version: nextVersion,
    },
  });
  if (bumpVersion) {
    await prisma.newsletterVersion.create({
      data: {
        newsletterId: id,
        version: nextVersion,
        subject: updated.subject,
        previewText: updated.previewText,
        snapshotJson: JSON.stringify(toNewsletter(updated)),
        createdBy: actor,
      },
    });
  }
  return toNewsletter(updated);
}

export async function changeNewsletterStatus(
  id: string,
  status: NewsletterStatus,
  comment: string | null,
  event: string | null,
): Promise<NewsletterCard | { error: string; status: number }> {
  const existing = await prisma.newsletter.findUnique({ where: { id } });
  if (!existing) return { error: "Newsletter not found", status: 404 };
  const updated = await prisma.newsletter.update({
    where: { id },
    data: { status, editComment: comment },
  });
  if (event) void notifyRoutinePayload(newsletterPayload(updated, event, comment));
  return toNewsletter(updated);
}

function parseUrls(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((item) => String(item)).filter(Boolean) : [];
  } catch {
    return [];
  }
}
