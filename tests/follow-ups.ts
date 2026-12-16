import assert from "node:assert/strict";
import { assembleFollowUps, displayName } from "../lib/follow-ups";

assert.equal(displayName("Sam", "Rivera"), "Sam R.");
assert.equal(displayName("Sam", ""), "Sam");
assert.equal(displayName("", "Ng"), "N.");
assert.equal(displayName("  ", "  "), "Unknown");

const result = assembleFollowUps(
  [
    {
      id: "c1",
      first: "Sam",
      last: "Rivera",
      tags: ["ig-first"],
      date: "2026-12-16T18:00:00.000Z",
    },
    {
      id: "c2",
      first: "Alex",
      last: "Nguyen",
      tags: ["XfGF2FkeHVOc2rNzbSiv"],
      date: "2026-12-15",
    },
    {
      id: "c3",
      first: "Jordan",
      last: "Lee",
      tags: ["needs-dr-gina", "needs-front-desk"],
      date: "2026-12-14T12:00:00.000Z",
    },
  ],
  [
    {
      title: "Call about the visit comment",
      dueDate: "2026-12-17T04:00:00.000Z",
      contactId: "c1",
      contact: null,
    },
    {
      title: "Review the new-patient note",
      dueDate: "2026-12-18T15:00:00.000Z",
      contactId: "c3",
      contact: null,
    },
    {
      title: "Confirm tomorrow's tour",
      dueDate: "2026-12-16T20:00:00.000Z",
      contactId: "c4",
      contact: { first: "Riley", last: "Chen", tags: [], date: null },
    },
  ],
);

const frontText = JSON.stringify(result.frontDesk);
const ginaText = JSON.stringify(result.drGina);
assert.equal(frontText.includes("Rivera"), false);
assert.equal(frontText.includes("Nguyen"), false);
assert.equal(ginaText.includes("Lee"), false);
assert.equal(frontText.includes("Chen"), false);

const sam = result.frontDesk.find((row) => row.who === "Sam R." && row.reason.includes("FIRST/VISIT"));
assert.ok(sam, JSON.stringify(result.frontDesk));
assert.match(sam.date ?? "", /Dec 16/);

const samTask = result.frontDesk.find((row) => row.who === "Sam R." && row.reason === "Call about the visit comment");
assert.ok(samTask);
assert.match(samTask.date ?? "", /Dec 16/);

assert.ok(result.frontDesk.some((row) => row.who === "Alex N." && row.reason.includes("FIRST/VISIT")));
assert.ok(result.frontDesk.some((row) => row.who === "Jordan L." && row.reason === "Tagged needs-front-desk"));
assert.ok(result.frontDesk.some((row) => row.who === "Riley C." && row.reason === "Confirm tomorrow's tour"));

assert.equal(
  result.frontDesk.some((row) => row.reason === "Review the new-patient note"),
  false,
);
const ginaTag = result.drGina.find((row) => row.who === "Jordan L." && row.reason === "Tagged needs-dr-gina");
assert.ok(ginaTag);
const ginaTask = result.drGina.find((row) => row.who === "Jordan L." && row.reason === "Review the new-patient note");
assert.ok(ginaTask);

const empty = assembleFollowUps([], []);
assert.deepEqual(empty, { frontDesk: [], drGina: [] });

console.log("follow-ups ok");
