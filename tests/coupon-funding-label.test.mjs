// ١٦ ديسمبر ٢٠٢٦: العميل كان بيقول «عرض من سحابة» للخصم الممول من المنصة وبس، والخصم الممول من
// المتجر كان بيعتمد على الشعار من غير كلام — والتاجر في لوحته بيشوف «ممول من المطعم/سحابة».
// القاعدة: العميل يقول «ممول من المتجر» / «ممول من سحابة» بنفس مفردات اللوحة (التمويل مش الإنشاء).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AR as ar } from "../core/i18n/ar.js";
import { EN as en } from "../core/i18n/en.js";

const strip = readFileSync(new URL("../features/store/CouponStrip.jsx", import.meta.url), "utf8");

test("كل كارت خصم بيقول مين مموله", () => {
  assert.match(strip, /c\.source === "platform" \? t\("coupon_by_platform"\) : t\("coupon_by_store"\)/);
});

test("نصوص التمويل في العربي بنفس مفردات لوحة التاجر", () => {
  assert.equal(ar.coupon_by_platform, "ممول من سحابة");
  assert.equal(ar.coupon_by_store, "ممول من المتجر");
});

test("الإنجليزي كمان", () => {
  assert.equal(en.coupon_by_platform, "Funded by Sahaba");
  assert.equal(en.coupon_by_store, "Funded by the store");
});
