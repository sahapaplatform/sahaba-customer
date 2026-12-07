import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// تأكيد الاستلام لطلب الاستلام: الكود بيروح مع النداء، والفشل بكود غلط أو ناقص
// بيعرض رسالة عربية جنب الخانات والزرار بيفضل شغال. الطلب القديم من غير كود بيكمل زي الأول.
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const ep = read("core/api/endpoints.js");
const useOrder = read("features/orders/useOrder.js");
const card = read("features/orders/ReceivedCard.jsx");
const page = read("app/order/page.jsx");
const ar = read("core/i18n/ar.js");
const en = read("core/i18n/en.js");

test("الكود بيروح في جسم النداء، والطلب القديم بيبعت جسم فاضي", () => {
  assert.match(ep, /markReceived = \(id, token, pickupCode\)/);
  assert.ok(ep.includes("pickupCode ? { pickup_code: pickupCode } : {}"), "الكود لازم يتبعت باسم pickup_code");
});

test("فشل الكود مبيوقفش الزرار ومبيكسرش الصفحة", () => {
  assert.ok(useOrder.includes("await markReceived(id, token, pickupCode)"), "الكود لازم يوصل للنداء");
  assert.ok(useOrder.includes('e.code === "PICKUP_CODE_INVALID" || e.code === "PICKUP_CODE_REQUIRED"'));
  assert.ok(useOrder.includes("return { ok: false, code: e.code, msg }"), "الخطأ بيرجع للكارت عشان يعرضه جنب الخانات");
  assert.ok(useOrder.includes("if (busy) return { ok: false };"));
  assert.ok(useOrder.includes("setBusy(false);\n      return { ok: false"), "الزرار بيرجع شغال بعد أي خطأ");
});

test("الخانة ٤ أرقام وبتقفل الإرسال لو الكود ناقص", () => {
  assert.ok(card.includes("[0, 1, 2, 3].map"), "٤ خانات");
  assert.ok(card.includes("v.length < 4"), "مفيش إرسال قبل ٤ أرقام");
  assert.ok(card.includes('t("PICKUP_CODE_REQUIRED")'));
  assert.ok(card.includes('data-testid={"pickup-digit-" + i}'));
});

test("طلب الاستلام بس هو اللي بيسأل عن الكود، والتوصيل زي ما هو", () => {
  assert.ok(page.includes('code={o.order_type === "pickup" ? o.pickup_customer_code : null}'));
});

test("رسايل الكود موجودة بالعربي والإنجليزي", () => {
  for (const s of [ar, en]) {
    assert.match(s, /PICKUP_CODE_REQUIRED: "/);
    assert.match(s, /PICKUP_CODE_INVALID: "/);
  }
});
