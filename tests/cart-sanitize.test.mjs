// ٢٤ ديسمبر ٢٠٢٦: سلة محفوظة من نسخة أقدم فيها menu_item_id فاضي كانت بتتبعت للخادم، فـ
// order_unit_prices بيرمي استثناء ويرجع أسعار أساسية بصمت (من غير خصم) — العميل يشوف رقمين
// مختلفين لنفس السلة. الحل: تنظيف قبل الإرسال + إبلاغ العميل.
import test from "node:test";
import assert from "node:assert/strict";
import { MAX_QTY, cleanLine, sanitizeCart } from "../core/lib/cartSanitize.js";
import { orderItems } from "../core/lib/cartSanitize.js";

const ID = "1357e500-9ad8-460c-9447-705d321a5f3d";
const MOD = "5428a662-87b1-4c56-8370-3c539ad362bc";

test("سطر فيه menu_item_id فاضي بيتشال والسلة المحفوظة تتنضف", () => {
  const raw = [
    { key: "a", item_id: "", name: "قديم", unit: 50, qty: 1, mods: [] },
    { key: "b", item_id: ID, name: "تشيكن", unit: 80, qty: 1, mods: [] },
  ];
  const { cart, removed } = sanitizeCart(raw);
  assert.equal(removed, 1);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].item_id, ID);
});

test("menu_item_id مش UUID بيتشال", () => {
  const { cart, removed } = sanitizeCart([{ key: "a", item_id: "item-1", unit: 10, qty: 1, mods: [] }]);
  assert.equal(removed, 1);
  assert.equal(cart.length, 0);
});

test("كمية مش عدد صحيح أو سالبة أو صفر بيتشال السطر", () => {
  for (const qty of [0, -1, 1.5, "abc", null]) {
    const { cart, removed } = sanitizeCart([{ key: "a", item_id: ID, unit: 10, qty, mods: [] }]);
    assert.equal(cart.length, 0, "qty=" + qty);
    assert.equal(removed, 1);
  }
});

test("الكمية بتتحدّد بالحد الأقصى بدل ما تتشال", () => {
  const { cart, removed } = sanitizeCart([{ key: "a", item_id: ID, unit: 10, qty: 500, mods: [] }]);
  assert.equal(removed, 1, "التعديل بيتبلّغ");
  assert.equal(cart.length, 1);
  assert.equal(cart[0].qty, MAX_QTY);
});

test("اختيارات مش UUID بتتشال من السطر والسطر بيفضل", () => {
  const c = cleanLine({ key: "a", item_id: ID, unit: 10, qty: 2, mods: [MOD, "", "x"] });
  assert.deepEqual(c.mods, [MOD]);
  assert.equal(c.qty, 2);
});

test("السلة السليمة ما اتغيّرتش خالص", () => {
  const raw = [
    { key: "k1", item_id: ID, name: "تشيكن", variant_id: null, mods: [MOD], mod_names: ["جبنة"], unit: 90, qty: 2, notes: "بدون بصل" },
  ];
  const { cart, removed } = sanitizeCart(raw);
  assert.equal(removed, 0);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].key, "k1");
  assert.equal(cart[0].unit, 90);
  assert.equal(cart[0].qty, 2);
  assert.deepEqual(cart[0].mods, [MOD]);
  assert.equal(cart[0].notes, "بدون بصل");
});

test("الاقتباس ما بيبعتش أبدًا مدخلات مشوّهة", () => {
  const items = orderItems([
    { key: "a", item_id: "", unit: 50, qty: 1, mods: [] },
    { key: "b", item_id: ID, unit: 80, qty: 1.5, mods: [] },
    { key: "c", item_id: ID, unit: 80, qty: 2, mods: [MOD] },
  ]);
  assert.equal(items.length, 1);
  assert.deepEqual(items[0], { menu_item_id: ID, variant_id: undefined, quantity: 2, modifier_option_ids: [MOD], item_notes: undefined });
});
