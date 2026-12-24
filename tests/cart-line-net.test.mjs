// ٢٤ ديسمبر ٢٠٢٦: مجموع سطور السلة لازم يساوي «المجموع» (subtotal) بالحرف في كل الحالات —
// سواء العرض مطبوخ في سعر المنيو، أو بيتحسب في السيرفر (quote.prices)، أو مفيش عرض خالص.
import test from "node:test";
import assert from "node:assert/strict";
import { lineNetUnit, linesSum } from "../core/lib/cartTotals.js";

const CH = "7c903464-9065-4c1b-b66c-b71a7edd86dc";      // تشيكن: 100 → 80 (عرض في سعر المنيو)
const CB = "acce5bdf-7885-4773-adc2-cc188f42034b";      // كلاسيك برجر
const BIG = "8c129fbc-08ed-4b3c-8f12-58ca11e2fa19";
const SMALL = "5c833331-d193-4f8d-9c4d-26b9a8ac6226";
const UM = "6ce7e575-9eee-4b42-8058-f569c3e448e3";

const line = (item, variant, unit, qty) => ({ key: item + "|" + (variant || "") + "|", item_id: item, variant_id: variant || null, unit, qty, mods: [] });

// اقتباسات حقيقية من الإنتاج (٢٤ ديسمبر ٢٠٢٦)
const qA = { subtotal: 130, prices: { [CH + "|"]: 80, [CB + "|" + BIG]: 50 }, by_funding: { platform: 50, restaurant: 20 } };
const qB = { subtotal: 110, prices: { [CH + "|"]: 80 }, by_funding: { restaurant: 20 } };
const qC = { subtotal: 200, prices: {}, by_funding: { platform: 0, restaurant: 0 } };
const qD = { subtotal: 160, prices: { [CH + "|"]: 80 }, by_funding: { restaurant: 40 } };

test("عرض في المنيو + عرض في السيرفر مع بعض: مجموع السطور = المجموع", () => {
  const cart = [line(CH, null, 80, 1), line(CB, BIG, 100, 1)];
  assert.equal(linesSum(qA, cart), 130);
  assert.equal(lineNetUnit(qA.prices, cart[0]), 80, "تشيكن زي ما هو (العرض في المنيو)");
  assert.equal(lineNetUnit(qA.prices, cart[1]), 50, "الكبير سعره الصافي 50 بعد عرض السيرفر");
});

test("عرض في المنيو بس (تشيكن ×2)", () => {
  const cart = [line(CH, null, 80, 2)];
  assert.equal(linesSum(qD, cart), 160);
});

test("سلة من غير أي عرض: أسعار السطور زي المنيو", () => {
  const cart = [line(CB, SMALL, 50, 4)];
  assert.equal(linesSum(qC, cart), 200);
  assert.equal(lineNetUnit(qC.prices, cart[0]), 50);
});

test("سطر مش في خريطة الأسعار بيرجع لسعره المحلي (مفيش عرض عليه)", () => {
  const cart = [line(CH, null, 80, 1), line(UM, null, 30, 1)];
  assert.equal(lineNetUnit(qB.prices, cart[1]), 30);
  assert.equal(linesSum(qB, cart), 110);
});

test("من غير اقتباس لسه: بنستخدم أسعار السلة المحلية", () => {
  const cart = [line(CH, null, 80, 1), line(CB, BIG, 100, 1)];
  assert.equal(linesSum(null, cart), 180);
});
