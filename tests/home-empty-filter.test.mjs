// عيب ٢٩ ديسمبر ٢٠٢٦: تبويبات أنواع المتاجر (صيدليات · سوبر ماركت · إلكترونيات · ملابس) كانت
// بتفتح فاضية تمامًا من غير رسالة، لأن رسالة الحالة الفارغة كانت معلّقة على طول القايمة الكاملة
// (list.length === 0) بينما اختيار نوع بيفلتر قايمة تانية (shown). القاعدة: القايمة الكاملة
// فاضية = رسالة المنطقة زي ما هي؛ فيها متاجر بس الفلتر فاضي = رسالة نوع/تصنيف واضحة.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const page = () => read("app/page.jsx");

test("رسالة المنطقة لسه على القايمة الكاملة", () => {
  assert.match(page(), /list && list\.length === 0 && !listErr && <div className="note">\{zoneOk === false \? t\("out_of_zone"\) : t\("no_restaurants"\)\}<\/div>/);
});

test("الفلتر الفاضي (نوع أو تصنيف) ليه رسالته", () => {
  const src = page();
  assert.match(src, /list && list\.length > 0 && shown\.length === 0 && !listErr/);
  assert.match(src, /data-testid="empty-filter"/);
  assert.match(src, /activeCat \? t\("no_stores_cat"\) : t\("no_stores_type"\)/);
});

test("الصفحة بتاخد shown من useRestaurants (نفس القايمة المفلترة اللي بتترسم)", () => {
  assert.match(page(), /visibleCats, activeCat, shown,/);
});

test("نصوص الرسالتين موجودة بالعربي والإنجليزي", () => {
  assert.match(read("core/i18n/ar.js"), /no_stores_type: "مفيش متاجر من النوع ده في منطقتك"/);
  assert.match(read("core/i18n/ar.js"), /no_stores_cat: "مفيش متاجر في التصنيف ده في منطقتك"/);
  assert.match(read("core/i18n/en.js"), /no_stores_type: "No stores of this type in your area"/);
  assert.match(read("core/i18n/en.js"), /no_stores_cat: "No stores in this category in your area"/);
});

test("الفلتر بيستخدم matchesType على النوع المختار (مصدر shown)", () => {
  const src = read("features/home/useRestaurants.js");
  assert.match(src, /const shown = useMemo\(/);
  assert.match(src, /matchesType\(r, typeId, typeDefault\)/);
});
