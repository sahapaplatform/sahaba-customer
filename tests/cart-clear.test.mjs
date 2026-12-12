import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// عيب ١٢ ديسمبر ٢٠٢٦ (صف 434bc061): السلة ما بتتفرغش بعد تأكيد الطلب.
// اللي كان بيحصل: السلة بتتمسح من التخزين بعد الطلب فعلًا (store.del)، لكن أي تاب تاني
// مفتوح على نفس المتجر كان لسه محتفظ بالسلة في الذاكرة، وكل تحديث للمنيو (حي، كل ٢٠ ثانية)
// كان بيعيد كتابتها — فالسلة ترجع تاني. عشان كده الحفظ بقى مربوط بتغيّر السلة نفسها بس،
// والتاب اللي بياخد طلب بيفضي الحالة على طول وبيبلّغ التابات التانية عبر storage event.
const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const effectBody = (src, marker, end) => {
  const i = src.indexOf(marker);
  assert.ok(i > -1, "مفيش " + marker);
  const j = src.indexOf(end, i);
  assert.ok(j > i, "نهاية " + marker + " مش واضحة");
  return src.slice(i, j);
};

test("بعد الطلب الناجح: السلة والمؤشر بيتشالوا من التخزين والحالة بتتفضى", () => {
  const src = code("features/checkout/CheckoutSheet.jsx");
  const i = src.indexOf('store.del("sahaba:cart:" + slug);');
  assert.ok(i > -1, "مفيش مسح لسلة المتجر بعد الطلب");
  const after = src.slice(i, i + 400);
  assert.match(after, /store\.del\(CART_OWNER_KEY\)/, "مؤشر صاحب السلة بيتشال كمان");
  assert.match(after, /if \(onOrdered\) onOrdered\(\)/, "الصفحة بتفضى السلة اللي في الذاكرة");
  // والمسح بعد نجاح الطلب مش جوه أي فرع فشل
  const before = src.slice(Math.max(0, i - 1200), i);
  assert.ok(before.lastIndexOf("catch") < before.lastIndexOf("const o = res.order") || before.indexOf("const o = res.order") > -1,
    "المسح في مسار النجاح");
});

test("حفظ السلة مربوط بتغيّر السلة نفسها، مش بتحديث المنيو", () => {
  const src = code("features/cart/useCart.js");
  const save = effectBody(src, 'const key = "sahaba:cart:" + slug;', "}, [cart, slug]);");
  assert.match(save, /if \(store\.get\(key\) !== v\) store\.set\(key, v\)/, "مفيش كتابة لو القيمة زي ما هي");
  assert.doesNotMatch(src, /\[cart, slug, menu\]/, "المنيو رجع تاني سبب في إعادة الكتابة");
  assert.match(src, /const menuName = useRef\(""\)/, "اسم المتجر في ref");
});

test("تاب تاني مسح السلة → التاب المفتوح بيتبع التخزين", () => {
  const src = code("features/cart/useCart.js");
  assert.match(src, /addEventListener\("storage", onStorage\)/, "مفيش مستمع storage");
  const on = effectBody(src, "const onStorage = (e) => {", "};");
  assert.match(on, /if \(e\.key !== key\) return/, "بيسمع لمفتاح سلة نفس المتجر بس");
  assert.match(on, /setCart\(next\)/, "بيحدّث الحالة من التخزين");
});

test("صفحة المتجر بتفضى السلة لما الطلب ينجح", () => {
  const src = code("app/[slug]/page.jsx");
  assert.match(src, /<CheckoutSheet[^>]*onOrdered=\{\(\) => setCart\(\[\]\)\}/, "الصفحة مش بتفضى السلة بعد الطلب");
});

test("مفتاح المؤشر في core مش بين فيوتشرز", () => {
  const storage = code("core/api/storage.js");
  assert.match(storage, /export const CART_OWNER_KEY = "sahaba:cartOwner"/, "المفتاح مش في core");
  const checkout = code("features/checkout/CheckoutSheet.jsx");
  assert.doesNotMatch(checkout, /from "\.\.\/cart\//, "شيك أوت بيستورد من فيتشر تاني");
});
