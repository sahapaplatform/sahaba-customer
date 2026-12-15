// عيب ١٥ ديسمبر ٢٠٢٦: في الإتمام، أول ما العميل يبدّل لـ«توصيل» كان بيشوف «التوصيل ٠ ج.م»
// وإجمالي أقل بـ٥٨ ج.م (~٨٧٥ مللي) لحد ما اقتباس التوصيل يرجع — لأن اقتباس الاستلام القديم
// فضل معروض. القاعدة: مفيش رقم يظهر غير اللي راجع لنفس الطلب اللي على الشاشة.
import test from "node:test";
import assert from "node:assert/strict";
import { quoteSignature, currentQuote } from "../core/lib/quoteGate.js";

const items = [{ menu_item_id: "i1", quantity: 1, modifier_option_ids: [] }];
const point = { lat: 31.2, lng: 29.9 };

test("بصمة الاقتباس بتتغيّر لما نوع الاستلام يتغيّر", () => {
  const pickup = quoteSignature({ type: "pickup", point, applied: "", items });
  const delivery = quoteSignature({ type: "delivery", point, applied: "", items });
  assert.notEqual(pickup, delivery);
});

test("بصمة الاقتباس بتتغيّر مع النقطة أو الكوبون أو بنود السلة", () => {
  const base = quoteSignature({ type: "delivery", point, applied: "", items });
  assert.notEqual(base, quoteSignature({ type: "delivery", point: { lat: 31.3, lng: 29.9 }, applied: "", items }));
  assert.notEqual(base, quoteSignature({ type: "delivery", point, applied: "SAVE10", items }));
  assert.notEqual(base, quoteSignature({ type: "delivery", point, applied: "", items: [{ ...items[0], quantity: 2 }] }));
  assert.equal(base, quoteSignature({ type: "delivery", point: { lat: 31.2, lng: 29.9 }, applied: "", items: [{ menu_item_id: "i1", quantity: 1, modifier_option_ids: [] }] }));
});

test("الاقتباس القديم مابيتعرضش لما الطلب يتغيّر — مفيش رقم بدل رقم غلط", () => {
  const pickupSig = quoteSignature({ type: "pickup", point, applied: "", items });
  const deliverySig = quoteSignature({ type: "delivery", point, applied: "", items });
  const state = { sig: pickupSig, q: { total: 43.8, delivery_fee: 0 }, err: "", code: "" };
  // لسه بنفس طلب الاستلام: الاقتباس معروض زي ما هو
  assert.deepEqual(currentQuote(state, pickupSig), state);
  // بقى توصيل: مفيش اقتباس خالص لحد ما اقتباس التوصيل يرجع
  const gated = currentQuote(state, deliverySig);
  assert.equal(gated.q, null, "مفيش إجمالي من الاقتباس القديم");
  assert.equal(gated.err, "");
  // ولما اقتباس التوصيل يوصل، هو اللي بيتعرض
  const fresh = { sig: deliverySig, q: { total: 101.8, delivery_fee: 58 }, err: "", code: "" };
  assert.equal(currentQuote(fresh, deliverySig).q.total, 101.8);
});
