import assert from "node:assert/strict";
import { PrismaClient, type ReviewItem } from "@prisma/client";
import { cleanPriorities, safeLink } from "../lib/links";
import { toCard, upsertReviewItem } from "../lib/review";

assert.equal(safeLink("https://example.com/path"), "https://example.com/path");
assert.equal(safeLink("http://example.com"), "http://example.com/");
assert.equal(safeLink("mailto:desk@example.com"), "mailto:desk@example.com");
assert.equal(safeLink("tel:+16514555463"), "tel:+16514555463");
assert.equal(safeLink("/inbox?item=sample-first-visit"), "/inbox?item=sample-first-visit");
assert.equal(safeLink("/grow"), "/grow");
assert.equal(safeLink("javascript:alert(1)"), null);
assert.equal(safeLink("data:text/html,hi"), null);
assert.equal(safeLink("//evil.example"), null);
assert.equal(safeLink("file:///etc/passwd"), null);
assert.equal(safeLink("https://user:pass@example.com"), null);
assert.equal(safeLink(" /javascript:alert(1)"), null);

const cleaned = cleanPriorities([
  { text: "Open inbox", url: "/inbox" },
  { text: "Call", url: "tel:+16514555463" },
]);
assert.ok(!("error" in cleaned));
if (!("error" in cleaned)) {
  assert.equal(cleaned.priorities[0]?.url, "/inbox");
  assert.equal(cleaned.priorities[1]?.url, "tel:+16514555463");
}
const rejected = cleanPriorities([{ text: "Bad", url: "javascript:alert(1)" }]);
assert.ok("error" in rejected);

const card = toCard({
  postKey: "t",
  version: 1,
  itemType: "post",
  title: "Title",
  plannedDate: null,
  plannedTimeCt: null,
  series: null,
  format: null,
  platforms: "[]",
  hook: null,
  caption: null,
  script: null,
  notes: null,
  optionsJson: "[]",
  currentStatus: "needs_review",
  destination: null,
  originalTakeUrl: "javascript:alert(1)",
  needsVoiceover: false,
  voiceoverNote: null,
  voiceoverScript: null,
  ownerAgent: null,
  assignee: null,
  previewUrl: "https://example.com/preview",
  mediaJson: JSON.stringify([{ url: "data:text/html,hi", type: "file" }, { url: "https://example.com/a.jpg", type: "image" }]),
  missingReason: null,
  incomplete: false,
  progress: null,
  progressNote: null,
  scheduledFor: null,
  suggestedSchedule: null,
  scheduleReason: null,
  purpose: null,
  authorityAngle: null,
  offer: null,
  needsFilming: false,
  filmingBrief: null,
  link: "javascript:alert(1)",
  isSample: true,
  complianceHold: false,
  teamUpdated: false,
  approvedAt: null,
  editNote: null,
  chosenOption: null,
  id: "id",
  createdAt: new Date(),
  updatedAt: new Date(),
} as ReviewItem);
assert.equal(card.link, null);
assert.equal(card.originalTakeUrl, null);
assert.equal(card.previewUrl, "https://example.com/preview");
assert.deepEqual(card.media, [{ url: "https://example.com/a.jpg", type: "image" }]);

async function main() {
  const prisma = new PrismaClient();
  const bad = await upsertReviewItem({ post_key: "safe-link-test", title: "Unsafe", link: "javascript:alert(1)" });
  assert.equal("error" in bad ? bad.status : 0, 400);
  const good = await upsertReviewItem({
    post_key: "safe-link-test",
    title: "Safe",
    link: "https://example.com/ok",
    original_take_url: "mailto:desk@example.com",
    preview_url: "/inbox",
  });
  assert.ok(!("error" in good));
  if (!("error" in good)) {
    assert.equal(good.item.link, "https://example.com/ok");
    assert.equal(good.item.originalTakeUrl, "mailto:desk@example.com");
    assert.equal(good.item.previewUrl, "/inbox");
  }
  await prisma.reviewItem.deleteMany({ where: { postKey: "safe-link-test" } });
  await prisma.$disconnect();
  console.log("safe link ok");
}

main();
