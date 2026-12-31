import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { signWebhookBody } from "../lib/webhook";

const secret = "test-signing-secret";
const raw = JSON.stringify({ id: "idea-1", type: "idea" });
const header = signWebhookBody(secret, raw, 1_700_000_000);
const expected = createHmac("sha256", secret).update(`1700000000.${raw}`).digest("hex");
assert.equal(header, `t=1700000000,v1=${expected}`);
console.log("webhook sign ok");
