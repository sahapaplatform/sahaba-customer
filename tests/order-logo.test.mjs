import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// هيدر صفحة الطلب: لوجو المطعم أولًا، ولو مفيش أو وقع تحميله يحط شعار سحابة،
// والحرف «س» آخر حل لو حتى شعار سحابة ما اتحملش
test("صفحة الطلب بتجيب لوجو المطعم من المنيو لو له لوجو", () => {
  const src = readFileSync(new URL("../app/order/page.jsx", import.meta.url), "utf8");
  assert.match(src, /getMenu\(slug\)/, "بيجيب المنيو عشان اللوجو");
  assert.match(src, /d\.restaurant\.logo_url|restaurant && d\.restaurant\.logo_url|restaurant\.logo_url/, "بيقرا logo_url");
  assert.match(src, /setAvaSrc\(img\(u, 128\)\)/, "بيحط لوجو المطعم في الهيدر");
});

test("سلسلة الاحتياطي: لوجو المطعم ثم شعار سحابة ثم الحرف", () => {
  const src = readFileSync(new URL("../app/order/page.jsx", import.meta.url), "utf8");
  assert.match(src, /useState\("\/logo-tile\.png"\)/, "البداية شعار سحابة");
  assert.match(src, /cur === "\/logo-tile\.png" \? null : "\/logo-tile\.png"/, "لو اللوجو وقع يرجع لشعار سحابة ولو ده وقع يرجع للحرف");
  assert.match(src, /avaSrc \? <img/, "الحرف بيظهر بس بعد فشل الصورتين");
});
