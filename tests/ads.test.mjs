import test from "node:test";
import assert from "node:assert/strict";
import { adBlockItems } from "../core/lib/ads.js";

const ad = (id, campaign = "c-" + id) => ({ campaign_id: campaign, restaurant: { id } });

test("adBlockItems: المتجر الفاتح اللى فى القايمة بيظهر فى البلوك بصفه الكامل", () => {
  const row = { id: "r1", name: "متجر", is_open_for_orders: true, delivery_fee: 10 };
  const out = adBlockItems([ad("r1")], new Map([["r1", row]]));
  assert.equal(out.length, 1);
  assert.equal(out[0].campaign_id, "c-r1");
  assert.equal(out[0].r, row);
});

test("adBlockItems: المتجر المقفول مبيظهرش فى البلوك خالص", () => {
  const closed = { id: "r2", is_open_for_orders: false };
  assert.deepEqual(adBlockItems([ad("r2")], new Map([["r2", closed]])), []);
});

test("adBlockItems: متجر مش فى قايمة العميل (بره النطاق/مخفي) مبيظهرش", () => {
  assert.deepEqual(adBlockItems([ad("r3")], new Map()), []);
});

test("adBlockItems: مفيش رجوع للكائن المختصر من ads/pick لو المتجر مش فى القايمة", () => {
  // الكائن المختصر مفيهوش is_open_for_orders، فكان بيطلع كارت «مغلق» جوه البلوك
  const out = adBlockItems([{ campaign_id: "c4", restaurant: { id: "r4", name: "مختصر" } }], new Map());
  assert.deepEqual(out, []);
});

test("adBlockItems: بترتيب السيرفر، والحملة المكررة لنفس المتجر مرة واحدة", () => {
  const m = new Map([
    ["a", { id: "a", is_open_for_orders: true }],
    ["b", { id: "b", is_open_for_orders: true }],
  ]);
  const out = adBlockItems([ad("a"), ad("b"), ad("a")], m);
  assert.deepEqual(out.map((x) => x.r.id), ["a", "b"]);
});

test("adBlockItems: مدخلات فاضية أو غلط مبتكسرش", () => {
  assert.deepEqual(adBlockItems(null, new Map()), []);
  assert.deepEqual(adBlockItems([], new Map()), []);
  assert.deepEqual(adBlockItems([null, {}], new Map([["x", { id: "x", is_open_for_orders: true }]])), []);
});
