import test from "node:test";
import assert from "node:assert/strict";
import { couponCards, PLATFORM_LOGO } from "../core/lib/coupon.js";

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

test("couponCards: min order and max discount make a condition line, nothing when unset", () => {
  const t2 = (k) => ({ coupon_min: "بحد أدنى", coupon_max: "الحد الأقصى للخصم", egp: "ج.م" }[k] || k);
  const c = couponCards({ discounts: [
    { text_ar: "خصم 20%", min_order_amount: 150, max_discount_amount: 30 },
    { text_ar: "خصم 10%", min_order_amount: 100 },
    { text_ar: "خصم 5%" },
  ] }, "ar", t2);
  assert.equal(c[0].cond, "بحد أدنى 150 ج.م • الحد الأقصى للخصم 30 ج.م");
  assert.equal(c[1].cond, "بحد أدنى 100 ج.م");
  assert.equal(c[2].cond, "");
});

// عيب ٣١ ديسمبر ٢٠٢٦: بطاقات العروض جوه صفحة المتجر كانت بتعرض «خصم 20» و«خصم 100» من غير وحدة،
// بينما كارت الصفحة الرئيسية بيعرضها صح — لأن منطق الوحدة كان في card.js لوحده. المنطق بقى في
// core/lib/discountText.js والاتنين بيستخدموه.
test("couponCards: الوحدة بتتضاف لنص العرض لو ناقصة (نسبة ومبلغ)", () => {
  const c = couponCards({ discounts: [
    { text_ar: "خصم 20", text_en: "20% off selected items", type: "percentage", value: 20, all_items: false },
    { text_ar: "خصم 100", text_en: "EGP 100 off selected items", type: "fixed_amount", value: 100, all_items: false },
  ] }, "ar", t);
  assert.equal(c[0].title, "خصم 20%");
  assert.equal(c[1].title, "خصم 100 ج.م");
});

test("couponCards: نص فيه وحدة أصلًا مايتغيّرش ولا يتكرر", () => {
  const c = couponCards({ discounts: [
    { text_ar: "خصم 25%", type: "percentage", value: 25 },
    { text_ar: "خصم 10 ج.م", type: "fixed_amount", value: 10 },
  ] }, "ar", t);
  assert.equal(c[0].title, "خصم 25%");
  assert.equal(c[1].title, "خصم 10 ج.م");
});

test("couponCards: الإنجليزية بتاخد وحدتها", () => {
  const c = couponCards({ discounts: [
    { text_en: "20 off", text_ar: "خصم 20", type: "percentage", value: 20 },
    { text_en: "100 off", text_ar: "خصم 100", type: "fixed_amount", value: 100 },
  ] }, "en", t);
  assert.equal(c[0].title, "20% off");
  assert.equal(c[1].title, "100 EGP off");
});

test("بطاقة العرض وشارة الكارت بيستخدموا نفس الدالة", async () => {
  const { discountText, discountBadges } = await import("../core/lib/card.js");
  const d = { text_ar: "خصم 20", type: "percentage", value: 20 };
  assert.equal(couponCards({ discounts: [d] }, "ar", t)[0].title, discountText(d, "ar"));
  assert.equal(discountBadges({ discounts: [d] }, "ar").list[0].text, discountText(d, "ar"));
});

test("بيانات المتجرين الحقيقيين: #7 «خصم 20»/«خصم 100» و#11 «خصم 5% على المنيو»", () => {
  const s7 = couponCards({ discounts: [
    { text_ar: "خصم 20", text_en: "20% off selected items", type: "percentage", value: 20, all_items: false },
    { text_ar: "خصم 100", text_en: "EGP 100 off selected items", type: "fixed_amount", value: 100, all_items: false },
    { text_ar: "خصم 50 على كلاسيك برجر", type: "fixed_amount", value: 50, all_items: false },
  ] }, "ar", t);
  assert.deepEqual(s7.map((x) => x.title), ["خصم 20%", "خصم 100 ج.م", "خصم 50 ج.م على كلاسيك برجر"]);
  const s11 = couponCards({ discounts: [
    { text_ar: "خصم 5% على المنيو", text_en: "5% off menu", type: "percentage", value: 5, all_items: true },
    { text_ar: "خصم 10 ج.م", text_en: "10 EGP off", type: "fixed_amount", value: 10, all_items: false },
  ] }, "ar", t);
  assert.deepEqual(s11.map((x) => x.title), ["خصم 5% على المنيو", "خصم 10 ج.م"]);
});
