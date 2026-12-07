import test from "node:test";
import assert from "node:assert/strict";
import { activeTypes, catsInType, matchesType, pickType, showTypeBar, typeName } from "../core/lib/storetypes.js";

const R = "type-restaurants";
const M = "type-market";
const types = [
  { id: R, name_ar: "مطاعم", name_en: "Restaurants", is_active: true },
  { id: M, name_ar: "ماركت", name_en: "Market", is_active: true },
  { id: "type-pharma", name_ar: "صيدلية", name_en: "Pharmacy", is_active: false },
];

test("activeTypes: المقفول مش بيرجع", () => {
  assert.deepEqual(activeTypes(types).map((t) => t.id), [R, M]);
  assert.deepEqual(activeTypes(null), []);
});

test("showTypeBar: شريط رئيسي بنوعين مفعّلين بس", () => {
  assert.equal(showTypeBar(types), true);
  assert.equal(showTypeBar([types[0]]), false);
  assert.equal(showTypeBar([]), false);
  assert.equal(showTypeBar(null), false);
});

test("pickType: الاختيار المقفول بيرجع لأول نوع", () => {
  assert.equal(pickType(types, M), M);
  assert.equal(pickType(types, "type-pharma"), R);
  assert.equal(pickType(types, ""), R);
  assert.equal(pickType([], M), "");
});

test("matchesType: المتجر بلا نوع بيتحسب على أول نوع", () => {
  assert.equal(matchesType({ store_type_id: M }, M, R), true);
  assert.equal(matchesType({ store_type_id: M }, R, R), false);
  assert.equal(matchesType({}, R, R), true);
  assert.equal(matchesType({ store_type_id: null }, R, R), true);
  assert.equal(matchesType({ store_type_id: M }, "", R), true);
});

test("catsInType: التصنيف الفرعي بيتبع نوع واحد", () => {
  const cats = [
    { id: "burger", store_type_id: R },
    { id: "pizza", store_type_id: R },
    { id: "dairy", store_type_id: M },
    { id: "old", store_type_id: null },
  ];
  assert.deepEqual(catsInType(cats, R).map((c) => c.id), ["burger", "pizza", "old"]);
  assert.deepEqual(catsInType(cats, M).map((c) => c.id), ["dairy", "old"]);
  assert.equal(catsInType(cats, "").length, 4);
});

test("typeName: العربي والإنجليزي", () => {
  assert.equal(typeName(types[0], "ar"), "مطاعم");
  assert.equal(typeName(types[0], "en"), "Restaurants");
  assert.equal(typeName({ name_ar: "ملابس" }, "en"), "ملابس");
});
