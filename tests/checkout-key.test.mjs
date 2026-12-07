import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// مفتاح منع تكرار الطلب لازم يعيش مع مسودة الدفع في sessionStorage: لو الرد ضاع بعد ما الطلب وصل للسيرفر
// والعميل عمل ريفريش، نفس المسودة تبعت نفس المفتاح والسيرفر يرجّع الطلب اللي اتعمل بدل ما يعمل تاني.
const checkout = readFileSync(new URL("../features/checkout/CheckoutSheet.jsx", import.meta.url), "utf8");

test("المفتاح بيتقرا من التخزين بتاع التاب قبل ما يتولد جديد", () => {
  assert.match(checkout, /const keyKey = draftKey \+ ":key"/);
  assert.match(checkout, /tab\.get\(keyKey\) \|\| uuid\(\)/);
  assert.doesNotMatch(checkout, /useRef\(uuid\(\)\)/, "مفيش مفتاح جديد على كل فتح للشاشة");
});

test("المفتاح بيتغير بس بعد رد بيقول إن الطلب ماتعملش، وبيتمسح مع المسودة بعد النجاح", () => {
  assert.match(checkout, /const unanswered = e\.network \|\| \(e\.status && e\.status >= 500\) \|\| e\.code === "QUEUE_TIMEOUT";/);
  assert.match(checkout, /if \(!unanswered\) \{ key\.current = uuid\(\); tab\.set\(keyKey, key\.current\); \}/);
  const ok = checkout.indexOf("tab.del(draftKey);");
  assert.ok(ok > 0 && checkout.slice(ok, ok + 60).includes("tab.del(keyKey)"));
});

test("انتهاء مهلة الطابور مش رد نهائي: المفتاح بيفضل عشان ميتعملش طلب تاني", () => {
  // لو الطابور ما خلصش في ٣٠ ثانية، الطلب ممكن يتخلق بعدها بلحظة — نفس المفتاح بيمنع التكرار
  assert.match(checkout, /e\.code === "QUEUE_TIMEOUT"/);
  assert.doesNotMatch(checkout, /if \(!\(e\.network \|\| \(e\.status && e\.status >= 500\)\)\) \{ key\.current = uuid\(\)/);
});
