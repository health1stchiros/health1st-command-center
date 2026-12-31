import assert from "node:assert/strict";
import { mediaBase64Payload } from "../lib/media-payload";

async function main() {
  const items = await mediaBase64Payload([{ url: "/media/post-pin-about-us-1.jpg", type: "image" }]);
  assert.equal(items.length, 1);
  const item = items[0];
  assert.equal(item?.filename, "post-pin-about-us-1.jpg");
  assert.equal(item?.mime, "image/jpeg");
  assert.ok(item && "data" in item && item.data.length > 100);
  assert.equal(item && "too_large" in item, false);
  console.log("media payload ok");
}

main();
