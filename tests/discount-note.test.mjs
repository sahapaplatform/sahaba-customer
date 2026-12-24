// عيب ١٥ ديسمبر ٢٠٢٦: في الإتمام الإنجليزي كان بيطلع «Discount خصم 50 على كلاسيك برجر applies when…».
// السبب: السيرفر بيبعت الاسم العربي بس (unmet.text_ar)، والواجهة كانت بتعرضه في أي لغة.
import test from "node:test";
import assert from "node:assert/strict";
import { discountNoteText } from "../core/lib/coupon.js";

const ar = { disc_needs_min: "خصم", disc_needs_min2: "بيتطبق لما طلبك يوصل" };
const en = { disc_needs_min: "Discount", disc_needs_min2: "applies when your order reaches" };
const t = (lang) => (k) => (lang === "en" ? en : ar)[k];
const moneyAr = (v) => v + " ج.م";
const moneyEn = (v) => v + " EGP";

const note = { text_ar: "خصم 50 على كلاسيك برجر", min_order_amount: 200 };

test("إنجليزي: مفيش عربي في السطر خالص", () => {
  const s = discountNoteText(note, "en", t("en"), moneyEn);
  assert.equal(s, "Discount applies when your order reaches 200 EGP");
  assert.doesNotMatch(s, /[\u0600-\u06FF]/, "مفيش حرف عربي في الواجهة الإنجليزية");
});

test("إنجليزي مع text_en: بياخد الاسم الإنجليزي", () => {
  const s = discountNoteText({ ...note, text_en: "EGP 50 off Classic Burger" }, "en", t("en"), moneyEn);
  assert.equal(s, "Discount EGP 50 off Classic Burger applies when your order reaches 200 EGP");
});

test("عربي: نفس الشكل الحالي بمسافات صح", () => {
  const s = discountNoteText(note, "ar", t("ar"), moneyAr);
  assert.equal(s, "خصم 50 على كلاسيك برجر بيتطبق لما طلبك يوصل 200 ج.م");
  assert.doesNotMatch(s, /[\u4E00-\u9FFF]|[A-Za-z]{3,}/, "مفيش نص إنجليزي طويل في العربي");
});

test("من غير مبلغ أدنى: مفيش رقم ملزوق", () => {
  assert.equal(discountNoteText({ text_ar: "خصم 20" }, "en", t("en"), moneyEn), "Discount applies when your order reaches");
});

test("اسم العرض اللي بيبدأ بـ«خصم» مايتكررش", () => {
  assert.equal(discountNoteText(note, "ar", t("ar"), moneyAr), "خصم 50 على كلاسيك برجر بيتطبق لما طلبك يوصل 200 ج.م");
});

test("اسم عرض مش بيبدأ بـ«خصم»: البادئة بتفضل", () => {
  const s = discountNoteText({ text_ar: "عرض البرجر", min_order_amount: 150 }, "ar", t("ar"), moneyAr);
  assert.equal(s, "خصم عرض البرجر بيتطبق لما طلبك يوصل 150 ج.م");
});

test("إنجليزي: اسم بيبدأ بـDiscount مايتكررش", () => {
  const s = discountNoteText({ text_en: "Discount on the classic burger", min_order_amount: 200 }, "en", t("en"), moneyEn);
  assert.equal(s, "Discount on the classic burger applies when your order reaches 200 EGP");
});

// 2026-12-23: عرض متجر مايتطبقش على الحجم المختار — السيرفر بيبعت جملة جاهزة (blocked_notes)
test("ملاحظة العرض اللي مش بينطبق على الحجم: بتتعرض زي ما هي بلغتها", () => {
  const n = {
    reason: "unit_price",
    text_ar: "خصم 50 على كلاسيك برجر",
    note_ar: "خصم 50 على كلاسيك برجر مش بينطبق على الحجم المختار — قيمة الخصم أكبر من أو تساوي سعر الصنف",
    note_en: "EGP 50 off Classic Burger does not apply to the selected size — the discount is equal to or larger than the item price",
  };
  assert.equal(discountNoteText(n, "ar", t("ar"), moneyAr), n.note_ar);
  assert.equal(discountNoteText(n, "en", t("en"), moneyEn), n.note_en);
  // ملاحظة الحد الأدنى القديمة بتفضل زي ما هي
  assert.match(discountNoteText({ text_ar: "خصم 20", min_order_amount: 150 }, "ar", t("ar"), moneyAr), /يوصل/);
});
