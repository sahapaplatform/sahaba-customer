// عيب ٢٩ ديسمبر ٢٠٢٦: على 390px اسم متجر بيبدأ بـ«[TEST]» كان بيتقص ويبان «مطعم تجريبي كامل - للمراجعة]»
// والقوس القافل لوحده في أول السطر، والأفاتار كان بيعرض «[». القاعدة: بادئة بين قوسين مربعين
// وأي رموز قبل أول حرف بتتشال من العرض بس (الداتابيز ما تتغيّرش)، والحرف الأول للأفاتار من الاسم النضيف.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { displayName, nameInitial, nameParts } from "../core/lib/nameparts.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("displayName بيشيل بادئة [..] والرموز اللي قبل أول حرف", () => {
  assert.equal(displayName("[TEST] مطعم تجريبي كامل - للمراجعة"), "مطعم تجريبي كامل - للمراجعة");
  assert.equal(displayName("  [TEST] 11 "), "11");
  assert.equal(displayName("[ ] x"), "x");
});

test("الاسم العادي مايتغيّرش", () => {
  assert.equal(displayName("محلي"), "محلي");
  assert.equal(displayName("SheepBurger&مشاوي"), "SheepBurger&مشاوي");
  assert.equal(displayName(""), "");
});

test("الأفاتار بياخد أول حرف من الاسم النضيف مش قوس", () => {
  assert.equal(nameInitial("[TEST] مطعم تجريبي كامل - للمراجعة"), "م");
  assert.equal(nameInitial("SheepBurger&مشاوي"), "S");
  assert.equal(nameInitial("محلي"), "م");
  assert.equal(nameInitial(""), "?");
});

test("العرض في الترويسة والكارت والصفحة بيستخدم displayName", () => {
  assert.match(read("features/store/RestaurantHeader.jsx"), /nameParts\(displayName\(r\.name\)\)/);
  assert.match(read("features/home/RestaurantCard.jsx"), /const parts = nameParts\(displayName\(r\.name\)\)/);
  assert.match(read("app/[slug]/page.jsx"), /nameParts\(displayName\(r\.name\)\)/);
});

test("كل الأفاتار بيستخدم nameInitial (مفيش slice(0, 1) على الاسم)", () => {
  for (const f of ["features/store/RestaurantHeader.jsx", "features/home/RestaurantCard.jsx", "features/store/CouponStrip.jsx", "app/[slug]/page.jsx"]) {
    const src = read(f);
    assert.match(src, /nameInitial\(r\.name\)/, f + " لازم يستخدم nameInitial");
    assert.doesNotMatch(src, /r\.name\.slice\(0, 1\)/, f + " ممنوع slice على الاسم");
  }
});

test("nameParts لسه شغالة زي ما هي على الاسم بعد التنضيف", () => {
  assert.deepEqual(nameParts(displayName("[TEST] مطعم تجريبي")), ["مطعم تجريبي"]);
});
