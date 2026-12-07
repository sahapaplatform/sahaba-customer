import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// محل مقفول: عرض السعر بيرجع RESTAURANT_CLOSED زي الطلب بالظبط، والكاشير مايفتحش ولا يبعت طلب،
// ولو المحل قفل والكاشير مفتوح البانر بيظهر وزر الطلب بيتقفل.
const sheet = readFileSync(new URL("../features/checkout/CheckoutSheet.jsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/[slug]/page.jsx", import.meta.url), "utf8");

test("الكاشير بيقرا حالة المحل من المنيو الحية", () => {
  assert.match(sheet, /const closed = !!\(menu\.restaurant && menu\.restaurant\.is_open_for_orders === false\)/);
});

test("زر الطلب مقفول والمحل مقفول، والبعت نفسه بيرفض", () => {
  assert.match(sheet, /disabled=\{busy \|\| noPay \|\| minNeed > 0 \|\| !!minGap \|\| closed\}/);
  assert.match(sheet, /if \(closed\) return setErr\(t\("closed"\)\)/);
});

test("بانر المقفول بيظهر جوه الكاشير", () => {
  assert.match(sheet, /\{closed && <div className="note" role="status"/);
});

test("زر السلة مايفتحش الكاشير والمحل مقفول", () => {
  assert.match(page, /checkoutDisabled=\{!r\.is_open_for_orders\}/);
});
