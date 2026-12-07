import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// طلب بكارت/محفظة لسه ماتدفعش مش طلب عادي: بيظهر «الدفع مكملش» ومعاه استكمال الدفع أو الإلغاء،
// ولو فضل معلق أكتر من 30 دقيقة بيتلغي لوحده (private.expire_stale_payments على كرون كل 10 دقايق)،
// ولو الدفع وصل بعد الإلغاء بيرجع الطلب تاني (apply_payment_result بيرجّع الملغي بسبب payment_timeout).
const orders = readFileSync(new URL("../app/orders/page.jsx", import.meta.url), "utf8");
// المرحلة ٥: قراءة الطلب والتحديث الدوري والبوش انتقلوا لـfeatures/orders/useOrder.js،
// فبنقرا الصفحة والـhook مع بعض.
const order = ["../app/order/page.jsx", "../features/orders/useOrder.js"]
  .map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
// الطبقة اتقسمت في المرحلة ١: النداءات في core/api/endpoints.js والتخزين في core/api/storage.js،
// وlib/api.js بقى barrel. الاختبار بيقرا الطبقة كلها عشان يتأكد من نفس الحاجات.
const api = ["../core/api/http.js", "../core/api/endpoints.js", "../core/api/storage.js", "../core/api/media.js"]
  .map((p) => readFileSync(new URL(p, import.meta.url), "utf8")).join("\n");
// النصوص اتقسمت في المرحلة ٢: كل لغة في ملفها (core/i18n/ar.js و en.js)، وlib/i18n.js بقى barrel.
const i18n = ["../core/i18n/ar.js", "../core/i18n/en.js"].map((p) => readFileSync(new URL(p, import.meta.url), "utf8")).join("\n");
const checkout = readFileSync(new URL("../features/checkout/CheckoutSheet.jsx", import.meta.url), "utf8");

test("الرجوع من بوابة الدفع بيسيب الطلب معلق، وسجل الجهاز بيخزن حالة الدفع", () => {
  assert.match(api, /st: o\.st, pay: o\.pay, pm: o\.pm/, "سطر الجهاز فيه حالة وطريقة الدفع");
  assert.match(checkout, /st: o\.status, pay: o\.payment_status, pm: o\.payment_method/, "أول تخزين بعد الإنشاء فيه حالة الدفع");
  assert.match(orders, /pay: o\.payment_status, pm: o\.payment_method/, "تحديث طلباتي بيجدد حالة الدفع");
  assert.match(order, /pay: d\.order\.payment_status, pm: d\.order\.payment_method/, "صفحة الطلب بتحدث حالة الدفع");
});

test("الطلب المعلق بيظهر مميز في طلباتي وصفحة الطلب", () => {
  assert.match(orders, /r\.pm !== "cash" && r\.pay === "pending" && r\.st === "new"/, "شرط الطلب المعلق");
  assert.match(orders, /💳 " \+ t\("pay_incomplete"\)/, "شارة الدفع مكملش في القايمة");
  assert.match(order, /const unpaidNew = !cash && !paid && o\.status === "new"/);
  assert.match(order, /unpaidNew \? t\("pay_pending_t"\)/, "العنوان الدفع مكملش");
  assert.match(order, /unpaidNew \? <span className="pill warn">💳 \{t\("pay_incomplete"\)\}/, "الشارة بدل لايف");
  assert.match(order, /!unpaidNew && <div className="pad"><OrderPushCard/, "مفيش إشعارات لطلب لسه ماتدفعش");
  assert.match(order, /steps\.length > 0 && !unpaidNew/, "مفيش خطوات مطبخ لطلب لسه ماتدفعش");
});

test("استكمال الدفع والإلغاء موجودين من صفحة الطلب", () => {
  assert.match(api, /orders\/" \+ id \+ "\/pay/, "استكمال الدفع بيعمل نية دفع جديدة");
  assert.match(api, /orders\/" \+ id \+ "\/cancel/, "الإلغاء موجود");
  assert.match(order, /retry_pay|pay_now/, "زرار الدفع");
  assert.match(order, /cancelOrder/, "زرار الإلغاء");
});

test("الترجمة موجودة عربي وإنجليزي", () => {
  assert.match(i18n, /pay_incomplete: "الدفع مكملش"/);
  assert.match(i18n, /pay_incomplete: "Payment incomplete"/);
  assert.match(i18n, /pay_pending_t: "الدفع مكملش"/);
  assert.match(i18n, /pay_pending_t: "Payment not completed"/);
});
