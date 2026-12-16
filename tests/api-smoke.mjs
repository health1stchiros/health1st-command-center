import { createHmac } from "crypto";
import fs from "fs";

const env = Object.fromEntries(
  fs
    .readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1).replace(/^"|"$/g, "")];
    }),
);
const base = process.env.APP_URL || "http://localhost:3000";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const headers = await fetch(`${base}/sign-in`).then((response) => response.headers);
const csp = headers.get("content-security-policy") || "";
assert(csp.includes("https://*.gohighlevel.com"), csp);
assert(csp.includes("https://*.leadconnectorhq.com"), csp);
assert(csp.includes("https://app.health1stchiros.com"), csp);
assert(csp.includes("https://*.health1stchiros.com"), csp);
assert(!headers.get("x-frame-options"), "X-Frame-Options should be unset so GHL can frame the app");

const denied = await fetch(`${base}/api/review/items`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
assert(denied.status === 401, `expected 401, got ${denied.status}`);

const created = await fetch(`${base}/api/review/items`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-review-api-key": env.REVIEW_API_KEY },
  body: JSON.stringify({
    post_key: "api-smoke-post",
    title: "API smoke post",
    caption: "Counts only.",
    platforms: ["instagram"],
    current_status: "approved",
  }),
});
assert(created.status === 201 || created.status === 200, `create ${created.status}`);

const bumped = await fetch(`${base}/api/review/items`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-review-api-key": env.REVIEW_API_KEY },
  body: JSON.stringify({ post_key: "api-smoke-post", version: 2, title: "API smoke post v2", caption: "Revised." }),
});
const bumpedBody = await bumped.json();
assert(bumpedBody.item.currentStatus === "needs_review", "version bump should return the item to review");
assert(bumpedBody.item.teamUpdated === true, "version bump should flag the team update");

const progress = await fetch(`${base}/api/review/items`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-review-api-key": env.REVIEW_API_KEY },
  body: JSON.stringify({ post_key: "sample-community", progress: "done", progress_note: "Scheduled", scheduled_for: "2026-12-18T13:30:00Z" }),
});
const progressBody = await progress.json();
assert(progressBody.item.currentStatus === "approved", "progress-only post must not change status");
assert(progressBody.item.progress === "done", "progress should update");

const personal = await fetch(`${base}/api/owner/post`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-owner-post-secret": env.OWNER_POST_SECRET },
  body: JSON.stringify({ type: "life_goals", goals: [] }),
});
assert(personal.status === 400, "personal tools should be rejected");

const phi = await fetch(`${base}/api/owner/post`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-owner-post-secret": env.OWNER_POST_SECRET },
  body: JSON.stringify({ type: "metrics", week_start: "2025-06-02", diagnosis: "secret" }),
});
assert(phi.status === 400, "health fields should be rejected");

const metrics = await fetch(`${base}/api/owner/post`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-owner-post-secret": env.OWNER_POST_SECRET },
  body: JSON.stringify({ type: "metrics", week_start: "2025-06-02", visits: 4, new_patients: 1, reactivations: 0, collections: 10, collections_goal: 20 }),
});
assert(metrics.status === 200, `metrics ${metrics.status}`);

const stale = await fetch(`${base}/api/review/stale?hours=2`, { headers: { "x-review-api-key": env.REVIEW_API_KEY } });
const staleBody = await stale.json();
assert(Array.isArray(staleBody.items), "stale list missing");
assert(staleBody.items.some((item) => item.post_key === "sample-meet-gina"), "stale approved item missing");

const raw = JSON.stringify({ id: "missing-decision", post_key: "api-smoke-post", decision: "approve" });
const stamp = Math.floor(Date.now() / 1000);
const signature = createHmac("sha256", env.DECISION_PUSH_SECRET).update(`${stamp}.${raw}`).digest("hex");
const bad = await fetch(`${base}/api/hooks/decision`, { method: "POST", headers: { "content-type": "application/json", "x-hh-signature": "t=1,v1=nope" }, body: raw });
assert(bad.status === 401, "bad signature should fail");
const good = await fetch(`${base}/api/hooks/decision`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-hh-signature": `t=${stamp},v1=${signature}` },
  body: raw,
});
const goodBody = await good.json();
assert(good.status === 200 && goodBody.stub === true, "stub receiver should accept a signed body");

console.log("api smoke ok");
