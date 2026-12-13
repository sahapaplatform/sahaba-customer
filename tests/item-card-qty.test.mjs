import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// عيب ١٣ ديسمبر ٢٠٢٦: تحكم الكمية «− ١ +» على بطاقة الصنف كان بينهار لشارة «١» بعد ثانيتين
// من آخر لمسة (timer في المكوّن)، فالعميل يمد إيده للزرار يلاقي رقم من غير أي حاجة يتضغط،
// وما يقدرش يزوّد الكمية إلا من السلة. القاعدة دلوقتي: طالما الصنف في السلة، السالب/الموجب
// ظاهرين على البطاقة على طول، والـ"+" الدائري للحالة الوحيدة اللي مفيهاش صنف في السلة.
const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("مفيش مؤقّت بيقفل التحكم بعد الإضافة", () => {
  const src = code("features/store/MenuItemCard.jsx");
  assert.doesNotMatch(src, /setTimeout/, "مفيش مؤقّت بيقلب وضع التحكم");
  assert.doesNotMatch(src, /setOpen|"badge"|\.badge/, "وضع الشارة اللي بيبلع الأزرار اتشال");
});

test("الكمية في السلة = تحكم كامل ظاهر على طول", () => {
  const src = code("features/store/MenuItemCard.jsx");
  assert.match(src, /const mode = qty === 0 \? "plus" : "open";/, "الوضع بيتحدد بالكمية بس");
  assert.match(src, /className="qc-btn qc-minus"[^>]*onClick=\{dec\}/, "زرار الناقص موصول");
  assert.match(src, /className="qc-btn qc-plus"[^>]*onClick=\{inc\}/, "زرار الزيادة موصول");
  assert.doesNotMatch(src, /tabIndex/, "مفيش تعطيل للأزرار");
});

test("الستايل: التحكم المفتوح بيوري الأزرار، ومفيش قاعدة شارة", () => {
  const css = read("app/globals.css");
  assert.match(css, /\.qc\.open\{width:108px\}/, "التحكم المفتوح بعرضه");
  assert.match(css, /\.qc\.open \.qc-btn\{opacity:1;pointer-events:auto;width:34px\}/, "الأزرار ظاهرة وقابلة للضغط");
  assert.doesNotMatch(css, /\.qc\.badge/, "قاعدة الشارة القديمة لسه في الستايل");
});
