import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// متجر استلام-بس أو محافظة مقفولة: التوصيل يتقفل من أول الشيك أوت، الاستلام يتختار لوحده،
// والسبب يظهر بالعربي — بدل ما العميل يملا عنوانه وياخد رفض في آخر خطوة.
const sheet = readFileSync(new URL("../features/checkout/CheckoutSheet.jsx", import.meta.url), "utf8");
const quote = readFileSync(new URL("../features/checkout/useQuote.js", import.meta.url), "utf8");

test("الاقتباس بيرجّع كود الفشل عشان الشيت يعرف يمنع التوصيل", () => {
  assert.match(quote, /const \[qErrCode, setQErrCode\] = useState\(""\)/);
  assert.match(quote, /setQErrCode\(\(e && e\.code\) \|\| ""\)/);
  assert.match(quote, /return \{ q, qErr, qErrCode, slow, fetchQuote, applyQuote, setQErr \}/);
});

test("أكواد منع التوصيل معروفة في مكان واحد", () => {
  for (const code of ["DELIVERY_NOT_AVAILABLE", "GOVERNORATE_CLOSED", "GOVERNORATE_NOT_SET", "OUT_OF_RANGE", "INVALID_DELIVERY_POINT"]) {
    assert.match(sheet, new RegExp('"' + code + '"'), `الكود ${code} مش في DELIVERY_BLOCKED`);
  }
});

test("التوصيل بيتقفل لما السيرفر يرفضه، والاستلام يتختار لوحده", () => {
  assert.match(sheet, /if \(!qErr \|\| !DELIVERY_BLOCKED\.includes\(qErrCode\)\) return;/);
  assert.match(sheet, /setType\(\(v\) => \(v === "delivery" \? "pickup" : v\)\)/);
});

test("المتجر اللي بقى استلام-بس والشيت مفتوح على التوصيل بيتحوّل للاستلام", () => {
  assert.match(sheet, /if \(!canDeliver && type === "delivery"\) setType\("pickup"\)/);
});

test("زرار التوصيل مربوط بالحالة المقفولة، والسبب بيتعرض كتنبيه", () => {
  assert.match(sheet, /const canDeliverNow = canDeliver && !deliveryBlocked/);
  assert.match(sheet, /\{canDeliverNow && \(/);
  assert.match(sheet, /\{ds\.enabled && !outOfRange && deliveryBlocked && \(/);
});

test("رفض التوصيل لحظة التأكيد بيقفل التوصيل ويحوّل للاستلام بدل شريط فشل", () => {
  assert.match(sheet, /if \(DELIVERY_BLOCKED\.includes\(e\.code\)\)/);
  assert.match(sheet, /setDeliveryBlocked\(errText\(t, e, "quote_failed", lang\)\)/);
});
