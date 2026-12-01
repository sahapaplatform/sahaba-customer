import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// هيدر صفحة الطلب لازم يظهر شعار سحابة (صورة حقيقية) بدل حرف «س»، والحرف يفضل آخر حل لو الصورة ما اتحملتش
test("صفحة الطلب بتعرض شعار سحابة في الهيدر والحرف احتياطي بس", () => {
  const src = readFileSync(new URL("../app/order/page.jsx", import.meta.url), "utf8");
  assert.match(src, /logo-tile\.png/, "الشعار موجود");
  assert.match(src, /onError=\{\(\) => setLogoOk\(false\)\}/, "فيه احتياطي لو الصورة وقعت");
  assert.match(src, /logoOk \? <img/, "الحرف بيظهر بس بعد فشل التحميل");
});
