const SAFE_PROTOCOLS = new Set(["http:", "https:", "tel:", "mailto:"]);

function clipText(value: unknown, max: number): string | null {
  if (value == null) return null;
  const text = String(value).replace(/\u0000/g, "").trim();
  if (!text) return null;
  return text.slice(0, max);
}

/** http(s), tel, mailto, or a same-app path. Anything else, including javascript: and data:, is dropped. */
export function safeLink(value: unknown, max = 500): string | null {
  const text = clipText(value, max);
  if (!text) return null;
  if (/[\u0000-\u001f\u007f]/.test(text) || text.includes("\\")) return null;

  if (text.startsWith("/") && !text.startsWith("//")) {
    if (text.includes(":") || text.includes("//")) return null;
    return text;
  }

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (!SAFE_PROTOCOLS.has(url.protocol)) return null;
  if ((url.protocol === "http:" || url.protocol === "https:") && (url.username || url.password)) return null;
  return url.href;
}

export type PriorityLink = { text: string; url?: string };

/** Keep priority labels, and keep a url only when it is a safe link. */
export function cleanPriorities(value: unknown): { error: string } | { priorities: PriorityLink[] } {
  if (!Array.isArray(value)) return { priorities: [] };
  const priorities: PriorityLink[] = [];
  for (const item of value.slice(0, 3)) {
    if (!item || typeof item !== "object") continue;
    const row = item as { text?: unknown; url?: unknown };
    const text = clipText(row.text, 300);
    if (!text) continue;
    const next: PriorityLink = { text };
    if (row.url != null && String(row.url).trim() !== "") {
      const url = safeLink(row.url);
      if (!url) return { error: "Priority links must be http, https, tel, mailto, or a path that starts with /." };
      next.url = url;
    }
    priorities.push(next);
  }
  return { priorities };
}
