// عيب ٢٣ ديسمبر ٢٠٢٦ (جولة المراجعة ٦:٢٦ م): سطور السلة كانت بتجمع ١٧١ و«المجموع» بيقول ١٨٠.
// السبب: «المجموع» كان بيتعرض قبل الخصم (subtotal + by_funding) والسطور بعد الخصم، لأن عرض
// المتجر مطبوخ في سعر الوحدة على السيرفر. القاعدة الجديدة: «المجموع» = مجموع السيرفر زي ما هو،
// عرض المتجر سطر «وفّرت» للعرض بس، والكوبون وحده هو اللي بيتطرح — والإجمالي يفضل رقم السيرفر.
import test from "node:test";
import assert from "node:assert/strict";
import { cartMoney, couponDiscount, localSum, netSubtotal, savedAmount } from "../core/lib/cartTotals.js";

const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;

// اقتباس حقيقي من الموقع الحي: SheepBurger «تشيكن» ١٠٠ بخصم ٢٠٪ (توصيل ٥٨)
const offerQuote = {
  subtotal: 80, service_fee: 4.6, delivery_fee: 58, tax: 0, discount: 0,
  total: 142.6, by_funding: { restaurant: 20, platform: 0 },
};
// اقتباس حقيقي من الستيدج بكوبون FEEBASE20 (٢٠٪ ممول من المتجر)
const couponQuote = {
  subtotal: 100, service_fee: 4.6, delivery_fee: 0, tax: 0, discount: 20,
  total: 84.6, by_funding: { restaurant: 0, platform: 0 },
};

test("عرض المتجر: «المجموع» = مجموع السطور بالظبط (مش قبل الخصم)", () => {
  const cart = [{ key: "k", item_id: "i", unit: 80, qty: 1, mods: [] }];
  const m = cartMoney(offerQuote, cart);
  assert.equal(netSubtotal(offerQuote), 80, "المجموع اللي بيتعرض هو رقم السيرفر");
  assert.equal(m.value, 80);
  assert.equal(localSum(cart), 80, "السطور بتجمع نفس الرقم — مفيش فرق يخض العميل");
  assert.equal(m.changed, false, "مفيش تنبيه تغيّر أسعار لما الرقمين متساويين");
  assert.equal(savedAmount(offerQuote), 20, "قيمة العرض بتتعرض كسطر «وفّرت»");
});

test("عرض المتجر: «وفّرت» مش بيتطرح من الإجمالي (السيرفر خصمه جوّه السعر)", () => {
  const q = offerQuote;
  const rows = netSubtotal(q) + Number(q.service_fee) + Number(q.delivery_fee) + Number(q.tax) - couponDiscount(q);
  assert.equal(round2(rows), Number(q.total), "سطور الإتمام بتجمع على رقم السيرفر بالحرف");
});

test("الكوبون: subtotal بيفضل زي ما هو والخصم منفصل وبيتطرح", () => {
  const q = couponQuote;
  assert.equal(netSubtotal(q), 100, "الكوبون مش مطبوخ في subtotal");
  assert.equal(couponDiscount(q), 20, "خصم الكوبون منفصل في discount");
  assert.equal(savedAmount(q), 0, "الكوبون مش عرض متجر");
  const rows = netSubtotal(q) + Number(q.service_fee) + Number(q.delivery_fee) + Number(q.tax) - couponDiscount(q);
  assert.equal(round2(rows), Number(q.total), "سطور الإتمام بتجمع على رقم السيرفر بالحرف");
});

test("مفيش خصم ولا عرض: المجموع = السطور = subtotal", () => {
  const q = { subtotal: 105, service_fee: 5, delivery_fee: 0, tax: 0, discount: 0, total: 110, by_funding: {} };
  const cart = [{ key: "k", item_id: "i", unit: 105, qty: 1, mods: [] }];
  assert.equal(cartMoney(q, cart).value, 105);
  assert.equal(savedAmount(q), 0);
  assert.equal(round2(netSubtotal(q) + q.service_fee - couponDiscount(q)), Number(q.total));
});
