import test from "node:test";
import assert from "node:assert/strict";
import { addState, eff, hasSale, itemFrom, lineUnit, discStyle, discHighlight } from "../core/lib/price.js";

test("eff: sale price wins only when lower", () => {
  assert.equal(eff(90, 81), 81);
  assert.equal(eff(90, null), 90);
  assert.equal(eff(90, 95), 90);
  assert.equal(eff(0, null), 0);
  assert.equal(eff(null, null), 0);
  assert.equal(eff("90", "81"), 81);
});

test("hasSale mirrors the same rule", () => {
  assert.equal(hasSale(90, 81), true);
  assert.equal(hasSale(90, null), false);
  assert.equal(hasSale(90, 90), false);
  assert.equal(hasSale(90, 95), false);
});

test("itemFrom: cheapest variant is the shown price", () => {
  const it = {
    pricing_mode: "variants",
    variants: [
      { price: 130, sale_price: 117 },
      { price: 90, sale_price: 81 },
      { price: 170, sale_price: null },
    ],
  };
  assert.deepEqual(itemFrom(it), { now: 81, was: 90 });
});

test("itemFrom: no discount means was is null", () => {
  assert.deepEqual(itemFrom({ pricing_mode: "single", base_price: 50, sale_price: null }), { now: 50, was: null });
  const it = { pricing_mode: "variants", variants: [{ price: 100, sale_price: null }] };
  assert.deepEqual(itemFrom(it), { now: 100, was: null });
});

test("itemFrom: single price item with sale", () => {
  assert.deepEqual(itemFrom({ pricing_mode: "single", base_price: 35, sale_price: 30 }), { now: 30, was: 35 });
});

const menu = {
  categories: [
    {
      items: [
        {
          id: "i1",
          base_price: 33.33,
          sale_price: null,
          modifier_groups: [
            { options: [{ id: "m1", price: 0.1 }, { id: "m2", price: 5 }] },
          ],
        },
        {
          id: "i2",
          base_price: null,
          modifier_groups: [],
          variants: [
            { id: "v1", price: 90, sale_price: 81 },
            { id: "v2", price: 130, sale_price: null },
          ],
        },
      ],
    },
  ],
};

test("lineUnit: single price plus modifiers, rounded to piasters", () => {
  assert.equal(lineUnit(menu, { item_id: "i1", mods: ["m1"] }), 33.43);
  assert.equal(lineUnit(menu, { item_id: "i1", mods: ["m1", "m2"] }), 38.43);
  assert.equal(lineUnit(menu, { item_id: "i1", mods: [] }), 33.33);
});

test("lineUnit: variant price uses the sale when lower", () => {
  assert.equal(lineUnit(menu, { item_id: "i2", variant_id: "v1", mods: [] }), 81);
  assert.equal(lineUnit(menu, { item_id: "i2", variant_id: "v2", mods: [] }), 130);
});

test("lineUnit: unknown item, variant or modifier means the cart line is stale", () => {
  assert.equal(lineUnit(menu, { item_id: "nope", mods: [] }), null);
  assert.equal(lineUnit(menu, { item_id: "i2", variant_id: "nope", mods: [] }), null);
  assert.equal(lineUnit(menu, { item_id: "i1", mods: ["nope"] }), null);
});

test("discStyle: only valid colors override the default badge", () => {
  assert.deepEqual(discStyle(null), {});
  assert.deepEqual(discStyle({ badge_color: "red", text_color: "#fff" }), {});
  const s = discStyle({ badge_color: "#112233", text_color: "#ffffff" });
  assert.equal(s.background, "#112233");
  assert.equal(s.color, "#ffffff");
});

test("discHighlight: rgba from the badge color with its alpha", () => {
  assert.equal(discHighlight(null), "");
  assert.equal(discHighlight({ badge_color: "blue" }), "");
  assert.equal(discHighlight({ badge_color: "#112233" }), "rgba(17,34,51,1.000)");
  assert.equal(discHighlight({ badge_color: "#11223380" }), "rgba(17,34,51,0.502)");
});

test("addState: صنف بالحجم لازم يختار قبل ما يظهر سعر على زر الإضافة", () => {
  const pizza = { pricing_mode: "variants", variants: [{ id: "s", price: 120 }, { id: "m", price: 160 }] };
  // قبل اختيار الحجم: الزر مش جاهز، فبيقول «اختار الحجم» بدل «٠ ج.م»
  assert.deepEqual(addState(pizza, null), { needSize: true, missing: [], ready: false });
  assert.deepEqual(addState(pizza, undefined), { needSize: true, missing: [], ready: false });
  assert.deepEqual(addState(pizza, "m"), { needSize: true, missing: [], ready: true });
});

test("addState: صنف عادي جاهز على طول، وفاريانتس من غير أحجام مش بيعطّل الزر", () => {
  assert.deepEqual(addState({ pricing_mode: "single", base_price: 50 }, null), { needSize: false, missing: [], ready: true });
  assert.deepEqual(addState({ pricing_mode: "variants", variants: [] }, null), { needSize: false, missing: [], ready: true });
  assert.deepEqual(addState({}, null), { needSize: false, missing: [], ready: true });
});
