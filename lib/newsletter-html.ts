export function statusLabel(status: string): string {
  if (status === "needs_gina") return "Needs Dr. Gina";
  if (status === "approved") return "Approved";
  if (status === "sent") return "Sent";
  return "Draft";
}

const ALLOWED = new Set(["p", "br", "strong", "b", "em", "i", "ul", "ol", "li", "a", "img", "h2", "h3", "blockquote"]);

export function sanitizeNewsletterHtml(input: string): string {
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (full, tag: string, attrs: string) => {
      const name = tag.toLowerCase();
      if (!ALLOWED.has(name)) return "";
      if (full.startsWith("</")) return `</${name}>`;
      if (name === "br") return "<br>";
      if (name === "a") {
        const href = attrs.match(/href\s*=\s*("([^"]*)"|'([^']*)')/i);
        const url = href?.[2] || href?.[3] || "";
        if (!/^https?:\/\//i.test(url) && !url.startsWith("/")) return "<a>";
        return `<a href="${escapeAttr(url)}">`;
      }
      if (name === "img") {
        const src = attrs.match(/src\s*=\s*("([^"]*)"|'([^']*)')/i);
        const url = src?.[2] || src?.[3] || "";
        if (!/^https?:\/\//i.test(url) && !url.startsWith("/")) return "";
        return `<img src="${escapeAttr(url)}" alt="">`;
      }
      return `<${name}>`;
    });
}

export function newsletterText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export function newsletterEmailHtml(input: {
  subject: string;
  previewText: string;
  ginaNote: string;
  healthTip: string;
  events: string;
  offerCta: string;
  foundations: string;
  bodyHtml: string;
  imageUrls: string[];
}): string {
  const images = input.imageUrls
    .map((url) => `<img src="${escapeAttr(url)}" alt="" style="max-width:100%;height:auto;border-radius:12px;margin:12px 0;">`)
    .join("");
  return `<!doctype html><html><body style="margin:0;background:#f6f1e8;font-family:Georgia,serif;color:#1d2a24;">
  <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(input.previewText)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#fff;border-radius:16px;padding:24px;">
    <tr><td>
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#1f6b4a;">Health 1st</p>
      <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2;">${escapeHtml(input.subject)}</h1>
      ${section("Dr. Gina's note", input.ginaNote)}
      ${section("Health tip", input.healthTip)}
      ${section("Events", input.events)}
      ${section("Offer", input.offerCta)}
      ${section("Foundations of Health", input.foundations)}
      <div>${sanitizeNewsletterHtml(input.bodyHtml)}</div>
      ${images}
    </td></tr>
  </table>
  </td></tr></table>
  </body></html>`;
}

function section(title: string, body: string): string {
  if (!body.trim()) return "";
  return `<h2 style="margin:20px 0 8px;font-size:18px;">${escapeHtml(title)}</h2><p style="margin:0;white-space:pre-wrap;line-height:1.5;">${escapeHtml(body)}</p>`;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/'/g, "&#39;");
}
