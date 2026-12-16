// عيب ١٦ ديسمبر ٢٠٢٦ (طلب #540): سطر الصنف 95 كان من غير الإضافة.
// order_items.total_price = سعر الوحدة × الكمية بس، والإضافات في order_item_modifiers.
import test from "node:test";
import assert from "node:assert/strict";
import { lineTotal, modLabel } from "../core/lib/orderLines.js";

test("سطر الصنف بيجمع الإضافة × الكمية على السعر", () => {
  const line = { quantity: 1, total_price: 95, modifiers: [{ name: "جبنة إضافية", price: 15 }] };
  assert.equal(lineTotal(line), 110);
});

test("إضافتين وكمية ٢", () => {
  const line = { quantity: 2, total_price: 190, modifiers: [{ name: "جبنة", price: 15 }, { name: "صوص", price: 5 }] };
  assert.equal(lineTotal(line), 190 + (15 + 5) * 2);
});

test("من غير إضافات: نفس الرقم القديم", () => {
  assert.equal(lineTotal({ quantity: 3, total_price: 150, modifiers: [] }), 150);
  assert.equal(lineTotal({ quantity: 1, total_price: 95 }), 95);
});

test("بيانات ناقصة ماتكسرش الصفحة", () => {
  assert.equal(lineTotal({}), 0);
  assert.equal(lineTotal(null), 0);
});

test("اسم الإضافة بيوضح سعرها لو مش صفر", () => {
  assert.equal(modLabel({ name: "جبنة", price: 15 }), "جبنة (+15)");
  assert.equal(modLabel({ name: "صوص", price: 0 }), "صوص");
});
