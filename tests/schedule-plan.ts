import assert from "node:assert/strict";
import {
  GBP_FOOTER,
  SOCIAL_LOCATION_ID,
  chicagoWallTime,
  gbpCaption,
  nextOpenSlot,
  pickAccounts,
  shouldPostGbp,
} from "../lib/schedule-plan";

assert.equal(SOCIAL_LOCATION_ID, "fTFGd5okuF0iXd8mkQje");

const noon = chicagoWallTime("2026-12-31", "12:00");
assert.equal(noon.toISOString(), "2026-12-31T18:00:00.000Z");

const slot = nextOpenSlot(new Date("2026-12-30T15:00:00.000Z"), ["2026-12-31T18:00:00.000Z"]);
assert.equal(slot.day, "2026-12-30");
assert.equal(slot.time, "11:30");
assert.match(slot.reason, /late-morning/);

const rotated = nextOpenSlot(
  new Date("2026-12-30T15:00:00.000Z"),
  [
    { iso: "2026-12-30T18:00:00.000Z", purpose: "mirror" },
    { iso: "2027-01-01T18:00:00.000Z", purpose: "offer" },
  ],
  "mirror",
);
assert.equal(rotated.day, "2027-01-02");

const caption = gbpCaption("Call 651-455-5463 to book.");
assert.equal(caption.includes("651"), false);
assert.equal(caption.includes("Tap Call now"), true);
assert.equal(caption.endsWith(GBP_FOOTER), true);

const accounts = pickAccounts(
  [
    { id: "ig", platform: "instagram", name: "health1stchirosmn" },
    { id: "yt", platform: "youtube", name: "Health 1st" },
    { id: "fb", platform: "facebook", name: "Health 1st" },
    { id: "gbp", platform: "google", name: "Health 1st" },
  ],
  { video: true, includeGbp: true },
);
assert.deepEqual(
  accounts.map((account) => account.id),
  ["ig", "yt", "fb", "gbp"],
);

assert.equal(shouldPostGbp([{ iso: "2026-12-31T18:00:00.000Z", platforms: ["Google Business"] }], "2026-12-31"), true);
assert.equal(
  shouldPostGbp(
    [
      { iso: "2026-12-29T18:00:00.000Z", platforms: ["Google Business"] },
      { iso: "2026-12-30T18:00:00.000Z", platforms: ["Google Business"] },
      { iso: "2026-12-31T18:00:00.000Z", platforms: ["Google Business"] },
    ],
    "2027-01-01",
  ),
  false,
);

console.log("schedule-plan ok");
