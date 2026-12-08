import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { errText } from "../core/lib/errs.js";

// رسالة السيرفر العربية الجاهزة هي الأولى: هي اللي عارف السبب الحقيقي، وترجمة الموقع ممكن تقادم.
// الترجمة تبقى للردود اللي مالهاش رسالة، والرسالة العامة لما مفيش لا رسالة ولا ترجمة.
const TXT = {
  quote_failed: "مش قادرين نحسب الإجمالي دلوقتي، جرب تاني",
  err: "حصل خطأ، جرب تاني",
  NETWORK: "مفيش اتصال بالنت، اتأكد وجرب تاني",
  TIMEOUT: "الاتصال بطيء، جرب تاني",
  INVALID_COUPON: "كود الخصم غير صحيح",
};
const t = (k) => (TXT[k] !== undefined ? TXT[k] : k);
const apiError = (code, message, message_en) =>
  Object.assign(new Error(message || code), { code, serverMessage: message || "", serverMessageEn: message_en || "" });

const PICKUP = "المتجر ده استلام من الفرع بس، مفيش توصيل. اختار «استلام» وروح تستلم طلبك.";
const GOV_CLOSED = "مش بنوصّل للمنطقة دي دلوقتي. جرّب متجر تاني قريب منك.";

test("رسالة السيرفر بتتعرض زي ما هي", () => {
  assert.equal(errText(t, apiError("DELIVERY_NOT_AVAILABLE", PICKUP), "quote_failed"), PICKUP);
  assert.equal(errText(t, apiError("GOVERNORATE_CLOSED", GOV_CLOSED), "quote_failed"), GOV_CLOSED);
});

test("رسالة السيرفر تكسب حتى لو الكود معروف عند الموقع", () => {
  const server = "كود الخصم ده انتهت صلاحيته";
  assert.equal(errText(t, apiError("INVALID_COUPON", server), "quote_failed"), server);
});

test("مفيش رسالة من السيرفر: ترجمة الموقع للكود", () => {
  assert.equal(errText(t, apiError("INVALID_COUPON"), "quote_failed"), TXT.INVALID_COUPON);
  assert.equal(errText(t, apiError("NETWORK"), "quote_failed"), TXT.NETWORK);
});

test("مفيش رسالة ولا ترجمة: الرسالة العامة", () => {
  assert.equal(errText(t, apiError("SOMETHING_NEW"), "quote_failed"), TXT.quote_failed);
  assert.equal(errText(t, Object.assign(new Error("TIMEOUT"), { code: "TIMEOUT" }), "quote_failed"), TXT.TIMEOUT);
});

test("إنجليزي: message_en لو موجودة، وإلا العربية", () => {
  const e = apiError("DELIVERY_NOT_AVAILABLE", PICKUP, "This store is pickup only and does not deliver.");
  assert.equal(errText(t, e, "quote_failed", "en"), "This store is pickup only and does not deliver.");
  assert.equal(errText(t, apiError("DELIVERY_NOT_AVAILABLE", PICKUP), "quote_failed", "en"), PICKUP);
});

test("الشيك أوت وصفحة الطلب بيعرضوا نص errText مش الرسالة العامة", () => {
  const sheet = readFileSync(new URL("../features/checkout/CheckoutSheet.jsx", import.meta.url), "utf8");
  const quote = readFileSync(new URL("../features/checkout/useQuote.js", import.meta.url), "utf8");
  const order = readFileSync(new URL("../features/orders/useOrder.js", import.meta.url), "utf8");
  assert.doesNotMatch(sheet, /t\(e\.code\) !== e\.code/, "لسه فيه عرض قديم في الشيك أوت");
  assert.doesNotMatch(quote, /t\(e\.code\) !== e\.code/, "لسه فيه عرض قديم في useQuote");
  assert.doesNotMatch(order, /t\(e\.code\) !== e\.code/, "لسه فيه عرض قديم في useOrder");
  assert.match(sheet, /setErr\(errText\(t, e, "quote_failed", lang\)\)/);
  assert.match(quote, /setQErr\(errText\(t, e, "quote_failed", lang\)\)/);
  assert.match(order, /setErr\(errText\(t, e, "err", lang\)\)/);
});

test("الخطأ بيحمل رسالة السيرفر من http.js", () => {
  const http = readFileSync(new URL("../core/api/http.js", import.meta.url), "utf8");
  assert.match(http, /e\.serverMessage = j \? txt\(j\.message\) : ""/);
  assert.match(http, /e\.serverMessageEn = j \? txt\(j\.message_en\) : ""/);
});
