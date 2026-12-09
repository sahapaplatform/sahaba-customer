import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// هيدر صفحة الطلب: لوجو المطعم أولًا، ولو مفيش أو وقع تحميله يحط شعار سحابة،
// والحرف «س» آخر حل لو حتى شعار سحابة ما اتحملش
test("صفحة الطلب بتجيب لوجو المطعم من المنيو لو له لوجو", () => {
  const src = readFileSync(new URL("../app/order/page.jsx", import.meta.url), "utf8");
  assert.match(src, /getMenu\(ownSlug\)/, "بيجيب منيو المطعم المؤكد بس");
  assert.match(src, /restaurant\.logo_url/, "بيقرا logo_url");
  assert.match(src, /setAvaSrc\(img\(u, 128\)\)/, "بيحط لوجو المطعم في الهيدر");
});

test("سلسلة الاحتياطي: لوجو المطعم ثم شعار سحابة ثم الحرف", () => {
  const src = readFileSync(new URL("../app/order/page.jsx", import.meta.url), "utf8");
  assert.match(src, /useState\("\/logo-tile\.png"\)/, "البداية شعار سحابة");
  assert.match(src, /cur === "\/logo-tile\.png" \? null : "\/logo-tile\.png"/, "لو اللوجو وقع يرجع لشعار سحابة ولو ده وقع يرجع للحرف");
  assert.match(src, /avaSrc \? <img/, "الحرف بيظهر بس بعد فشل الصورتين");
});

// ريجريشن: فتح طلب لمطعم له لوجو وبعده طلب لمطعم ملوش لوجو كان بيبقى لوجو الأولاني ظاهر
test("كل طلب بيبدأ بشعار سحابة ومفيش لوجو متسرّب من طلب قبله", () => {
  const src = readFileSync(new URL("../app/order/page.jsx", import.meta.url), "utf8");
  // اللوجو بيتصفر مع كل طلب/مطعم جديد
  assert.match(src, /\[id, ownSlug\]/, "تأثير اللوجو مربوط بالطلب والمطعم معًا");
  assert.match(src, /setAvaSrc\("\/logo-tile\.png"\);\s*\/\/ البداية دايمًا/, "التصفير قبل أي تحميل");
  assert.match(src, /setOwnSlug\(null\)/, "المطعم المؤكد بيتصفر مع كل طلب");
  // اللوجو بياخد المطعم من سجل الطلب نفسه بس، مش من تخمين «آخر طلب» (ده للزرار بس)
  assert.match(src, /setSlug\(row\.slug\); setOwnSlug\(row\.slug\)/, "ownSlug بييجي من سجل الطلب بس");
  const lastGuess = src.match(/sahaba:last[\s\S]{0,160}/);
  assert.ok(lastGuess && !/setOwnSlug/.test(lastGuess[0]), "تخمين آخر طلب مش بيأثر في اللوجو");
});
