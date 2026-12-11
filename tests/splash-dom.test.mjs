import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// عيب ١١ ديسمبر ٢٠٢٦: الضغط على «طلباتي» من صفحة المتجر كان بيوقع /orders بـ
// «Application error: a client-side exception»، والدخول المباشر لـ/orders شغال.
// الكونسول وقت التنقّل: NotFoundError: Failed to execute 'insertBefore'/'removeChild' on 'Node'.
// السبب: components/SplashOut.jsx كان بيعمل `el.remove()` على `#splash` — عنصر React مالكه
// (متولّد في app/layout.jsx) — فأول تنقّل داخلي بعد كده React مالقاش العقدة اللي يعلّق عليها
// الشجرة الجديدة. الإخفاء بيتعمل بالـCSS، وممنوع أي كود برّه React يشيل عقدة React.
const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
// الكود من غير التعليقات: التعليقات بتحكي العيب وبتذكر الدالة القديمة، ومش كود بيتنفّذ
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("SplashOut مابيشيلش شاشة الافتتاح من الـDOM", () => {
  const src = code("components/SplashOut.jsx");
  assert.doesNotMatch(src, /\.remove\(\)/, "ممنوع el.remove() على عنصر React");
  assert.doesNotMatch(src, /removeChild|removeNode|parentNode/, "ممنوع تفكيك شجرة React من برّه");
  assert.match(src, /classList\.add\("out"\)/, "الإخفاء بالكلاس");
});

test("شاشة الافتتاح من شجرة React، والـCSS هو اللي بيخفيها", () => {
  const layout = read("app/layout.jsx");
  assert.match(layout, /className="splash" id="splash"/, "العنصر متولّد في layout (ملك React)");
  const css = read("app/globals.css");
  const rule = css.match(/\.splash\.out\{[^}]*\}/);
  assert.ok(rule, "مفيش قاعدة .splash.out");
  for (const prop of ["opacity:0", "visibility:hidden", "pointer-events:none"]) {
    assert.ok(rule[0].includes(prop), "قاعدة الإخفاء ناقصة " + prop);
  }
});

test("مفيش كود تاني بيشيل عناصر من الـDOM بالـid بتاع عناصر React", () => {
  const files = ["components/SplashOut.jsx", "components/NavMemory.jsx", "features/pwa/PwaProvider.jsx"];
  for (const f of files) {
    const src = code(f);
    assert.doesNotMatch(src, /getElementById\([^)]*\)[^\n]*\.remove\(\)/, `${f}: بيشيل عنصر React`);
  }
});
