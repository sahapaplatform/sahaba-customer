import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { paymentMethods, paymentOnlyKey } from "../core/lib/pay.js";

// الطرق اللي بترجع من السيرفر هي اللي بتتعرض. مفيش قايمة ثابتة ومفيش تخمين.

test("payment_methods المفلترة من السيرفر بتتحترم زي ما هي", () => {
  assert.deepEqual(paymentMethods({ accepts_cash: true, accepts_card: true }, ["cash"]), ["cash"]);
  assert.deepEqual(paymentMethods({}, ["card"]), ["card"]);
  assert.deepEqual(paymentMethods({}, ["wallet", "cash"]), ["cash", "wallet"]);
});

test("من غير المصفوفة: الأعلام بتحدد الطرق", () => {
  assert.deepEqual(paymentMethods({ accepts_cash: true, accepts_card: false, accepts_wallet: false }, null), ["cash"]);
  assert.deepEqual(paymentMethods({ accepts_cash: false, accepts_card: true, accepts_wallet: false }, null), ["card"]);
  assert.deepEqual(paymentMethods({ accepts_cash: false, accepts_card: false, accepts_wallet: true }, null), ["wallet"]);
  assert.deepEqual(paymentMethods({ accepts_cash: true, accepts_card: true, accepts_wallet: true }, undefined), ["cash", "card", "wallet"]);
});

test("مفيش أي معلومة = مفيش طرق متاحة (مش بنخمّن الكاش)", () => {
  assert.deepEqual(paymentMethods({}, null), []);
  assert.deepEqual(paymentMethods(null, []), []);
  assert.deepEqual(paymentMethods({}, ["bitcoin"]), []);
});

test("سطر الطريقة الواحدة محايد وبيظهر لطريقة واحدة بس", () => {
  assert.equal(paymentOnlyKey(["cash"]), "pay_only_cash");
  assert.equal(paymentOnlyKey(["card"]), "pay_only_card");
  assert.equal(paymentOnlyKey(["wallet"]), "pay_only_wallet");
  assert.equal(paymentOnlyKey(["cash", "card"]), "");
  assert.equal(paymentOnlyKey([]), "");
});

test("الشيك أوت مبنيّ على اللي رجع من السيرفر ومفيش افتراضي بكاش", () => {
  const sheet = readFileSync(new URL("../features/checkout/CheckoutSheet.jsx", import.meta.url), "utf8");
  assert.match(sheet, /paymentMethods\(menu\.restaurant, menu\.payment_methods\)/);
  assert.doesNotMatch(sheet, /\["cash", "card", "wallet"\]/, "مفيش قايمة طرق ثابتة");
  assert.doesNotMatch(sheet, /ordered\[0\] \|\| "cash"/, "مفيش افتراضي بكاش");
  assert.match(sheet, /t\("pay_none_t"\)/, "رسالة «مش متاح دلوقتي»");
  assert.match(sheet, /onRetry/, "زرار إعادة المحاولة");
  assert.match(sheet, /const blocked = busy \|\| noPay \|\| minNeed > 0 \|\| !!minGap \|\| closed/, "الطلب مقفول لما مفيش طريقة دفع");
  assert.match(sheet, /disabled=\{blocked\}/, "الزرار بيستخدم الحالة المجمّعة");
  assert.match(sheet, /btn" \+ \(blocked \? " off" : ""\)/, "الزرار المقفول شكله مقفول");
});
