// عيب ٢٩ ديسمبر ٢٠٢٦ (جولة المراجعة ٦:٥٦ ص): ترويسة متجر [TEST] #11 عرضت «٥٨ ج.م» والسلة/الإتمام
// عرضوا «٤٠ ج.م» لنفس الطلب. السبب إن الترويسة بتاخد `delivery.fee` من رد /menu، والرد ده محسوب
// لنقطة معيّنة — وكاش المنيو كان مفتاحه الslug بس، فممكن يعرض رقم نقطة تانية.
// القاعدة الجديدة: الترويسة تعرض الرقم بس لما المنيو يكون محسوب لنفس نقطة العميل الحالية،
// ومفيش نقطة = «يُحسب عند تحديد موقعك»، ومفيش سطر مختفي.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("كاش المنيو مربوط بالنقطة — رد المنيو فيه رسم توصيل لنقطة واحدة", () => {
  const src = read("core/api/endpoints.js");
  assert.match(src, /export const menuKey = \(slug, point\) => "menu:" \+ slug \+ \(point \? ":" \+ point\.lat \+ "," \+ point\.lng : ""\)/);
  assert.match(src, /keep\(menuKey\(slug, point\), v\)/, "الحفظ بمفتاح فيه النقطة");
});

test("useMenu بيرجّع النقطة اللي المنيو الحالي اتحسب عليها", () => {
  const src = read("features/store/useMenu.js");
  assert.match(src, /const \[menuPoint, setMenuPoint\] = useState\(null\)/);
  assert.match(src, /peek\(menuKey\(slug, point\), 5000\)/);
  assert.match(src, /setMenuPoint\(point \|\| null\)/);
  assert.match(src, /return \{ menu, point, menuPoint,/, "menuPoint لازم يوصل للصفحة");
});

test("الترويسة بتقارن نقطة المنيو بنقطة العميل قبل ما تعرض رقم", () => {
  const src = read("features/store/RestaurantHeader.jsx");
  assert.match(src, /import \{ samePoint \} from "\.\.\/\.\.\/core\/lib\/point"/);
  assert.match(src, /const feeKnown = hasPoint && delivery != null && samePoint\(menuPoint, point\)/);
  assert.match(src, /feeValue == null \? null|feeValue = feeKnown && delivery\.fee != null/);
  assert.doesNotMatch(src, /ds\.enabled && delivery\?\.fee != null/, "ممنوع رقم من غير مطابقة النقطة");
});

test("مفيش نقطة: سطر التوصيل يفضل ظاهر بنص «يُحسب عند تحديد موقعك»", () => {
  const src = read("features/store/RestaurantHeader.jsx");
  assert.match(src, /!hasPoint[\s\S]{0,80}t\("fee_at_location"\)/);
  assert.match(src, /feeText \? <span className="rh-fact rh-feep">/, "السطر نفسه مايتشالش");
  for (const f of ["core/i18n/ar.js", "core/i18n/en.js"]) {
    assert.match(read(f), /fee_at_location:/, "مفتاح النص في " + f);
  }
  assert.match(read("core/i18n/ar.js"), /fee_at_location: "يُحسب عند تحديد موقعك"/);
});

test("الصفحة بتمرّر نقطة العميل ونقطة المنيو للترويسة", () => {
  const src = read("app/[slug]/page.jsx");
  assert.match(src, /const \{ menu, point, menuPoint, error, setPoint, reload \} = useMenu/);
  assert.match(src, /<RestaurantHeader r=\{r\} delivery=\{menu\.delivery\} point=\{point\} menuPoint=\{menuPoint\}/);
});
