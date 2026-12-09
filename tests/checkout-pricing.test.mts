import assert from "node:assert/strict";
import { test } from "node:test";
import { getCouponDiscount } from "../src/lib/checkout-pricing.ts";

test("percentage coupons use integer minor units", () => {
  const discount = getCouponDiscount(10_001, {
    active: true,
    percentOff: 30,
    amountOff: null,
    expiresAt: null,
  });
  assert.equal(discount, 3_000);
});

test("fixed coupons are capped only when they remain below the subtotal", () => {
  const terms = { active: true, percentOff: null, amountOff: 500, expiresAt: null };
  assert.equal(getCouponDiscount(1_000, terms), 500);
  assert.equal(getCouponDiscount(500, terms), null);
});

test("inactive, expired, malformed, and free-order coupons are rejected", () => {
  const now = new Date("2026-01-01T00:00:00.000Z");
  assert.equal(getCouponDiscount(1_000, {
    active: false, percentOff: 10, amountOff: null, expiresAt: null,
  }, now), null);
  assert.equal(getCouponDiscount(1_000, {
    active: true, percentOff: 10, amountOff: null, expiresAt: new Date("2025-12-31T23:59:59.000Z"),
  }, now), null);
  assert.equal(getCouponDiscount(1_000, {
    active: true, percentOff: 10, amountOff: 100, expiresAt: null,
  }, now), null);
  assert.equal(getCouponDiscount(1_000, {
    active: true, percentOff: 100, amountOff: null, expiresAt: null,
  }, now), null);
});
