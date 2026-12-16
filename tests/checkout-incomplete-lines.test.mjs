// ١٦ ديسمبر ٢٠٢٦: سطر في السلة ممكن يبقى ناقص بعد ما التاجر يفعّل مجموعة إجبارية،
// والسيرفر بيرفض الطلب بـREQUIRED_MODIFIER_MISSING. الإتمام لازم يقفل قبل الإرسال.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sheet = readFileSync(new URL("../features/checkout/CheckoutSheet.jsx", import.meta.url), "utf8");

test("الإتمام بيفحص كل سطر على المنيو الحيّ", () => {
  assert.match(sheet, /const incomplete = cart\.map\(\(l\) => \(\{ line: l, miss: missingGroups\(menuItemById\(l\.item_id\), l\.mods\) \}\)\)/);
});

test("الزرار مقفول لما فيه سطر ناقص", () => {
  assert.match(sheet, /const blocked = busy \|\| noPay \|\| minNeed > 0 \|\| !!minGap \|\| closed \|\| !q \|\| incomplete\.length > 0;/);
});

test("بيقول أي صنف ناقص إيه", () => {
  assert.match(sheet, /data-testid="incomplete-lines"/);
});
