import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addState, groupMin, missingGroups } from "../core/lib/price.js";

// عيب ١٣ ديسمبر ٢٠٢٦: مجموعة إضافات إجبارية (min_select = 1) ما كانتش بتُلزم العميل —
// الصنف بيتضاف للسلة من غير اختيار، والطلب يوصل المتجر ناقص. الشيت كان بيكتب «اختياري»
// على كل مجموعة ومابيتحققش غير من الحجم. القاعدة دلوقتي في core/lib/price.js
// (groupMin / missingGroups / addState) وبيستعملها الشيت والسلة.
const item = {
  id: "i1", pricing_mode: "simple",
  modifier_groups: [
    { id: "g-sauce", name: "الصوص", min_select: 1, options: [{ id: "o1", name: "حار", price: 0 }, { id: "o2", name: "عادي", price: 0 }] },
    { id: "g-extra", name: "إضافات", options: [{ id: "o3", name: "جبنة", price: 10 }] },
  ],
};
const sized = {
  id: "i2", pricing_mode: "variants", base_price: 50,
  variants: [{ id: "v1", name: "وسط", price: 50 }, { id: "v2", name: "كبير", price: 70 }],
  modifier_groups: [{ id: "g2", name: "صوص", min_select: 1, options: [{ id: "o9", name: "حار", price: 0 }] }],
};

test("الحقل الغايب = مجموعة اختيارية", () => {
  assert.equal(groupMin({ id: "g" }), 0);
  assert.equal(groupMin({ id: "g", min_select: 0 }), 0);
  assert.equal(groupMin({ id: "g", min_select: 1 }), 1);
  assert.equal(groupMin(null), 0);
});

test("مجموعة إجبارية من غير اختيار = مش جاهز للإضافة", () => {
  const st = addState(item, null, []);
  assert.equal(st.ready, false);
  assert.equal(st.missing.length, 1);
  assert.equal(st.missing[0].group.name, "الصوص");
});

test("اختيار واحد من المجموعة الإجبارية بيكفّي، والمجموعة الاختيارية مش شرط", () => {
  assert.deepEqual(missingGroups(item, ["o1"]), []);
  assert.equal(addState(item, null, ["o1"]).ready, true);
  // اختيار من المجموعة الاختيارية بس مش بيكفّي
  assert.equal(addState(item, null, ["o3"]).ready, false);
});

test("صنف بالحجم + مجموعة إجبارية: الاتنين مطلوبين", () => {
  assert.equal(addState(sized, null, []).ready, false, "مفيش حجم");
  assert.equal(addState(sized, "v1", []).ready, false, "فيه حجم بس مفيش صوص");
  assert.equal(addState(sized, "v1", ["o9"]).ready, true, "الحجم والصوص");
});

test("min_select أكبر من ١ لازم ياخد العدد", () => {
  const two = { id: "i3", modifier_groups: [{ id: "g", name: "اختار اتنين", min_select: 2, options: [{ id: "a" }, { id: "b" }, { id: "c" }] }] };
  assert.equal(addState(two, null, ["a"]).ready, false);
  assert.equal(addState(two, null, ["a", "b"]).ready, true);
});

test("الشيت بيحجب الإضافة وبيكتب رسالة عربية باسم المجموعة", () => {
  const src = readFileSync(new URL("../features/store/ItemSheet.jsx", import.meta.url), "utf8");
  assert.match(src, /addState\(item, vid, mods\)/, "الشيت بيحسب بالاختيارات الحالية");
  assert.match(src, /data-testid="required-hint"/, "فيه سطر بيوضّح المطلوب");
  assert.match(src, /t\("required_group"\)/, "الرسالة من الترجمة");
  assert.match(src, /disabled=\{!ready\}/, "زرار الإضافة بيتقفل");
});

test("السلة بترفض الإضافة لو مجموعة إجبارية ناقصة (مسار بطاقة المنيو)", () => {
  const src = readFileSync(new URL("../features/cart/useCart.js", import.meta.url), "utf8");
  assert.match(src, /missingGroups\(menuItem\(line\.item_id\), line\.mods\)/, "addLine بيتحقق");
  assert.match(src, /onSoldOut\(t\("required_group"\)/, "وبيقول السبب بالعربي");
});
