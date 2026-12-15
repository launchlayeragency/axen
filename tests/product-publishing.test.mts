import assert from "node:assert/strict";
import { test } from "node:test";
import { getPublishBlockReason } from "../src/lib/product-publishing.ts";

test("products need a downloadable asset before publication", () => {
  assert.equal(getPublishBlockReason(true, 0), "Upload a downloadable file or version before publishing this product");
  assert.equal(getPublishBlockReason(true, 1), null);
  assert.equal(getPublishBlockReason(false, 0), null);
});
