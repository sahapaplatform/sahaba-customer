// عيب ١٣ ديسمبر ٢٠٢٦: رقم السلة كان بيتحسب محليًا ورقم الإتمام من اقتباس السيرفر،
// فعميل شاف ١٩٠ في الدرج و١٦٠ في الإتمام من غير سطر خصم (عرض المتجر ٢٠٪ بحد أدنى ١٥٠).
// القاعدة الجديدة: الرقم اللي بيتعرض هو رقم السيرفر بس، والخصم بيتعرض كسطر صريح.
import test from "node:test";
import assert from "node:assert/strict";
import { cartMoney, localSum, offerAmount } from "../core/lib/cartTotals.js";
import { lineUnit } from "../core/lib/price.js";

const menu = {
  categories: [{
    items: [{
      id: "i1", name: "برجر كلاسيك", base_price: 100, sale_price: 95, modifier_groups: [
        { id: "g1", name: "صوص", options: [{ id: "o1", name: "حار", price: 10 }] },
      ],
    }],
  }],
};

test("عرض المتجر: الدرج والإتمام نفس الرقم + الخصم ظاهر كسطر", () => {
  const cart = [{ key: "a", item_id: "i1", unit: 95, qty: 2, mods: [] }];
  assert.equal(localSum(cart), 190);
  const q = { subtotal: 160, by_funding: { restaurant: 40, platform: 0 } };
  const m = cartMoney(q, cart);
  assert.equal(m.ready, true);
  assert.equal(m.value, 160, "الرقم المعروض هو رقم السيرفر");
  assert.equal(m.changed, true, "السلة المحلية كانت مختلفة فلازم تنبيه تحديث الأسعار");
  assert.equal(offerAmount(q), 40, "قيمة الخصم بتتعرض كسطر");
});

test("سعر الصنف اتغيّر بعد ما اتضاف للسلة: الرقم اللي بيظهر هو اقتباس السيرفر", () => {
  const cart = [{ key: "a", item_id: "i1", unit: 100, qty: 2, mods: [] }]; // السعر القديم
  const m = cartMoney({ subtotal: 190, by_funding: {} }, cart);
  assert.equal(m.value, 190);
  assert.equal(m.changed, true);
});

test("اختيار مش موجود في المنيو الحالي: lineUnit بترجّع null فالسطر ميتسعّرش محليًا", () => {
  assert.equal(lineUnit(menu, { item_id: "i1", mods: ["gone"] }), null);
  const cart = [{ key: "a", item_id: "i1", unit: 105, qty: 1, mods: ["gone"] }];
  const m = cartMoney({ subtotal: 95, by_funding: {} }, cart);
  assert.equal(m.value, 95, "الاقتباس هو المرجع");
  assert.equal(m.changed, true);
});

test("مفيش اقتباس لسه = «جاري الحساب»، ممنوع رقم محلي يظهر كإجمالي", () => {
  const cart = [{ key: "a", item_id: "i1", unit: 95, qty: 2, mods: [] }];
  const m = cartMoney(null, cart);
  assert.equal(m.ready, false);
  assert.equal(m.value, null);
});
