import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// صورة الصنف الافتراضية: أيقونة محايدة واحدة في المنيو والشيت والسلة.
// قبل كده المنيو كان بياخد إيموجي بحسب ترتيب الصنف (🍗 لمتجر و🍟 لمتجر تاني)،
// والسلة كانت بتحط أول حرف من اسم الصنف — اللي بيبان زيه زي حرف لوجو المتجر.
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("فيه ثابت واحد للأيقونة المحايدة", () => {
  const src = read("core/lib/placeholder.js");
  assert.match(src, /export const ITEM_PH = "🍽️"/, "الثابت ITEM_PH موجود");
});

test("كارت الصنف في المنيو بيستخدم الأيقونة المحايدة مش إيموجي بحسب الترتيب", () => {
  const card = read("features/store/MenuItemCard.jsx");
  assert.match(card, /import \{ ITEM_PH \}/, "بيستورد ITEM_PH");
  assert.match(card, /className="thumb ph"[^>]*>\{ITEM_PH\}/, "البديل في الكارت هو ITEM_PH");
  assert.doesNotMatch(card, /emoji/, "مفيش prop اسمه emoji");
  const page = read("app/[slug]/page.jsx");
  assert.doesNotMatch(page, /EMOJI\s*=\s*\[/, "قايمة الإيموجي بحسب الترتيب اتشالت");
  assert.doesNotMatch(page, /emoji=/, "الصفحة مش بتبعت emoji");
});

test("السلة بتحط الأيقونة المحايدة مش أول حرف من الاسم", () => {
  const cart = read("features/cart/CartSheet.jsx");
  assert.match(cart, /import \{ ITEM_PH \}/, "بيستورد ITEM_PH");
  assert.match(cart, /: <span aria-hidden="true">\{ITEM_PH\}<\/span>/, "البديل في السلة هو ITEM_PH");
  assert.doesNotMatch(cart, /\(l\.name \|\| "؟"\)\.trim\(\)\.slice\(0, 1\)/, "مفيش حرف من الاسم");
});

test("شيت الصنف بيستخدم نفس الأيقونة", () => {
  const sheet = read("features/store/ItemSheet.jsx");
  assert.match(sheet, /import \{ ITEM_PH \}/, "بيستورد ITEM_PH");
  assert.match(sheet, /className="pph"[^>]*>\{ITEM_PH\}/, "البديل في الشيت هو ITEM_PH");
});
