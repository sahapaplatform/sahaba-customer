import test from "node:test";
import assert from "node:assert/strict";
import { HEADER_CLOSING_MINUTES, MAX_DISCOUNTS, cardDeliveryFee, clockTime, closingAt, closingSoon, deliveryFeeNote, deliverySettings, discountBadges, minOrder, minOrderGap, openingAt, payMethods } from "../core/lib/card.js";

const d = (ar, en) => ({ text_ar: ar, text_en: en });

test("discountBadges: three badges max, the rest become a count", () => {
  const r = { discounts: [d("خصم 20%", "20% off"), d("توصيل مجاني", "Free delivery"), d("خصم 10 ج.م", "10 EGP off"), d("خصم رابع", "Fourth")] };
  const { list, more } = discountBadges(r, "ar");
  assert.equal(MAX_DISCOUNTS, 3);
  assert.equal(list.length, 3);
  assert.equal(more, 1);
  assert.equal(list[0].text, "خصم 20%");
});

test("discountBadges: fewer than the cap keeps them all, and no count", () => {
  const { list, more } = discountBadges({ discounts: [d("أ", "A"), d("ب", "B")] }, "ar");
  assert.equal(list.length, 2);
  assert.equal(more, 0);
});

test("discountBadges: the single discount is the fallback for older payloads", () => {
  const { list, more } = discountBadges({ discount: d("خصم 20%", "20% off") }, "ar");
  assert.equal(list.length, 1);
  assert.equal(more, 0);
});

test("discountBadges: language with fallback, empty text dropped", () => {
  const { list } = discountBadges({ discounts: [d("خصم 20%", "20% off"), d("", "")] }, "en");
  assert.deepEqual(list.map((x) => x.text), ["20% off"]);
  assert.deepEqual(discountBadges({}, "ar"), { list: [], more: 0 });
  assert.deepEqual(discountBadges(null, "ar"), { list: [], more: 0 });
});

test("closingAt: the closing time whenever the window is live", () => {
  assert.equal(closingAt({ closes_at: "03:00", minutes_to_close: 90 }), "03:00");
  assert.equal(closingAt({ closes_at: "23:59", minutes_to_close: 1371 }), "23:59");
  assert.equal(closingAt({ closes_at: "03:00", minutes_to_close: 0 }), null);
  assert.equal(closingAt({ closes_at: null, minutes_to_close: 30 }), null);
  assert.equal(closingAt({ closes_at: "3:00", minutes_to_close: 30 }), null);
  assert.equal(closingAt({}), null);
  // capped: the header chip shows only in the last hour before closing
  assert.equal(closingAt({ closes_at: "03:00", minutes_to_close: 61 }, HEADER_CLOSING_MINUTES), null);
  assert.equal(closingAt({ closes_at: "03:00", minutes_to_close: 60 }, HEADER_CLOSING_MINUTES), "03:00");
  assert.equal(closingAt({ closes_at: "03:00", minutes_to_close: 45 }, HEADER_CLOSING_MINUTES), "03:00");
  assert.equal(HEADER_CLOSING_MINUTES, 60);
});

test("openingAt: the next opening time only when the API sends it", () => {
  assert.equal(openingAt({ opens_at: "09:00" }), "09:00");
  assert.equal(openingAt({ opens_at: null }), null);
  assert.equal(openingAt({ opens_at: "9:00" }), null);
  assert.equal(openingAt({}), null);
});

test("closingSoon: only when the window ends within the limit", () => {
  assert.equal(closingSoon({ closes_at: "03:00", minutes_to_close: 90 }), "03:00");
  assert.equal(closingSoon({ closes_at: "23:59", minutes_to_close: 1371 }), null);
  assert.equal(closingSoon({ closes_at: "03:00", minutes_to_close: 0 }), null);
  assert.equal(closingSoon({ closes_at: null, minutes_to_close: 30 }), null);
  assert.equal(closingSoon({}), null);
  // the limit is a parameter
  assert.equal(closingSoon({ closes_at: "05:00", minutes_to_close: 240 }, 300), "05:00");
});

test("clockTime: 24h becomes the 12h time a customer reads", () => {
  assert.equal(clockTime("03:00", "ar"), "3:00 ص");
  assert.equal(clockTime("15:30", "ar"), "3:30 م");
  assert.equal(clockTime("00:15", "ar"), "12:15 ص");
  assert.equal(clockTime("12:00", "en"), "12:00 PM");
  assert.equal(clockTime("03:00", "en"), "3:00 AM");
  assert.equal(clockTime("", "ar"), "");
  assert.equal(clockTime("3:00", "ar"), "");
});

test("payMethods: only the methods the restaurant turned on", () => {
  assert.deepEqual(payMethods({ accepts_cash: true, accepts_card: true, accepts_wallet: false }), ["cash", "card"]);
  assert.deepEqual(payMethods({ accepts_cash: false, accepts_card: false, accepts_wallet: true }), ["wallet"]);
  assert.deepEqual(payMethods({}), []);
});

test("minOrder: a positive number or nothing", () => {
  assert.equal(minOrder({ min_order: 50 }), 50);
  assert.equal(minOrder({ min_order: "75.5" }), 75.5);
  assert.equal(minOrder({ min_order: 0 }), null);
  assert.equal(minOrder({ min_order: null }), null);
  assert.equal(minOrder({}), null);
});

test("deliverySettings: the store's delivery switch and pricing fields", () => {
  assert.deepEqual(deliverySettings({ accepts_delivery: true, delivery_base_fee: 15, delivery_per_km: 0, delivery_max_km: 15 }),
    { enabled: true, baseFee: 15, perKm: 0, maxKm: 15 });
  assert.equal(deliverySettings({ accepts_delivery: false, delivery_base_fee: 15 }).enabled, false);
  assert.deepEqual(deliverySettings({}), { enabled: true, baseFee: null, perKm: null, maxKm: null });
  assert.equal(deliverySettings({ delivery_base_fee: "20" }).baseFee, 20);
});

test("deliveryFeeNote: base + per-km only when it adds up to the fee the API charges", () => {
  const r = { accepts_delivery: true, delivery_base_fee: 10, delivery_per_km: 3 };
  assert.deepEqual(deliveryFeeNote(r, { fee: 22.6, distance_km: 4.2 }), { base: 10, perKm: 3, km: 4.2 });
  assert.equal(deliveryFeeNote({ delivery_base_fee: 15, delivery_per_km: 0 }, { fee: 35, distance_km: 3 }), null);
  assert.equal(deliveryFeeNote({ delivery_base_fee: 15, delivery_per_km: 0.5 }, { fee: 35, distance_km: 3 }), null);
  assert.equal(deliveryFeeNote(r, { fee: null, distance_km: 4.2 }), null);
  assert.equal(deliveryFeeNote(r, null), null);
});

test("minOrderGap: what the cart still needs for the store's minimum order", () => {
  assert.deepEqual(minOrderGap({ min_order: 50 }, 9.5), { min: 50, missing: 40.5 });
  assert.equal(minOrderGap({ min_order: 50 }, 50), null);
  assert.equal(minOrderGap({ min_order: 50 }, 80), null);
  assert.equal(minOrderGap({ min_order: null }, 9.5), null);
  assert.equal(minOrderGap({}, 9.5), null);
});

test("cardDeliveryFee: the API fee first, then the store's own price, never for a pickup-only store", () => {
  assert.equal(cardDeliveryFee({ accepts_delivery: true, delivery_fee: 15, delivery_base_fee: 12 }), 15);
  assert.equal(cardDeliveryFee({ accepts_delivery: true, delivery_base_fee: 20, delivery_per_km: 0 }), 20);
  assert.equal(cardDeliveryFee({ accepts_delivery: true, delivery_base_fee: 10, delivery_per_km: 3, distance_km: 2.5 }), 17.5);
  assert.equal(cardDeliveryFee({ accepts_delivery: true, delivery_base_fee: 10, delivery_per_km: 3 }), null);
  assert.equal(cardDeliveryFee({ accepts_delivery: false, delivery_fee: 15, delivery_base_fee: 15 }), null);
  assert.equal(cardDeliveryFee({}), null);
});

// ١٤ ديسمبر ٢٠٢٦: بطاقة SheepBurger كانت بتعرض «خصم 20» و«خصم 100» من غير وحدة، لأن النص
// جاي من لوحة التاجر ناقص. الشارة لازم تفضل سطر واحد والوحدة ظاهرة.
import { discountText } from "../core/lib/card.js";

test("شارة نسبة من غير % بتاخد الوحدة من نوع الخصم", () => {
  assert.equal(discountText({ type: "percentage", value: 20, text_ar: "خصم 20" }, "ar"), "خصم 20%");
  assert.equal(discountText({ type: "percentage", value: 20, text_ar: "20% off selected items" }, "en"), "20% off selected items");
});

test("شارة مبلغ ثابت من غير عملة بتاخد ج.م", () => {
  assert.equal(discountText({ type: "fixed_amount", value: 100, text_ar: "خصم 100" }, "ar"), "خصم 100 ج.م");
  assert.equal(discountText({ type: "fixed_amount", value: 50, text_ar: "خصم 50 على كلاسيك برجر" }, "ar"), "خصم 50 ج.م على كلاسيك برجر");
  assert.equal(discountText({ type: "fixed_amount", value: 100, text_en: "EGP 100 off selected items" }, "en"), "EGP 100 off selected items");
});

test("الشارة اللي فيها وحدة أصلًا ما تتغيّرش", () => {
  assert.equal(discountText({ type: "percentage", value: 10, text_ar: "خصم 10% على منتجات مختارة" }, "ar"), "خصم 10% على منتجات مختارة");
  assert.equal(discountText({ type: "fixed_amount", value: 10, text_ar: "خصم 10 ج.م" }, "ar"), "خصم 10 ج.م");
});
