import test from "node:test";
import assert from "node:assert/strict";
import { couponCards, PLATFORM_LOGO } from "../lib/coupon.js";

const T = { coupon_all_menu: "على كل المنيو", coupon_some_items: "على منتجات مختارة", coupon_until: "حتى" };
const t = (k) => T[k] || k;

test("couponCards: one card per discount, in order, with the scope as the condition line", () => {
  const r = { discounts: [
    { text_ar: "خصم 25%", all_items: false, funded_by: "restaurant" },
    { text_ar: "خصم 5% على المنيو", all_items: true, funded_by: "platform" },
  ] };
  const c = couponCards(r, "ar", t);
  assert.equal(c.length, 2);
  assert.equal(c[0].title, "خصم 25%");
  assert.equal(c[0].sub, "على منتجات مختارة");
  assert.equal(c[0].source, "restaurant");
  assert.equal(c[1].source, "platform");
  assert.equal(c[1].sub, "على كل المنيو");
});

test("couponCards: a missing funded_by (older API) counts as the restaurant", () => {
  assert.equal(couponCards({ discounts: [{ text_ar: "خصم 10 ج.م" }] }, "ar", t)[0].source, "restaurant");
});

test("couponCards: an end date adds 'until <date>'; no discounts or no text gives no cards", () => {
  const c = couponCards({ discounts: [{ text_ar: "خصم 10%", all_items: true, ends_at: "2026-12-20T10:00:00Z" }] }, "ar", t);
  assert.match(c[0].sub, /^على كل المنيو • حتى /);
  assert.deepEqual(couponCards({}, "ar", t), []);
  assert.deepEqual(couponCards({ discounts: [{ text_ar: " " }] }, "ar", t), []);
});

test("couponCards: English uses the English text", () => {
  assert.equal(couponCards({ discounts: [{ text_ar: "خصم", text_en: "10% off" }] }, "en", t)[0].title, "10% off");
  assert.ok(PLATFORM_LOGO.startsWith("/"));
});
